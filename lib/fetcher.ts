import type { FetchResult } from "@/lib/types";

const TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 500_000;
const USER_AGENT = "Mozilla/5.0 (compatible; IsItAISlop/1.0)";

export async function fetchUrl(url: string): Promise<FetchResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const start = Date.now();

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": USER_AGENT },
    });

    let html = await res.text();
    if (html.length > MAX_BODY_BYTES) {
      html = html.slice(0, MAX_BODY_BYTES);
    }

    const responseTime = Date.now() - start;

    return {
      html,
      headers: res.headers,
      status: res.status,
      responseTime,
      finalUrl: res.url,
    };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw { code: "TIMEOUT" as const, message: "Request timed out after 8 seconds" };
    }
    throw { code: "FETCH_FAILED" as const, message: err instanceof Error ? err.message : "Unknown fetch error" };
  } finally {
    clearTimeout(timeout);
  }
}
