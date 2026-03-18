"use client";

import { XCircle, AlertTriangle, Info, ExternalLink } from "lucide-react";
import type { CheckResult } from "@/lib/types";

interface IssueRowProps {
  issue: CheckResult;
}

function SeverityIcon({ severity }: { severity: CheckResult["severity"] }) {
  switch (severity) {
    case "critical":
      return <XCircle className="size-4 shrink-0 text-red-500" />;
    case "warning":
      return <AlertTriangle className="size-4 shrink-0 text-amber-500" />;
    case "info":
      return <Info className="size-4 shrink-0 text-blue-400" />;
  }
}

function formatFixText(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded border border-border/60 bg-background/60 px-1 py-0.5 font-mono text-xs text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function IssueRow({ issue }: IssueRowProps) {
  return (
    <div className="flex gap-3 border-b border-border/70 py-3 transition-colors duration-200 ease-out last:border-b-0 motion-safe:hover:bg-muted/20">
      <div className="mt-0.5">
        <SeverityIcon severity={issue.severity} />
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold leading-snug">{issue.title}</p>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {issue.description}
        </p>
        <div className="mt-2 rounded-md border border-border/60 bg-muted/25 px-3 py-2 text-sm">
          <span className="font-semibold text-foreground">Fix: </span>
          <span className="text-foreground/80">{formatFixText(issue.fix)}</span>
        </div>
        {issue.docUrl && (
          <a
            href={issue.docUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            Learn more <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}
