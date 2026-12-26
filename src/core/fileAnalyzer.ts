import crypto from 'node:crypto';
import {
  ConfidenceLevel,
  FileScanRecord,
  FindingItem,
  FindingStatus,
  SeverityLevel,
} from './types.ts';

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'docx',
  'xlsx',
  'pptx',
  'docm',
  'xlsm',
  'txt',
  'md',
  'csv',
  'json',
]);

export interface FileAnalysisInput {
  fileName: string;
  bytes: Uint8Array;
  consentAcceptedAt: string;
  nowIso?: string;
}

function getExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

function detectMagicFormat(bytes: Uint8Array): { format: string; family: 'pdf' | 'zip' | 'pe' | 'elf' | 'html' | 'text' | 'unknown' } {
  if (bytes.length >= 5) {
    const head5 = Buffer.from(bytes.subarray(0, 5)).toString('ascii');
    if (head5 === '%PDF-') {
      return { format: 'PDF Document (%PDF-)', family: 'pdf' };
    }
  }
  if (bytes.length >= 4) {
    if (bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05)) {
      return { format: 'OOXML / ZIP Archive (PK)', family: 'zip' };
    }
    if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
      return { format: 'Linux ELF Executable', family: 'elf' };
    }
  }
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return { format: 'Windows PE Executable (MZ)', family: 'pe' };
  }

  const sampleText = Buffer.from(bytes.subarray(0, Math.min(bytes.length, 512))).toString('utf8').trimStart().toLowerCase();
  if (sampleText.startsWith('<!doctype html') || sampleText.startsWith('<html') || sampleText.startsWith('<script')) {
    return { format: 'HTML / Script Markup', family: 'html' };
  }

  // Check if content is printable UTF-8 text
  let nonPrintable = 0;
  const checkLen = Math.min(bytes.length, 2048);
  for (let i = 0; i < checkLen; i++) {
    const b = bytes[i];
    if (b === 0) {
      nonPrintable += 5;
    } else if (b < 0x09 || (b > 0x0d && b < 0x20)) {
      nonPrintable += 1;
    }
  }
  if (checkLen > 0 && nonPrintable / checkLen < 0.05) {
    return { format: 'Plain UTF-8 Text / Structured Data', family: 'text' };
  }

  return { format: 'Binary / Unknown', family: 'unknown' };
}

function isMismatch(ext: string, family: string): boolean {
  if (family === 'pe' || family === 'elf') return true;
  if (ext === 'pdf' && family !== 'pdf') return true;
  if (['docx', 'xlsx', 'pptx', 'docm', 'xlsm'].includes(ext) && family !== 'zip') return true;
  if (['txt', 'md', 'csv', 'json'].includes(ext) && family !== 'text') return true;
  return false;
}

export function maskSensitiveValue(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length <= 6) {
    return '***';
  }
  const atIdx = trimmed.indexOf('@');
  if (atIdx > 1) {
    const domain = trimmed.slice(atIdx);
    return `${trimmed[0]}***${domain}`;
  }
  return `${trimmed.slice(0, 3)}***${trimmed.slice(-3)}`;
}

function severityWeight(sev: SeverityLevel): number {
  switch (sev) {
    case SeverityLevel.Critical:
      return 38;
    case SeverityLevel.High:
      return 25;
    case SeverityLevel.Medium:
      return 14;
    case SeverityLevel.Low:
      return 6;
    case SeverityLevel.Informational:
      return 2;
  }
}

