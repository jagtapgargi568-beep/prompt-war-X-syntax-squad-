# System Architecture — Event Manager

## 1. High-Level Pipeline

Event Manager separates **creative drafting** (LLMs or deterministic offline demo generator) from **enforcement** (plain-TypeScript validators and math):

```mermaid
flowchart TD
    B["User Brief (Event, Date, INR Budget, Guests)"] --> V["validateEventInput()"]
    V --> M["The Mastermind (3 Steps + Acceptance Rules)"]
    M --> L["Step Loop: schedule -> budget -> checklist (max 3 rounds)"]
    L --> H["Fixed Human Approval Bar (Inline Edit / Targeted Revision)"]
    H --> EX["Light Exports: PDF, .ics Calendar, Markdown, JSON, Invites"]
```

## 2. Night Mode UI vs. Light-Export Isolation

```mermaid
flowchart LR
    PI["public/theme-init.js (CSP-safe pre-paint)"] --> TP["ThemeProvider (System / Light / Dark)"]
    TP --> UI["Interactive Screens + StartScreen Night Mode + Donut Palette"]
    TP -.->|"Overridden by @media print"| PR["Light Print & PDF (event-pdf.ts)"]
    EX["Calendar Export (event-ics.ts)"] --> PR
```

## 3. Module Layout

- **`api/agent.ts`**: Modular serverless handler (`parseProxyRequest`, `forwardOpenAI`, `forwardGemini`) keeping API keys strictly server-side, enforcing request validation, `X-Content-Type-Options: nosniff`, rate limiting (`src/lib/rate-limit.ts`), and `AbortController` timeouts.
- **`src/engine/serverClient.ts`**: Client coordinator implementing TTL response caching (`src/lib/cache.ts`), single bad-JSON retries, 30s timeouts, and automatic **Gemini -> OpenAI -> Offline Backup** fallback.
- **`src/lib/validators.ts` & `src/lib/plan-math.ts`**: Zero-AI deterministic checks for timing overlaps, budget totals, 5–10% contingency reserve calculations, due dates, and Health Score deltas.
- **`src/utils/event-*.ts`**: Event export and persistence helpers (`event-pdf.ts`, `event-ics.ts`, `event-storage.ts`, `event-invites.ts`, `event-budget.ts`).
- **`src/lib/theme.ts` & `public/theme-init.js`**: Flash-free theme initialization synced with `localStorage` and `prefers-color-scheme`, paired with light-theme locks in `@media print` and PDF/.ics generators.
