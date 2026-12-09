# Changelog

All notable changes to **Event Manager (The Agent Trio)** are documented in this file.

## [1.0.0]

### Added
- **Multi-Agent Planning Pipeline:** Sequenced **The Mastermind**, **The Workhorse**, and **Devil's Advocate** with deterministic pre-checks, max 3 rework rounds per step, live debate feed, **Plan Health Score (0–100)**, and human approval gate (`src/engine/`).
- **Deterministic Validation & Math:** Plain-TypeScript validators (`src/lib/validators.ts`) and math helpers (`src/lib/plan-math.ts`) enforcing zero schedule overlaps, INR (`₹`) budget ceiling, 5–10% contingency reserve, and valid checklist owners/due dates.
- **Server Proxy & Resilience:** Serverless `/api/agent` proxy supporting Gemini primary -> OpenAI backup -> offline Demo Mode fallback, Zod schema validation with bad-JSON retry, TTL caching (`src/lib/cache.ts`), and rate limiting (`src/lib/rate-limit.ts`).
- **Night Mode (`System` / `Light` / `Dark`):** CSP-safe pre-paint theme initialization (`public/theme-init.js`), `ThemeProvider`, lazy-loaded `ThemeToggle`, centralized theme/donut tokens (`src/lib/theme.ts`), `prefers-reduced-motion` support, and light-only print/PDF/ICS exports.
- **Event Utilities & Exports:** PDF export (`src/utils/event-pdf.ts`), RFC-5545 `.ics` export (`src/utils/event-ics.ts`), local saved plans & side-by-side comparison (`src/utils/event-storage.ts`), shareable invites/briefs (`src/utils/event-invites.ts`), and guest/budget scaling (`src/utils/event-budget.ts`).
- **Testing & Documentation:** Vitest + `axe-core` test suites (`tests/`), 20 standalone validator assertions (`scripts/test-validators.ts`), end-to-end smoke script (`scripts/smoke.ts`), and architecture documentation (`docs/ARCHITECTURE.md`).
