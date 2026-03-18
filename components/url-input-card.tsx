"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { prefersReducedMotion } from "@/lib/motion";

export function UrlInputCard() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const trimmed = url.trim();
    if (!trimmed) {
      setError("Please enter a URL.");
      return;
    }

    let normalized = trimmed;
    if (!/^https?:\/\//i.test(normalized)) {
      normalized = "https://" + normalized;
    }

    try {
      const parsed = new URL(normalized);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setError("Only http and https URLs are supported.");
        return;
      }
    } catch {
      setError("That doesn't look like a valid URL.");
      return;
    }

    if (prefersReducedMotion()) {
      router.push("/results?url=" + encodeURIComponent(normalized));
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      router.push("/results?url=" + encodeURIComponent(normalized));
    }, 160);
  }

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3" aria-busy={isSubmitting}>
          <div className="group flex gap-2">
            <Input
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="url"
              spellCheck={false}
              autoFocus
              placeholder="Paste a website URL"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={isSubmitting}
              className="h-12 flex-1 text-base transition-shadow duration-200 group-focus-within:shadow-sm motion-reduce:transition-none"
            />
            <Button
              type="submit"
              className="h-12 px-5 transition-transform duration-150 motion-safe:active:scale-[0.98] motion-reduce:transition-none"
              disabled={isSubmitting}
            >
              Analyze
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </form>
      </CardContent>
    </Card>
  );
}
