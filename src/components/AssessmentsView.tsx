import { CheckCircle2, ClipboardCheck, Download, FileText, RefreshCw, Shield, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatVnd, formatViDate, formatViDateTime } from '../core/pricingEngine.ts';
import { buildProjectReportMarkdown } from '../core/reportBuilder.ts';
import { AssessmentProject, AuditEvent, FindingStatus } from '../core/types.ts';
import { FINDING_STATUS_LABELS, SeverityLabel, StatusText } from './SeverityLabel.tsx';

interface AssessmentsViewProps {
  projects: AssessmentProject[];
  auditLogs: AuditEvent[];
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
  onProjectUpdated: (project: AssessmentProject) => void;
  onProjectDeleted: (id: string) => void;
}

function downloadReport(fileName: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function AssessmentsView({
  projects,
  auditLogs,
  selectedProjectId,
  onSelectProject,
  onProjectUpdated,
  onProjectDeleted,
}: AssessmentsViewProps) {
  const [subTab, setSubTab] = useState<'findings' | 'roe' | 'audit'>('findings');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FindingStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;

  const filteredFindings = useMemo(() => {
    if (!activeProject) return [];
    return activeProject.findings.filter((f) => {
      const matchStatus = statusFilter === 'ALL' || f.status === statusFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        f.title.toLowerCase().includes(q) ||
        f.asset.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [activeProject, statusFilter, searchTerm]);

  const handleSignRoe = async (projectId: string) => {
    setBusyAction('roe');
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/assessments/${projectId}/roe`, { method: 'PATCH' });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error ?? 'Không thể xác nhận RoE.');
        return;
      }
      onProjectUpdated(data.project);
    } catch {
      setErrorMsg('Lỗi kết nối khi ký biên bản RoE.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateFindingStatus = async (
    projectId: string,
    findingId: string,
    status: FindingStatus
  ) => {
    setBusyAction(findingId);
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/assessments/${projectId}/findings/${findingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error ?? 'Không thể cập nhật trạng thái phát hiện.');
        return;
      }
      onProjectUpdated(data.project);
    } catch {
      setErrorMsg('Lỗi kết nối khi cập nhật trạng thái.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestRetest = async (projectId: string) => {
    setBusyAction('retest');
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/assessments/${projectId}/retest`, { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error ?? 'Không thể gửi yêu cầu Retest.');
        return;
      }
      onProjectUpdated(data.project);
    } catch {
      setErrorMsg('Lỗi kết nối khi gửi yêu cầu Retest.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    setBusyAction('delete');
    setErrorMsg(null);
    try {
      const resp = await fetch(`/api/assessments/${projectId}`, { method: 'DELETE' });
      if (!resp.ok) {
        const data = await resp.json();
        setErrorMsg(data.error ?? 'Không thể xóa hồ sơ.');
        return;
      }
      onProjectDeleted(projectId);
    } catch {
      setErrorMsg('Lỗi kết nối khi xóa hồ sơ.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-8 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Security Assessment Workspace — Quản lý Dự án, Bằng chứng &amp; Retest
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Theo dõi hợp đồng dịch vụ, phê duyệt phạm vi (Rules of Engagement), xác minh phát hiện, bàn giao báo cáo và nhật ký kiểm toán.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Project List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Hồ sơ dự án &amp; Đơn hàng</h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">{projects.length} dự án</span>
          </div>

          <ul className="divide-y divide-slate-100">
            {projects.map((prj) => {
              const isSelected = activeProject?.id === prj.id;
              return (
                <li key={prj.id}>
                  <button
                    type="button"
                    onClick={() => onSelectProject(prj.id)}
                    className={`w-full text-left px-5 py-4 transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono">{prj.id}</span>
                      <span>{prj.isSampleData ? 'Dữ liệu mẫu' : 'Đơn hàng mới'}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1">{prj.projectName}</p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-slate-600">{prj.status}</span>
                      <span className="font-mono font-semibold text-blue-700 tabular-nums">
                        {formatVnd(prj.contractValueVnd)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right Project Detail & Tabs */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {!activeProject ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Chọn một dự án bên trái hoặc tạo đơn hàng mới từ mục Bán hàng &amp; Báo giá.
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono">{activeProject.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProject.authorization.clientName}</span>
                    <span aria-hidden="true">·</span>
                    <span>Hạn bàn giao: {formatViDate(activeProject.targetDeliveryDate)}</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{activeProject.projectName}</h2>
                  <p className="text-xs text-slate-600">
                    Giá trị hợp đồng:{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {formatVnd(activeProject.contractValueVnd)}
                    </strong>{' '}
                    · Dự kiến {activeProject.estimatedAnalystHours} giờ chuyên gia · Lượt Retest đã yêu cầu:{' '}
                    <span className="font-mono tabular-nums">{activeProject.retestRequestedCount}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!activeProject.isSampleData && (
                    <button
                      type="button"
                      disabled={busyAction === 'delete'}
                      onClick={() => handleDeleteProject(activeProject.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Xóa hồ sơ</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyAction === 'retest'}
                    onClick={() => handleRequestRetest(activeProject.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Yêu cầu Retest</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadReport(
                        `bao-cao-${activeProject.id}.md`,
                        buildProjectReportMarkdown(activeProject)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Xuất báo cáo (.md)</span>
                  </button>
                </div>
              </div>

              {/* Workspace Sub-navigation tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setSubTab('findings')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    subTab === 'findings'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Phát hiện ({activeProject.findings.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('roe')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    subTab === 'roe'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Phạm vi &amp; Ủy quyền (RoE)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('audit')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    subTab === 'audit'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nhật ký kiểm toán ({auditLogs.length})</span>
                </button>
              </div>

              {/* Tab 1: Findings */}
              {subTab === 'findings' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 justify-between">
                    <input
                      type="search"
                      aria-label="Tìm kiếm phát hiện theo mã hoặc tiêu đề"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Tìm theo mã phát hiện, tiêu đề hoặc tài sản..."
                      className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                    <select
                      aria-label="Lọc theo trạng thái phát hiện"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as 'ALL' | FindingStatus)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                    >
                      <option value="ALL">Tất cả trạng thái</option>
                      {Object.values(FindingStatus).map((st) => (
                        <option key={st} value={st}>
                          {FINDING_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredFindings.length === 0 ? (
                    <div className="p-6 rounded-lg bg-slate-50 text-center space-y-3">
                      <p className="text-sm font-medium text-slate-800">
                        {activeProject.findings.length === 0
                          ? 'Dự án mới khởi tạo — chưa có phát hiện nào được ghi nhận.'
                          : 'Không có phát hiện nào khớp với bộ lọc hiện tại.'}
                      </p>
                      <p className="text-xs text-slate-600">
                        {!activeProject.authorization.roeSigned
                          ? 'Hãy xác nhận phạm vi & giấy ủy quyền (RoE) trước khi chuyên gia tiến hành kiểm tra.'
                          : 'Chuyên gia đang tổng hợp kết quả kiểm tra và xác minh bằng chứng.'}
                      </p>
                      {!activeProject.authorization.roeSigned && (
                        <button
                          type="button"
                          onClick={() => setSubTab('roe')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                        >
                          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mở Phạm vi &amp; Ủy quyền (RoE)</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredFindings.map((f) => (
                        <div key={f.id} className="p-4 rounded-lg border border-slate-200 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono font-semibold text-slate-700">{f.id}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{f.asset}</span>
                                <span aria-hidden="true">·</span>
                                <span>{f.location}</span>
                              </div>
                              <h3 className="text-sm font-bold text-slate-900">{f.title}</h3>
                            </div>
                            <SeverityLabel severity={f.severity} />
                          </div>

                          <p className="text-xs text-slate-700">{f.impact}</p>

                          <div className="text-xs bg-slate-50 border border-slate-200 rounded px-3 py-2 font-mono text-slate-800">
                            Bằng chứng đã làm sạch: {f.sanitizedEvidence}
                          </div>

                          <p className="text-xs text-slate-700">
                            <strong className="text-slate-900">Khuyến nghị:</strong> {f.remediation}
                          </p>

                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <StatusText status={f.status} />
                              <span className="text-xs text-slate-500">
                                Phụ trách: {f.owner} · Hạn: {formatViDate(f.dueDate)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <label htmlFor={`status-${f.id}`} className="text-xs text-slate-600">
                                Chuyển trạng thái:
                              </label>
                              <select
                                id={`status-${f.id}`}
                                disabled={busyAction === f.id}
                                value={f.status}
                                onChange={(e) =>
                                  handleUpdateFindingStatus(
                                    activeProject.id,
                                    f.id,
                                    e.target.value as FindingStatus
                                  )
                                }
                                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                              >
                                {Object.values(FindingStatus).map((st) => (
                                  <option key={st} value={st}>
                                    {FINDING_STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Rules of Engagement */}
              {subTab === 'roe' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Trạng thái ủy quyền:{' '}
                        {activeProject.authorization.roeSigned
                          ? 'Đã ký xác nhận Rules of Engagement'
                          : 'Chờ khách hàng xác nhận phạm vi'}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {activeProject.authorization.roeSigned
                          ? `Phê duyệt bởi ${activeProject.authorization.approverName} lúc ${formatViDateTime(activeProject.authorization.signedAt)}`
                          : 'Bắt buộc ký xác nhận phạm vi và giới hạn tốc độ trước khi triển khai kiểm tra.'}
                      </p>
                    </div>
                    {!activeProject.authorization.roeSigned ? (
                      <button
                        type="button"
                        disabled={busyAction === 'roe'}
                        onClick={() => handleSignRoe(activeProject.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Xác nhận &amp; Ký biên bản RoE</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Hợp lệ để kiểm tra</span>
                      </span>
                    )}
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="p-3.5 rounded-lg border border-slate-200">
                      <dt className="text-xs text-slate-500">Người phê duyệt khách hàng</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {activeProject.authorization.approverName}
                      </dd>
                      <dd className="text-xs text-slate-600 mt-0.5">
                        {activeProject.authorization.approverContact}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200">
                      <dt className="text-xs text-slate-500">Môi trường &amp; Giới hạn tốc độ</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {activeProject.authorization.environment}
                      </dd>
                      <dd className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                        Tối đa {activeProject.authorization.rateLimitRps} req/s · Lưu dữ liệu {activeProject.authorization.retentionDays} ngày
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200">
                      <dt className="text-xs text-slate-500">Tài sản ĐƯỢC PHÉP kiểm tra</dt>
                      <dd className="font-mono text-xs text-slate-900 mt-1 space-y-1">
                        {activeProject.authorization.allowedAssets.map((a) => (
                          <div key={a}>{a}</div>
                        ))}
                      </dd>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200">
                      <dt className="text-xs text-slate-500">Tài sản LOẠI TRỪ &amp; Đầu mối khẩn cấp</dt>
                      <dd className="text-xs text-slate-800 mt-1">
                        Loại trừ: {activeProject.authorization.excludedAssets.join(', ')}
                      </dd>
                      <dd className="text-xs text-slate-600 mt-1">
                        Dừng khẩn cấp: {activeProject.authorization.emergencyStopContact}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {/* Tab 3: Audit Log */}
              {subTab === 'audit' && (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="py-2.5 px-3.5">Thời gian</th>
                        <th className="py-2.5 px-3.5">Tác nhân</th>
                        <th className="py-2.5 px-3.5">Hành động</th>
                        <th className="py-2.5 px-3.5">Mục tiêu &amp; Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {formatViDateTime(log.timestamp)}
                          </td>
                          <td className="py-2.5 px-3.5 font-medium text-slate-900 whitespace-nowrap">
                            {log.actor}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-slate-700 whitespace-nowrap">
                            {log.action}
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-700">
                            <strong className="font-mono text-slate-900">{log.target}</strong> — {log.detail}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
