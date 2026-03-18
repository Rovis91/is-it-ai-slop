import { Card, CardContent } from "@/components/ui/card";
import type { CategoryResult } from "@/lib/types";

interface CategoryGridProps {
  categories: CategoryResult[];
}

function scoreBorderColor(score: number): string {
  if (score >= 80) return "border-l-green-500";
  if (score >= 60) return "border-l-amber-500";
  if (score >= 40) return "border-l-orange-500";
  return "border-l-red-500";
}

function scoreTextColor(score: number): string {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-amber-600";
  if (score >= 40) return "text-orange-600";
  return "text-red-600";
}

export function CategoryGrid({ categories }: CategoryGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {categories.map((cat, idx) => {
        const passedCount = cat.issues.filter((i) => i.passed).length;
        const totalCount = cat.issues.length;

        return (
          <Card
            key={cat.id}
            className={`border-l-4 ${scoreBorderColor(cat.score)} transition-transform duration-200 ease-out anim-fade-rise-sm motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md motion-reduce:transition-none`}
            style={{ animationDelay: `${160 + idx * 36}ms` }}
          >
            <CardContent className="flex flex-col items-center py-4">
              <span className={`text-3xl font-bold ${scoreTextColor(cat.score)}`}>
                {cat.score}
              </span>
              <span className="mt-1 text-xs font-medium text-muted-foreground">{cat.label}</span>
              <span className="mt-0.5 text-[10px] text-muted-foreground">
                {passedCount}/{totalCount} passed
              </span>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
