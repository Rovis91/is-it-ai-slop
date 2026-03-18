import type { CheerioAPI } from "cheerio";
import type { CheckResult } from "@/lib/types";

export function runAccessibilityChecks($: CheerioAPI): CheckResult[] {
  const results: CheckResult[] = [];

  // Lang attribute
  const lang = $("html").attr("lang")?.trim();
  results.push({
    id: "lang",
    title: "HTML lang attribute",
    description: lang
      ? `<html lang="${lang}"> is set.`
      : "No lang attribute on <html> element.",
    fix: 'Add a lang attribute to the <html> tag, e.g. <html lang="en">.',
    passed: !!lang,
    severity: "critical",
    weight: 15,
  });

  // Image alt attributes
  const images = $("img");
  let missingAlt = 0;
  let emptyAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined) {
      missingAlt++;
    } else if (alt === "") {
      emptyAlt++;
    }
  });
  const imgPassed = missingAlt === 0;
  const totalImages = images.length;
  const suspiciousEmpty = totalImages > 0 && emptyAlt > totalImages / 2;

  let imgDescription: string;
  if (imgPassed && !suspiciousEmpty) {
    imgDescription = `All ${totalImages} images have alt attributes.`;
  } else if (imgPassed && suspiciousEmpty) {
    imgDescription = `All images have alt attributes, but ${emptyAlt} of ${totalImages} use alt="" — some may be incorrectly marked as decorative.`;
  } else {
    imgDescription = `${missingAlt} of ${totalImages} images are missing alt attributes.${emptyAlt > 0 ? ` ${emptyAlt} more use empty alt="".` : ""}`;
  }

  results.push({
    id: "img-alt",
    title: "Image alt attributes",
    description: imgDescription,
    fix: "Add descriptive alt text to every <img> tag. Use alt=\"\" only for purely decorative images, not as a shortcut.",
    passed: imgPassed,
    severity: "warning",
    weight: 25,
    docUrl: "https://web.dev/learn/accessibility/images",
  });

  // Form labels
  const inputs = $("input:not([type='hidden']):not([type='submit']):not([type='button'])");
  let orphanedInputs = 0;
  inputs.each((_, el) => {
    const id = $(el).attr("id");
    const ariaLabel = $(el).attr("aria-label");
    const ariaLabelledBy = $(el).attr("aria-labelledby");
    const hasWrappingLabel = $(el).closest("label").length > 0;
    const hasLinkedLabel = id ? $(`label[for="${id}"]`).length > 0 : false;
    if (!ariaLabel && !ariaLabelledBy && !hasWrappingLabel && !hasLinkedLabel) {
      orphanedInputs++;
    }
  });
  const formPassed = orphanedInputs === 0;
  results.push({
    id: "form-labels",
    title: "Form input labels",
    description: formPassed
      ? "All form inputs have associated labels."
      : `${orphanedInputs} input(s) lack an associated <label>, aria-label, or aria-labelledby.`,
    fix: "Associate every <input> with a <label for=\"...\"> or wrap it in a <label>, or use aria-label.",
    passed: formPassed,
    severity: "warning",
    weight: 20,
  });

  // Heading order
  const headings = $("h1, h2, h3, h4, h5, h6")
    .map((_, el) => parseInt(el.tagName[1], 10))
    .get() as number[];
  let headingOrderPassed = true;
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] - headings[i - 1] > 1) {
      headingOrderPassed = false;
      break;
    }
  }
  results.push({
    id: "heading-order",
    title: "Heading level order",
    description: headingOrderPassed
      ? "Heading levels follow a logical order (no skips)."
      : "Heading levels skip one or more levels (e.g. h1 to h3).",
    fix: "Ensure headings follow a sequential order: h1 → h2 → h3, without skipping levels.",
    passed: headingOrderPassed,
    severity: "info",
    weight: 20,
    docUrl: "https://web.dev/learn/accessibility/structure",
  });

  // Link text
  const WEAK_LINK_TEXT = ["click here", "here", "read more", "more", "link"];
  const links = $("a");
  let badLinks = 0;
  links.each((_, el) => {
    const text = $(el).text().trim().toLowerCase();
    if (text === "" || WEAK_LINK_TEXT.includes(text)) {
      badLinks++;
    }
  });
  const linkPassed = badLinks === 0;
  results.push({
    id: "link-text",
    title: "Descriptive link text",
    description: linkPassed
      ? "All links have meaningful, descriptive text."
      : `${badLinks} link(s) have empty or generic text like "click here".`,
    fix: "Replace vague link text with descriptive phrases that explain where the link goes.",
    passed: linkPassed,
    severity: "warning",
    weight: 20,
  });

  return results;
}
