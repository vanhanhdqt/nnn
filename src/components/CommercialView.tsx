import { ArrowRight, Check, FileCheck2, Globe, ShieldCheck } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  COMMERCIAL_TIERS,
  calculateServiceQuote,
  formatVnd,
  validateEmail,
  validateVietnamesePhone,
} from '../core/pricingEngine.ts';
import {
  AssessmentProject,
  LeadOrderInput,
  ServiceType,
  WorkspaceSection,
} from '../core/types.ts';

interface CommercialViewProps {
  projects: AssessmentProject[];
  onNavigate: (section: WorkspaceSection) => void;
  onProjectCreated: (project: AssessmentProject) => void;
  onOpenProject: (projectId: string) => void;
}

const SERVICE_OPTIONS: Array<{ value: ServiceType; label: string }> = [
  { value: ServiceType.QuickCheck, label: 'Quick Security Check — 3.500.000₫' },
  { value: ServiceType.WebsiteAssessment, label: 'Website Assessment — 8.500.000₫' },
  { value: ServiceType.ApiAssessment, label: 'API Security Assessment — 12.000.000₫' },
  { value: ServiceType.CodeReview, label: 'Source Code Security Review — 14.500.000₫' },
  { value: ServiceType.ContinuousRetainer, label: 'Managed Security Retainer — 6.500.000₫/tháng' },
];

