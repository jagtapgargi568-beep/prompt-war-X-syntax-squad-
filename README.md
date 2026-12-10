# FestFlow

FestFlow: an AI planner that turns a college fest brief into a plan, a volunteer roster, a sponsor tracker and a day-of run sheet.

[![License: MIT](https://img.shields.io/badge/License-MIT-4f46e5.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](package.json)
[![Vite](https://img.shields.io/badge/Vite-6-646cff.svg)](vite.config.ts)
[![CI](.github/workflows/ci.yml)](.github/workflows/ci.yml)

**Live Demo:** `<DEMO_URL>`

![FestFlow Demo](docs/demo.gif)

## The problem

College fest and hackathon teams juggle disconnected spreadsheets for campus NOCs, sponsor follow-ups, stage timings, and volunteer duties. Generic single-prompt AI outputs miss same-venue schedule clashes, double-booked student shifts, and realistic campus turnout math.

## How it works

- **Fest Brief (`FestBrief`):** Captures event category, college, date, budget (INR), venues, and campus reach.
- **Planner agent (`PLANNER_SYSTEM_PROMPT`):** Generates non-overlapping `runSheet` slots, campus `permissions`, and `sponsors`.
- **Volunteer Coordinator agent (`COORDINATOR_SYSTEM_PROMPT`):** Assigns 6 student squads (`volunteerTeams`) and `briefingNotes` from Stage 1 outputs.
- **Deterministic checks:** Zod schemas (`PlannerOutputSchema`, `CoordinatorOutputSchema`) and TypeScript validators (`checkRunSheetAlerts`, `checkVolunteerAlerts`) verify timings and shifts before updating the dashboard.

```mermaid
flowchart LR
    B["FestBrief Input"] --> P["Planner Agent (schedule, permissions, sponsors)"]
    P --> Z1["PlannerOutputSchema (Zod)"]
    Z1 -->|Invalid / No Key| D["Offline Demo Mode (backupEngine.ts)"]
    Z1 -->|Valid| V1["Deterministic Checks (validators.ts)"]
    V1 --> C["Volunteer Coordinator Agent (roles, shifts)"]
    C --> Z2["CoordinatorOutputSchema + checkVolunteerAlerts"]
    Z2 -->|Valid| UI["Dashboard Workspace"]
    D --> UI
```

```mermaid
flowchart TB
    BR["Browser (React 19 + Vite 6)"] --> FM["Feature Modules (run-sheet, volunteers, sponsors, estimator)"]
    FM --> OR["Pipeline Orchestrator (src/features/pipeline/orchestrator.ts)"]
    OR --> API["Serverless Proxy (api/agent.ts)"]
    API --> LLM["Gemini / OpenAI"]
    OR -.->|"Fallback"| BK["Demo Backup Engine (backupEngine.ts)"]
    BR -.->|"Theme pref"| LS["localStorage (festflow_theme)"]
```

More diagrams: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Features

- **Volunteer board:** Squad filters, roles, shift windows, double-booking alerts, and status (`assigned`, `active`, `completed`).
- **Sponsor tracker:** Sponsor tier, INR amount, deliverables, pipeline totals, and status (`pledged`, `confirmed`, `paid`).
- **Day-of run sheet:** Live timeline (`Live Now`, `Set Live`), track filters, venue-clash checks, and inline slot additions.
- **Registration estimator:** Turnout, teams, food/swag buffer, ticket revenue, and city cost benchmarks (`Pune`, `Bengaluru`, `Mumbai`, `Delhi NCR`, `Hyderabad`).
- **Sidebar dashboard & exports:** Light/Dark/System modes, Noto Sans `₹` PDF, `.ics`, Google Calendar links, JSON, and `#plan=` URL sharing.

## Screens

| Sidebar Section | Purpose |
| --- | --- |
| `Overview & Brief` | Fest brief form, presets, 2-stage pipeline runner, replan bar, and campus permissions |
| `Run Sheet` | Day-of timeline, live block marker, track filters, `.ics` and Google Calendar links |
| `Volunteers` | Student squad board, shift clash alerts, status toggles, and handoff notes |
| `Sponsors` | INR pipeline metrics, deliverables, status filters, and new deal form |
| `Estimator` | Category turnout calculator, recommended volunteer count, and city cost baselines |
| `Prompts & Export` | System prompt viewer, `#plan=` share link, PDF, `.ics`, and JSON downloads |

## Quick Start

```bash
git clone <YOUR_REPO_URL>
cd <YOUR_REPO_DIR>
npm install
cp .env.example .env.local
npm run dev
```

Without `GEMINI_API_KEY` or `OPENAI_API_KEY` set on the server, FestFlow automatically runs in **Offline Demo Mode** using `backupEngine.ts`.

## Deployment note

`api/agent.ts` is a Vercel serverless function (with a matching adapter in `netlify/functions/agent.ts`). Plain static hosts without serverless `/api/agent` routing will always run in Offline Demo Mode.

## Project structure

```text
├── api/agent.ts                     # Vercel serverless Gemini/OpenAI proxy
├── netlify/functions/agent.ts       # Netlify Functions proxy adapter
├── src/
│   ├── App.tsx                      # Sidebar dashboard shell & state
│   ├── lib/                         # fest-math.ts, validators.ts, city-benchmarks.ts, theme.ts
│   └── features/
│       ├── pipeline/                # prompts.ts, orchestrator.ts, llmClient.ts, backupEngine.ts, types.ts
│       ├── dashboard/               # SidebarNav.tsx, OverviewView.tsx, PromptsExportView.tsx
│       ├── run-sheet/               # RunSheetView.tsx, exportRunSheet.ts, shareAndCalendar.ts
│       ├── volunteers/              # VolunteerBoardView.tsx
│       ├── sponsors/                # SponsorTrackerView.tsx
│       └── estimator/               # RegistrationEstimatorView.tsx
└── tests/                           # Vitest, fast-check, axe-core & Playwright specs
```

## Quality & Stack

React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Zod 4, jsPDF, Lucide Icons, Vitest, fast-check, axe-core, Playwright.

- `npm run test:coverage`: 4 Vitest suites, 12 tests passing (`76.21%` lines, `74.14%` statements); `npm run typecheck` & `npm run lint`: 0 errors/warnings; `npm run build`: clean Vite build (`387.79 kB` main bundle / `118.29 kB` gzip).

## How it was built

Rebuilt from an earlier general event planner into a college-fest workspace. AI assisted with UI scaffolding, agent prompt drafting, and test generation ([PROMPTS.md](PROMPTS.md)), while budget/turnout math, schedule overlap detection, volunteer clash checks, and Zod validation run deterministically in TypeScript (`src/lib/`).

## Known limitations

- Live AI generation requires server-side `GEMINI_API_KEY` or `OPENAI_API_KEY`.
- `localStorage` persists only the theme (`festflow_theme`); plans live in session state or `#plan=` URL hashes.
- No multi-user backend database or real-time team sync yet.

## Roadmap

- Persistent multi-organizer workspace sync with database storage.
- Per-volunteer QR check-in attendance tracking on event day.
- Automated faculty NOC PDF packet generation.

## Docs

[SPEC.md](SPEC.md) · [PROMPTS.md](PROMPTS.md) · [AGENTS.md](AGENTS.md) · [CONTRIBUTING.md](CONTRIBUTING.md) · [CHANGELOG.md](CHANGELOG.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## License

[MIT](LICENSE)
