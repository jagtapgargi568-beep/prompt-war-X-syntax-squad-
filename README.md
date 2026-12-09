<img width="2940" height="1680" alt="image" src="https://github.com/user-attachments/assets/a31310fd-ed53-46c7-b586-6440eed09e69" />

# Event Manager — The Agent Trio

[![License: MIT](https://img.shields.io/badge/License-MIT-ea580c.svg)](LICENSE)
[![Release](https://img.shields.io/badge/Tag-v1.0.0-ea580c.svg)](https://github.com/jagtapgargi568-beep/prompt-war-X-syntax-squad-/releases/tag/v1.0.0)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](package.json)
[![Coverage](https://img.shields.io/badge/Coverage-91.59%25_Stmts-16a34a.svg)](coverage/coverage-summary.json)
[![PromptWars x Syntax Squad](https://img.shields.io/badge/Hackathon-PromptWars%20x%20Syntax%20Squad-1c1917.svg)](SPEC.md)

**Event Manager** is a multi-agent AI planning workspace powered by **The Agent Trio**—**The Mastermind**, **The Workhorse**, and **Devil's Advocate**—that converts any event brief into a deterministically verified, human-approved INR (`₹`) schedule, budget allocation, and execution checklist.

- **GitHub Repository:** https://github.com/jagtapgargi568-beep/prompt-war-X-syntax-squad-
- **Documentation Hub:** [`SPEC.md`](SPEC.md) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`AGENTS.md`](AGENTS.md) · [`PROMPTS.md`](PROMPTS.md) · [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`CHANGELOG.md`](CHANGELOG.md)
- **Live App:** `[Add your deployed Vercel URL here]`

---

## 1. Quick Start — Run Locally

```bash
git clone https://github.com/jagtapgargi568-beep/prompt-war-X-syntax-squad-.git
cd prompt-war-X-syntax-squad-
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY or OPENAI_API_KEY
npm run dev
```

Without API keys configured on the server, every run seamlessly uses the clearly labeled **Offline Demo Mode** engine (`src/engine/backupEngine.ts`).

---

## 2. Visual Architecture & Agent Workflows

### A. Agent Trio Contracts & Validation Hierarchy

```mermaid
classDiagram
    class TheMastermind {
        +decomposeBrief(EventInput) MastermindOutput
        +rulesPerStep: 3 to 5
    }
    class TheWorkhorse {
        +buildStepDraft(step, approved, issues) StepItems
        +fixesAllReportedIssues()
    }
    class CodeValidators {
        +runScheduleCodeChecks()
        +runBudgetCodeChecks()
        +runChecklistCodeChecks()
    }
    class DevilsAdvocate {
        +auditDraft(step, output) DevilsAdvocateOutput
        +failsOnCriticalOrMajor()
    }

    TheMastermind --> TheWorkhorse : "Assigns schedule, budget, checklist"
    TheWorkhorse --> CodeValidators : "Pre-checked with Zod + math"
    CodeValidators --> DevilsAdvocate : "Forwards code issues + draft"
    DevilsAdvocate --> TheWorkhorse : "Rework feedback (max 3 rounds)"
```

### B. Three-Screen State & Night Mode Flow

```mermaid
stateDiagram-v2
    [*] --> StartScreen: Configure brief + Night Mode toggle
    StartScreen --> WorkingScreen: validateEventInput() passes
    WorkingScreen --> StepLoop: Mastermind plans 3 steps

    state StepLoop {
        [*] --> WorkhorseDraft
        WorkhorseDraft --> DeterministicChecks: Timings, budget cap, due dates
        DeterministicChecks --> DevilsAdvocateReview: Soft-risk audit
        DevilsAdvocateReview --> WorkhorseDraft: Critical/Major (round < 3)
        DevilsAdvocateReview --> StepReady: Pass or round 3 flagged
    }

    StepLoop --> ResultScreen: All 3 steps complete
    ResultScreen --> WorkingScreen: Targeted step revision
    ResultScreen --> LightExports: Approve -> PDF / ICS / MD / JSON
    LightExports --> [*]
```

### C. Deterministic Guardrails & Plan Health Score

```mermaid
flowchart LR
    D["Workhorse JSON Draft"] --> Z{"Zod Schema Valid?"}
    Z -->|Invalid| R1["1 Automatic JSON Retry"]
    Z -->|Valid| C1["Schedule: end > start & zero overlap"]
    C1 --> C2["Budget: spend <= INR cap & 5-10% reserve"]
    C2 --> C3["Checklist: owner & due <= event date"]
    C3 --> DA["Devil's Advocate Review"]
    DA -->|Blocking Issue| PEN["Health Score dips -> Log Problem"]
    PEN --> D
    DA -->|Verified Pass| REC["Issues marked Fixed -> Health Score rises (to 100)"]
```

### D. Targeted Revision & Parallel Re-Validation

```mermaid
sequenceDiagram
    actor H as Human Organizer
    participant R as ResultScreen
    participant O as runRevisionWorkflow
    participant W as The Workhorse
    participant V as Validators (Promise.all)

    H->>R: Request revision on step (e.g., schedule) + comment
    R->>O: Start targeted revision with AbortController
    O->>W: Fix chosen step using human comment
    W-->>O: Updated step JSON (Zod verified)
    par Parallel Re-Check of Downstream Steps
        O->>V: Re-validate budget (total & 5-10% reserve)
        O->>V: Re-validate checklist (owners & due dates)
    end
    V-->>R: Updated Mistakes Log, Health Score & outputs
    R-->>H: Present updated plan at fixed Approve bar
```

---

## 3. The Problem & What Event Manager Solves

Single-prompt LLM planners routinely produce overlapping time slots, exceed stated budgets, omit contingency reserves, and leave logistical owners/deadlines unverified.

1. **Brief Capture (`StartScreen`):** Validates event type, future date, INR (`₹`) budget, guest count, and notes—with one-click preset chips (`PromptWars Hackathon`, `Startup Team Offsite`, `Rooftop Milestone Party`) and saved-plan comparison.
2. **Scoped Planning (`The Mastermind`):** Splits the request into `schedule`, `budget`, and `checklist` steps with 3–5 tailored acceptance rules each, never authoring deliverable items directly.
3. **Iterative Execution (`The Workhorse`):** Drafts each step sequentially using previously approved step outputs.
4. **Code Guardrails + Live Critique (`Devil's Advocate`):** Enforces deterministic TypeScript rules (`src/lib/validators.ts`, `src/lib/plan-math.ts`) before Devil's Advocate inspects soft risks across up to **3 rework rounds per step**, updating a live **Plan Health Score (0–100)**.
5. **Human Sign-Off & Exports (`ResultScreen`):** Supports inline edits with real-time re-validation, a **What-If Guest & Budget Simulator**, targeted step revisions, and light-themed **PDF**, **`.ics` calendar**, **Markdown**, **JSON**, and **Invite / Vendor Brief** exports.

---

## 4. Requirement Coverage & Project Structure

| Capability | Primary Files |
| --- | --- |
| Multi-agent prompts (`Role`, `Task`, `Rules`, `Output`) | `src/engine/prompts/{mastermind,workhorse,devilsAdvocate,index}.ts` |
| Deterministic math, dates, overlaps, reserve & Health Score | `src/lib/plan-math.ts`, `src/lib/validators.ts` |
| Max 3 rework rounds, TTL cache & parallel revision re-checks | `src/engine/orchestrator.ts`, `src/lib/cache.ts` |
| Server proxy, rate limiter, timeouts & Gemini/OpenAI fallback | `api/agent.ts`, `src/lib/rate-limit.ts`, `src/engine/serverClient.ts`, `src/engine/backupEngine.ts` |
| Night Mode (`System` / `Light` / `Dark`) & reduced motion | `public/theme-init.js`, `src/lib/theme.ts`, `src/components/ThemeProvider.tsx`, `src/components/ThemeToggle.tsx`, `src/index.css` |
| UI screens, inline validation, What-If scaler & saved compare | `src/components/{StartScreen,WorkingScreen,ResultScreen,ComparePlansModal}.tsx`, `src/components/result/*` |
| Light-locked PDF, RFC-5545 `.ics`, storage & invite templates | `src/utils/{event-pdf,event-ics,event-storage,event-invites,event-budget}.ts` |

```text
├── api/agent.ts                    # Modular serverless Gemini/OpenAI proxy + X-Content-Type-Options
├── docs/ARCHITECTURE.md            # Detailed pipeline, fallback & theme architecture notes
├── public/theme-init.js            # Pre-paint CSP-safe dark/system theme initializer
├── scripts/
│   ├── test-validators.ts          # 20 standalone validator, math & schema assertions
│   └── smoke.ts                    # End-to-end workflow, revision, PDF & ICS smoke check
├── src/
│   ├── lib/                        # validators.ts, plan-math.ts, theme.ts, cache.ts, errors.ts, rate-limit.ts
│   ├── engine/                     # orchestrator.ts, serverClient.ts, backupEngine.ts, prompts/, types.ts
│   ├── components/                 # Screens, modals, result tabs, ThemeProvider & lazy ThemeToggle
│   └── utils/                      # event-pdf.ts, event-ics.ts, event-storage.ts, event-invites.ts, event-budget.ts
├── tests/                          # Vitest + axe-core unit, API, dark-mode, export & edge-case suites
├── AGENTS.md · CONTRIBUTING.md · CHANGELOG.md · PROMPTS.md · SPEC.md
└── vercel.json · eslint.config.mjs · vitest.config.ts
```

---

## 5. Verification, Quality & Security Metrics

Run the complete local verification suite:

```bash
npm run format:check
npm run typecheck
npm run lint
npm run test:coverage
npm run test:validators
npm run test:smoke
npm run build
```

- **Strict TypeScript & Lint:** `tsc --noEmit` clean; ESLint (`--max-warnings=0`) with `@typescript-eslint/no-explicit-any: 'error'` and `@typescript-eslint/explicit-module-boundary-types: 'error'`.
- **Automated Tests & Coverage:** **5 Vitest files, 25 tests passing** reaching **91.59% statements / 93.76% lines / 91.41% functions** (`api/agent.ts`: `97.22%` lines, `src/lib`: `96.58%` lines, `src/utils`: `99.28%` lines), plus **20 standalone validator tests** and an end-to-end smoke run.
- **Efficiency & Bundle Size:** Lazy screen/modal loading (`React.lazy`, `ThemeToggle` at `2.06 kB` / `0.91 kB` gzip) and dynamic `jspdf` import keep the initial Vite JS bundle at **`380.19 kB` (`116.41 kB` gzip)**, down from `836.14 kB`.
- **Security & Accessibility:** CSP (`script-src 'self'`), `X-Frame-Options: DENY`, `Referrer-Policy`, `X-Content-Type-Options: nosniff`, Dependabot, `npm audit` (**0 vulnerabilities**), WCAG AA contrast (`axe-core`) in both Light and Dark themes, keyboard navigation, and `prefers-reduced-motion`.

---

## 6. Tech Stack, AI Usage, Limits & License

- **Stack:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Zod v4, `jspdf`, Lucide Icons, Vitest + `axe-core`, Vercel Serverless Functions.
- **How AI Was Used:** AI assisted in scaffolding the 3-screen React UI, drafting structured prompt specs (`Role` / `Task` / `Rules` / `Output Format`), and building test harnesses. All date/budget math, overlap checks, and schema enforcement are deterministic TypeScript verified by tests.
- **Current Limits:**
  - Live LLM generation requires `GEMINI_API_KEY` or `OPENAI_API_KEY` configured server-side; otherwise runs execute in **Demo Mode**.
  - `jspdf`'s built-in Helvetica font renders currency as `INR` rather than the `₹` glyph (`src/utils/event-pdf.ts`).
  - Saved plans persist per browser in `localStorage` without a shared cloud database.
- **License:** [MIT License](LICENSE)
