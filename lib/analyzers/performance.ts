import type { CheerioAPI } from "cheerio";
import type { CheckResult } from "@/lib/types";

export function runPerformanceChecks(
  html: string,
  $: CheerioAPI,
  headers: Headers,
  responseTime: number
): CheckResult[] {
  const results: CheckResult[] = [];

  // Response time
  const timePassed = responseTime < 2000;
  results.push({
    id: "response-time",
    title: "Server response time",
    description: timePassed
      ? `Server responded in ${responseTime}ms.`
      : `Server response took ${responseTime}ms — over the 2s threshold.`,
    fix: `Server took ${responseTime}ms to respond (threshold: 2000ms). Common fixes: (1) enable server-side caching with Redis or Varnish, (2) use a CDN like Cloudflare or Vercel Edge, (3) optimize database queries if server-rendered.`,
    passed: timePassed,
    severity: "critical",
    weight: 20,
  });

  // Compression
  const encoding = headers.get("content-encoding")?.toLowerCase() ?? "";
  const compressionPassed = encoding.includes("gzip") || encoding.includes("br");
  results.push({
    id: "compression",
    title: "Response compression",
    description: compressionPassed
      ? `Response uses ${encoding} compression.`
      : "Response is not compressed with gzip or Brotli.",
    fix: "Enable Brotli or gzip compression. In Nginx: `gzip on; gzip_types text/html text/css application/javascript;`. In Vercel/Netlify: compression is automatic. In Express: use the `compression` middleware.",
    passed: compressionPassed,
    severity: "warning",
    weight: 20,
  });

  // Cache-Control
  const cacheControl = headers.get("cache-control")?.toLowerCase() ?? "";
  const cachePassed = cacheControl !== "" && !cacheControl.includes("no-store");
  results.push({
    id: "cache-control",
    title: "Cache-Control header",
    description: cachePassed
      ? "Cache-Control header is present and allows caching."
      : cacheControl === ""
        ? "No Cache-Control header found."
        : "Cache-Control is set to no-store — nothing will be cached.",
    fix: "Set a Cache-Control header. For dynamic pages: `Cache-Control: public, max-age=0, s-maxage=3600`. For static assets: `Cache-Control: public, max-age=31536000, immutable`.",
    passed: cachePassed,
    severity: "info",
    weight: 15,
  });

  // HTML size
  const htmlSize = html.length;
  const sizePassed = htmlSize < 200_000;
  results.push({
    id: "html-size",
    title: "HTML document size",
    description: sizePassed
      ? `HTML is ${Math.round(htmlSize / 1024)}KB.`
      : `HTML is ${Math.round(htmlSize / 1024)}KB — over the 200KB threshold.`,
    fix: "Reduce inline styles, scripts, and SVGs. Move large content to external files.",
    passed: sizePassed,
    severity: "warning",
    weight: 15,
  });

  // Script count
  const scriptCount = $("script[src]").length;
  const scriptsPassed = scriptCount < 10;
  results.push({
    id: "script-count",
    title: "External script count",
    description: scriptsPassed
      ? `Found ${scriptCount} external scripts.`
      : `Found ${scriptCount} external scripts — consider reducing to under 10.`,
    fix: "Bundle scripts together, remove unused libraries, and defer non-critical scripts.",
    passed: scriptsPassed,
    severity: "warning",
    weight: 15,
  });

  // Blocking scripts in <head>
  const blockingCount = $("head script[src]:not([defer]):not([async])").length;
  const blockingPassed = blockingCount === 0;
  results.push({
    id: "blocking-scripts",
    title: "Render-blocking scripts",
    description: blockingPassed
      ? "No render-blocking scripts in <head>."
      : `Found ${blockingCount} blocking script(s) in <head> without defer or async.`,
    fix: "Add defer or async attribute to all <script> tags in the <head>, or move them to the end of <body>.",
    passed: blockingPassed,
    severity: "warning",
    weight: 15,
  });

  return results;
}
