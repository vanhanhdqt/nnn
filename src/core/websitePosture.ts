import crypto from 'node:crypto';
import {
  ConfidenceLevel,
  FindingItem,
  FindingStatus,
  SeverityLevel,
  WebsiteHeaderCheck,
} from './types.ts';

export interface PassiveResponseSnapshot {
  domain: string;
  httpsSupported: boolean;
  redirectsToHttps: boolean;
  statusCode: number;
  responseTimeMs: number;
  headers: Record<string, string | string[] | undefined>;
  securityTxtFound?: boolean;
  nowIso?: string;
}

export function generateVerificationToken(domain: string): string {
  const randomPart = crypto.randomBytes(6).toString('hex');
  const cleanDomain = domain.replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase();
  return `swb-verify=${cleanDomain}-${randomPart}`;
}

function normalizeHeaders(raw: Record<string, string | string[] | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === undefined) continue;
    out[k.toLowerCase()] = Array.isArray(v) ? v.join('; ') : v;
  }
  return out;
}

export function evaluateWebsitePosture(snapshot: PassiveResponseSnapshot): {
  headerChecks: WebsiteHeaderCheck[];
  findings: FindingItem[];
} {
  const nowIso = snapshot.nowIso ?? new Date().toISOString();
  const h = normalizeHeaders(snapshot.headers);
  const headerChecks: WebsiteHeaderCheck[] = [];
  const findings: FindingItem[] = [];
  let seq = 1;

  const pushFinding = (partial: Omit<FindingItem, 'id' | 'asset' | 'status' | 'owner' | 'dueDate' | 'detectedAt'>) => {
    findings.push({
      ...partial,
      id: `WEB-${snapshot.domain.slice(0, 4).toUpperCase()}-${String(seq++).padStart(2, '0')}`,
      asset: snapshot.domain,
      status: FindingStatus.New,
      owner: 'Đội hạ tầng Web',
      dueDate: nowIso,
      detectedAt: nowIso,
    });
  };

  if (!snapshot.httpsSupported) {
    pushFinding({
      title: 'Website chưa hỗ trợ kết nối mã hóa HTTPS ổn định',
      location: `https://${snapshot.domain}`,
      severity: SeverityLevel.Critical,
      confidence: ConfidenceLevel.High,
      impact: 'Lưu lượng truy cập và thông tin đăng nhập truyền qua mạng không được mã hóa TLS.',
      sanitizedEvidence: `HTTPS status: Không khả dụng · HTTP status: ${snapshot.statusCode}`,
      reproductionSteps: 'Gửi 1 yêu cầu HTTP/HTTPS thụ động kiểm tra bắt tay TLS.',
      remediation: 'Cài đặt chứng thư TLS hợp lệ và cấu hình chuyển hướng toàn bộ HTTP (80) sang HTTPS (443).',
      reference: 'CWE-319: Cleartext Transmission of Sensitive Information',
    });
  } else if (!snapshot.redirectsToHttps) {
    pushFinding({
      title: 'Cổng HTTP (80) chưa tự động chuyển hướng sang HTTPS',
      location: `http://${snapshot.domain}`,
      severity: SeverityLevel.Medium,
      confidence: ConfidenceLevel.High,
      impact: 'Người dùng nhập tên miền không kèm https:// có thể truy cập phiên bản chưa mã hóa.',
      sanitizedEvidence: 'Yêu cầu HTTP không trả về mã chuyển hướng 301/308 sang HTTPS.',
      reproductionSteps: 'Kiểm tra phản hồi HTTP GET cổng 80 ở chế độ không tự theo dõi redirect.',
      remediation: 'Bật chuyển hướng 301 Permanent Redirect từ HTTP sang HTTPS tại Web Server hoặc CDN.',
      reference: 'OWASP Transport Layer Protection',
    });
  }

  const securityHeadersSpec: Array<{
    key: string;
    label: string;
    severity: SeverityLevel;
    impact: string;
    remediation: string;
    reference: string;
  }> = [
    {
      key: 'strict-transport-security',
      label: 'Strict-Transport-Security (HSTS)',
      severity: SeverityLevel.Medium,
      impact: 'Trình duyệt không được ép buộc chỉ dùng HTTPS trong các lần truy cập kế tiếp.',
      remediation: 'Thêm header: Strict-Transport-Security: max-age=31536000; includeSubDomains',
      reference: 'CWE-523: Unprotected Transport of Credentials',
    },
    {
      key: 'content-security-policy',
      label: 'Content-Security-Policy (CSP)',
      severity: SeverityLevel.Medium,
      impact: 'Thiếu lớp kiểm soát nguồn tải script/style hợp lệ, tăng rủi ro tác động khi xảy ra XSS.',
      remediation: 'Thiết lập chính sách CSP khởi điểm ở chế độ Report-Only trước khi bật chế độ chặn.',
      reference: 'OWASP Content Security Policy Cheat Sheet',
    },
    {
      key: 'x-frame-options',
      label: 'X-Frame-Options',
      severity: SeverityLevel.Low,
      impact: 'Trang web có thể bị nhúng vào iframe bên ngoài dẫn tới rủi ro Clickjacking.',
      remediation: 'Cấu hình X-Frame-Options: DENY hoặc SAMEORIGIN (kèm frame-ancestors trong CSP).',
      reference: 'CWE-1021: Improper Restriction of Rendered UI Layers',
    },
    {
      key: 'x-content-type-options',
      label: 'X-Content-Type-Options',
      severity: SeverityLevel.Low,
      impact: 'Trình duyệt có thể tự đoán định dạng MIME khác với khai báo máy chủ.',
      remediation: 'Thêm header: X-Content-Type-Options: nosniff',
      reference: 'OWASP Secure Headers Project',
    },
    {
      key: 'referrer-policy',
      label: 'Referrer-Policy',
      severity: SeverityLevel.Informational,
      impact: 'URL nội bộ hoặc tham số truy vấn có thể rò rỉ sang tên miền bên thứ ba qua header Referer.',
      remediation: 'Thêm header: Referrer-Policy: strict-origin-when-cross-origin',
      reference: 'OWASP Secure Headers Project',
    },
  ];

  for (const spec of securityHeadersSpec) {
    const val = h[spec.key];
    if (val) {
      headerChecks.push({
        header: spec.label,
        present: true,
        valuePreview: val.slice(0, 90),
        status: 'pass',
        note: 'Đã cấu hình',
      });
    } else {
      headerChecks.push({
        header: spec.label,
        present: false,
        valuePreview: 'Chưa thiết lập',
        status: spec.severity === SeverityLevel.Informational ? 'info' : 'warn',
        note: 'Thiếu header khuyến nghị',
      });
      pushFinding({
        title: `Thiếu HTTP Security Header: ${spec.label}`,
        location: `Response Headers (${snapshot.domain})`,
        severity: spec.severity,
        confidence: ConfidenceLevel.High,
        impact: spec.impact,
        sanitizedEvidence: `Header "${spec.key}" không xuất hiện trong phản hồi HTTP ${snapshot.statusCode}.`,
        reproductionSteps: 'Kiểm tra response header từ 1 yêu cầu GET thụ động.',
        remediation: spec.remediation,
        reference: spec.reference,
      });
    }
  }

  // Server / X-Powered-By disclosure
  const serverLeak = [h['server'], h['x-powered-by']].filter(Boolean).join(' / ');
  if (serverLeak) {
    const hasVersionNumber = /\d+\.\d+/.test(serverLeak);
    headerChecks.push({
      header: 'Server / X-Powered-By',
      present: true,
      valuePreview: serverLeak.slice(0, 80),
      status: hasVersionNumber ? 'warn' : 'info',
      note: hasVersionNumber ? 'Lộ chi tiết phiên bản phần mềm' : 'Hiển thị tên máy chủ chung',
    });
    if (hasVersionNumber) {
      pushFinding({
        title: 'Header phản hồi tiết lộ chi tiết phiên bản phần mềm máy chủ',
        location: 'Response Headers (Server / X-Powered-By)',
        severity: SeverityLevel.Low,
        confidence: ConfidenceLevel.High,
        impact: 'Thông tin phiên bản cụ thể giúp kẻ tấn công khoanh vùng lỗ hổng đã biết nhanh hơn.',
        sanitizedEvidence: `Giá trị quan sát được: ${serverLeak}`,
        reproductionSteps: 'Đọc giá trị header Server và X-Powered-By từ phản hồi HTTP.',
        remediation: 'Ẩn số phiên bản trong cấu hình Nginx/Apache/Express (server_tokens off; app.disable("x-powered-by")).',
        reference: 'CWE-200: Exposure of Sensitive Information',
      });
    }
  } else {
    headerChecks.push({
      header: 'Server / X-Powered-By',
      present: false,
      valuePreview: 'Đã ẩn thông tin chi tiết',
      status: 'pass',
      note: 'Tốt — không lộ phiên bản',
    });
  }

  // Set-Cookie inspection
  const setCookie = h['set-cookie'];
  if (setCookie) {
    const missingFlags: string[] = [];
    if (!/secure/i.test(setCookie)) missingFlags.push('Secure');
    if (!/httponly/i.test(setCookie)) missingFlags.push('HttpOnly');
    if (!/samesite/i.test(setCookie)) missingFlags.push('SameSite');

    if (missingFlags.length > 0) {
      headerChecks.push({
        header: 'Set-Cookie Flags',
        present: true,
        valuePreview: `Thiếu: ${missingFlags.join(', ')}`,
        status: 'fail',
        note: 'Cookie thiếu thuộc tính bảo vệ',
      });
      pushFinding({
        title: `Cookie phản hồi thiếu cờ bảo mật: ${missingFlags.join(', ')}`,
        location: 'Set-Cookie Header',
        severity: SeverityLevel.Medium,
        confidence: ConfidenceLevel.High,
        impact: 'Cookie phiên thiếu HttpOnly/Secure/SameSite dễ bị đánh cắp qua XSS, truyền qua HTTP hoặc lợi dụng CSRF.',
        sanitizedEvidence: `Thiếu thuộc tính: ${missingFlags.join(', ')} (tên cookie đã được che giá trị).`,
        reproductionSteps: 'Kiểm tra cờ thuộc tính trên header Set-Cookie (không lưu giá trị token).',
        remediation: 'Bổ sung đầy đủ HttpOnly; Secure; SameSite=Lax (hoặc Strict) cho các cookie phiên.',
        reference: 'CWE-614 / CWE-1004: Sensitive Cookie Flags',
      });
    } else {
      headerChecks.push({
        header: 'Set-Cookie Flags',
        present: true,
        valuePreview: 'Có Secure, HttpOnly, SameSite',
        status: 'pass',
        note: 'Đạt chuẩn cơ bản',
      });
    }
  }

  if (snapshot.securityTxtFound === false) {
    headerChecks.push({
      header: '/.well-known/security.txt',
      present: false,
      valuePreview: 'Chưa công bố',
      status: 'info',
      note: 'Thông tin tham khảo (không phải lỗ hổng)',
    });
  } else if (snapshot.securityTxtFound === true) {
    headerChecks.push({
      header: '/.well-known/security.txt',
      present: true,
      valuePreview: 'Đã công bố kênh liên hệ bảo mật',
      status: 'pass',
      note: 'Thực hành tốt (RFC 9116)',
    });
  }

  return { headerChecks, findings };
}
