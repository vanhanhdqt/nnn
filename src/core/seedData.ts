import { analyzeFileBuffer } from './fileAnalyzer.ts';
import { SAMPLE_FILE_TEMPLATES } from './sampleTemplates.ts';
import {
  AssessmentProject,
  AuditEvent,
  ConfidenceLevel,
  FileScanRecord,
  FindingStatus,
  ServiceType,
  SeverityLevel,
  WebsiteAssetRecord,
} from './types.ts';
import { evaluateWebsitePosture } from './websitePosture.ts';

export function createInitialSeedState(): {
  projects: AssessmentProject[];
  fileScans: FileScanRecord[];
  websites: WebsiteAssetRecord[];
  auditLogs: AuditEvent[];
} {
  const sampleProjects: AssessmentProject[] = [
    {
      id: 'PRJ-2026-01',
      projectName: 'Đánh giá Bảo mật Cổng Thanh toán & API (Mẫu tham khảo)',
      serviceType: ServiceType.ApiAssessment,
      isSampleData: true,
      status: 'Chờ khắc phục',
      contractValueVnd: 14400000,
      estimatedAnalystHours: 21,
      createdAt: '2026-11-24T09:30:00+07:00',
      targetDeliveryDate: '2026-12-05T17:00:00+07:00',
      retestRequestedCount: 1,
      notes:
        'Dữ liệu mẫu minh họa quy trình bán và bàn giao dịch vụ Assessment cho công ty phần mềm SME.',
      authorization: {
        clientName: 'Công ty TNHH Phần mềm Sao Mai (Mẫu)',
        approverName: 'Trần Quốc Bảo — Giám đốc Kỹ thuật',
        approverContact: 'bao.tran@saomaisoft.example.vn · 0912345678',
        allowedAssets: ['staging-api.saomaisoft.example.vn', 'portal.saomaisoft.example.vn'],
        excludedAssets: ['db-prod.saomaisoft.example.vn', 'Cổng ngân hàng đối tác'],
        environment: 'Staging / UAT',
        rateLimitRps: 5,
        emergencyStopContact: '0912345678 (Trực sự cố 24/7)',
        retentionDays: 30,
        roeSigned: true,
        signedAt: '2026-11-24T10:15:00+07:00',
      },
      findings: [
        {
          id: 'SAO-01',
          title: 'Thiếu kiểm tra quyền sở hữu tài nguyên (IDOR) trên API xem hóa đơn',
          asset: 'staging-api.saomaisoft.example.vn',
          location: 'GET /api/v2/invoices/{invoiceId}',
          severity: SeverityLevel.High,
          confidence: ConfidenceLevel.High,
          impact: 'Người dùng đã đăng nhập có thể thay đổi mã invoiceId để đọc thông tin hóa đơn của tổ chức khác.',
          sanitizedEvidence: 'Yêu cầu với token Tenant A trả về HTTP 200 khi truy vấn hóa đơn thuộc Tenant B (đã che mã số thuế).',
          reproductionSteps: 'Đăng nhập tài khoản kiểm thử Tenant A trên môi trường Staging, gọi GET /api/v2/invoices/INV-9002 thuộc Tenant B.',
          remediation: 'Bắt buộc kiểm tra tenant_id của bản ghi khớp với tenant_id trong phiên xác thực tại lớp truy vấn dữ liệu.',
          reference: 'CWE-639 / OWASP API1:2023 Broken Object Level Authorization',
          status: FindingStatus.Confirmed,
          owner: 'Đội Backend Sao Mai',
          dueDate: '2026-12-04T17:00:00+07:00',
          detectedAt: '2026-11-26T14:20:00+07:00',
        },
        {
          id: 'SAO-02',
          title: 'Thiếu cờ HttpOnly và SameSite trên cookie phiên quản trị',
          asset: 'portal.saomaisoft.example.vn',
          location: 'Set-Cookie: session_admin',
          severity: SeverityLevel.Medium,
          confidence: ConfidenceLevel.High,
          impact: 'Tăng rủi ro lộ mã phiên nếu phát sinh lỗ hổng chèn mã độc phía trình khách.',
          sanitizedEvidence: 'Set-Cookie: session_admin=***; Path=/; Secure (thiếu HttpOnly, SameSite)',
          reproductionSteps: 'Kiểm tra header Set-Cookie sau bước đăng nhập trên Staging.',
          remediation: 'Cập nhật cấu hình cookie phiên: HttpOnly; Secure; SameSite=Lax.',
          reference: 'CWE-1004',
          status: FindingStatus.Fixed,
          owner: 'Đội Frontend/DevOps',
          dueDate: '2026-12-03T17:00:00+07:00',
          detectedAt: '2026-11-26T15:05:00+07:00',
        },
      ],
    },
    {
      id: 'PRJ-2026-02',
      projectName: 'Kiểm tra Cấu hình Website Thương mại Minh Tâm (Mẫu tham khảo)',
      serviceType: ServiceType.WebsiteAssessment,
      isSampleData: true,
      status: 'Đang Retest',
      contractValueVnd: 10200000,
      estimatedAnalystHours: 17,
      createdAt: '2026-11-28T10:00:00+07:00',
      targetDeliveryDate: '2026-12-06T17:00:00+07:00',
      retestRequestedCount: 1,
      notes: 'Gói Website Assessment kèm 1 lượt Retest sau khi đội IT cấu hình lại Nginx.',
      authorization: {
        clientName: 'Chuỗi Cửa hàng Minh Tâm (Mẫu)',
        approverName: 'Lê Hoàng Minh — Trưởng phòng Vận hành',
        approverContact: 'minh.le@minhtamshop.example.vn · 0987654321',
        allowedAssets: ['minhtamshop.example.vn'],
        excludedAssets: ['Hệ thống ERP nội bộ'],
        environment: 'Production (Thụ động)',
        rateLimitRps: 2,
        emergencyStopContact: '0987654321',
        retentionDays: 14,
        roeSigned: true,
        signedAt: '2026-11-28T11:00:00+07:00',
      },
      findings: [
        {
          id: 'MT-01',
          title: 'Thiếu header Strict-Transport-Security (HSTS) và Content-Security-Policy',
          asset: 'minhtamshop.example.vn',
          location: 'Nginx Response Headers',
          severity: SeverityLevel.Medium,
          confidence: ConfidenceLevel.High,
          impact: 'Trình duyệt không được ép buộc dùng HTTPS ở các lần truy cập sau.',
          sanitizedEvidence: 'Không tìm thấy strict-transport-security trong phản hồi HTTP 200.',
          reproductionSteps: 'Gửi yêu cầu GET thụ động tới https://minhtamshop.example.vn.',
          remediation: 'Bổ sung add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;',
          reference: 'OWASP Secure Headers',
          status: FindingStatus.RetestPassed,
          owner: 'Quản trị hạ tầng',
          dueDate: '2026-12-02T17:00:00+07:00',
          detectedAt: '2026-11-29T09:10:00+07:00',
        },
      ],
    },
  ];

  const sampleScan = analyzeFileBuffer({
    fileName: SAMPLE_FILE_TEMPLATES[0].fileName,
    bytes: Buffer.from(SAMPLE_FILE_TEMPLATES[0].contentBase64, 'base64'),
    consentAcceptedAt: '2026-12-01T14:00:00+07:00',
    nowIso: '2026-12-01T14:00:05+07:00',
  });

  const samplePosture = evaluateWebsitePosture({
    domain: 'saomaisoft.example.vn',
    httpsSupported: true,
    redirectsToHttps: true,
    statusCode: 200,
    responseTimeMs: 142,
    securityTxtFound: false,
    headers: {
      server: 'nginx/1.24.0',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'SAMEORIGIN',
    },
    nowIso: '2026-12-01T15:20:00+07:00',
  });

  const sampleWebsite: WebsiteAssetRecord = {
    id: 'web-sample-01',
    domain: 'saomaisoft.example.vn',
    verified: true,
    verificationMethod: 'DNS_TXT',
    verificationToken: 'swb-verify=saomaiso-9f2a1c',
    ownerConfirmed: true,
    verifiedAt: '2026-12-01T15:18:00+07:00',
    lastScannedAt: '2026-12-01T15:20:00+07:00',
    scanStatus: 'completed',
    httpsSupported: true,
    redirectsToHttps: true,
    statusCode: 200,
    responseTimeMs: 142,
    headerChecks: samplePosture.headerChecks,
    findings: samplePosture.findings,
  };

  const auditLogs: AuditEvent[] = [
    {
      id: 'AUD-1001',
      timestamp: '2026-12-01T14:00:05+07:00',
      actor: 'Chuyên gia kiểm thử (Demo)',
      action: 'FILE_SCAN_COMPLETED',
      target: SAMPLE_FILE_TEMPLATES[0].fileName,
      detail: `SHA-256 ${sampleScan.sha256.slice(0, 12)}... · ${sampleScan.findings.length} phát hiện`,
    },
    {
      id: 'AUD-1002',
      timestamp: '2026-12-01T15:20:00+07:00',
      actor: 'Quản trị viên Sao Mai',
      action: 'WEBSITE_PASSIVE_CHECK',
      target: 'saomaisoft.example.vn',
      detail: `Đã xác minh DNS TXT · ${samplePosture.findings.length} khuyến nghị cấu hình`,
    },
    {
      id: 'AUD-1003',
      timestamp: '2026-11-28T11:00:00+07:00',
      actor: 'Lê Hoàng Minh',
      action: 'ROE_SCOPE_SIGNED',
      target: 'PRJ-2026-02',
      detail: 'Phê duyệt phạm vi Production (Thụ động, giới hạn 2 req/s)',
    },
  ];

  return {
    projects: sampleProjects,
    fileScans: [sampleScan],
    websites: [sampleWebsite],
    auditLogs,
  };
}
