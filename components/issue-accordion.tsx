"use client";

import { CheckCircle2 } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { IssueRow } from "@/components/issue-row";
import type { CategoryResult, CheckResult } from "@/lib/types";

type SeverityFilter = "all" | "critical" | "warning" | "info";

interface IssueAccordionProps {
  categories: CategoryResult[];
  severity: SeverityFilter;
  showPassed: boolean;
}

function PassedRow({ issue }: { issue: CheckResult }) {
  return (
    <div className="flex items-center gap-3 border-b border-border py-2 last:border-b-0 opacity-70">
      <CheckCircle2 className="size-4 shrink-0 text-green-500" />
      <span className="text-sm text-muted-foreground">{issue.title}</span>
    </div>
  );
}

export function IssueAccordion({ categories, severity, showPassed }: IssueAccordionProps) {
  return (
    <Accordion multiple className="w-full anim-fade-rise-sm">
      {categories.map((cat) => {
        const failed = cat.issues.filter((i) => !i.passed);
        const passed = cat.issues.filter((i) => i.passed);
        const failedFiltered =
          severity === "all" ? failed : failed.filter((i) => i.severity === severity);
        const criticalCount = failedFiltered.filter((i) => i.severity === "critical").length;
        const warningCount = failedFiltered.filter((i) => i.severity === "warning").length;
        const infoCount = failedFiltered.filter((i) => i.severity === "info").length;

        return (
          <AccordionItem key={cat.id} value={cat.id}>
            <AccordionTrigger className="text-left">
              <span className="flex flex-1 items-center gap-2">
                <span className="font-medium">{cat.label}</span>
                {failedFiltered.length > 0 ? (
                  <span className="flex items-center gap-2 text-xs">
                    {criticalCount > 0 && (
                      <span className="flex items-center gap-1 text-red-500">
                        <span className="inline-block size-1.5 rounded-full bg-red-500" />
                        {criticalCount} critical
                      </span>
                    )}
                    {warningCount > 0 && (
                      <span className="flex items-center gap-1 text-amber-500">
                        <span className="inline-block size-1.5 rounded-full bg-amber-500" />
                        {warningCount} warning{warningCount !== 1 ? "s" : ""}
                      </span>
                    )}
                    {infoCount > 0 && (
                      <span className="flex items-center gap-1 text-blue-400">
                        <span className="inline-block size-1.5 rounded-full bg-blue-400" />
                        {infoCount} info
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-xs text-green-600">All checks passed</span>
                )}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              {failedFiltered.length > 0 ? (
                <div>
                  {failedFiltered.map((issue) => (
                    <IssueRow key={issue.id} issue={issue} />
                  ))}
                  {showPassed && passed.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        Passed ({passed.length})
                      </p>
                      <div className="mt-2">
                        {passed.map((issue) => (
                          <PassedRow key={issue.id} issue={issue} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <p className="mb-2 text-sm text-green-600">
                    &#10003; All {cat.issues.length} checks passed.
                  </p>
                  {showPassed &&
                    passed.map((issue) => <PassedRow key={issue.id} issue={issue} />)}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
