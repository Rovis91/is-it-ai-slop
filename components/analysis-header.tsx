import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface AnalysisHeaderProps {
  url: string;
  overallScore: number;
  verdict: string;
  analyzedAt: string;
}

function verdictColor(score: number): string {
  if (score >= 80) return "bg-green-500 hover:bg-green-600";
  if (score >= 60) return "bg-amber-500 hover:bg-amber-600";
  if (score >= 40) return "bg-orange-500 hover:bg-orange-600";
  return "bg-red-500 hover:bg-red-600";
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-amber-600";
  if (score >= 40) return "text-orange-600";
  return "text-red-600";
}

export function AnalysisHeader({ url, overallScore, verdict, analyzedAt }: AnalysisHeaderProps) {
  let domain: string;
  try {
    domain = new URL(url).hostname;
  } catch {
    domain = url;
  }

  const time = new Date(analyzedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card>
      <CardContent className="flex flex-col-reverse items-center gap-4 sm:flex-row sm:items-center">
        <div className="flex-1 text-center sm:text-left">
          <p className="text-sm text-muted-foreground">Analyzed at {time}</p>
          <h1 className="mt-1 text-2xl font-bold">{domain}</h1>
          <Link
            href="/"
            className="mt-1 inline-block text-sm text-primary underline underline-offset-4 hover:text-primary/80"
          >
            Analyze another
          </Link>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className={`text-5xl font-extrabold ${scoreColor(overallScore)}`}>
            {overallScore}
          </span>
          <span className="text-sm text-muted-foreground">/100</span>
          <Badge className={`mt-1 ${verdictColor(overallScore)} text-white`}>
            {verdict}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
