# System Architecture — FestFlow

## 1. Two-Stage Data Flow

```mermaid
flowchart TD
    B["FestBrief Input + Category Presets"] --> V["validateFestBrief()"]
    V --> S1["Stage 1: Planner Agent (Run Sheet, Permissions, Sponsors)"]
    S1 --> S2["Stage 2: Volunteer Coordinator Agent (Student Squads & Shifts)"]
    S2 --> C["Deterministic Checks (Venue Clashes, Shift Overlaps, Coverage Gaps)"]
    C --> D["Dashboard Views (Overview, Run Sheet, Volunteers, Sponsors, Estimator)"]
    D --> EX["Exports (.ICS Calendar, JSON, Light Ops Dossier PDF)"]
```

## 2. Feature & Guardrail Modules

- **`api/agent.ts`**: Server-only Gemini/OpenAI proxy enforcing Zod schemas, `X-Content-Type-Options: nosniff`, `SlidingWindowRateLimiter`, and `AbortController` timeouts.
- **`src/features/pipeline/llmClient.ts`**: Handles TTL caching (`src/lib/cache.ts`), bad-JSON retry, and Gemini -> OpenAI fallback before gracefully switching to `backupEngine.ts` in Demo Mode.
- **`src/lib/fest-math.ts` & `src/lib/validators.ts`**: Pure TypeScript deterministic math for registration estimation (`estimateRegistrations`), sponsor pipeline totals (`computeSponsorMetrics`), shift overlap checks (`checkVolunteerAlerts`), and venue overlap checks (`checkRunSheetAlerts`).
- **`src/lib/theme.ts` & `public/theme-init.js`**: Pre-paint CSP-safe Light/Dark/System theme management with light-only `@media print` and PDF dossier exports.
