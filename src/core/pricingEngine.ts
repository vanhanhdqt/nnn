import { QuoteBreakdown, QuoteInput, ServiceType } from './types.ts';

export interface PricingTierInfo {
  id: string;
  name: string;
  audience: string;
  priceLabel: string;
  cadenceLabel: string;
  monthlyPriceVnd: number;
  limits: string[];
  ctaLabel: string;
  recommended?: boolean;
}

export const COMMERCIAL_TIERS: PricingTierInfo[] = [
  {
    id: 'free',
    name: 'Gói Tự Kiểm Tra',
    audience: 'Dành cho cá nhân dùng thử và đánh giá ban đầu',
    priceLabel: '0₫',
    cadenceLabel: 'Miễn phí khởi tạo',
    monthlyPriceVnd: 0,
    limits: [
      'Tối đa 5 lần phân tích tệp / tháng (<= 10 MB)',
      'Kiểm tra cấu hình 1 domain đã xác minh quyền',
      'Báo cáo tóm tắt trực tuyến, lưu lịch sử 7 ngày',
    ],
    ctaLabel: 'Dùng thử công cụ ngay',
  },
  {
    id: 'pro',
    name: 'Pro Studio & Freelancer',
    audience: 'Dành cho lập trình viên bàn giao sản phẩm cho khách',
    priceLabel: '299.000₫',
    cadenceLabel: '/ tháng',
    monthlyPriceVnd: 299000,
    limits: [
      'Không giới hạn kiểm tra tệp tài liệu (<= 50 MB)',
      'Theo dõi tối đa 5 website/API đã xác minh',
      'Xuất báo cáo HTML/Markdown có thương hiệu bàn giao',
    ],
    ctaLabel: 'Chọn gói Pro Studio',
  },
  {
    id: 'team',
    name: 'Doanh Nghiệp & Team',
    audience: 'Dành cho công ty phần mềm nhỏ và SME vận hành liên tục',
    priceLabel: '1.490.000₫',
    cadenceLabel: '/ tháng',
    monthlyPriceVnd: 1490000,
    recommended: true,
    limits: [
      'Quản lý tới 15 tài sản (Website, API, Kho lưu trữ)',
      '5 thành viên · Phân quyền RBAC & Nhật ký kiểm toán',
      '1 lượt rà soát thủ công & Retest định kỳ mỗi quý',
    ],
    ctaLabel: 'Đăng ký gói Doanh Nghiệp',
  },
  {
    id: 'assessment',
    name: 'Đánh Giá Chuyên Sâu',
    audience: 'Dịch vụ chuyên gia kèm biên bản RoE & xác minh khắc phục',
    priceLabel: 'Từ 8.500.000₫',
    cadenceLabel: '/ dự án',
    monthlyPriceVnd: 8500000,
    limits: [
      'Kiểm tra có phạm vi & giấy ủy quyền pháp lý rõ ràng',
      'Chuyên gia loại bỏ cảnh báo giả và ưu tiên theo tác động',
      'Kèm báo cáo điều hành, họp bàn giao & 1 lần Retest',
    ],
    ctaLabel: 'Lập báo giá dự án',
  },
];

const SERVICE_CATALOG: Record<
  ServiceType,
  {
    label: string;
    basePriceVnd: number;
    perExtraAssetVnd: number;
    baseHours: number;
    hoursPerExtraAsset: number;
    slaDays: number;
    deliverables: string[];
  }
> = {
  [ServiceType.QuickCheck]: {
    label: 'Quick Security Check (Cấu hình công khai)',
    basePriceVnd: 3500000,
    perExtraAssetVnd: 1200000,
    baseHours: 4,
    hoursPerExtraAsset: 1.5,
    slaDays: 2,
    deliverables: [
      'Bản tóm tắt tư thế bảo mật TLS/HTTPS/Headers/Cookie',
      'Danh sách cấu hình ưu tiên xử lý trong 48 giờ',
      'Biên bản xác nhận phạm vi thụ động',
    ],
  },
  [ServiceType.WebsiteAssessment]: {
    label: 'Website Assessment (Đánh giá Website toàn diện)',
    basePriceVnd: 8500000,
    perExtraAssetVnd: 3200000,
    baseHours: 14,
    hoursPerExtraAsset: 5,
    slaDays: 5,
    deliverables: [
      'Báo cáo phát hiện chi tiết có bằng chứng đã làm sạch',
      'Phân loại mức độ rủi ro theo CVSS & tác động kinh doanh',
      'Buổi họp giải thích hướng khắc phục với đội kỹ thuật',
    ],
  },
  [ServiceType.ApiAssessment]: {
    label: 'API Security Assessment (Kiểm tra API / Staging)',
    basePriceVnd: 12000000,
    perExtraAssetVnd: 4500000,
    baseHours: 18,
    hoursPerExtraAsset: 6,
    slaDays: 7,
    deliverables: [
      'Ma trận kiểm thử xác thực, phân quyền (RBAC/IDOR) theo OpenAPI',
      'Báo cáo kỹ thuật kèm kịch bản tái hiện an toàn trên Staging',
      'Checklist kiểm thử hồi quy cho đội phát triển',
    ],
  },
  [ServiceType.CodeReview]: {
    label: 'Source Code Security Review (Rà soát mã nguồn)',
    basePriceVnd: 14500000,
    perExtraAssetVnd: 5000000,
    baseHours: 22,
    hoursPerExtraAsset: 8,
    slaDays: 7,
    deliverables: [
      'Báo cáo phát hiện secret, thư viện lỗ hổng & lỗi cấu hình theo file/dòng',
      'Đánh giá luồng xử lý dữ liệu nhạy cảm và xác thực',
      'Khuyến nghị vá lỗi cụ thể theo từng module',
    ],
  },
  [ServiceType.ContinuousRetainer]: {
    label: 'Managed Security Retainer (Giám sát & Retest định kỳ)',
    basePriceVnd: 6500000,
    perExtraAssetVnd: 1800000,
    baseHours: 8,
    hoursPerExtraAsset: 2.5,
    slaDays: 3,
    deliverables: [
      'Quét thụ động định kỳ hàng tuần theo phạm vi cố định',
      'Xác minh phát hiện mới và Retest không giới hạn theo tháng',
      'Báo cáo tổng kết rủi ro định kỳ hàng tháng cho ban giám đốc',
    ],
  },
};

