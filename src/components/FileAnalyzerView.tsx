import { Download, FileSearch, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { ChangeEvent, useState } from 'react';
import { formatViDateTime } from '../core/pricingEngine.ts';
import { buildFileScanReportMarkdown } from '../core/reportBuilder.ts';
import { SAMPLE_FILE_TEMPLATES } from '../core/sampleTemplates.ts';
import { FileScanRecord } from '../core/types.ts';
import { SeverityLabel } from './SeverityLabel.tsx';

interface FileAnalyzerViewProps {
  scans: FileScanRecord[];
  onScanCreated: (scan: FileScanRecord) => void;
  onScanUpdated: (scan: FileScanRecord) => void;
}

function downloadMarkdown(fileName: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function FileAnalyzerView({
  scans,
  onScanCreated,
  onScanUpdated,
}: FileAnalyzerViewProps) {
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [selectedScanId, setSelectedScanId] = useState<string>(scans[0]?.id ?? '');
  const [analyzing, setAnalyzing] = useState(false);
  const [purgingId, setPurgingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeScan = scans.find((s) => s.id === selectedScanId) ?? scans[0] ?? null;

  const runAnalysis = async (fileName: string, contentBase64: string) => {
    setErrorMsg(null);
    if (!consentAccepted) {
      setErrorMsg('Vui lòng tích đồng ý chính sách xử lý tệp không thực thi trước khi quét.');
      return;
    }

    setAnalyzing(true);
    try {
      const resp = await fetch('/api/files/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          contentBase64,
          consentAcceptedAt: new Date().toISOString(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error ?? 'Phân tích tệp thất bại.');
        return;
      }
      onScanCreated(data.scan);
      setSelectedScanId(data.scan.id);
    } catch {
      setErrorMsg('Không thể kết nối máy chủ phân tích tệp.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Tệp vượt quá giới hạn 10 MB của phiên bản MVP.');
      return;
    }
    const buf = await file.arrayBuffer();
    const b64 = arrayBufferToBase64(buf);
    await runAnalysis(file.name, b64);
  };

  const handlePurge = async (scanId: string) => {
    setPurgingId(scanId);
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/files/${scanId}/purge`, { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error ?? 'Không thể xóa bản lưu tạm.');
        return;
      }
      onScanUpdated(data.scan);
    } catch {
      setErrorMsg('Lỗi kết nối khi yêu cầu xóa tệp.');
    } finally {
      setPurgingId(null);
    }
  };

  return (
    <div className="space-y-8 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            File Security Analyzer — Phân tích An toàn Tệp
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
            Kiểm tra chữ ký nhị phân (magic bytes), mã băm SHA-256, dấu hiệu macro/JavaScript nhúng, metadata và rò rỉ dữ liệu nhạy cảm ở chế độ tĩnh hoàn toàn không thực thi.
          </p>
        </div>
      </div>

      {/* Consent Gate & Upload Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
          <input
            id="file-consent-checkbox"
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => {
              setConsentAccepted(e.target.checked);
              if (e.target.checked) setErrorMsg(null);
            }}
            className="mt-1 accent-blue-700"
          />
          <label htmlFor="file-consent-checkbox" className="text-sm text-slate-700 cursor-pointer">
            <strong className="text-slate-900 block">
              Xác nhận quyền kiểm tra &amp; Chính sách xử lý dữ liệu an toàn
            </strong>
            Tôi xác nhận có quyền hợp pháp để phân tích tệp này. Hệ thống chỉ kiểm tra tĩnh không thực thi macro/script, không gửi nội dung tệp sang dịch vụ AI bên ngoài và hỗ trợ xóa ngay sau khi xem báo cáo.
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Upload Box */}
          <div className="lg:col-span-5 space-y-3">
            <label
              htmlFor="file-upload-input"
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                consentAccepted
                  ? 'border-slate-300 hover:border-blue-700 bg-white cursor-pointer'
                  : 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-75'
              }`}
            >
              <Upload className="w-7 h-7 text-blue-700 mb-2" aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-900">
                {analyzing ? 'Đang phân tích tĩnh...' : 'Chọn tệp từ máy để kiểm tra an toàn'}
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Hỗ trợ PDF, DOCX, XLSX, PPTX, DOCM, XLSM, TXT, CSV, JSON, MD (tối đa 10 MB)
              </span>
              <input
                id="file-upload-input"
                type="file"
                disabled={analyzing}
                accept=".pdf,.docx,.xlsx,.pptx,.docm,.xlsm,.txt,.md,.csv,.json"
                onChange={handleFileInput}
                className="sr-only"
              />
            </label>
          </div>

          {/* Sample Payloads for Instant Client Demo */}
          <div className="lg:col-span-7 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">
              Hoặc chạy thử nhanh với mẫu tài liệu minh họa (dùng khi demo bán hàng cho khách):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SAMPLE_FILE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  disabled={analyzing}
                  onClick={() => runAnalysis(tpl.fileName, tpl.contentBase64)}
                  className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-blue-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
                >
                  <p className="text-xs font-semibold text-slate-900">{tpl.label}</p>
                  <p className="text-xs text-slate-500 mt-1">{tpl.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            {errorMsg}
          </div>
        )}
      </div>

      {/* History + Active Scan Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Scan History List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Lịch sử phân tích tệp</h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">{scans.length} phiên</span>
          </div>

          {scans.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Chưa có tệp nào được kiểm tra. Tích xác nhận bên trên và chọn tệp để bắt đầu.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {scans.map((scan) => {
                const isSelected = activeScan?.id === scan.id;
                return (
                  <li key={scan.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedScanId(scan.id)}
                      className={`w-full text-left px-5 py-3.5 transition-colors ${
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {scan.fileName}
                        </span>
                        <SeverityLabel severity={scan.maxSeverity} />
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">Chỉ báo {scan.riskIndicator}/100</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatViDateTime(scan.scannedAt)}</span>
                        {scan.filePurged && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 font-medium">Đã xóa tệp</span>
                          </>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Active Scan Detail */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {!activeScan ? (
            <div className="py-12 text-center space-y-2">
              <FileSearch className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700">Chọn một phiên kiểm tra để xem chi tiết</p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-900">{activeScan.fileName}</h2>
                    <SeverityLabel severity={activeScan.maxSeverity} />
                  </div>
                  <p className="text-xs text-slate-500 font-mono break-all">
                    SHA-256: {activeScan.sha256}
                  </p>
                  <p className="text-xs text-slate-600">
                    Định dạng khai báo: .{activeScan.claimedExtension} · Định dạng thực tế:{' '}
                    <span className={activeScan.extensionMismatch ? 'font-semibold text-red-700' : ''}>
                      {activeScan.detectedFormat}
                    </span>{' '}
                    · Dung lượng: <span className="font-mono tabular-nums">{activeScan.sizeBytes}</span> bytes
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      downloadMarkdown(
                        `bao-cao-tep-${activeScan.id}.md`,
                        buildFileScanReportMarkdown(activeScan)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tải báo cáo (.md)</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeScan.filePurged || purgingId === activeScan.id}
                    onClick={() => handlePurge(activeScan.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-50 rounded-lg whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeScan.filePurged ? 'Đã xóa tệp gốc' : 'Xóa tệp ngay'}</span>
                  </button>
                </div>
              </div>

              {/* Risk Indicator Explanation (Never a safety certificate!) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-lg bg-slate-50">
                <div className="p-4">
                  <p className="text-xs text-slate-500">Chỉ báo rủi ro tĩnh</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {activeScan.riskIndicator}/100
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Tổng trọng số dấu hiệu phát hiện, không phải chứng nhận an toàn.
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-500">Số phát hiện</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {activeScan.findings.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {activeScan.extractedUrlsCount} liên kết được trích xuất (chưa truy cập)
                  </p>
                </div>
                <div className="p-4">
                  <p className="text-xs text-slate-500">Trạng thái lưu trữ</p>
                  <p className="text-sm font-bold text-slate-900 mt-1">
                    {activeScan.filePurged ? 'Đã xóa bản lưu tạm' : 'Lưu tạm có kiểm soát'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {activeScan.filePurged && activeScan.purgedAt
                      ? `Xóa lúc ${formatViDateTime(activeScan.purgedAt)}`
                      : `Quét lúc ${formatViDateTime(activeScan.scannedAt)}`}
                  </p>
                </div>
              </div>

              {/* Findings List */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Chi tiết phát hiện &amp; Bằng chứng đã làm sạch</h3>
                {activeScan.findings.length === 0 ? (
                  <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                    Không ghi nhận dấu hiệu bất thường nào theo bộ quy tắc tĩnh hiện tại.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeScan.findings.map((finding) => (
                      <div
                        key={finding.id}
                        className="p-4 rounded-lg border border-slate-200 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono text-slate-500">{finding.id}</span>
                            <h4 className="text-sm font-semibold text-slate-900">{finding.title}</h4>
                          </div>
                          <SeverityLabel severity={finding.severity} />
                        </div>
                        <p className="text-xs text-slate-600">{finding.impact}</p>
                        <div className="text-xs bg-slate-50 border border-slate-200 rounded px-3 py-2 font-mono text-slate-800 break-words">
                          Bằng chứng (đã che): {finding.sanitizedEvidence}
                        </div>
                        <p className="text-xs text-slate-700">
                          <strong className="text-slate-900">Khuyến nghị:</strong> {finding.remediation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2.5 text-xs text-slate-500 pt-2 border-t border-slate-100">
                <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Giới hạn kiểm tra: Phân tích tĩnh không thực thi giúp nhận diện giả mạo định dạng, chỉ thị macro/JS và lộ secret văn bản rõ, nhưng không thay thế phân tích hành vi trong sandbox chuyên sâu đối với mã độc mã hóa phức tạp.
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
