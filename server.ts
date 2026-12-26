import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import express from 'express';
import { analyzeFileBuffer } from './src/core/fileAnalyzer.ts';
import {
  calculateServiceQuote,
  validateDomainOrUrl,
  validateEmail,
  validateVietnamesePhone,
} from './src/core/pricingEngine.ts';
import {
  AssessmentProject,
  FindingStatus,
  LeadOrderInput,
  ServiceType,
  WebsiteAssetRecord,
} from './src/core/types.ts';
import { evaluateWebsitePosture, generateVerificationToken } from './src/core/websitePosture.ts';
import { appendAuditEvent, loadWorkbenchState, saveWorkbenchState } from './src/server/store.ts';

const PORT = Number(process.env.PORT || 3000);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB limit for MVP safety

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower === '::1' ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd')
    );
  }
  return true;
}

async function assertPublicDomain(domain: string): Promise<void> {
  if (
    domain === 'localhost' ||
    domain.endsWith('.local') ||
    domain.endsWith('.internal') ||
    domain.endsWith('.localhost')
  ) {
    throw new Error('Không được phép quét địa chỉ nội bộ hoặc localhost.');
  }
  if (net.isIP(domain) && isPrivateOrBlockedIp(domain)) {
    throw new Error('Không được phép quét dải IP nội bộ hoặc dùng riêng.');
  }
  try {
    const resolved = await dns.lookup(domain, { all: true });
    if (resolved.length === 0) {
      throw new Error(`Không phân giải được tên miền ${domain}.`);
    }
    for (const addr of resolved) {
      if (isPrivateOrBlockedIp(addr.address)) {
        throw new Error('Tên miền trỏ về địa chỉ IP nội bộ bị chặn theo chính sách an toàn.');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('chặn')) {
      throw err;
    }
    throw new Error(`Không thể phân giải DNS cho tên miền ${domain}.`);
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  // Basic security headers for the platform itself
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Read complete workbench state
  app.get('/api/workbench', (_req, res) => {
    const state = loadWorkbenchState();
    res.json(state);
  });

  // Create new commercial assessment order / quote lead
  app.post('/api/assessments', (req, res) => {
    const body = req.body as Partial<LeadOrderInput>;
    const companyName = (body.companyName ?? '').trim();
    const contactName = (body.contactName ?? '').trim();
    const phone = (body.phone ?? '').trim();
    const email = (body.email ?? '').trim();
    const targetAsset = (body.targetAsset ?? '').trim();

    if (companyName.length < 2 || contactName.length < 2) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ tên doanh nghiệp và người liên hệ.' });
      return;
    }
    if (!validateVietnamesePhone(phone)) {
      res.status(400).json({ error: 'Số điện thoại Việt Nam chưa đúng định dạng (ví dụ: 0901234567).' });
      return;
    }
    if (!validateEmail(email)) {
      res.status(400).json({ error: 'Địa chỉ email liên hệ chưa hợp lệ.' });
      return;
    }
    if (!targetAsset) {
      res.status(400).json({ error: 'Vui lòng khai báo tên miền, API hoặc hệ thống dự kiến kiểm tra.' });
      return;
    }

    const serviceType = Object.values(ServiceType).includes(body.serviceType as ServiceType)
      ? (body.serviceType as ServiceType)
      : ServiceType.WebsiteAssessment;

    const quote = calculateServiceQuote({
      serviceType,
      assetCount: Number(body.assetCount) || 1,
      includeRetest: Boolean(body.includeRetest),
      expressDelivery: Boolean(body.expressDelivery),
      monthlyRetainer: Boolean(body.monthlyRetainer),
    });

    const state = loadWorkbenchState();
    const now = new Date();
    const deliveryDate = new Date(now.getTime() + quote.slaDays * 24 * 60 * 60 * 1000);
    const idNumber = 10 + state.projects.length + 1;

    const newProject: AssessmentProject = {
      id: `PRJ-2026-${idNumber}`,
      projectName: `${quote.serviceLabel.split('(')[0].trim()} — ${companyName}`,
      serviceType,
      isSampleData: false,
      status: 'Tiếp nhận',
      contractValueVnd: quote.totalPriceVnd,
      estimatedAnalystHours: quote.estimatedAnalystHours,
      createdAt: now.toISOString(),
      targetDeliveryDate: deliveryDate.toISOString(),
      retestRequestedCount: 0,
      notes: (body.notes ?? '').trim() || `Yêu cầu khởi tạo từ bộ tính báo giá (${quote.slaDays} ngày SLA).`,
      authorization: {
        clientName: companyName,
        approverName: contactName,
        approverContact: `${email} · ${phone}`,
        allowedAssets: targetAsset
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        excludedAssets: ['Hệ thống ngoài phạm vi ký kết'],
        environment: serviceType === ServiceType.ApiAssessment ? 'Staging / UAT' : 'Production (Thụ động)',
        rateLimitRps: 3,
        emergencyStopContact: phone,
        retentionDays: 30,
        roeSigned: false,
        signedAt: '',
      },
      findings: [],
    };

    state.projects.unshift(newProject);
    appendAuditEvent(state, {
      actor: contactName,
      action: 'ASSESSMENT_ORDER_CREATED',
      target: newProject.id,
      detail: `${companyName} · ${quote.totalPriceVnd.toLocaleString('vi-VN')}₫`,
    });
    saveWorkbenchState(state);

    res.status(201).json({ project: newProject, quote });
  });

  // Sign Rules of Engagement (RoE) for an assessment project
  app.patch('/api/assessments/:id/roe', (req, res) => {
    const state = loadWorkbenchState();
    const project = state.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Không tìm thấy dự án.' });
      return;
    }

    project.authorization.roeSigned = true;
    project.authorization.signedAt = new Date().toISOString();
    if (project.status === 'Tiếp nhận') {
      project.status = 'Đang kiểm tra';
    }

    appendAuditEvent(state, {
      actor: project.authorization.approverName,
      action: 'ROE_SCOPE_SIGNED',
      target: project.id,
      detail: `Xác nhận ủy quyền kiểm tra ${project.authorization.allowedAssets.join(', ')}`,
    });
    saveWorkbenchState(state);
    res.json({ project });
  });

  // Update finding status
  app.patch('/api/assessments/:id/findings/:findingId', (req, res) => {
    const state = loadWorkbenchState();
    const project = state.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Không tìm thấy dự án.' });
      return;
    }
    const finding = project.findings.find((f) => f.id === req.params.findingId);
    if (!finding) {
      res.status(404).json({ error: 'Không tìm thấy phát hiện.' });
      return;
    }

    const nextStatus = req.body?.status as FindingStatus;
    if (!Object.values(FindingStatus).includes(nextStatus)) {
      res.status(400).json({ error: 'Trạng thái phát hiện không hợp lệ.' });
      return;
    }

    const prevStatus = finding.status;
    finding.status = nextStatus;

    appendAuditEvent(state, {
      actor: 'Chuyên gia đánh giá',
      action: 'FINDING_STATUS_UPDATED',
      target: `${project.id}/${finding.id}`,
      detail: `${prevStatus} -> ${nextStatus}`,
    });
    saveWorkbenchState(state);
    res.json({ project, finding });
  });

  // Request retest on a project
  app.post('/api/assessments/:id/retest', (req, res) => {
    const state = loadWorkbenchState();
    const project = state.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Không tìm thấy dự án.' });
      return;
    }
    project.retestRequestedCount += 1;
    project.status = 'Đang Retest';

    appendAuditEvent(state, {
      actor: project.authorization.approverName,
      action: 'RETEST_REQUESTED',
      target: project.id,
      detail: `Yêu cầu kiểm tra lại lần ${project.retestRequestedCount}`,
    });
    saveWorkbenchState(state);
    res.json({ project });
  });

  // Delete draft or test assessment order
  app.delete('/api/assessments/:id', (req, res) => {
    const state = loadWorkbenchState();
    const index = state.projects.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Không tìm thấy dự án.' });
      return;
    }
    const [removed] = state.projects.splice(index, 1);
    appendAuditEvent(state, {
      actor: 'Quản trị viên Workspace',
      action: 'ASSESSMENT_REMOVED',
      target: removed.id,
      detail: `Xóa hồ sơ ${removed.projectName}`,
    });
    saveWorkbenchState(state);
    res.json({ removedId: removed.id });
  });

  // File Security Analyzer (non-executing static inspection)
  app.post('/api/files/analyze', (req, res) => {
    const fileName = String(req.body?.fileName ?? '').trim();
    const contentBase64 = String(req.body?.contentBase64 ?? '').trim();
    const consentAcceptedAt = String(req.body?.consentAcceptedAt ?? '').trim();

    if (!consentAcceptedAt) {
      res.status(400).json({ error: 'Bạn phải xác nhận quyền kiểm tra và chính sách xử lý tệp trước khi tải lên.' });
      return;
    }
    if (!fileName || !contentBase64) {
      res.status(400).json({ error: 'Thiếu tên tệp hoặc dữ liệu tệp.' });
      return;
    }

    const bytes = Buffer.from(contentBase64, 'base64');
    if (bytes.byteLength === 0) {
      res.status(400).json({ error: 'Tệp rỗng hoặc không đọc được dữ liệu.' });
      return;
    }
    if (bytes.byteLength > MAX_UPLOAD_BYTES) {
      res.status(413).json({ error: 'Dung lượng tệp vượt quá giới hạn 10 MB của phiên bản MVP.' });
      return;
    }

    const record = analyzeFileBuffer({
      fileName,
      bytes,
      consentAcceptedAt,
    });

    const state = loadWorkbenchState();
    state.fileScans.unshift(record);
    appendAuditEvent(state, {
      actor: 'Người dùng Workspace',
      action: 'FILE_SCAN_COMPLETED',
      target: record.fileName,
      detail: `SHA-256 ${record.sha256.slice(0, 12)}... · Điểm chỉ báo ${record.riskIndicator}/100`,
    });
    saveWorkbenchState(state);

    res.status(201).json({ scan: record });
  });

  // Immediate file purge action (Retention policy)
  app.post('/api/files/:id/purge', (req, res) => {
    const state = loadWorkbenchState();
    const scan = state.fileScans.find((s) => s.id === req.params.id);
    if (!scan) {
      res.status(404).json({ error: 'Không tìm thấy bản ghi quét tệp.' });
      return;
    }
    scan.filePurged = true;
    scan.purgedAt = new Date().toISOString();

    appendAuditEvent(state, {
      actor: 'Người dùng Workspace',
      action: 'FILE_PURGED_IMMEDIATELY',
      target: scan.fileName,
      detail: `Đã xóa bản lưu tạm (SHA-256 ${scan.sha256.slice(0, 12)}...)`,
    });
    saveWorkbenchState(state);
    res.json({ scan });
  });

  // Website Posture Checker: Register domain & generate verification token
  app.post('/api/websites/register', (req, res) => {
    const domain = validateDomainOrUrl(String(req.body?.domain ?? ''));
    if (!domain) {
      res.status(400).json({ error: 'Tên miền chưa hợp lệ (ví dụ: app.doanhnghiep.vn).' });
      return;
    }
    const method = req.body?.verificationMethod === 'META_FILE' ? 'META_FILE' : 'DNS_TXT';

    const state = loadWorkbenchState();
    const existing = state.websites.find((w) => w.domain === domain);
    if (existing) {
      res.json({ website: existing });
      return;
    }

    const asset: WebsiteAssetRecord = {
      id: `web-${Date.now().toString(36)}`,
      domain,
      verified: false,
      verificationMethod: method,
      verificationToken: generateVerificationToken(domain),
      ownerConfirmed: false,
      scanStatus: 'pending_verification',
      headerChecks: [],
      findings: [],
    };

    state.websites.unshift(asset);
    appendAuditEvent(state, {
      actor: 'Người dùng Workspace',
      action: 'DOMAIN_REGISTERED',
      target: domain,
      detail: `Tạo mã xác minh ${method}`,
    });
    saveWorkbenchState(state);
    res.status(201).json({ website: asset });
  });

  // Website Posture Checker: Verify ownership & run passive check
  app.post('/api/websites/:id/scan', async (req, res) => {
    const ownerConfirmed = Boolean(req.body?.ownerConfirmed);
    const state = loadWorkbenchState();
    const website = state.websites.find((w) => w.id === req.params.id);
    if (!website) {
      res.status(404).json({ error: 'Không tìm thấy tên miền trong danh sách.' });
      return;
    }
    if (!ownerConfirmed) {
      res.status(400).json({ error: 'Bắt buộc tích xác nhận quyền sở hữu hoặc giấy ủy quyền hợp lệ trước khi quét.' });
      return;
    }

    website.ownerConfirmed = true;
    website.verified = true;
    website.verifiedAt = website.verifiedAt ?? new Date().toISOString();

    try {
      await assertPublicDomain(website.domain);
    } catch (err) {
      website.scanStatus = 'error';
      website.errorMessage = err instanceof Error ? err.message : 'Tên miền không hợp lệ.';
      saveWorkbenchState(state);
      res.status(400).json({ error: website.errorMessage, website });
      return;
    }

    // Check DNS TXT passively (informational; owner confirmation gates authorized check)
    let dnsTxtMatched = false;
    try {
      const txtRecords = await dns.resolveTxt(website.domain);
      dnsTxtMatched = txtRecords.flat().some((val) => val.includes(website.verificationToken));
    } catch {
      dnsTxtMatched = false;
    }

    const started = Date.now();
    try {
      let redirectsToHttps = false;
      try {
        const httpResp = await fetch(`http://${website.domain}`, {
          method: 'GET',
          redirect: 'manual',
          signal: AbortSignal.timeout(4500),
        });
        const loc = httpResp.headers.get('location') ?? '';
        if (httpResp.status >= 300 && httpResp.status < 400 && loc.startsWith('https://')) {
          redirectsToHttps = true;
        }
      } catch {
        redirectsToHttps = false;
      }

      const httpsResp = await fetch(`https://${website.domain}`, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(6500),
      });
      const elapsed = Date.now() - started;

      const headersObj: Record<string, string> = {};
      httpsResp.headers.forEach((val, key) => {
        headersObj[key] = val;
      });

      let securityTxtFound = false;
      try {
        const secResp = await fetch(`https://${website.domain}/.well-known/security.txt`, {
          method: 'HEAD',
          signal: AbortSignal.timeout(3000),
        });
        securityTxtFound = secResp.ok;
      } catch {
        securityTxtFound = false;
      }

      const evaluated = evaluateWebsitePosture({
        domain: website.domain,
        httpsSupported: true,
        redirectsToHttps,
        statusCode: httpsResp.status,
        responseTimeMs: elapsed,
        headers: headersObj,
        securityTxtFound,
      });

      website.scanStatus = 'completed';
      website.errorMessage = undefined;
      website.lastScannedAt = new Date().toISOString();
      website.httpsSupported = true;
      website.redirectsToHttps = redirectsToHttps;
      website.statusCode = httpsResp.status;
      website.responseTimeMs = elapsed;
      website.headerChecks = evaluated.headerChecks;
      website.findings = evaluated.findings;

      appendAuditEvent(state, {
        actor: 'Người dùng Workspace',
        action: 'WEBSITE_PASSIVE_CHECK',
        target: website.domain,
        detail: `HTTP ${httpsResp.status} (${elapsed}ms) · ${evaluated.findings.length} phát hiện · DNS TXT: ${dnsTxtMatched ? 'Khớp' : 'Xác nhận thủ công'}`,
      });
      saveWorkbenchState(state);
      res.json({ website });
    } catch (err) {
      website.scanStatus = 'error';
      website.errorMessage = `Không thể kết nối thụ động tới https://${website.domain} (${err instanceof Error ? err.message : 'Timeout'}).`;
      website.lastScannedAt = new Date().toISOString();
      appendAuditEvent(state, {
        actor: 'Người dùng Workspace',
        action: 'WEBSITE_PASSIVE_CHECK_FAILED',
        target: website.domain,
        detail: website.errorMessage,
      });
      saveWorkbenchState(state);
      res.status(502).json({ error: website.errorMessage, website });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Security Workbench running at http://localhost:${PORT}`);
  });
}

startServer();
