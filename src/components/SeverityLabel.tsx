import { AlertCircle, AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { FindingStatus, SeverityLevel } from '../core/types.ts';

const SEVERITY_META: Record<
  SeverityLevel,
  { label: string; colorClass: string; Icon: typeof AlertOctagon }
> = {
  [SeverityLevel.Critical]: {
    label: 'Nghiêm trọng',
    colorClass: 'text-red-700',
    Icon: AlertOctagon,
  },
  [SeverityLevel.High]: {
    label: 'Cao',
    colorClass: 'text-orange-700',
    Icon: AlertTriangle,
  },
  [SeverityLevel.Medium]: {
    label: 'Trung bình',
    colorClass: 'text-amber-700',
    Icon: AlertCircle,
  },
  [SeverityLevel.Low]: {
    label: 'Thấp',
    colorClass: 'text-slate-700',
    Icon: Info,
  },
  [SeverityLevel.Informational]: {
    label: 'Thông tin',
    colorClass: 'text-slate-500',
    Icon: Info,
  },
};

export const FINDING_STATUS_LABELS: Record<FindingStatus, string> = {
  [FindingStatus.New]: 'Mới phát hiện',
  [FindingStatus.Confirmed]: 'Đã xác nhận',
  [FindingStatus.InProgress]: 'Đang khắc phục',
  [FindingStatus.Fixed]: 'Đã sửa (Chờ Retest)',
  [FindingStatus.RetestPassed]: 'Đạt Retest',
  [FindingStatus.AcceptedRisk]: 'Chấp nhận rủi ro',
};

export function SeverityLabel({ severity }: { severity: SeverityLevel }) {
  const meta = SEVERITY_META[severity];
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${meta.colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function StatusText({ status }: { status: FindingStatus }) {
  const isPass = status === FindingStatus.RetestPassed;
  const isFixed = status === FindingStatus.Fixed;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
        isPass ? 'text-emerald-700' : isFixed ? 'text-blue-700' : 'text-slate-700'
      }`}
    >
      {isPass && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{FINDING_STATUS_LABELS[status]}</span>
    </span>
  );
}
