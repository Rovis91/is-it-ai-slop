import { NextResponse } from "next/server";
import * as cheerio from "cheerio";
import { fetchUrl } from "@/lib/fetcher";
import { categoryScore, overallScore, verdict } from "@/lib/scoring";
import { runSecurityChecks } from "@/lib/analyzers/security";
import { runSeoChecks } from "@/lib/analyzers/seo";
import { runPerformanceChecks } from "@/lib/analyzers/performance";
import { runAccessibilityChecks } from "@/lib/analyzers/accessibility";
import { runAiSlopChecks } from "@/lib/analyzers/ai-slop";
import type { AnalysisError, AnalysisResult, CategoryResult } from "@/lib/types";

function isValidUrl(input: string): boolean {
  try {
    const parsed = new URL(input);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(req: Request): Promise<NextResponse<AnalysisResult | AnalysisError>> {
  try {
    const body = (await req.json()) as { url?: string };
    const url = body.url?.trim();

    if (!url || !isValidUrl(url)) {
      return NextResponse.json(
        { error: "Invalid URL. Please provide a valid http or https URL.", code: "INVALID_URL" as const },
        { status: 400 }
      );
    }

    let fetchResult;
    try {
      fetchResult = await fetchUrl(url);
    } catch (err: unknown) {
      const fetchErr = err as { code?: string; message?: string };
      if (fetchErr.code === "TIMEOUT") {
        return NextResponse.json(
          { error: "The website took too long to respond.", code: "TIMEOUT" as const },
          { status: 504 }
        );
      }
      return NextResponse.json(
        { error: fetchErr.message ?? "Failed to fetch the URL.", code: "FETCH_FAILED" as const },
        { status: 502 }
      );
    }

    const { html, headers, responseTime, finalUrl } = fetchResult;
    const $ = cheerio.load(html);

    const securityChecks = runSecurityChecks(headers, finalUrl, $);
    const seoChecks = runSeoChecks($, finalUrl);
    const performanceChecks = runPerformanceChecks(html, $, headers, responseTime);
    const accessibilityChecks = runAccessibilityChecks($);
    const aiSlopChecks = runAiSlopChecks($);

    const categories: CategoryResult[] = [
      { id: "security", label: "Security", score: categoryScore(securityChecks), issues: securityChecks },
      { id: "seo", label: "SEO", score: categoryScore(seoChecks), issues: seoChecks },
      { id: "performance", label: "Performance", score: categoryScore(performanceChecks), issues: performanceChecks },
      { id: "accessibility", label: "Accessibility", score: categoryScore(accessibilityChecks), issues: accessibilityChecks },
      { id: "aislop", label: "AI Slop Quality", score: categoryScore(aiSlopChecks), issues: aiSlopChecks },
    ];

    const overall = overallScore(categories);

    const result: AnalysisResult = {
      url: finalUrl,
      analyzedAt: new Date().toISOString(),
      overallScore: overall,
      verdict: verdict(overall),
      categories,
    };

    return NextResponse.json(result);
  } catch (err: unknown) {
    console.error("Analysis error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred during analysis.", code: "INTERNAL" as const },
      { status: 500 }
    );
  }
}
