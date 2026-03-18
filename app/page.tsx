import { UrlInputCard } from "@/components/url-input-card";

export default function HomePage() {
  return (
    <main className="hero-surface flex min-h-screen flex-col items-center justify-center px-4">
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
