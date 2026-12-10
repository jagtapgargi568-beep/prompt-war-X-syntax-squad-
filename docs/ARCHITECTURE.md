# System Architecture — FestFlow

## 1. Two-Stage Pipeline & Independent Critic Flow

```mermaid
flowchart TD
    B["FestBrief + Delimited <untrusted_user_notes>"] --> V["validateFestBrief()"]
    V --> S1["Stage 1: Planner Agent (T=0.25) -> Run Sheet, Permissions, Sponsors"]
    S1 --> S2["Stage 2: Volunteer Coordinator (T=0.25) -> Student Squad Shifts"]
    S2 --> C1["Deterministic Checks (Venue Overlaps, Double-Booked Volunteers)"]
    C1 --> S3["Stage 3: Independent Critic (T=0.65, Alternate Provider)"]
    S3 -->|"Before -> After Repairs + Health Score"| UI["Sidebar Dashboard Workspace"]
```

## 2. Three-Module Operational State & Replan Flow

```mermaid
stateDiagram-v2
    [*] --> Overview: Control Center, City Budget & Replan-on-Change
    Overview --> RunSheet: Day-of Live Timeline + .ICS + Google Calendar
    Overview --> Volunteers: Squad Roles & Shift Clash Board
    Overview --> Sponsors: Tier Deals & Deliverables
    Overview --> Estimator: Registration Turnout + City Cost Grounding
    Overview --> PromptsExport: System Prompts, Share URL Hash & ₹ PDF Dossier
```

## 3. Serverless Parity & Distributed Guardrails

```mermaid
flowchart LR
    C["Client (/api/agent)"] --> N["Netlify Edge Redirect -> netlify/functions/agent.ts"]
    C --> V["Vercel Serverless -> api/agent.ts"]
    N --> RL["Upstash Redis REST Rate Limit / In-Memory Fallback"]
    V --> RL
    RL --> Z["Zod ProxyRequestSchema + Cache Check"]
    Z --> LLM["Gemini <-> OpenAI Fallback (30s timeout + 1 bad-JSON retry)"]
```

## 4. Module Ownership

- **`api/agent.ts` & `netlify/functions/agent.ts`**: Shared Zod-validated AI proxy supporting temperature overrides, `X-Content-Type-Options: nosniff`, `AbortController`, and Upstash Redis REST caching/rate limiting (`src/lib/cache.ts`, `src/lib/rate-limit.ts`).
- **`src/features/pipeline/`**: Prompts with `<untrusted_user_notes>` delimiters (`prompts.ts`), `orchestrator.ts` (`runFestPipeline` + `replanOnFestChange`), `llmClient.ts`, and deterministic `backupEngine.ts`.
- **`src/features/run-sheet/`**: `RunSheetView.tsx`, `shareAndCalendar.ts` (`.ics`, Google Calendar URLs, base64url `#plan=` sharing), and `exportRunSheet.ts` + `notoFont.ts` (lazy-loaded `jsPDF` with embedded Noto Sans for native `₹`).
- **`src/lib/`**: `fest-math.ts`, `city-benchmarks.ts`, `validators.ts`, `theme.ts`, `cache.ts`, `rate-limit.ts`, `errors.ts`.
