import { CheckCircle2, Globe, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { formatViDateTime } from '../core/pricingEngine.ts';
import { WebsiteAssetRecord } from '../core/types.ts';
import { SeverityLabel } from './SeverityLabel.tsx';

interface WebsiteCheckerViewProps {
  websites: WebsiteAssetRecord[];
  onWebsiteUpserted: (website: WebsiteAssetRecord) => void;
}

export function WebsiteCheckerView({
  websites,
  onWebsiteUpserted,
}: WebsiteCheckerViewProps) {
  const [domainInput, setDomainInput] = useState('');
  const [selectedId, setSelectedId] = useState<string>(websites[0]?.id ?? '');
  const [ownerConfirmed, setOwnerConfirmed] = useState<boolean>(true);
  const [registering, setRegistering] = useState(false);
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeWebsite = websites.find((w) => w.id === selectedId) ?? websites[0] ?? null;

  const handleRegisterDomain = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!domainInput.trim()) {
      setErrorMsg('Vui lòng nhập tên miền hợp lệ (ví dụ: example.com hoặc portal.congty.vn).');
      return;
    }

    setRegistering(true);
    try {
      const resp = await fetch('/api/websites/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: domainInput.trim(),
          verificationMethod: 'DNS_TXT',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error ?? 'Không thể đăng ký tên miền.');
        return;
      }
      onWebsiteUpserted(data.website);
      setSelectedId(data.website.id);
      setDomainInput('');
    } catch {
      setErrorMsg('Lỗi kết nối khi đăng ký tên miền.');
    } finally {
      setRegistering(false);
    }
  };

  const handleRunPassiveScan = async (website: WebsiteAssetRecord) => {
    setErrorMsg(null);
    if (!ownerConfirmed) {
      setErrorMsg('Bạn phải xác nhận quyền sở hữu hoặc văn bản ủy quyền trước khi quét.');
      return;
    }
    setScanningId(website.id);
    try {
      const resp = await fetch(`/api/websites/${website.id}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerConfirmed: true }),
      });
      const data = await resp.json();
      if (data.website) {
        onWebsiteUpserted(data.website);
      }
      if (!resp.ok) {
        setErrorMsg(data.error ?? 'Kiểm tra thụ động gặp sự cố kết nối.');
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ khi kiểm tra website.');
    } finally {
      setScanningId(null);
    }
  };

  return (
    <div className="space-y-8 py-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Website Security Posture Checker — Kiểm tra Cấu hình Thụ động
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
          Kiểm tra HTTPS, chuyển hướng HTTP sang HTTPS, HTTP security headers, cờ bảo mật cookie và rò rỉ phiên bản máy chủ. Chỉ thực hiện kiểm tra thụ động giới hạn tốc độ trên tên miền đã xác nhận quyền.
        </p>
      </div>

      {/* Add domain form */}
      <form
        onSubmit={handleRegisterDomain}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label htmlFor="domain-register-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Thêm tên miền cần kiểm tra cấu hình công khai
            </label>
            <input
              id="domain-register-input"
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Ví dụ: example.com hoặc portal.doanhnghiep.vn"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={registering}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {registering ? 'Đang tạo mã xác minh...' : 'Tạo mã xác minh tên miền'}
          </button>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={ownerConfirmed}
            onChange={(e) => setOwnerConfirmed(e.target.checked)}
            className="mt-0.5 accent-blue-700"
          />
          <span>
            <strong className="text-slate-900">Cam kết Authorized-by-Design:</strong> Tôi xác nhận sở hữu tên miền hoặc có ủy quyền hợp lệ. Không chạy brute-force, không khai thác lỗ hổng và không quét tải cao.
          </span>
        </label>

        {errorMsg && (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-800">
            {errorMsg}
          </div>
        )}
      </form>

      {/* Main Split: Domains list & Posture results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Tên miền theo dõi</h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">{websites.length} mục</span>
          </div>

          <ul className="divide-y divide-slate-100">
            {websites.map((site) => {
              const isSelected = activeWebsite?.id === site.id;
              return (
                <li key={site.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(site.id)}
                    className={`w-full text-left px-5 py-3.5 transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold font-mono text-slate-900 truncate">
                        {site.domain}
                      </span>
                      <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                        {site.scanStatus === 'completed'
                          ? `${site.findings.length} lưu ý`
                          : site.scanStatus === 'error'
                            ? 'Lỗi kết nối'
                            : 'Chờ quét'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {site.verified ? 'Đã xác nhận quyền' : 'Chưa xác minh'}
                      {site.lastScannedAt ? ` · ${formatViDateTime(site.lastScannedAt)}` : ''}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {!activeWebsite ? (
            <div className="py-12 text-center space-y-2">
              <Globe className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm text-slate-600">Hãy thêm tên miền để tạo bản ghi DNS TXT và kiểm tra cấu hình.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-bold font-mono text-slate-900">{activeWebsite.domain}</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    DNS TXT Token: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{activeWebsite.verificationToken}</code>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={scanningId === activeWebsite.id}
                  onClick={() => handleRunPassiveScan(activeWebsite)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 rounded-lg whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${scanningId === activeWebsite.id ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {scanningId === activeWebsite.id ? 'Đang kiểm tra thụ động...' : 'Xác minh & Quét thụ động'}
                  </span>
                </button>
              </div>

              {activeWebsite.scanStatus === 'error' && activeWebsite.errorMessage && (
                <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-800">
                  {activeWebsite.errorMessage}
                </div>
              )}

              {activeWebsite.scanStatus === 'pending_verification' && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 space-y-1">
                  <p className="font-semibold text-slate-900">Bước tiếp theo để kiểm tra:</p>
                  <p className="text-xs text-slate-600">
                    Thêm bản ghi TXT chứa mã <code className="font-mono">{activeWebsite.verificationToken}</code> vào DNS tên miền hoặc tích xác nhận quyền sở hữu ở trên, sau đó nhấn <strong>Xác minh &amp; Quét thụ động</strong>.
                  </p>
                </div>
              )}

              {activeWebsite.headerChecks.length > 0 && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-lg bg-slate-50">
                    <div className="p-4">
                      <p className="text-xs text-slate-500">Kết nối HTTPS</p>
                      <p className="text-base font-bold text-slate-900 mt-1">
                        {activeWebsite.httpsSupported ? 'Hỗ trợ TLS/HTTPS' : 'Chưa hỗ trợ'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {activeWebsite.redirectsToHttps ? 'Có chuyển hướng HTTP -> HTTPS' : 'Chưa tự chuyển hướng HTTP'}
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500">Mã phản hồi HTTP</p>
                      <p className="text-base font-bold font-mono tabular-nums text-slate-900 mt-1">
                        {activeWebsite.statusCode ?? '—'}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                        Thời gian phản hồi: {activeWebsite.responseTimeMs ?? 0} ms
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500">Khuyến nghị phát hiện</p>
                      <p className="text-base font-bold font-mono tabular-nums text-slate-900 mt-1">
                        {activeWebsite.findings.length} mục
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Kiểm tra thụ động 1 request/phiên
                      </p>
                    </div>
                  </div>

                  {/* Header Checklist Table */}
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                          <th className="py-2.5 px-4">Security Header / Cấu hình</th>
                          <th className="py-2.5 px-4">Giá trị quan sát</th>
                          <th className="py-2.5 px-4">Đánh giá</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeWebsite.headerChecks.map((row) => (
                          <tr key={row.header} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4 font-medium text-slate-900">{row.header}</td>
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-600 max-w-xs truncate">
                              {row.valuePreview}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                  row.status === 'pass'
                                    ? 'text-emerald-700'
                                    : row.status === 'fail'
                                      ? 'text-red-700'
                                      : row.status === 'warn'
                                        ? 'text-amber-700'
                                        : 'text-slate-600'
                                }`}
                              >
                                {row.status === 'pass' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : row.status === 'fail' ? (
                                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>{row.note}</span>
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Detailed Findings */}
                  {activeWebsite.findings.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">Chi tiết khuyến nghị khắc phục</h3>
                      {activeWebsite.findings.map((f) => (
                        <div key={f.id} className="p-4 rounded-lg border border-slate-200 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">{f.title}</span>
                            <SeverityLabel severity={f.severity} />
                          </div>
                          <p className="text-xs text-slate-600">{f.impact}</p>
                          <p className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded px-3 py-2 font-mono">
                            Khắc phục: {f.remediation}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
