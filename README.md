# FestFlow — AI College Fest & Tech Event Planner

[![License: MIT](https://img.shields.io/badge/License-MIT-4f46e5.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](package.json)
[![Tests](https://img.shields.io/badge/Vitest-8_Suites_%7C_13_Validator_Checks-0d9488.svg)](tests/)

**FestFlow** is an AI planning and operations workspace purpose-built for **college fests, campus hackathons, technical workshops, and cultural pro-shows**. Instead of generic checklists, FestFlow runs a focused **2-stage AI pipeline**—a **Planner Agent** and a **Volunteer Coordinator Agent**—feeding four interactive campus modules inside a sidebar dashboard UI.

- **Specification:** [`SPEC.md`](SPEC.md)
- **System Architecture:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **Prompts & Build Log:** [`PROMPTS.md`](PROMPTS.md)
- **Contributor & Agent Guide:** [`AGENTS.md`](AGENTS.md) · [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`CHANGELOG.md`](CHANGELOG.md)

---

## 1. Quick Start

```bash
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY or OPENAI_API_KEY
npm run dev
```

Without server API keys configured, FestFlow runs immediately in **Demo Mode** using deterministic campus presets (`HackCampus 24h`, `AI & Cloud Bootcamp`, `Pulse Cultural Fest`).

---

## 2. How FestFlow Works (Architecture & 2-Stage Pipeline)

```mermaid
flowchart LR
    B["Fest Brief Form & Presets"] --> P["Stage 1: Fest Planner Agent"]
    P -->|"Run Sheet + Permissions + Sponsors"| C["Stage 2: Volunteer Coordinator Agent"]
    P --> V1["Deterministic Checks (Overlap & INR Caps)"]
    C --> V2["Shift Clash & Venue Staffing Checks"]
    V1 --> UI["Dashboard Workspace (Sidebar Nav)"]
    V2 --> UI
```

```mermaid
stateDiagram-v2
    [*] --> Overview: Control Center & Permissions NOCs
    Overview --> RunSheet: Day-of Live Timeline + .ICS Export
    Overview --> Volunteers: Squad Roles & Shift Board
    Overview --> Sponsors: Tier Deals & Deliverables
    Overview --> Estimator: Registration Turnout Calculator
    Overview --> PromptsExport: System Prompts & Light PDF Dossier
```

---

## 3. Core Features

1. **2-Stage College Agent Pipeline (`src/features/pipeline/`):**
   - **Stage 1 — Fest Planner:** Produces non-overlapping day-of run-sheet blocks, campus permissions/NOCs (`Dean Student Affairs`, `Sound/Electrical Cell`, `Security`), and tiered sponsor deals (`Title`, `Gold`, `Silver`, `Community`).
   - **Stage 2 — Volunteer Coordinator:** Consumes Stage 1 outputs and assigns 6 campus student squads (`Registration Desk`, `Tech & AV`, `Sponsor Liaison`, `Stage & Crowd`, `Hospitality & Swag`, `Permissions & Security`) with non-overlapping shifts and handoff briefing notes.
2. **Day-of Run Sheet (`src/features/run-sheet/`):**
   - Live timeline tracking (`Live Now` marker + `Set Live` controls), track filters, deterministic venue-clash and unstaffed-slot alerts, inline slot creation, `.ics` calendar export, and light-themed PDF ops dossier export (`exportRunSheet.ts`).
3. **Volunteer & Team Assignment Board (`src/features/volunteers/`):**
   - Squad filters, role/shift/venue cards, 1-click status progression (`Assigned -> Active -> Completed`), double-booking prevention, and coordinator handoff briefing notes.
4. **Sponsor Tracker (`src/features/sponsors/`):**
   - Pipeline vs. secured vs. paid `₹` totals, deliverables checklists, status filters (`Pledged -> Confirmed -> Paid`), and inline sponsor deal entry.
5. **Registration Count Estimator (`src/features/estimator/`):**
   - Pure-TypeScript projections by event category (`Hackathon`, `Workshop`, `Tech Symposium`, `Cultural Fest`), campus reach, ticket pricing elasticity, and average team size—estimating registrations, expected check-ins, volunteer staffing ratios, food/swag 10% buffers, and ticket revenue.
6. **Dashboard Sidebar UI & Theme (`src/features/dashboard/`):**
   - Persistent desktop sidebar + mobile drawer (`Space Grotesk` + `DM Sans` + `JetBrains Mono`, Electric Indigo + Teal palette) with CSP-safe Light / Dark / System theme switching (`public/theme-init.js`).

---

## 4. Feature-Based Project Structure

```text
├── api/agent.ts                                # Serverless Gemini / OpenAI proxy + rate limiting
├── public/theme-init.js                        # Pre-paint CSP-safe theme initializer
├── scripts/
│   ├── test-validators.ts                      # 13 standalone fest math & validator assertions
│   └── smoke.ts                                # 2-stage orchestrator, ICS & PDF smoke check
├── src/
│   ├── features/
│   │   ├── pipeline/                           # types.ts, prompts.ts, backupEngine.ts, llmClient.ts, orchestrator.ts
│   │   ├── dashboard/                          # SidebarNav.tsx, OverviewView.tsx, PromptsExportView.tsx
│   │   ├── run-sheet/                          # RunSheetView.tsx, exportRunSheet.ts (PDF + ICS)
│   │   ├── volunteers/                         # VolunteerBoardView.tsx
│   │   ├── sponsors/                           # SponsorTrackerView.tsx
│   │   └── estimator/                          # RegistrationEstimatorView.tsx
│   ├── lib/                                    # fest-math.ts, validators.ts, theme.ts, cache.ts, errors.ts, rate-limit.ts
│   ├── components/                             # ThemeProvider.tsx, ThemeToggle.tsx
│   └── App.tsx                                 # Lazy-loaded sidebar dashboard controller
└── tests/                                      # Vitest + axe-core test suites
```

---

## 5. Verification & Metrics

Run all automated checks:

```bash
npm run format:check
npm run typecheck
npm run lint
npm run test:coverage
npm run test:validators
npm run test:smoke
npm run build
```

- **Tests & Coverage:** **3 Vitest files (8 tests passing)** (`80.26%` lines / `78.03%` statements in `src/lib`, `src/features`, `api`), plus **13 standalone validator checks** and an end-to-end smoke script.
- **Production Bundle:** `vite build` builds cleanly (`dist/assets/index-CT4m2E08.js`: `373.56 kB` / `113.76 kB` gzip) with lazy-loaded views and PDF exports (`exportRunSheet` chunk `393.75 kB` / `130.26 kB` gzip).

---

## 6. Tech Stack & License

- **Stack:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Zod v4, `jspdf`, Lucide Icons, Vitest + `axe-core`, Vercel Serverless Functions.
- **License:** [MIT License](LICENSE)
