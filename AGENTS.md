# AGENTS.md — Contributor & AI Agent Guide

This guide defines agent roles, file ownership, and engineering rules for **Event Manager (The Agent Trio)**.

## 1. Agent Roles in the Product

1. **The Mastermind** (`src/engine/prompts/mastermind.ts`)
   - Breaks the user brief into three ordered steps (`schedule`, `budget`, `checklist`) with 3–5 concrete acceptance rules each.
   - Never generates deliverable items directly.
2. **The Workhorse** (`src/engine/prompts/workhorse.ts`)
   - Executes one step at a time, receiving previously approved step outputs.
   - Fixes every issue returned by deterministic Code Checks, Devil's Advocate, or Human Revision without breaking valid items.
3. **Devil's Advocate** (`src/engine/prompts/devilsAdvocate.ts`)
   - Reviews step output after deterministic checks (`src/lib/validators.ts`) have run.
   - Fails drafts only on `critical` or `major` issues; triggers up to 3 rework rounds per step before flagging for human review.

## 2. File Ownership & Boundaries

| Area | Path | Responsibility |
| --- | --- | --- |
| Serverless AI Proxy | `api/agent.ts` | Server-only API keys, Zod validation, `SlidingWindowRateLimiter`, upstream abort/timeouts |
| Core Engine | `src/engine/` | Prompt files (`prompts/`), workflow loop (`orchestrator.ts`), client retries/fallback (`serverClient.ts`), offline demo backup (`backupEngine.ts`) |
| Pure Validation & Math | `src/lib/` | Deterministic schedules/budget/checklist rules (`validators.ts`), math & health score (`plan-math.ts`), TTL cache (`cache.ts`), errors (`errors.ts`), rate limiter (`rate-limit.ts`), theme config (`theme.ts`) |
| Event Utilities | `src/utils/` | Light-themed PDF (`event-pdf.ts`), RFC-5545 calendar (`event-ics.ts`), local history (`event-storage.ts`), invites (`event-invites.ts`), budget scaling (`event-budget.ts`) |
| UI Screens & Theme | `src/components/` | `StartScreen.tsx`, `WorkingScreen.tsx`, `ResultScreen.tsx`, `result/*`, `ThemeProvider.tsx`, `ThemeToggle.tsx` |
| Tests & Docs | `tests/`, `scripts/`, `docs/` | Vitest + `axe-core` suites, validator/smoke scripts, architecture documentation |

## 3. Coding Standards

- **Strict TypeScript:** Never use `any`. Add explicit return types on every exported function and component, plus concise JSDoc comments.
- **Deterministic First:** Time, date, budget totals, 5–10% contingency reserve, and overlap math belong in `src/lib/`, never delegated to an LLM.
- **No Unchecked Output:** Validate every model response with Zod schemas and fall back safely from Gemini -> OpenAI -> Offline Demo Backup.
- **Theme Discipline:** Support `System` / `Light` / `Dark` via `src/lib/theme.ts` and `public/theme-init.js` while preserving light-only `@media print`, PDF, and `.ics` exports.
- **Verification Gate:** Every change must pass `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test:coverage`, `npm run test:validators`, and `npm run build`.