export function CommercialView({
  projects,
  onNavigate,
  onProjectCreated,
  onOpenProject,
}: CommercialViewProps) {
  const [serviceType, setServiceType] = useState<ServiceType>(ServiceType.WebsiteAssessment);
  const [assetCount, setAssetCount] = useState<number>(2);
  const [includeRetest, setIncludeRetest] = useState<boolean>(true);
  const [expressDelivery, setExpressDelivery] = useState<boolean>(false);
  const [monthlyRetainer, setMonthlyRetainer] = useState<boolean>(true);

  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [targetAsset, setTargetAsset] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdProject, setCreatedProject] = useState<AssessmentProject | null>(null);

  const quote = useMemo(
    () =>
      calculateServiceQuote({
        serviceType,
        assetCount,
        includeRetest,
        expressDelivery,
        monthlyRetainer,
      }),
    [serviceType, assetCount, includeRetest, expressDelivery, monthlyRetainer]
  );

  const totalPipelineVnd = useMemo(
    () => projects.reduce((sum, p) => sum + p.contractValueVnd, 0),
    [projects]
  );

  const handleSelectTier = (tierId: string) => {
    if (tierId === 'free') {
      onNavigate(WorkspaceSection.FileAnalyzer);
      return;
    }
    if (tierId === 'pro') {
      setServiceType(ServiceType.QuickCheck);
      setAssetCount(1);
      setIncludeRetest(false);
      setMonthlyRetainer(false);
    } else if (tierId === 'team') {
      setServiceType(ServiceType.ContinuousRetainer);
      setAssetCount(3);
      setIncludeRetest(true);
      setMonthlyRetainer(true);
    } else {
      setServiceType(ServiceType.WebsiteAssessment);
      setAssetCount(2);
      setIncludeRetest(true);
    }
    document.getElementById('quote-builder')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (companyName.trim().length < 2 || contactName.trim().length < 2) {
      setFormError('Vui lòng nhập đầy đủ tên doanh nghiệp và họ tên người phụ trách.');
      return;
    }
    if (!validateVietnamesePhone(phone)) {
      setFormError('Số điện thoại Việt Nam chưa hợp lệ (ví dụ: 0901234567 hoặc +84901234567).');
      return;
    }
    if (!validateEmail(email)) {
      setFormError('Địa chỉ email công việc chưa đúng định dạng.');
      return;
    }
    if (!targetAsset.trim()) {
      setFormError('Vui lòng nhập ít nhất 1 tên miền, API hoặc hệ thống cần đánh giá.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: LeadOrderInput = {
        companyName: companyName.trim(),
        contactName: contactName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        targetAsset: targetAsset.trim(),
        serviceType,
        assetCount,
        includeRetest,
        expressDelivery,
        monthlyRetainer,
        notes: notes.trim(),
      };

      const resp = await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFormError(data.error ?? 'Không thể tạo đơn hàng đánh giá.');
        return;
      }

      onProjectCreated(data.project);
      setCreatedProject(data.project);
      setCompanyName('');
      setContactName('');
      setPhone('');
      setEmail('');
      setTargetAsset('');
      setNotes('');
    } catch {
      setFormError('Lỗi kết nối máy chủ khi lưu báo giá.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-16 pb-16">
      {/* 1. Hero Section + Commercial Revenue Architecture */}
      <section className="pt-8 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-5 sm:p-9">
            <div className="space-y-5">
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                Nền tảng Công cụ Bảo mật &amp; Dịch vụ Đánh giá Thương mại
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900">
                Không chỉ tìm ra rủi ro. Bán giải pháp giúp doanh nghiệp xử lý và xác minh dứt điểm.
              </h1>
              <p className="text-base text-slate-600 max-w-2xl">
                Security Workbench biến quy trình kiểm tra tệp, rà soát cấu hình website và đánh giá chuyên sâu thành các gói sản phẩm thu phí minh bạch bằng VNĐ — có giấy ủy quyền phạm vi, bằng chứng đã che dữ liệu nhạy cảm và quy trình Retest khép kín.
              </p>
            </div>

            <div className="pt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  document.getElementById('quote-builder')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>Tính báo giá &amp; Chốt đơn ngay</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(WorkspaceSection.FileAnalyzer)}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>Dùng thử Kiểm tra Tệp</span>
              </button>
            </div>
          </div>

          {/* Right visual panel: Revenue Conversion Funnel */}
          <div className="lg:col-span-5 bg-slate-900 text-slate-100 rounded-xl p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Mô hình tạo doanh thu thực tế 3 tầng
              </h2>
              <p className="text-sm text-slate-300 mt-1.5">
                Phễu chuyển đổi từ công cụ tự phục vụ miễn phí sang hợp đồng dịch vụ và thuê bao tháng.
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <div className="p-4 rounded-lg bg-slate-800/80 border border-slate-700/80">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>01. Tầng Thu Hút (Lead Magnet)</span>
                  <span className="font-mono text-white">0₫</span>
                </div>
                <p className="text-sm font-medium text-white mt-1">
                  Kiểm tra tệp &amp; cấu hình website công khai
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  Giúp đội phát triển phần mềm thấy ngay rủi ro lộ API key, macro hay thiếu HTTP security headers.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-slate-800/80 border border-slate-700/80">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>02. Tầng Doanh Thu Dự Án</span>
                  <span className="font-mono text-emerald-300">3,5tr – 25tr₫</span>
                </div>
                <p className="text-sm font-medium text-white mt-1">
                  Đánh giá chuyên sâu có biên bản RoE &amp; Retest
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  Bàn giao báo cáo tiếng Việt chuẩn mực, loại bỏ cảnh báo giả và hỗ trợ đội kỹ thuật vá lỗi.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-slate-800/80 border border-slate-700/80">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>03. Tầng Doanh Thu Lặp Lại (MRR)</span>
                  <span className="font-mono text-blue-300">1,49tr – 6,5tr₫/tháng</span>
                </div>
                <p className="text-sm font-medium text-white mt-1">
                  Theo dõi định kỳ &amp; Retest sau mỗi đợt phát hành
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  Giữ chân khách hàng doanh nghiệp vừa với chi phí hợp lý hơn nhiều so với thuê nhân sự AppSec riêng.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-column KPI Strip directly below hero */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Tổng giá trị dự án đang quản lý</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
              {formatVnd(totalPipelineVnd)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{projects.length} hồ sơ đánh giá trong hệ thống</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Biên lợi nhuận gộp ước tính</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
              {quote.projectedMarginPercent}%
            </p>
            <p className="text-xs text-slate-500 mt-1">Đã trừ chi phí sandbox &amp; giờ chuyên gia</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Cam kết bàn giao (SLA)</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
              2 – 7 ngày
            </p>
            <p className="text-xs text-slate-500 mt-1">Tùy quy mô tài sản &amp; tùy chọn hỏa tốc</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Chuẩn pháp lý &amp; An toàn</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              100% Có Ủy Quyền
            </p>
            <p className="text-xs text-slate-500 mt-1">Xác minh DNS TXT, RoE &amp; Nhật ký kiểm toán</p>
          </div>
        </div>
      </section>

      {/* 2. Target Customer Playbook (Who buys first & Why) */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Chiến lược bán hàng: Tập trung 3 nhóm khách hàng sẵn sàng chi tiền trước
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Không bán dàn trải. Bắt đầu từ các đơn vị có nhu cầu bàn giao hoặc vận hành doanh thu trực tuyến.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
              <FileCheck2 className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <h3>01. Công ty phần mềm &amp; Outsourcing</h3>
            </div>
            <p className="text-sm text-slate-600">
              Cần chứng minh sản phẩm sạch secret, không lộ cấu hình trước khi nghiệm thu với khách hàng doanh nghiệp.
            </p>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Gói dễ chốt nhất: Pro Studio (299.000₫/tháng) · API Assessment (12.000.000₫/dự án)
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
              <Globe className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <h3>02. Doanh nghiệp bán lẻ &amp; Thương mại</h3>
            </div>
            <p className="text-sm text-slate-600">
              Có website, cổng đặt hàng và dữ liệu khách hàng nhưng chưa có đội ngũ an toàn thông tin chuyên trách.
            </p>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Gói dễ chốt nhất: Quick Check (3.500.000₫) · Website Assessment (8.500.000₫)
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
              <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <h3>03. Đơn vị tư vấn IT &amp; Vận hành</h3>
            </div>
            <p className="text-sm text-slate-600">
              Cần workspace quản lý nhiều khách hàng, lưu bằng chứng đã che và xuất báo cáo chuẩn mực sau mỗi đợt kiểm tra.
            </p>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Gói dễ chốt nhất: Doanh Nghiệp &amp; Team (1.490.000₫/tháng) · Retainer định kỳ
            </p>
          </div>
        </div>
      </section>

      {/* 3. Pricing Matrix (VND) */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Bảng giá sản phẩm &amp; dịch vụ niêm yết (VNĐ)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Định giá theo phạm vi tài sản, độ sâu xác minh chuyên gia và SLA bàn giao — không bán tính năng dàn trải.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {COMMERCIAL_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={`flex flex-col justify-between rounded-xl p-6 bg-white ${
                tier.recommended
                  ? 'border-2 border-blue-700'
                  : 'border border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{tier.name}</h3>
                  {tier.recommended && (
                    <span className="text-xs font-semibold text-blue-700 whitespace-nowrap">
                      Khuyên dùng
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1.5 min-h-[38px]">{tier.audience}</p>

                <div className="mt-5 pb-5 border-b border-slate-100 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                    {tier.priceLabel}
                  </span>
                  <span className="text-xs text-slate-500">{tier.cadenceLabel}</span>
                </div>

                <ul className="mt-5 space-y-3">
                  {tier.limits.map((limit) => (
                    <li key={limit} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-blue-700 shrink-0 mt-1" aria-hidden="true" />
                      <span>{limit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSelectTier(tier.id)}
                className={`mt-6 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  tier.recommended
                    ? 'bg-blue-700 text-white hover:bg-blue-800'
                    : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                }`}
              >
                {tier.ctaLabel}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Interactive Quote Calculator & Lead/Order Creation */}
      <section id="quote-builder" className="scroll-mt-24 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Công cụ Tính Báo Giá &amp; Tạo Hợp Đồng Đánh Giá
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Ước tính giá bán, biên lợi nhuận gộp nội bộ và khởi tạo ngay hồ sơ dự án mới trong Workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Quote Configurator + Profit Margin */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-6">
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="quote-service-type"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Loại hình dịch vụ đánh giá
                </label>
                <select
                  id="quote-service-type"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as ServiceType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="quote-asset-count"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Số lượng tài sản trong phạm vi (Website / API / Repo)
                  </label>
                  <span className="text-sm font-bold font-mono text-blue-700 tabular-nums">
                    {assetCount} tài sản
                  </span>
                </div>
                <input
                  id="quote-asset-count"
                  type="range"
                  min={1}
                  max={10}
                  value={assetCount}
                  onChange={(e) => setAssetCount(Number(e.target.value))}
                  className="w-full accent-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={includeRetest}
                    onChange={(e) => setIncludeRetest(e.target.checked)}
                    className="mt-1 accent-blue-700"
                  />
                  <span className="text-xs text-slate-700">
                    <strong className="block text-slate-900">Kèm 1 lượt Retest</strong>
                    Xác minh sau vá lỗi (+20%)
                  </span>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={expressDelivery}
                    onChange={(e) => setExpressDelivery(e.target.checked)}
                    className="mt-1 accent-blue-700"
                  />
                  <span className="text-xs text-slate-700">
                    <strong className="block text-slate-900">Bàn giao hỏa tốc</strong>
                    Rút ngắn 50% SLA (+25%)
                  </span>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={monthlyRetainer}
                    onChange={(e) => setMonthlyRetainer(e.target.checked)}
                    className="mt-1 accent-blue-700"
                  />
                  <span className="text-xs text-slate-700">
                    <strong className="block text-slate-900">Theo dõi định kỳ</strong>
                    Bổ sung gói tháng (MRR)
                  </span>
                </label>
              </div>
            </div>

            {/* Quote Breakdown */}
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Phí cơ bản (1 tài sản đầu tiên)</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatVnd(quote.basePriceVnd)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Tài sản bổ sung ({Math.max(0, assetCount - 1)})</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatVnd(quote.extraAssetsVnd)}
                </span>
              </div>
              {quote.retestVnd > 0 && (
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Phí kiểm tra lại (Retest)</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatVnd(quote.retestVnd)}
                  </span>
                </div>
              )}
              {quote.expressSurchargeVnd > 0 && (
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>Phụ phí ưu tiên rút ngắn SLA</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatVnd(quote.expressSurchargeVnd)}
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                <div>
                  <span className="text-sm font-bold text-slate-900">Tổng báo giá khách hàng</span>
                  <p className="text-xs text-slate-500">
                    Thời gian bàn giao dự kiến: {quote.slaDays} ngày làm việc
                  </p>
                </div>
                <span className="text-2xl font-bold font-mono tabular-nums text-blue-700">
                  {formatVnd(quote.totalPriceVnd)}
                </span>
              </div>

              {quote.recurringMonthlyVnd > 0 && (
                <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg">
                  <span>Doanh thu duy trì hàng tháng dự kiến (MRR)</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    +{formatVnd(quote.recurringMonthlyVnd)} / tháng
                  </span>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
                <div className="flex items-center justify-between">
                  <span>Khối lượng chuyên gia ước tính:</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {quote.estimatedAnalystHours} giờ
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Biên lợi nhuận gộp dự kiến (sau chi phí giờ công &amp; hạ tầng):</span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatVnd(quote.projectedGrossMarginVnd)} ({quote.projectedMarginPercent}%)
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Hạng mục bàn giao kèm theo:</p>
                <ul className="space-y-1.5">
                  {quote.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-slate-600">
                      <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Order / Lead Intake Form */}
          <form
            onSubmit={handleSubmitOrder}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Khởi tạo Hồ sơ Đánh giá &amp; Lưu Đơn hàng
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Tạo ngay dự án mới với báo giá {formatVnd(quote.totalPriceVnd)} để gửi biên bản phạm vi (RoE) cho khách hàng ký duyệt.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lead-company" className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên doanh nghiệp / Tổ chức *
                </label>
                <input
                  id="lead-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ví dụ: Công ty Phần mềm An Phát"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lead-contact" className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ tên người phụ trách *
                </label>
                <input
                  id="lead-contact"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn Hùng"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lead-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  Số điện thoại (Việt Nam) *
                </label>
                <input
                  id="lead-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0901234567"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 font-mono focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lead-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email công việc *
                </label>
                <input
                  id="lead-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hung.nguyen@anphat.vn"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="lead-target" className="block text-xs font-semibold text-slate-700 mb-1">
                Tài sản mục tiêu (Domain / API Staging / Kho lưu trữ) *
              </label>
              <input
                id="lead-target"
                type="text"
                value={targetAsset}
                onChange={(e) => setTargetAsset(e.target.value)}
                placeholder="portal.anphat.vn, api-staging.anphat.vn"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 font-mono focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                Ghi chú phạm vi hoặc thời gian ưu tiên
              </label>
              <textarea
                id="lead-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ví dụ: Chỉ kiểm tra thụ động ngoài giờ hành chính 21:00–06:00."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            {formError && (
              <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {formError}
              </div>
            )}

            {createdProject && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 space-y-2">
                <p className="text-sm font-semibold text-emerald-900">
                  Đã tạo hồ sơ dự án {createdProject.id} ({formatVnd(createdProject.contractValueVnd)})
                </p>
                <p className="text-xs text-emerald-800">
                  Hồ sơ đã được lưu vào không gian Dự án &amp; Báo cáo với trạng thái chờ ký Rules of Engagement.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenProject(createdProject.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 underline hover:text-emerald-700"
                >
                  <span>Mở dự án vừa tạo ngay</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 rounded-lg transition-colors"
            >
              {submitting
                ? 'Đang lưu hồ sơ đánh giá...'
                : `Tạo đề xuất & Lưu đơn hàng (${formatVnd(quote.totalPriceVnd)})`}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
