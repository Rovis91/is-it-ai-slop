"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function UrlInputCard() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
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

    router.push("/results?url=" + encodeURIComponent(normalized));
  }

  return (
    <Card className="w-full max-w-xl">
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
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
              className="h-12 flex-1 text-base transition-shadow duration-200 group-focus-within:shadow-sm"
            />
            <Button type="submit" className="h-12 px-5">
              Analyze
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </form>
      </CardContent>
    </Card>
  );
}
