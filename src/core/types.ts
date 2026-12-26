export enum SeverityLevel {
  Critical = 'Critical',
  High = 'High',
  Medium = 'Medium',
  Low = 'Low',
  Informational = 'Informational',
}

export enum FindingStatus {
  New = 'New',
  Confirmed = 'Confirmed',
  InProgress = 'InProgress',
  Fixed = 'Fixed',
  RetestPassed = 'RetestPassed',
  AcceptedRisk = 'AcceptedRisk',
}

export enum ConfidenceLevel {
  High = 'High',
  Medium = 'Medium',
  Low = 'Low',
}

export enum ServiceType {
  QuickCheck = 'QuickCheck',
  WebsiteAssessment = 'WebsiteAssessment',
  ApiAssessment = 'ApiAssessment',
  CodeReview = 'CodeReview',
  ContinuousRetainer = 'ContinuousRetainer',
}

export enum WorkspaceSection {
  Commercial = 'commercial',
  FileAnalyzer = 'file-analyzer',
  WebsiteChecker = 'website-checker',
  Assessments = 'assessments',
}

export interface FindingItem {
  id: string;
  title: string;
  asset: string;
  location: string;
  severity: SeverityLevel;
  confidence: ConfidenceLevel;
  impact: string;
  sanitizedEvidence: string;
  reproductionSteps: string;
  remediation: string;
  reference: string;
  status: FindingStatus;
  owner: string;
  dueDate: string;
  detectedAt: string;
}

export interface FileScanRecord {
  id: string;
  fileName: string;
  claimedExtension: string;
  detectedFormat: string;
  extensionMismatch: boolean;
  sizeBytes: number;
  sha256: string;
  isEncrypted: boolean;
  riskIndicator: number;
  maxSeverity: SeverityLevel;
  findings: FindingItem[];
  extractedUrlsCount: number;
  metadataFlags: string[];
  consentAcceptedAt: string;
  scannedAt: string;
  filePurged: boolean;
  purgedAt?: string;
}

export interface WebsiteHeaderCheck {
  header: string;
  present: boolean;
  valuePreview: string;
  status: 'pass' | 'warn' | 'fail' | 'info';
  note: string;
}

export interface WebsiteAssetRecord {
  id: string;
  domain: string;
  verified: boolean;
  verificationMethod: 'DNS_TXT' | 'META_FILE';
  verificationToken: string;
  ownerConfirmed: boolean;
  verifiedAt?: string;
  lastScannedAt?: string;
  scanStatus: 'pending_verification' | 'verified_ready' | 'completed' | 'error';
  errorMessage?: string;
  httpsSupported?: boolean;
  redirectsToHttps?: boolean;
  statusCode?: number;
  responseTimeMs?: number;
  headerChecks: WebsiteHeaderCheck[];
  findings: FindingItem[];
}

export interface AuthorizationScope {
  clientName: string;
  approverName: string;
  approverContact: string;
  allowedAssets: string[];
  excludedAssets: string[];
  environment: 'Production (Thụ động)' | 'Staging / UAT' | 'File Workspace';
  rateLimitRps: number;
  emergencyStopContact: string;
  retentionDays: number;
  roeSigned: boolean;
  signedAt: string;
}

export interface AssessmentProject {
  id: string;
  projectName: string;
  serviceType: ServiceType;
  isSampleData: boolean;
  status: 'Tiếp nhận' | 'Đang kiểm tra' | 'Chờ khắc phục' | 'Đang Retest' | 'Hoàn tất';
  contractValueVnd: number;
  estimatedAnalystHours: number;
  createdAt: string;
  targetDeliveryDate: string;
  authorization: AuthorizationScope;
  findings: FindingItem[];
  retestRequestedCount: number;
  notes: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
}

export interface QuoteInput {
  serviceType: ServiceType;
  assetCount: number;
  includeRetest: boolean;
  expressDelivery: boolean;
  monthlyRetainer: boolean;
}

export interface QuoteBreakdown {
  serviceLabel: string;
  basePriceVnd: number;
  extraAssetsVnd: number;
  retestVnd: number;
  expressSurchargeVnd: number;
  totalPriceVnd: number;
  recurringMonthlyVnd: number;
  estimatedAnalystHours: number;
  estimatedInfraCostVnd: number;
  projectedGrossMarginVnd: number;
  projectedMarginPercent: number;
  slaDays: number;
  deliverables: string[];
}

export interface LeadOrderInput {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  targetAsset: string;
  serviceType: ServiceType;
  assetCount: number;
  includeRetest: boolean;
  expressDelivery: boolean;
  monthlyRetainer: boolean;
  notes: string;
}
