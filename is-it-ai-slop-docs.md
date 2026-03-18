# Is it AI Slop? — Full MVP Documentation

> Build target: One evening. Stack: Next.js 14, TypeScript, shadcn/ui, Recharts, Cheerio.

---

## Table of Contents

1. [Product Requirements Document (PRD)](#1-product-requirements-document)
2. [Technical Architecture Document](#2-technical-architecture-document)
3. [Backend Workflow & Analysis Pipeline](#3-backend-workflow--analysis-pipeline)
4. [Frontend Pages & Components](#4-frontend-pages--components)
5. [Scoring Model Design](#5-scoring-model-design)
6. [Folder Structure](#6-folder-structure)
7. [MVP Development Plan (Evening Build)](#7-mvp-development-plan)
8. [Future Improvements](#8-future-improvements)

---

## 1. Product Requirements Document

### 1.1 Product Overview

**Name:** Is it AI Slop?
**Tagline:** *Instant website quality audit. No fluff.*
**One-liner:** Paste a URL. Get an honest score. Know exactly what's broken.

### 1.2 Problem Statement

As AI-generated websites proliferate, it has become increasingly difficult to distinguish quality, human-crafted web properties from low-effort, template-driven, or AI-generated sites. Developers, clients, and investors need a fast, credible signal — not a 47-page audit report — to assess whether a website is production-grade or "slop."

### 1.3 Target Users

| User Type | Primary Need |
|---|---|
| Freelance developers | Audit client sites before/after work |
| Agency developers | Quick QA before launch |
| Technical founders | Evaluate competitor or vendor sites |
| Dev-curious marketers | Understand why their site underperforms |

### 1.4 Value Proposition

- **Speed:** Results in under 10 seconds, from a single URL
- **Credibility:** Professional, category-based breakdown with radar chart
- **Actionability:** Each flagged issue includes a plain-English fix
- **Shareability:** Screenshot-worthy result card

### 1.5 Core User Flow

```
1. User lands on homepage
2. User pastes a URL into the input field
3. User clicks "Analyze"
4. Loading state with progress indication (~3–8 seconds)
5. Results page renders:
   a. Overall score badge + verdict label
   b. Radar chart across 5 categories
   c. Per-category expandable issue list with severity + fix
6. User can analyze another URL (back to step 2)
```

### 1.6 Product Constraints (MVP)

- No user accounts
- No persistent storage of any kind
- No third-party analytics or backend services
- No sharing features
- Analysis must complete from a URL alone (no browser login, no JS execution dependency)
- Must run locally with `npm run dev`

### 1.7 Success Criteria (MVP)

- Analyzes any publicly accessible URL in under 10 seconds
- Produces meaningful, non-trivial results for real websites
- Renders correctly on desktop browsers (mobile is a nice-to-have, not required tonight)
- Zero runtime errors on happy path

---

## 2. Technical Architecture Document

### 2.1 Recommended Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | **Next.js 14 (App Router)** | API routes + React in one repo, zero config, fast dev |
| Language | **TypeScript** | Catch shape errors in check results early |
| HTML Parsing | **Cheerio** | jQuery-like, runs server-side, lightweight |
| HTTP Client | **Native fetch** (Node 18+) | No extra dependency |
| UI Components | **shadcn/ui** | Copy-paste components, no install overhead |
| Chart | **Recharts** | Best radar chart support in React ecosystem |
| Styling | **Tailwind CSS** | Ships with shadcn/ui |

### 2.2 Architecture Diagram

```
Browser (React)
     │
     │  POST /api/analyze  { url: "https://example.com" }
     ▼
Next.js API Route (/api/analyze/route.ts)
     │
     ├── fetch(url)  ──────────────────────────────────────────────┐
     │   (server-side, bypasses CORS)                              │
     │                                                             ▼
     │                                               Raw HTTP Response
     │                                               ├── Status code
     │                                               ├── Response headers
     │                                               ├── Response time (ms)
     │                                               └── HTML body
     │
     ├── HeaderAnalyzer.run(headers)
     ├── SeoAnalyzer.run(html, url)
     ├── PerformanceAnalyzer.run(html, headers, responseTime)
     ├── AccessibilityAnalyzer.run(html)
     └── AiSlopAnalyzer.run(html)
     │
     ▼
ScoreAggregator.compute(results[])
     │
     ▼
JSON Response:  { categories[], overallScore, verdict }
     │
     ▼
Browser renders RadarChart + IssueList
```

### 2.3 Key Architectural Decisions

**Why server-side fetch (not client-side)?**
CORS will block most direct browser fetches to third-party URLs. The Next.js API route acts as a server-side proxy — it fetches the target URL from the server, so no CORS issues. This is the fastest path to working cross-origin analysis without any external proxy service.

**Why no Puppeteer/Playwright?**
Puppeteer adds 150MB+ to the install, requires a Chromium binary, and takes 3–5 seconds cold start. For an evening build, it kills the schedule. All MVP checks are designed to work from raw HTML + headers alone. Puppeteer is explicitly scoped to v2.

**Why no database?**
Results are ephemeral per-request. No caching, no history, no user sessions. Every analyze request is stateless.

### 2.4 API Contract

**Request**
```
POST /api/analyze
Content-Type: application/json

{ "url": "https://example.com" }
```

**Response (success)**
```typescript
{
  url: string,
  analyzedAt: string,          // ISO timestamp
  overallScore: number,        // 0–100
  verdict: string,             // e.g. "Solid Build" | "Needs Work" | "Likely AI Slop" | "Certified Slop"
  categories: [
    {
      id: string,              // "security" | "seo" | "performance" | "accessibility" | "aislop"
      label: string,           // Display name
      score: number,           // 0–100
      issues: [
        {
          id: string,
          severity: "critical" | "warning" | "info",
          title: string,
          description: string,
          fix: string,
          passed: boolean
        }
      ]
    }
  ]
}
```

**Response (error)**
```typescript
{
  error: string,
  code: "FETCH_FAILED" | "INVALID_URL" | "TIMEOUT" | "INTERNAL"
}
```

---

## 3. Backend Workflow & Analysis Pipeline

### 3.1 Entry Point: `/api/analyze/route.ts`

```
1. Validate URL (must be http/https, parseable)
2. Fetch URL with 8-second timeout, following redirects
3. Record:
   - Final URL (after redirects)
   - Response status
   - Response headers (Map)
   - Response time (Date.now() delta)
   - HTML body text (max 500KB, truncate beyond)
4. Parse HTML with cheerio: const $ = cheerio.load(html)
5. Run all 5 analyzers in parallel: Promise.all([...])
6. Aggregate scores
7. Return JSON
```

### 3.2 Security Analyzer

**Input:** response headers, URL scheme
**Checks:**

| Check ID | What to detect | Pass condition | Weight |
|---|---|---|---|
| `https` | URL uses HTTPS | scheme === 'https' | 20 |
| `hsts` | Strict-Transport-Security header present | header exists, max-age > 0 | 15 |
| `csp` | Content-Security-Policy or X-Frame-Options present | either header exists | 15 |
| `xcto` | X-Content-Type-Options: nosniff | header === 'nosniff' | 10 |
| `referrer` | Referrer-Policy present | header exists | 10 |
| `info-leak` | Server / X-Powered-By reveal tech details | headers absent or generic | 15 |
| `cookies` | Set-Cookie headers have Secure + HttpOnly + SameSite | all present on any auth-looking cookie | 15 |

**Score formula:** `sum(passed_check.weight)` → normalized to 0–100

### 3.3 SEO Analyzer

**Input:** parsed HTML ($), URL
**Checks:**

| Check ID | What to detect | Pass condition | Weight |
|---|---|---|---|
| `title` | `<title>` present, 10–70 chars | exists and length in range | 20 |
| `meta-desc` | `<meta name="description">` present, non-empty | exists and content.length > 10 | 15 |
| `h1` | Exactly one `<h1>` | $('h1').length === 1 | 15 |
| `canonical` | `<link rel="canonical">` present | exists | 10 |
| `viewport` | `<meta name="viewport">` with device-width | exists with correct value | 15 |
| `robots` | Not noindex | meta robots !== noindex | 15 |
| `og-tags` | og:title + og:description present | both exist | 10 |

### 3.4 Performance Analyzer

**Input:** HTML, headers, responseTime (ms)
**Checks:**

| Check ID | What to detect | Pass condition | Weight |
|---|---|---|---|
| `response-time` | Server response < 2s | responseTime < 2000 | 20 |
| `compression` | Content-Encoding: gzip or br | header matches | 20 |
| `cache-control` | Cache-Control present on document | header exists, not no-store | 15 |
| `html-size` | HTML body < 200KB | body.length < 200000 | 15 |
| `script-count` | Fewer than 10 `<script src>` tags | count < 10 | 15 |
| `blocking-scripts` | Sync scripts in `<head>` | scripts in head have defer/async | 15 |

### 3.5 Accessibility Analyzer

**Input:** parsed HTML ($)
**Checks:**

| Check ID | What to detect | Pass condition | Weight |
|---|---|---|---|
| `lang` | `<html lang="...">` present | $('html').attr('lang') truthy | 15 |
| `img-alt` | All `<img>` have alt attribute | zero missing | 25 |
| `form-labels` | All inputs have associated label | zero orphaned inputs | 20 |
| `heading-order` | No skipped heading levels | no h1→h3 jumps etc | 20 |
| `link-text` | No "click here" or empty `<a>` text | none detected | 20 |

### 3.6 AI Slop Analyzer

**Input:** parsed HTML ($)
**Checks:**

| Check ID | What to detect | Pass condition | Weight |
|---|---|---|---|
| `boilerplate-text` | Framework defaults in visible text ("Vite + React", "Next.js App Router", "Just another WordPress") | none found | 20 |
| `lorem-ipsum` | Placeholder copy anywhere in DOM | none found | 20 |
| `semantic-html` | Ratio of semantic elements to total divs | ratio > 0.15 | 20 |
| `favicon` | `<link rel="icon">` or favicon.ico | exists | 10 |
| `builder-footprint` | "Generated by", "Powered by Webflow", "Created with Wix" in text/comments | none found | 15 |
| `thin-content` | Word count < 100 across entire page | wordCount >= 100 | 15 |

### 3.7 Score Aggregator

```typescript
const CATEGORY_WEIGHTS = {
  security:      0.25,
  seo:           0.20,
  performance:   0.20,
  accessibility: 0.20,
  aislop:        0.15,
};

overallScore = sum(category.score * CATEGORY_WEIGHTS[category.id])

// Verdict thresholds
>= 80  → "Solid Build"
>= 60  → "Needs Work"
>= 40  → "Likely AI Slop"
<  40  → "Certified Slop"
```

**Note on AI Slop score direction:** All category scores are quality scores (0 = worst, 100 = best). The overall score therefore represents *production readiness*. A low score means the site is sloppy. The product name reflects the verdict for low scores, not the score axis itself — this avoids a confusing inverted radar chart.

---

## 4. Frontend Pages & Components

### 4.1 Pages (App Router)

```
/                    → HomePage       (URL input)
/results?url=...     → ResultsPage    (analysis results — URL passed as query param,
                                       analysis re-runs on load, no stored state)
```

**Note:** Results are not stored. When the user lands on `/results?url=https://example.com`, the API call runs fresh. This keeps the architecture stateless without needing any sharing infrastructure.

### 4.2 Component Tree

```
app/
├── page.tsx                          → HomePage
│   └── <UrlInputCard>
│       ├── <Input> (shadcn)
│       └── <Button> "Analyze"
│
└── results/
    └── page.tsx                      → ResultsPage
        ├── <AnalysisHeader>          → URL, score badge, verdict label
        ├── <RadarChartCard>          → Recharts RadarChart (5 axes)
        ├── <CategoryGrid>            → 5 score cards (mini score + label)
        └── <IssueAccordion>          → shadcn Accordion, one section per category
            └── <IssueRow>            → severity icon, title, description, fix
```

### 4.3 HomePage

**Purpose:** Single focused entry point. URL input + call to action.

**Layout:**
```
[Logo / Name]
[Tagline]
[_________________________________] [Analyze →]
   Paste any URL to get started
[Three small trust-building lines: "No account needed · No data stored · Results in seconds"]
```

**Behavior:**
- On submit: validate URL format client-side
- Navigate to `/results?url=<encoded-url>`
- Input accepts Enter key

### 4.4 ResultsPage

**On mount:** calls `POST /api/analyze` with the URL from query params.

**States:**
1. **Loading** — skeleton UI with spinner, message: *"Analyzing [domain]..."*
2. **Error** — error card with reason (fetch failed, timeout, invalid URL)
3. **Success** — full results layout

**Results layout (top to bottom):**

```
┌──────────────────────────────────────────────┐
│ 🔎 example.com                    [Analyze another] │
│ Analyzed at 14:32 · 3.2s                           │
├──────────────────────────────────────────────┤
│                                              │
│    Overall Score: 67/100                     │
│    Verdict: "Needs Work"                     │
│                                              │
├──────────────────────────────────────────────┤
│                                              │
│          [Radar Chart — 5 axes]              │
│    Security / SEO / Perf / A11y / AI Slop    │
│                                              │
├──────────────────────────────────────────────┤
│  [Security 72]  [SEO 85]  [Perf 41]          │
│  [A11y 60]      [AI Slop 88]                 │
├──────────────────────────────────────────────┤
│  ▼ Security — 3 issues                       │
│    ● Missing HSTS header         [warning]   │
│      Add Strict-Transport-Security...        │
│    ● Server header leaks version [info]      │
│  ▼ Performance — 5 issues                    │
│    ● Response time 3.8s          [critical]  │
│  ...                                         │
└──────────────────────────────────────────────┘
```

### 4.5 Radar Chart Spec

- Library: `recharts` — `<RadarChart>`, `<Radar>`, `<PolarGrid>`, `<PolarAngleAxis>`
- 5 subjects: Security, SEO, Performance, Accessibility, AI Slop Quality
- Domain: [0, 100]
- Fill: semi-transparent brand color with stroke
- Size: 380×380 (centered in a card)
- Labels show score next to each axis label on hover

### 4.6 Issue Severity Colors

| Severity | Color | Icon |
|---|---|---|
| critical | red-500 | `✕` |
| warning | amber-500 | `⚠` |
| info | blue-400 | `ℹ` |
| passed | green-500 | `✓` |

Only **failed** checks are shown in the issue list. Passed checks are counted in a summary line: *"5 checks passed."*

---

## 5. Scoring Model Design

### 5.1 Check Result Shape

```typescript
interface CheckResult {
  id: string;
  title: string;
  description: string;      // What was found
  fix: string;              // How to fix it
  passed: boolean;
  severity: 'critical' | 'warning' | 'info';
  weight: number;           // 1–25, used in category score
}
```

### 5.2 Category Score Calculation

```typescript
function categoryScore(checks: CheckResult[]): number {
  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks
    .filter(c => c.passed)
    .reduce((sum, c) => sum + c.weight, 0);
  return Math.round((earned / total) * 100);
}
```

### 5.3 Overall Score

```typescript
const weights = { security: 0.25, seo: 0.20, performance: 0.20, accessibility: 0.20, aislop: 0.15 };

function overallScore(categories: Category[]): number {
  return Math.round(
    categories.reduce((sum, cat) => sum + cat.score * weights[cat.id], 0)
  );
}
```

### 5.4 Verdict Labels

| Score | Verdict | Badge Color |
|---|---|---|
| 80–100 | Solid Build | green |
| 60–79 | Needs Work | amber |
| 40–59 | Likely AI Slop | orange |
| 0–39 | Certified Slop | red |

### 5.5 Design Rationale

- Security is weighted highest (0.25) because it represents objective, binary, high-stakes failures
- AI Slop is weighted lowest (0.15) because its checks are heuristic rather than deterministic
- All weights sum to 1.0
- Category scores are on the same 0–100 scale as the overall, making the radar chart intuitive

---

## 6. Folder Structure

```
is-it-ai-slop/
├── app/
│   ├── layout.tsx                  # Root layout, fonts, metadata
│   ├── page.tsx                    # HomePage
│   ├── results/
│   │   └── page.tsx                # ResultsPage (reads ?url= param)
│   └── api/
│       └── analyze/
│           └── route.ts            # POST handler — orchestrates analysis
│
├── lib/
│   ├── analyzers/
│   │   ├── security.ts             # SecurityAnalyzer
│   │   ├── seo.ts                  # SeoAnalyzer
│   │   ├── performance.ts          # PerformanceAnalyzer
│   │   ├── accessibility.ts        # AccessibilityAnalyzer
│   │   └── ai-slop.ts              # AiSlopAnalyzer
│   ├── scoring.ts                  # categoryScore(), overallScore(), verdict()
│   ├── fetcher.ts                  # fetchWithTimeout(), extract response data
│   └── types.ts                    # All shared TypeScript interfaces
│
├── components/
│   ├── url-input-card.tsx          # Homepage URL form
│   ├── analysis-header.tsx         # Score badge + verdict + domain
│   ├── radar-chart-card.tsx        # Recharts radar chart wrapper
│   ├── category-grid.tsx           # Row of 5 mini score cards
│   ├── issue-accordion.tsx         # Expandable issue list
│   ├── issue-row.tsx               # Single issue with severity + fix
│   └── loading-skeleton.tsx        # Skeleton while analysis runs
│
├── components/ui/                  # shadcn/ui generated components
│   ├── button.tsx
│   ├── input.tsx
│   ├── card.tsx
│   ├── badge.tsx
│   └── accordion.tsx
│
├── public/
│   └── favicon.ico
│
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.ts
```

**Deliberately absent from MVP:**
- `db/` — no database
- `middleware.ts` — no auth
- `__tests__/` — no tests tonight
- `lib/cache.ts` — no caching layer

---

## 7. MVP Development Plan

### Prerequisites (do this first, 10 min)

```bash
npx create-next-app@latest is-it-ai-slop \
  --typescript --tailwind --app --no-src-dir
cd is-it-ai-slop
npx shadcn@latest init
npx shadcn@latest add card input button badge accordion
npm install cheerio recharts
```

### Phase 1 — Types & Fetcher (20 min)

**Goal:** Define all types, build the URL fetcher with timeout.

1. Create `lib/types.ts` — define `CheckResult`, `CategoryResult`, `AnalysisResult`
2. Create `lib/fetcher.ts`:
   - `fetchWithTimeout(url, timeoutMs = 8000)` using `AbortController`
   - Returns `{ html, headers, status, responseTime, finalUrl }`
   - Handle redirect following (fetch does this by default)
   - Truncate body at 500KB

### Phase 2 — Analyzers (45 min)

Build one analyzer at a time, each as a pure function:
```typescript
// Pattern for every analyzer:
export function runSecurityChecks(
  headers: Headers,
  url: string
): CheckResult[] { ... }
```

**Order to build (easiest → hardest):**
1. `security.ts` — pure header checks, 20 min
2. `seo.ts` — cheerio DOM queries, 10 min
3. `ai-slop.ts` — string matching + DOM ratios, 10 min
4. `performance.ts` — mixed headers + DOM, 5 min (simplest checks)
5. `accessibility.ts` — DOM checks, 5 min (subset of seo patterns)

**Tip:** For each analyzer, hardcode the check list as a `const CHECKS` array with `id`, `title`, `fix`, `weight`, `severity` — then just run the detection logic and set `passed: true/false`. This keeps each check easy to add/remove.

### Phase 3 — API Route (15 min)

`app/api/analyze/route.ts`:

```typescript
export async function POST(req: Request) {
  const { url } = await req.json();

  // 1. Validate URL
  // 2. fetchWithTimeout(url)
  // 3. cheerio.load(html)
  // 4. Promise.all([runSecurityChecks, runSeoChecks, ...])
  // 5. categoryScore() each result
  // 6. overallScore() + verdict()
  // 7. Return NextResponse.json(result)
}
```

Add basic error handling: catch fetch errors, return `{ error, code }`.

### Phase 4 — Frontend (45 min)

**Build in this order:**

1. `app/page.tsx` — URL input form (15 min)
   - Controlled input, validate on submit
   - `router.push('/results?url=' + encodeURIComponent(url))`

2. `components/radar-chart-card.tsx` — Radar chart (15 min)
   - Import from recharts, map category scores to radar data shape
   - Hardcode colors, test with mock data first

3. `app/results/page.tsx` — Results page (15 min)
   - Read `searchParams.url`
   - `useEffect` → fetch `/api/analyze`
   - Render loading → error → results states
   - Wire up all components

### Phase 5 — Polish (15 min)

- Add a proper page title and favicon
- Ensure error states are clear (bad URL, unreachable site)
- Test against 3 real URLs: a good site, a WordPress site, a Vite default
- Fix any obvious visual issues

### Total Estimated Time: ~2.5 hours

---

### Implementation Notes

**Fetcher timeout pattern:**
```typescript
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 8000);
try {
  const res = await fetch(url, {
    signal: controller.signal,
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IsItAISlop/1.0)' }
  });
  // ...
} finally {
  clearTimeout(timeout);
}
```

**Cheerio word count for thin-content check:**
```typescript
const text = $('body').text().replace(/\s+/g, ' ').trim();
const wordCount = text.split(' ').filter(Boolean).length;
```

**Semantic HTML ratio:**
```typescript
const semanticTags = ['header','main','footer','nav','article','section','aside'];
const semanticCount = semanticTags.reduce((n, tag) => n + $(tag).length, 0);
const divCount = $('div').length;
const ratio = semanticCount / Math.max(divCount, 1);
// pass if ratio > 0.15
```

**Heading order check:**
```typescript
const headings = $('h1,h2,h3,h4,h5,h6').map((_, el) =>
  parseInt(el.tagName[1])
).get();
let passed = true;
for (let i = 1; i < headings.length; i++) {
  if (headings[i] - headings[i-1] > 1) { passed = false; break; }
}
```

---

## 8. Future Improvements

*Clearly separated from MVP. Do not build these tonight.*

### v1.1 — Rendering Quality (Next sprint)

- **Puppeteer integration** for JS-rendered pages: catch SPAs that serve blank HTML to the fetcher
- **Lighthouse integration** for real performance metrics (LCP, CLS, FID)
- **Screenshot capture** and thumbnail in results
- **Color contrast detection** via computed CSS (requires headless browser)

### v1.2 — Sharing & Virality

- **Shareable result URL** with scores encoded in query params
- **Score card image** generated server-side (satori/OG image) for social sharing
- **"Roast" mode** — funnier verdict copy for very low scores
- **Open Graph tags** on `/results` pages for rich social previews

### v1.3 — Depth & Credibility

- **Multi-page crawl** (follow internal links, score up to 5 pages, aggregate)
- **CVE check** for detected library versions
- **DNS/WHOIS signals** (domain age, registrar) as spam signals
- **SSL certificate details** (expiry, issuer, chain validity)
- **robots.txt and sitemap.xml** presence and validity

### v1.4 — Product

- **Score history** via localStorage (no server needed) for returning users
- **PDF export** of full report
- **API endpoint** for programmatic use
- **Browser extension** for one-click analysis of the current tab
- **Embeddable badge** ("Scored 84/100 on IsItAISlop")

### v2.0 — AI-Powered Analysis

- Feed page text + structure into an LLM to detect generic AI copy patterns more accurately
- Generate personalized, specific fix recommendations per issue
- Natural language summary: *"This site appears to be a lightly customized Framer template with no custom SEO configuration and several default placeholder sections remaining."*

---

## Appendix: Copy & Messaging

### Verdict Copy

| Verdict | Subtitle |
|---|---|
| Solid Build | This site shows clear signs of care and craft. |
| Needs Work | Functional but with some meaningful gaps to address. |
| Likely AI Slop | Several signals suggest low-effort or template-driven construction. |
| Certified Slop | This site has significant technical and quality issues across the board. |

### Homepage Tagline Options (pick one)

- *"Instant website quality audit. No fluff."* ← recommended
- *"Find out if a website is production-grade or placeholder."*
- *"The honest audit your website didn't ask for."*

### Meta Description (SEO)

> Paste any URL and get an instant quality audit. Is it AI Slop? checks security headers, SEO, performance, accessibility, and AI-generated content signals — all from a URL, in seconds.

---

*Document version: 1.0 — MVP build night*
