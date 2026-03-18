export type Severity = "critical" | "warning" | "info";

export type FetchErrorCode = "FETCH_FAILED" | "INVALID_URL" | "TIMEOUT" | "INTERNAL";

export type CategoryId = "security" | "seo" | "performance" | "accessibility" | "aislop";

export interface CheckResult {
  id: string;
  title: string;
  description: string;
  fix: string;
  passed: boolean;
  severity: Severity;
  weight: number;
  docUrl?: string;
}

export interface CategoryResult {
  id: CategoryId;
  label: string;
  score: number;
  issues: CheckResult[];
}

export interface AnalysisResult {
  url: string;
  analyzedAt: string;
  overallScore: number;
  verdict: string;
  categories: CategoryResult[];
}

export interface AnalysisError {
  error: string;
  code: FetchErrorCode;
}

export interface FetchResult {
  html: string;
  headers: Headers;
  status: number;
  responseTime: number;
  finalUrl: string;
}
