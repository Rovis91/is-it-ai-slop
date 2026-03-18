"use client";

import { Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { AnalysisHeader } from "@/components/analysis-header";
import { RadarChartCard } from "@/components/radar-chart-card";
import { CategoryGrid } from "@/components/category-grid";
import { IssueAccordion } from "@/components/issue-accordion";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { AnalysisResult, AnalysisError } from "@/lib/types";

type SeverityFilter = "all" | "critical" | "warning" | "info";

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "default" : "outline"}
      onClick={onClick}
      className="h-8 rounded-full px-3 text-xs"
    >
      {children}
    </Button>
  );
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const url = searchParams.get("url") ?? "";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [severity, setSeverity] = useState<SeverityFilter>("all");
  const [showPassed, setShowPassed] = useState(false);

  let domain = "";
  try {
    domain = new URL(url).hostname;
  } catch {
    domain = url;
  }

  const runAnalysis = useCallback(() => {
    if (!url) {
      setError("No URL provided. Please go back and enter a URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const controller = new AbortController();

    async function analyze() {
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
          signal: controller.signal,
        });

        const data: AnalysisResult | AnalysisError = await res.json();

        if ("error" in data) {
          setError(data.error);
        } else {
          setResult(data);
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("Something went wrong while analyzing the site. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    analyze();
    return () => controller.abort();
  }, [url]);

  useEffect(() => {
    runAnalysis();
  }, [runAnalysis]);

  if (loading) {
    return <LoadingSkeleton domain={domain} />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 pt-6 text-center">
            <AlertCircle className="size-10 text-destructive" />
            <p className="text-lg font-semibold text-destructive">Analysis failed</p>
            {domain && (
              <p className="text-sm font-medium text-foreground">
                Could not analyze {domain}
              </p>
            )}
            <p className="text-sm text-muted-foreground">{error}</p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={runAnalysis}>
                Retry
              </Button>
              <Link href="/">
                <Button variant="ghost">Try another URL</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!result) return null;

  const failedCount = result.categories.reduce(
    (acc, cat) => acc + cat.issues.filter((i) => !i.passed).length,
    0,
  );

  const visibleFailedCount = result.categories.reduce((acc, cat) => {
    const failed = cat.issues.filter((i) => !i.passed);
    const filtered =
      severity === "all" ? failed : failed.filter((i) => i.severity === severity);
    return acc + filtered.length;
  }, 0);

  const visiblePassedCount = showPassed
    ? result.categories.reduce((acc, cat) => {
        const passed = cat.issues.filter((i) => i.passed);
        return acc + passed.length;
      }, 0)
    : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
      <AnalysisHeader
        url={result.url}
        overallScore={result.overallScore}
        verdict={result.verdict}
        analyzedAt={result.analyzedAt}
      />
      <RadarChartCard categories={result.categories} />
      <CategoryGrid categories={result.categories} />
      <IssueAccordion
        categories={result.categories}
        severity={severity}
        showPassed={showPassed}
      />
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <ResultsContent />
    </Suspense>
  );
}
