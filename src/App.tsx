import { useCallback, useEffect, useState } from 'react';
import { AssessmentsView } from './components/AssessmentsView.tsx';
import { CommercialView } from './components/CommercialView.tsx';
import { FileAnalyzerView } from './components/FileAnalyzerView.tsx';
import { TopNav } from './components/TopNav.tsx';
import { WebsiteCheckerView } from './components/WebsiteCheckerView.tsx';
import {
  AssessmentProject,
  AuditEvent,
  FileScanRecord,
  WebsiteAssetRecord,
  WorkspaceSection,
} from './core/types.ts';

interface WorkbenchStatePayload {
  projects: AssessmentProject[];
  fileScans: FileScanRecord[];
  websites: WebsiteAssetRecord[];
  auditLogs: AuditEvent[];
}

export default function App() {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>(
    WorkspaceSection.Commercial
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [projects, setProjects] = useState<AssessmentProject[]>([]);
  const [fileScans, setFileScans] = useState<FileScanRecord[]>([]);
  const [websites, setWebsites] = useState<WebsiteAssetRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  const fetchWorkbench = useCallback(async () => {
    try {
      const resp = await fetch('/api/workbench');
      if (!resp.ok) {
        throw new Error('Không thể tải dữ liệu Security Workbench.');
      }
      const data = (await resp.json()) as WorkbenchStatePayload;
      setProjects(data.projects);
      setFileScans(data.fileScans);
      setWebsites(data.websites);
      setAuditLogs(data.auditLogs);
      setSelectedProjectId((prev) => prev || data.projects[0]?.id || '');
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkbench();
  }, [fetchWorkbench]);

  const handleQuickQuote = () => {
    setActiveSection(WorkspaceSection.Commercial);
    setTimeout(() => {
      document.getElementById('quote-builder')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleProjectCreated = (project: AssessmentProject) => {
    setProjects((prev) => [project, ...prev]);
    setSelectedProjectId(project.id);
    fetchWorkbench();
  };

  const handleProjectUpdated = (updated: AssessmentProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    fetchWorkbench();
  };

  const handleScanCreated = (scan: FileScanRecord) => {
    setFileScans((prev) => [scan, ...prev]);
    fetchWorkbench();
  };

  const handleScanUpdated = (updated: FileScanRecord) => {
    setFileScans((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    fetchWorkbench();
  };

  const handleWebsiteUpserted = (site: WebsiteAssetRecord) => {
    setWebsites((prev) => {
      const exists = prev.some((w) => w.id === site.id);
      return exists ? prev.map((w) => (w.id === site.id ? site : w)) : [site, ...prev];
    });
    fetchWorkbench();
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onQuickQuote={handleQuickQuote}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="py-12 space-y-4" aria-busy="true">
            <div className="h-10 w-72 bg-slate-200 rounded animate-pulse" />
            <div className="h-48 w-full bg-slate-200 rounded-xl animate-pulse" />
          </div>
        ) : loadError ? (
          <div className="py-12">
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 p-6 space-y-3">
              <p className="text-sm font-semibold text-red-900">{loadError}</p>
              <button
                type="button"
                onClick={fetchWorkbench}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg"
              >
                Thử tải lại
              </button>
            </div>
          </div>
        ) : (
          <>
            {activeSection === WorkspaceSection.Commercial && (
              <CommercialView
                projects={projects}
                onNavigate={setActiveSection}
                onProjectCreated={handleProjectCreated}
                onOpenProject={(projectId) => {
                  setSelectedProjectId(projectId);
                  setActiveSection(WorkspaceSection.Assessments);
                }}
              />
            )}

            {activeSection === WorkspaceSection.FileAnalyzer && (
              <FileAnalyzerView
                scans={fileScans}
                onScanCreated={handleScanCreated}
                onScanUpdated={handleScanUpdated}
              />
            )}

            {activeSection === WorkspaceSection.WebsiteChecker && (
              <WebsiteCheckerView
                websites={websites}
                onWebsiteUpserted={handleWebsiteUpserted}
              />
            )}

            {activeSection === WorkspaceSection.Assessments && (
              <AssessmentsView
                projects={projects}
                auditLogs={auditLogs}
                selectedProjectId={selectedProjectId}
                onSelectProject={setSelectedProjectId}
                onProjectUpdated={handleProjectUpdated}
                onProjectDeleted={(deletedId) => {
                  const remaining = projects.filter((p) => p.id !== deletedId);
                  setProjects(remaining);
                  setSelectedProjectId(remaining[0]?.id ?? '');
                  fetchWorkbench();
                }}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-semibold text-slate-800">Security Workbench</p>
            <p>
              Chỉ thực hiện kiểm tra khi có quyền sở hữu hoặc ủy quyền hợp lệ. Không tuyên bố an toàn tuyệt đối.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveSection(WorkspaceSection.Commercial)}
              className="hover:text-slate-900"
            >
              Bảng giá &amp; Báo giá
            </button>
            <button
              type="button"
              onClick={() => setActiveSection(WorkspaceSection.FileAnalyzer)}
              className="hover:text-slate-900"
            >
              Kiểm tra Tệp
            </button>
            <button
              type="button"
              onClick={() => setActiveSection(WorkspaceSection.WebsiteChecker)}
              className="hover:text-slate-900"
            >
              Kiểm tra Website
            </button>
            <button
              type="button"
              onClick={() => setActiveSection(WorkspaceSection.Assessments)}
              className="hover:text-slate-900"
            >
              Dự án &amp; Báo cáo
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