export function analyzeFileBuffer(input: FileAnalysisInput): FileScanRecord {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const ext = getExtension(input.fileName);
  const sha256 = crypto.createHash('sha256').update(input.bytes).digest('hex');
  const magic = detectMagicFormat(input.bytes);
  const extensionMismatch = isMismatch(ext, magic.family);
  const asciiText = Buffer.from(input.bytes).toString('latin1');
  const utf8Text = Buffer.from(input.bytes).toString('utf8');

  const findings: FindingItem[] = [];
  const metadataFlags: string[] = [];
  let isEncrypted = false;
  let seq = 1;

  const pushFinding = (partial: Omit<FindingItem, 'id' | 'asset' | 'status' | 'owner' | 'dueDate' | 'detectedAt'>) => {
    findings.push({
      ...partial,
      id: `FILE-${sha256.slice(0, 6).toUpperCase()}-${String(seq++).padStart(2, '0')}`,
      asset: input.fileName,
      status: FindingStatus.Confirmed,
      owner: 'Bộ phận tiếp nhận tệp',
      dueDate: nowIso,
      detectedAt: nowIso,
    });
  };

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    pushFinding({
      title: 'Định dạng phần mở rộng nằm ngoài danh sách cho phép mặc định',
      location: `Tên tệp (.${ext || 'không rõ'})`,
      severity: SeverityLevel.Medium,
      confidence: ConfidenceLevel.High,
      impact: 'Tệp không thuộc nhóm định dạng tài liệu chuẩn (PDF, Office, TXT, CSV, JSON, MD) có thể chứa nội dung khó kiểm soát.',
      sanitizedEvidence: `Phần mở rộng: .${ext || '(trống)'} · Định dạng thực tế: ${magic.format}`,
      reproductionSteps: 'Kiểm tra tên tệp và chữ ký nhị phân đầu tệp (magic bytes) không thực thi.',
      remediation: 'Từ chối xử lý tự động nếu không thuộc quy trình nghiệp vụ và yêu cầu người gửi xuất sang PDF/A hoặc CSV chuẩn.',
      reference: 'CWE-434: Unrestricted Upload of File with Dangerous Type',
    });
  }

  // 1. Magic byte mismatch / disguised executable
  if (magic.family === 'pe' || magic.family === 'elf') {
    pushFinding({
      title: 'Phát hiện tệp thực thi nhị phân giả mạo tài liệu',
      location: 'Header nhị phân (Offset 0x00)',
      severity: SeverityLevel.Critical,
      confidence: ConfidenceLevel.High,
      impact: 'Tệp mang phần mở rộng tài liệu nhưng chữ ký thực tế là chương trình thực thi, tiềm ẩn nguy cơ phát tán mã độc.',
      sanitizedEvidence: `Tên tệp: ${input.fileName} · Chữ ký thực tế: ${magic.format}`,
      reproductionSteps: 'Đối chiếu 4 byte đầu tiên của tệp với bảng chữ ký định dạng chuẩn trong chế độ chỉ đọc.',
      remediation: 'Cách ly và xóa tệp ngay lập tức; cảnh báo người dùng không mở tệp trên máy trạm.',
      reference: 'CWE-436: Interpretation Conflict',
    });
  } else if (extensionMismatch) {
    pushFinding({
      title: 'Phần mở rộng tệp không khớp với định dạng thực tế',
      location: 'Header định dạng tệp',
      severity: SeverityLevel.High,
      confidence: ConfidenceLevel.High,
      impact: 'Sai lệch giữa phần mở rộng và cấu trúc dữ liệu thường gặp khi tệp bị đổi tên thủ công hoặc ngụy trang nội dung.',
      sanitizedEvidence: `Khai báo: .${ext || 'trống'} · Phát hiện: ${magic.format}`,
      reproductionSteps: 'Đọc chữ ký đầu tệp bằng bộ phân tích tĩnh không thực thi.',
      remediation: 'Xác minh lại nguồn gốc tệp trước khi phân phối nội bộ.',
      reference: 'CWE-436: Interpretation Conflict',
    });
  }

  // 2. PDF Active content / Encryption checks
  if (magic.family === 'pdf' || ext === 'pdf') {
    if (/\/Encrypt\b/.test(asciiText)) {
      isEncrypted = true;
      pushFinding({
        title: 'Tệp PDF được mã hóa hoặc khóa mật khẩu',
        location: 'Cấu trúc từ điển PDF (/Encrypt)',
        severity: SeverityLevel.Low,
        confidence: ConfidenceLevel.High,
        impact: 'Tệp mã hóa làm hạn chế khả năng kiểm tra sâu nội dung bên trong ở chế độ tự động.',
        sanitizedEvidence: 'Phát hiện khóa từ điển /Encrypt trong cấu trúc PDF.',
        reproductionSteps: 'Tìm chỉ thị /Encrypt trong luồng đối tượng PDF.',
        remediation: 'Yêu cầu cung cấp bản không khóa mật khẩu trong môi trường làm việc an toàn nếu cần kiểm tra nội dung.',
        reference: 'ISO 32000 PDF Security Assessment',
      });
    }

    const pdfActiveHits = ['/JavaScript', '/JS', '/OpenAction', '/AA', '/Launch', '/EmbeddedFile'].filter((token) =>
      asciiText.includes(token)
    );
    if (pdfActiveHits.length > 0) {
      pushFinding({
        title: 'Tệp PDF chứa chỉ thị hành động chủ động hoặc JavaScript nhúng',
        location: 'PDF Catalog / Action Objects',
        severity: SeverityLevel.High,
        confidence: ConfidenceLevel.High,
        impact: 'JavaScript hoặc hành động tự chạy (/OpenAction, /Launch) trong PDF thường bị lợi dụng để gọi liên kết ngoài hoặc kích hoạt lỗ hổng trình đọc.',
        sanitizedEvidence: `Phát hiện từ khóa cấu trúc: ${pdfActiveHits.join(', ')}`,
        reproductionSteps: 'Quét chuỗi đối tượng PDF ở chế độ cô lập, không mở bằng trình đọc PDF.',
        remediation: 'Làm sạch (sanitize) bằng cách chuyển đổi sang PDF/A phẳng (flattened) trước khi lưu trữ hoặc gửi khách hàng.',
        reference: 'CWE-94: Improper Control of Generation of Code',
      });
    }
  }

  // 3. Office Macro / VBA detection
  if (['docx', 'xlsx', 'pptx', 'docm', 'xlsm'].includes(ext) || magic.family === 'zip') {
    const macroIndicators = ['vbaProject.bin', 'macroEnabled', 'xl/vbaProject', 'word/vbaProject'].filter((tok) =>
      asciiText.includes(tok)
    );
    if (macroIndicators.length > 0 || ext.endsWith('m')) {
      pushFinding({
        title: 'Phát hiện dấu hiệu Macro / VBA trong tài liệu Office',
        location: 'Cấu trúc OOXML Archive',
        severity: SeverityLevel.High,
        confidence: ConfidenceLevel.High,
        impact: 'Macro VBA có thể tự động thực thi lệnh hệ thống nếu người dùng nhấn "Enable Content" trên máy tính cá nhân.',
        sanitizedEvidence: `Chỉ báo tìm thấy: ${macroIndicators.length > 0 ? macroIndicators.join(', ') : `Phần mở rộng .${ext}`}`,
        reproductionSteps: 'Kiểm tra danh mục thành phần trong gói ZIP OOXML mà không giải nén thực thi.',
        remediation: 'Chuyển tài liệu sang định dạng không hỗ trợ macro (.docx/.xlsx) hoặc PDF trước khi chia sẻ.',
        reference: 'MITRE ATT&CK T1566.001 / Office Macro Risk',
      });
    }
  }

  // 4. Secret / API Key / Private Key scanning (strictly masked)
  const secretPatterns: Array<{ label: string; regex: RegExp; severity: SeverityLevel }> = [
    { label: 'Private Key Block (PEM)', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, severity: SeverityLevel.Critical },
    { label: 'API Key / Access Token', regex: /\b(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|xoxb-[0-9A-Za-z-]{16,})\b/, severity: SeverityLevel.Critical },
    { label: 'Authorization Bearer Token', regex: /Bearer\s+[A-Za-z0-9\-._~+/]{18,}=*/i, severity: SeverityLevel.High },
    { label: 'Mật khẩu / Chuỗi kết nối gán cứng', regex: /(password|passwd|db_pass|secret_key)\s*[:=]\s*["']?[^\s"']{6,}/i, severity: SeverityLevel.High },
  ];

  for (const rule of secretPatterns) {
    const match = utf8Text.match(rule.regex);
    if (match) {
      pushFinding({
        title: `Rò rỉ bí mật kỹ thuật: ${rule.label}`,
        location: 'Nội dung văn bản trong tệp',
        severity: rule.severity,
        confidence: ConfidenceLevel.High,
        impact: 'Khóa bí mật hoặc thông tin xác thực nằm trong tài liệu chia sẻ có thể bị trích xuất để truy cập trái phép vào hệ thống.',
        sanitizedEvidence: `Mẫu đã che: ${maskSensitiveValue(match[0])}`,
        reproductionSteps: 'Đối chiếu biểu thức chính quy trên văn bản đã giải mã, che giá trị trước khi ghi nhận.',
        remediation: 'Thu hồi (revoke) và xoay vòng (rotate) khóa/mật khẩu bị lộ ngay lập tức; xóa bản tệp chứa secret.',
        reference: 'CWE-798: Use of Hard-coded Credentials',
      });
    }
  }

  // 5. Vietnamese PII detection (CCCD 12 số, SĐT VN, Email)
  const vnPhoneMatches = utf8Text.match(/\b0(3|5|7|8|9)[0-9]{8}\b/g) ?? [];
  const emailMatches = utf8Text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  const cccdMatches = utf8Text.match(/\b0[0-9]{11}\b/g) ?? [];

  if (cccdMatches.length > 0 || vnPhoneMatches.length > 0 || emailMatches.length > 0) {
    const samples: string[] = [];
    if (cccdMatches[0]) samples.push(`CCCD/Định danh (${cccdMatches.length}): ${maskSensitiveValue(cccdMatches[0])}`);
    if (vnPhoneMatches[0]) samples.push(`SĐT VN (${vnPhoneMatches.length}): ${maskSensitiveValue(vnPhoneMatches[0])}`);
    if (emailMatches[0]) samples.push(`Email (${emailMatches.length}): ${maskSensitiveValue(emailMatches[0])}`);

    pushFinding({
      title: 'Phát hiện dữ liệu cá nhân (PII) trong tệp',
      location: 'Nội dung tài liệu',
      severity: cccdMatches.length > 0 ? SeverityLevel.High : SeverityLevel.Medium,
      confidence: ConfidenceLevel.Medium,
      impact: 'Tài liệu chứa thông tin cá nhân cần tuân thủ quy định bảo vệ dữ liệu cá nhân khi lưu trữ và truyền tải.',
      sanitizedEvidence: samples.join(' · '),
      reproductionSteps: 'Nhận diện mẫu số định danh 12 chữ số, số điện thoại Việt Nam và địa chỉ email, ẩn phần giữa.',
      remediation: 'Ẩn danh hóa dữ liệu không cần thiết trước khi chia sẻ hoặc giới hạn quyền truy cập theo nhu cầu tối thiểu.',
      reference: 'CWE-359: Exposure of Private Personal Information',
    });
  }

  // 6. Embedded URLs extraction (no fetching!)
  const urlMatches = Array.from(new Set(utf8Text.match(/https?:\/\/[^\s"'<>)\]]+/gi) ?? []));
  if (urlMatches.length > 0) {
    const suspiciousUrls = urlMatches.filter((u) => /^https?:\/\/(\d{1,3}\.){3}\d{1,3}/.test(u) || /\.(exe|bat|ps1|vbs|scr)(\?|$)/i.test(u));
    if (suspiciousUrls.length > 0) {
      pushFinding({
        title: 'Phát hiện liên kết URL trỏ IP trực tiếp hoặc tệp thực thi',
        location: 'Chuỗi liên kết nhúng',
        severity: SeverityLevel.High,
        confidence: ConfidenceLevel.Medium,
        impact: 'Liên kết trỏ trực tiếp tới địa chỉ IP hoặc tệp kịch bản có rủi ro cao dẫn tới máy chủ độc hại.',
        sanitizedEvidence: `Số URL bất thường: ${suspiciousUrls.length} · Ví dụ: ${suspiciousUrls[0].slice(0, 48)}...`,
        reproductionSteps: 'Trích xuất chuỗi URL từ nội dung tệp; tuyệt đối không truy cập tự động.',
        remediation: 'Kiểm tra uy tín tên miền/IP trong môi trường tách biệt trước khi cho phép người dùng truy cập.',
        reference: 'URL Extraction (Static Only)',
      });
    } else {
      pushFinding({
        title: `Trích xuất ${urlMatches.length} liên kết ngoài được nhúng trong tệp`,
        location: 'Nội dung / Siêu liên kết',
        severity: SeverityLevel.Informational,
        confidence: ConfidenceLevel.High,
        impact: 'Liên kết ngoài có thể dẫn tới trang lừa đảo nếu không kiểm soát nguồn phát hành.',
        sanitizedEvidence: `Tổng số URL duy nhất: ${urlMatches.length} (Ví dụ: ${urlMatches[0].slice(0, 52)})`,
        reproductionSteps: 'Liệt kê chuỗi http(s):// ở chế độ chỉ đọc.',
        remediation: 'Đối chiếu danh sách tên miền với danh mục đối tác tin cậy.',
        reference: 'Static Link Inventory',
      });
    }
  }

  // 7. Metadata / Internal path leaks
  const pathLeakMatch = utf8Text.match(/([A-Z]:\\Users\\[^\\\s"']+|\/Users\/[^/\s"']+|\/home\/[^/\s"']+)/);
  if (pathLeakMatch) {
    metadataFlags.push(`Đường dẫn nội bộ: ${maskSensitiveValue(pathLeakMatch[0])}`);
  }
  const authorMatch = utf8Text.match(/\/Author\s*\(([^)]{1,60})\)/) || utf8Text.match(/<dc:creator>([^<]{1,60})<\/dc:creator>/);
  if (authorMatch) {
    metadataFlags.push(`Tên tác giả trong metadata: ${authorMatch[1]}`);
  }
  if (metadataFlags.length > 0) {
    pushFinding({
      title: 'Metadata tệp làm lộ thông tin người tạo hoặc đường dẫn nội bộ',
      location: 'File Metadata / Properties',
      severity: SeverityLevel.Low,
      confidence: ConfidenceLevel.High,
      impact: 'Tên tài khoản máy trạm hoặc cấu trúc thư mục nội bộ có thể hỗ trợ kẻ tấn công thu thập thông tin cho các chiến dịch lừa đảo.',
      sanitizedEvidence: metadataFlags.join(' · '),
      reproductionSteps: 'Đọc trường tác giả và chuỗi đường dẫn nội bộ trong phần metadata.',
      remediation: 'Chạy bước xóa metadata (Document Inspector / ExifTool) trước khi gửi tài liệu ra bên ngoài.',
      reference: 'CWE-200: Exposure of Sensitive Information',
    });
  }

  // Calculate transparent risk indicator (0-100 cap)
  const rawScore = findings.reduce((sum, item) => sum + severityWeight(item.severity), 0);
  const riskIndicator = Math.min(100, rawScore);

  const severityOrder = [
    SeverityLevel.Critical,
    SeverityLevel.High,
    SeverityLevel.Medium,
    SeverityLevel.Low,
    SeverityLevel.Informational,
  ];
  const maxSeverity =
    severityOrder.find((lvl) => findings.some((f) => f.severity === lvl)) ?? SeverityLevel.Informational;

  return {
    id: `scan-${sha256.slice(0, 10)}`,
    fileName: input.fileName,
    claimedExtension: ext || 'không rõ',
    detectedFormat: magic.format,
    extensionMismatch,
    sizeBytes: input.bytes.byteLength,
    sha256,
    isEncrypted,
    riskIndicator,
    maxSeverity,
    findings,
    extractedUrlsCount: urlMatches.length,
    metadataFlags,
    consentAcceptedAt: input.consentAcceptedAt,
    scannedAt: nowIso,
    filePurged: false,
  };
}
