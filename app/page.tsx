import { UrlInputCard } from "@/components/url-input-card";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 dark:bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06),transparent_60%)] bg-[radial-gradient(ellipse_at_top,rgba(0,0,0,0.04),transparent_60%)]">
      <div className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Is it AI Slop?
        </h1>
        <p className="text-lg text-muted-foreground">
          Instant website quality audit. No fluff.
        </p>
        <UrlInputCard />
        <p className="text-sm text-muted-foreground">
          No account needed &middot; No data stored &middot; Results in seconds
        </p>
      </div>
    </main>
  );
}
