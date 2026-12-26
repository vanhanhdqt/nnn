import { formatVnd, formatViDate, formatViDateTime } from './pricingEngine.ts';
import { AssessmentProject, FileScanRecord, SeverityLevel } from './types.ts';

const SEVERITY_VI: Record<SeverityLevel, string> = {
  [SeverityLevel.Critical]: 'Nghiêm trọng (Critical)',
  [SeverityLevel.High]: 'Cao (High)',
  [SeverityLevel.Medium]: 'Trung bình (Medium)',
  [SeverityLevel.Low]: 'Thấp (Low)',
  [SeverityLevel.Informational]: 'Thông tin (Informational)',
};

export function buildProjectReportMarkdown(project: AssessmentProject): string {
  const counts = {
    [SeverityLevel.Critical]: 0,
    [SeverityLevel.High]: 0,
    [SeverityLevel.Medium]: 0,
    [SeverityLevel.Low]: 0,
    [SeverityLevel.Informational]: 0,
  };
  for (const f of project.findings) {
    counts[f.severity] += 1;
  }

  const lines: string[] = [
    `# BÁO CÁO ĐÁNH GIÁ BẢO MẬT — ${project.projectName}`,
    '',
    `- **Khách hàng:** ${project.authorization.clientName}`,
    `- **Người phê duyệt phạm vi:** ${project.authorization.approverName} (${project.authorization.approverContact})`,
    `- **Trạng thái dự án:** ${project.status}`,
    `- **Giá trị hợp đồng:** ${formatVnd(project.contractValueVnd)}`,
    `- **Ngày xuất báo cáo:** ${formatViDateTime(new Date())}`,
    `- **Phạm vi được phép:** ${project.authorization.allowedAssets.join(', ')}`,
    `- **Tài sản loại trừ:** ${project.authorization.excludedAssets.join(', ') || 'Không có'}`,
    `- **Môi trường:** ${project.authorization.environment} (Giới hạn tốc độ: ${project.authorization.rateLimitRps} req/s)`,
    '',
    '> **Lưu ý minh bạch:** Báo cáo phản ánh kết quả kiểm tra tại thời điểm thực hiện trong phạm vi được ủy quyền. Không có hệ thống nào được tuyên bố "an toàn tuyệt đối". Mọi phát hiện quan trọng đều kèm bằng chứng đã làm sạch và hướng dẫn tái kiểm tra (Retest).',
    '',
    '## 1. Tóm tắt số lượng phát hiện',
    '',
    `| Mức độ | Số lượng | SLA khuyến nghị |`,
    `| --- | ---: | --- |`,
    `| Nghiêm trọng (Critical) | ${counts[SeverityLevel.Critical]} | Thông báo ngay theo hợp đồng |`,
    `| Cao (High) | ${counts[SeverityLevel.High]} | 1 ngày làm việc |`,
    `| Trung bình (Medium) | ${counts[SeverityLevel.Medium]} | 3 ngày làm việc |`,
    `| Thấp (Low) | ${counts[SeverityLevel.Low]} | 5 ngày làm việc |`,
    `| Thông tin (Informational) | ${counts[SeverityLevel.Informational]} | Theo kế hoạch cải thiện |`,
    '',
    '## 2. Chi tiết phát hiện & Khuyến nghị khắc phục',
    '',
  ];

  if (project.findings.length === 0) {
    lines.push('Chưa ghi nhận phát hiện nào trong dự án này.');
  } else {
    for (const f of project.findings) {
      lines.push(`### [${f.id}] ${f.title}`);
      lines.push(`- **Tài sản / Vị trí:** ${f.asset} (${f.location})`);
      lines.push(`- **Mức độ:** ${SEVERITY_VI[f.severity]} · **Độ tin cậy:** ${f.confidence} · **Trạng thái:** ${f.status}`);
      lines.push(`- **Tác động:** ${f.impact}`);
      lines.push(`- **Bằng chứng đã làm sạch:** \`${f.sanitizedEvidence}\``);
      lines.push(`- **Cách tái kiểm tra an toàn:** ${f.reproductionSteps}`);
      lines.push(`- **Khuyến nghị khắc phục:** ${f.remediation}`);
      lines.push(`- **Tham chiếu:** ${f.reference} · **Hạn xử lý:** ${formatViDate(f.dueDate)}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}

export function buildFileScanReportMarkdown(scan: FileScanRecord): string {
  const lines: string[] = [
    `# BÁO CÁO PHÂN TÍCH AN TOÀN TỆP — ${scan.fileName}`,
    '',
    `- **Mã phiên quét:** ${scan.id}`,
    `- **SHA-256:** \`${scan.sha256}\``,
    `- **Định dạng khai báo:** .${scan.claimedExtension} · **Định dạng thực tế:** ${scan.detectedFormat}`,
    `- **Dung lượng:** ${scan.sizeBytes} bytes`,
    `- **Chỉ báo rủi ro (Indicator):** ${scan.riskIndicator}/100 (Mức cao nhất: ${SEVERITY_VI[scan.maxSeverity]})`,
    `- **Thời gian quét:** ${formatViDateTime(scan.scannedAt)}`,
    `- **Trạng thái tệp gốc:** ${scan.filePurged ? `Đã xóa theo yêu cầu lúc ${formatViDateTime(scan.purgedAt ?? scan.scannedAt)}` : 'Đang lưu tạm có kiểm soát'}`,
    '',
    '> **Nguyên tắc an toàn:** Tệp được kiểm tra hoàn toàn ở chế độ tĩnh không thực thi, không mở macro/script và không truy cập các liên kết trích xuất.',
    '',
    '## Chi tiết phát hiện',
    '',
  ];

  if (scan.findings.length === 0) {
    lines.push('Không phát hiện dấu hiệu rủi ro rõ ràng trong các quy tắc kiểm tra tĩnh hiện tại.');
  } else {
    for (const f of scan.findings) {
      lines.push(`### [${f.id}] ${f.title}`);
      lines.push(`- **Vị trí:** ${f.location} · **Mức độ:** ${SEVERITY_VI[f.severity]} · **Độ tin cậy:** ${f.confidence}`);
      lines.push(`- **Bằng chứng đã làm sạch:** \`${f.sanitizedEvidence}\``);
      lines.push(`- **Khuyến nghị:** ${f.remediation}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}
