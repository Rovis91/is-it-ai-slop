import type { CheerioAPI } from "cheerio";
import type { CheckResult } from "@/lib/types";

export function runSecurityChecks(
  headers: Headers,
  url: string,
  $?: CheerioAPI
): CheckResult[] {
  const results: CheckResult[] = [];

  // HTTPS
  const usesHttps = url.startsWith("https://");
  results.push({
    id: "https",
    title: "HTTPS enabled",
    description: usesHttps
      ? "Site is served over HTTPS."
      : "Site is not served over HTTPS — traffic is unencrypted.",
    fix: "Configure your server and DNS to serve all traffic over HTTPS. Use a free certificate from Let's Encrypt.",
    passed: usesHttps,
    severity: "critical",
    weight: 20,
    docUrl: "https://letsencrypt.org/getting-started/",
  });

  // HSTS
  const hsts = headers.get("strict-transport-security");
  const hstsMatch = hsts?.match(/max-age=(\d+)/);
  const hstsValid = !!hstsMatch && parseInt(hstsMatch[1], 10) > 0;
  results.push({
    id: "hsts",
    title: "Strict-Transport-Security header",
    description: hstsValid
      ? "HSTS header is present with a valid max-age."
      : "Missing or invalid Strict-Transport-Security header.",
    fix: "Add the header: `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`",
    passed: hstsValid,
    severity: "warning",
    weight: 15,
    docUrl: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security",
  });

  // CSP or X-Frame-Options
  const cspValue = headers.get("content-security-policy") ?? "";
  const hasXfo = !!headers.get("x-frame-options");
  const hasCsp = cspValue !== "";
  const cspLower = cspValue.toLowerCase();
  const cspIsWeak =
    hasCsp &&
    ((cspLower.includes("'unsafe-inline'") && cspLower.includes("'unsafe-eval'")) ||
      /default-src\s+\*/.test(cspLower) ||
      /script-src\s+\*/.test(cspLower));
  const cspPassed = (hasCsp && !cspIsWeak) || hasXfo;

  let cspDescription: string;
  if (!hasCsp && !hasXfo) {
    cspDescription = "Neither Content-Security-Policy nor X-Frame-Options header found.";
  } else if (cspIsWeak) {
    cspDescription = "CSP header is present but too permissive (contains unsafe-inline + unsafe-eval or wildcard sources).";
  } else {
    cspDescription = "CSP or X-Frame-Options header is present with meaningful restrictions.";
  }

  results.push({
    id: "csp",
    title: "Content-Security-Policy or X-Frame-Options",
    description: cspDescription,
    fix: "Add a Content-Security-Policy header. A safe starting point: `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'`. Also add `X-Frame-Options: DENY` to prevent clickjacking.",
    passed: cspPassed,
    severity: "warning",
    weight: 15,
    docUrl: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP",
  });

  // X-Content-Type-Options
  const xcto = headers.get("x-content-type-options");
  const xctoPassed = xcto?.toLowerCase() === "nosniff";
  results.push({
    id: "xcto",
    title: "X-Content-Type-Options: nosniff",
    description: xctoPassed
      ? "X-Content-Type-Options is set to nosniff."
      : "X-Content-Type-Options header is missing or not set to nosniff.",
    fix: "Add the header: `X-Content-Type-Options: nosniff`",
    passed: xctoPassed,
    severity: "info",
    weight: 10,
  });

  // Referrer-Policy
  const hasReferrer = !!headers.get("referrer-policy");
  results.push({
    id: "referrer",
    title: "Referrer-Policy header",
    description: hasReferrer
      ? "Referrer-Policy header is present."
      : "Missing Referrer-Policy header.",
    fix: "Add the header: `Referrer-Policy: strict-origin-when-cross-origin`",
    passed: hasReferrer,
    severity: "info",
    weight: 10,
  });

  // Permissions-Policy
  const hasPermissionsPolicy = !!headers.get("permissions-policy");
  results.push({
    id: "permissions-policy",
    title: "Permissions-Policy header",
    description: hasPermissionsPolicy
      ? "Permissions-Policy header is present."
      : "Missing Permissions-Policy header — browser features like camera and microphone are unrestricted.",
    fix: "Add the header: `Permissions-Policy: camera=(), microphone=(), geolocation=()` to restrict access to sensitive browser features.",
    passed: hasPermissionsPolicy,
    severity: "info",
    weight: 10,
    docUrl: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy",
  });

  // Info leak (Server / X-Powered-By)
  const serverHeader = headers.get("server") ?? "";
  const poweredBy = headers.get("x-powered-by") ?? "";
  const GENERIC_SERVERS = ["nginx", "apache", "cloudflare", "cloudfront"];
  const serverBase = serverHeader.toLowerCase().split("/")[0].trim();
  const hasVersionNumber = /\d+\.\d+/.test(serverHeader);
  const leaksInfo =
    poweredBy !== "" ||
    (serverHeader !== "" && (!GENERIC_SERVERS.includes(serverBase) || hasVersionNumber));

  const leakedValue = poweredBy || serverHeader;
  let infoLeakFix = "Remove the X-Powered-By header and set Server to a generic value or remove it entirely.";
  if (poweredBy.toLowerCase().includes("express")) {
    infoLeakFix = "In Express, add `app.disable('x-powered-by')` near the top of your app setup.";
  } else if (hasVersionNumber && GENERIC_SERVERS.includes(serverBase)) {
    infoLeakFix = `In your ${serverBase} config, add \`server_tokens off;\` to hide the version number.`;
  }

  results.push({
    id: "info-leak",
    title: "Server / X-Powered-By information leak",
    description: leaksInfo
      ? `Server header or X-Powered-By reveals technology details (${leakedValue}).`
      : "No detailed technology information leaked via headers.",
    fix: infoLeakFix,
    passed: !leaksInfo,
    severity: "warning",
    weight: 15,
  });

  // Cookies
  const AUTH_COOKIE_PATTERNS = /session|token|auth|sid|jwt/i;
  let cookiesPassed = true;
  const setCookies = headers.getSetCookie?.() ?? [];
  for (const cookie of setCookies) {
    const name = cookie.split("=")[0].trim();
    if (AUTH_COOKIE_PATTERNS.test(name)) {
      const lower = cookie.toLowerCase();
      if (
        !lower.includes("secure") ||
        !lower.includes("httponly") ||
        !lower.includes("samesite")
      ) {
        cookiesPassed = false;
        break;
      }
    }
  }
  results.push({
    id: "cookies",
    title: "Secure cookie attributes",
    description: cookiesPassed
      ? "Auth-related cookies have Secure, HttpOnly, and SameSite attributes."
      : "Auth-related cookies are missing Secure, HttpOnly, or SameSite flags.",
    fix: "Set Secure, HttpOnly, and SameSite=Strict (or Lax) on all authentication-related cookies.",
    passed: cookiesPassed,
    severity: "warning",
    weight: 15,
  });

  // Mixed content (only on HTTPS pages with DOM access)
  if (usesHttps && $) {
    const httpScripts = $("script[src^='http:']").length;
    const httpLinks = $("link[href^='http:']").length;
    const httpImages = $("img[src^='http:']").length;
    const mixedCount = httpScripts + httpLinks + httpImages;
    const mixedPassed = mixedCount === 0;
    results.push({
      id: "mixed-content",
      title: "Mixed content",
      description: mixedPassed
        ? "No HTTP resources loaded on this HTTPS page."
        : `Found ${mixedCount} resource(s) loaded over HTTP on an HTTPS page (${httpScripts} scripts, ${httpLinks} stylesheets, ${httpImages} images).`,
      fix: "Change all resource URLs from http:// to https://, or use protocol-relative URLs (//).",
      passed: mixedPassed,
      severity: "warning",
      weight: 15,
    });
  }

  return results;
}
