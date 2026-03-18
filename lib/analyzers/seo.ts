import type { CheerioAPI } from "cheerio";
import type { CheckResult } from "@/lib/types";

export function runSeoChecks($: CheerioAPI, url: string): CheckResult[] {
  const results: CheckResult[] = [];

  // Title
  const titleEl = $("title");
  const titleText = titleEl.text().trim();
  const titleLen = titleText.length;
  const titlePassed = titleEl.length > 0 && titleLen >= 10 && titleLen <= 70;
  results.push({
    id: "title",
    title: "Page title",
    description: titleEl.length === 0
      ? "No <title> tag found."
      : `Title is ${titleLen} characters: "${titleText.slice(0, 60)}${titleLen > 60 ? "…" : ""}"`,
    fix: "Add a unique <title> tag between 10 and 70 characters that describes the page content.",
    passed: titlePassed,
    severity: "critical",
    weight: 20,
  });

  // Meta description
  const metaDesc = $('meta[name="description"]').attr("content")?.trim() ?? "";
  const metaDescPassed = metaDesc.length > 10;
  results.push({
    id: "meta-desc",
    title: "Meta description",
    description: metaDescPassed
      ? `Meta description found (${metaDesc.length} chars).`
      : "Meta description is missing or too short.",
    fix: "Add <meta name=\"description\" content=\"...\"> with a compelling summary of 50–160 characters.",
    passed: metaDescPassed,
    severity: "warning",
    weight: 15,
  });

  // H1
  const h1Count = $("h1").length;
  const h1Passed = h1Count === 1;
  results.push({
    id: "h1",
    title: "Single H1 heading",
    description: h1Count === 0
      ? "No <h1> tag found."
      : h1Count === 1
        ? "Exactly one <h1> tag found."
        : `Found ${h1Count} <h1> tags — should be exactly one.`,
    fix: "Use exactly one <h1> element per page that describes the main content.",
    passed: h1Passed,
    severity: "warning",
    weight: 15,
  });

  // Canonical
  const hasCanonical = $('link[rel="canonical"]').length > 0;
  results.push({
    id: "canonical",
    title: "Canonical URL",
    description: hasCanonical
      ? "Canonical link tag found."
      : "No <link rel=\"canonical\"> tag found.",
    fix: `Add <link rel="canonical" href="${url}" /> to the <head>.`,
    passed: hasCanonical,
    severity: "info",
    weight: 10,
  });

  // Viewport
  const viewportContent = $('meta[name="viewport"]').attr("content") ?? "";
  const viewportPassed = viewportContent.includes("width=device-width");
  results.push({
    id: "viewport",
    title: "Viewport meta tag",
    description: viewportPassed
      ? "Viewport meta tag with width=device-width found."
      : "Missing or incorrect viewport meta tag.",
    fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1" /> to the <head>.',
    passed: viewportPassed,
    severity: "warning",
    weight: 15,
  });

  // Robots
  const robotsContent = $('meta[name="robots"]').attr("content")?.toLowerCase() ?? "";
  const robotsPassed = !robotsContent.includes("noindex");
  results.push({
    id: "robots",
    title: "Robots meta tag",
    description: robotsPassed
      ? "Page is not blocked from indexing."
      : "Page has a noindex directive — search engines won't index it.",
    fix: 'Remove noindex from the robots meta tag, or set <meta name="robots" content="index, follow" />.',
    passed: robotsPassed,
    severity: "critical",
    weight: 15,
  });

  // OG Tags
  const hasOgTitle = $('meta[property="og:title"]').length > 0;
  const hasOgDesc = $('meta[property="og:description"]').length > 0;
  const hasOgImage = $('meta[property="og:image"]').length > 0;
  const ogPassed = hasOgTitle && hasOgDesc;

  const missingOg: string[] = [];
  if (!hasOgTitle) missingOg.push("og:title");
  if (!hasOgDesc) missingOg.push("og:description");
  if (!hasOgImage) missingOg.push("og:image");

  let ogDescription: string;
  if (ogPassed && hasOgImage) {
    ogDescription = "All essential Open Graph tags are present (og:title, og:description, og:image).";
  } else if (ogPassed) {
    ogDescription = "og:title and og:description are present, but og:image is missing — social cards will lack a preview image.";
  } else {
    ogDescription = `Missing ${missingOg.join(", ")}.`;
  }

  results.push({
    id: "og-tags",
    title: "Open Graph tags",
    description: ogDescription,
    fix: 'Add <meta property="og:title">, <meta property="og:description">, and <meta property="og:image"> for rich social previews. og:image is critical for engagement on social platforms.',
    passed: ogPassed,
    severity: "info",
    weight: 10,
  });

  return results;
}