export function calculateServiceQuote(input: QuoteInput): QuoteBreakdown {
  const safeAssetCount = Math.max(1, Math.min(25, Math.floor(input.assetCount || 1)));
  const spec = SERVICE_CATALOG[input.serviceType];
  const extraCount = Math.max(0, safeAssetCount - 1);

  const basePriceVnd = spec.basePriceVnd;
  const extraAssetsVnd = extraCount * spec.perExtraAssetVnd;
  const subtotal = basePriceVnd + extraAssetsVnd;

  // Retest is priced at 20% of project scope if added separately (or included for Retainer)
  const retestVnd =
    input.serviceType === ServiceType.ContinuousRetainer
      ? 0
      : input.includeRetest
        ? Math.round(subtotal * 0.2)
        : 0;

  // Express SLA halves delivery days (min 1 day) for a 25% surcharge
  const expressSurchargeVnd = input.expressDelivery ? Math.round(subtotal * 0.25) : 0;

  const totalPriceVnd = subtotal + retestVnd + expressSurchargeVnd;
  const recurringMonthlyVnd =
    input.serviceType === ServiceType.ContinuousRetainer
      ? totalPriceVnd
      : input.monthlyRetainer
        ? 1490000 + extraCount * 350000
        : 0;

  const estimatedAnalystHours =
    spec.baseHours +
    extraCount * spec.hoursPerExtraAsset +
    (input.includeRetest && input.serviceType !== ServiceType.ContinuousRetainer ? 3 : 0);

  // Direct infra/sandbox cost ~350.000 VND + analyst internal cost baseline ~320.000 VND/hour
  const estimatedInfraCostVnd = 350000 + safeAssetCount * 120000;
  const analystInternalCostVnd = Math.round(estimatedAnalystHours * 320000);
  const projectedGrossMarginVnd = totalPriceVnd - estimatedInfraCostVnd - analystInternalCostVnd;
  const projectedMarginPercent =
    totalPriceVnd > 0 ? Math.round((projectedGrossMarginVnd / totalPriceVnd) * 100) : 0;

  const slaDays = input.expressDelivery ? Math.max(1, Math.ceil(spec.slaDays / 2)) : spec.slaDays;

  const deliverables = [...spec.deliverables];
  if (input.includeRetest && input.serviceType !== ServiceType.ContinuousRetainer) {
    deliverables.push('1 lượt kiểm tra lại (Retest) & cấp biên bản đóng phát hiện');
  }
  if (recurringMonthlyVnd > 0 && input.serviceType !== ServiceType.ContinuousRetainer) {
    deliverables.push('Gói theo dõi định kỳ hàng tháng (Continuous Check)');
  }

  return {
    serviceLabel: spec.label,
    basePriceVnd,
    extraAssetsVnd,
    retestVnd,
    expressSurchargeVnd,
    totalPriceVnd,
    recurringMonthlyVnd,
    estimatedAnalystHours,
    estimatedInfraCostVnd,
    projectedGrossMarginVnd,
    projectedMarginPercent,
    slaDays,
    deliverables,
  };
}

export function formatVnd(amount: number): string {
  const rounded = Math.round(amount);
  return `${new Intl.NumberFormat('vi-VN').format(rounded)}₫`;
}

export function formatViDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatViDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function validateVietnamesePhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s.-]/g, '');
  return /^(\+84|84|0)(3|5|7|8|9)[0-9]{8}$/.test(cleaned);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validateDomainOrUrl(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;
  const withoutProtocol = trimmed.replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(withoutProtocol)) {
    return null;
  }
  return withoutProtocol;
}
