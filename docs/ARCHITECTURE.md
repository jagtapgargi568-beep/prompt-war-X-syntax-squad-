# System Architecture — Event Manager

## High-Level Pipeline

Event Manager separates **creative drafting** (LLMs or deterministic offline demo generator) from **enforcement** (plain-TypeScript validators and math):

```
User Brief -> validateEventInput()
           -> The Mastermind (3 ordered steps + rules)
           -> Loop [schedule -> budget -> checklist] (max 3 rounds each)
                Workhorse -> Zod Schema + Code Checks -> Devil's Advocate
           -> Human Approval Bar (Approve / Inline Edit / Targeted Step Revision)
           -> Exports (Light PDF, .ics Calendar, Markdown, JSON, Invites)
```

## Module Layout

- **`api/agent.ts`**: Serverless handler holding API keys strictly server-side, enforcing request schema validation, rate limiting (`src/lib/rate-limit.ts`), and `AbortController` timeouts.
- **`src/engine/serverClient.ts`**: Client coordinator implementing TTL response caching (`src/lib/cache.ts`), single bad-JSON retries, timeouts, and automatic **Gemini -> OpenAI -> Offline Backup** fallback.
- **`src/lib/validators.ts` & `src/lib/plan-math.ts`**: Zero-AI deterministic checks for timing overlaps, budget totals, 5–10% contingency reserve calculations, due dates, and Health Score deltas.
- **`src/utils/event-*.ts`**: Event export and persistence helpers (`event-pdf.ts`, `event-ics.ts`, `event-storage.ts`, `event-invites.ts`, `event-budget.ts`).
- **`src/lib/theme.ts` & `public/theme-init.js`**: Flash-free theme initialization synced with `localStorage` and `prefers-color-scheme`, paired with light-theme locks in `@media print` and PDF/.ics generators.
