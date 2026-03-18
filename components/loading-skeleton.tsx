import { Card, CardContent } from "@/components/ui/card";

interface LoadingSkeletonProps {
  domain?: string;
}

export function LoadingSkeleton({ domain }: LoadingSkeletonProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="text-center">
        <p className="text-lg text-muted-foreground">
          Analyzing {domain ? <span className="font-semibold">{domain}</span> : "site"}...
        </p>
        <p className="mt-1 text-xs text-muted-foreground">This usually takes 3-8 seconds</p>
      </div>
      <Card>
        <CardContent className="flex items-center justify-between gap-4 pt-6">
          <div className="space-y-2">
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="h-12 w-16 animate-pulse rounded bg-muted" />
            <div className="h-5 w-20 animate-pulse rounded bg-muted" />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex items-center justify-center pt-6">
          <div className="h-[300px] w-[300px] animate-pulse rounded-2xl bg-muted" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="flex flex-col items-center py-4">
              <div className="h-8 w-12 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-3 w-16 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded bg-muted" />
        ))}
      </div>
    </div>
  );
}
