import type { CategoryId, CategoryResult, CheckResult } from "@/lib/types";

const CATEGORY_WEIGHTS: Record<CategoryId, number> = {
  security: 0.25,
  seo: 0.20,
  performance: 0.20,
  accessibility: 0.20,
  aislop: 0.15,
};

export function categoryScore(checks: CheckResult[]): number {
  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  if (total === 0) return 0;
  const earned = checks
    .filter((c) => c.passed)
    .reduce((sum, c) => sum + c.weight, 0);
  return Math.round((earned / total) * 100);
}

export function overallScore(categories: CategoryResult[]): number {
  return Math.round(
    categories.reduce(
      (sum, cat) => sum + cat.score * CATEGORY_WEIGHTS[cat.id],
      0
    )
  );
}

export function verdict(score: number): string {
  if (score >= 80) return "Solid Build";
  if (score >= 60) return "Needs Work";
  if (score >= 40) return "Likely AI Slop";
  return "Certified Slop";
}
