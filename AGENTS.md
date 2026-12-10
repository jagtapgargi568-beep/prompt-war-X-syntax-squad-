# AGENTS.md — FestFlow Architecture & Contributor Guide

This guide defines the 2-stage AI architecture, feature boundaries, and coding standards for **FestFlow**.

## 1. Two-Stage Agent Design

1. **Stage 1 — Fest Planner (`PLANNER_SYSTEM_PROMPT` in `src/features/pipeline/prompts.ts`)**
   - Converts `FestBrief` into conflict-free `runSheet` slots, college `permissions` (Dean, Auditorium/Sound, Security), and tiered `sponsors`.
2. **Stage 2 — Volunteer Coordinator (`COORDINATOR_SYSTEM_PROMPT` in `src/features/pipeline/prompts.ts`)**
   - Receives Stage 1 outputs and generates student `volunteerTeams` shifts across 6 campus squads plus `briefingNotes`.

## 2. Feature Module Boundaries

| Feature / Area | Path | Responsibility |
| --- | --- | --- |
| Serverless AI Proxy | `api/agent.ts` | Server-only API keys, Zod validation, `SlidingWindowRateLimiter`, upstream timeouts |
| 2-Stage Pipeline | `src/features/pipeline/` | Prompts, `orchestrator.ts`, `llmClient.ts`, `backupEngine.ts`, shared `types.ts` |
| Dashboard Shell | `src/features/dashboard/` | `SidebarNav.tsx`, `OverviewView.tsx`, `PromptsExportView.tsx` |
| Run Sheet & Exports | `src/features/run-sheet/` | Live timeline (`RunSheetView.tsx`), `.ics` + light PDF dossier (`exportRunSheet.ts`) |
| Volunteer Board | `src/features/volunteers/` | Squad filters, shift status, double-booking check UI (`VolunteerBoardView.tsx`) |
| Sponsor Tracker | `src/features/sponsors/` | Deal pipeline, deliverables, INR metrics (`SponsorTrackerView.tsx`) |
| Turnout Estimator | `src/features/estimator/` | Deterministic registration & staffing calculator (`RegistrationEstimatorView.tsx`) |
| Core Math & Checks | `src/lib/` | `fest-math.ts`, `validators.ts`, `theme.ts`, `cache.ts`, `errors.ts`, `rate-limit.ts` |

## 3. Coding Standards

- **Strict TypeScript:** Zero `any`; explicit return types on every exported function and component; JSDoc on exports.
- **Deterministic First:** Turnout calculations, venue overlaps, volunteer double-booking checks, and sponsor INR totals live in `src/lib/` (`fest-math.ts`, `validators.ts`).
- **Verification Gate:** Every change must pass `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run test:coverage`, `npm run test:validators`, `npm run test:smoke`, and `npm run build`.
