# FestFlow — AI College Fest & Tech Event Planner

[![CI](https://github.com/dongarearnav124-oss/event-manager-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/dongarearnav124-oss/event-manager-ai/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-4f46e5.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](package.json)

**Live Demo:** [https://promptwarxarnavdongre.netlify.app](https://promptwarxarnavdongre.netlify.app) *(serverless `/api/agent` supported on both Netlify Functions & Vercel)*  
**Docs:** [`SPEC.md`](SPEC.md) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`PROMPTS.md`](PROMPTS.md) · [`AGENTS.md`](AGENTS.md) · [`CONTRIBUTING.md`](CONTRIBUTING.md)

**FestFlow** is an AI planning and operations workspace for **college fests, campus hackathons, technical workshops, and cultural pro-shows**. It sequences a **2-stage AI pipeline (Fest Planner → Volunteer Coordinator)** audited by an **Independent Critic (Devil's Advocate)** at a higher temperature (`0.65`) and alternate provider/model, surfacing visible **Before → After** fixes and a live **Plan Health Score (0–100)** inside a sidebar dashboard.

![FestFlow Control Center — Brief, 2-Stage Pipeline, Critic Before/After Fixes & Health Score](docs/festflow-overview.png)

<details>
<summary>Night Mode preview (System / Light / Dark)</summary>

![FestFlow Night Mode](docs/festflow-dark.png)

</details>

---

## Quick Start

```bash
npm install
cp .env.example .env.local   # Optional: GEMINI_API_KEY, OPENAI_API_KEY, UPSTASH_REDIS_REST_*
npm run dev
```

Without server API keys, FestFlow runs in **Demo Mode** with realistic campus presets (`HackCampus 24h`, `AI & Cloud Bootcamp`, `Pulse Cultural Fest`).

---

## Core Capabilities

- **2-Stage Pipeline + Independent Critic:** `Stage 1 Planner (T=0.25)` builds run sheets, campus NOCs, and sponsor deals → `Stage 2 Volunteer Coordinator (T=0.25)` rosters non-overlapping student shifts → `Independent Critic (T=0.65, alternate provider)` audits and logs **Before → After** repairs + **Plan Health Score**.
- **Replan on Change ("What changed?"):** Apply live changes (`"Main auditorium cancelled"`, `"Budget cut 20%"`, `"Footfall doubled to 2x"`) that re-route affected venues, budgets, and staffing with visible delta logs.
- **Day-of Run Sheet + Google Calendar & Shareable Links:** Live active-block tracking (`Live Now`), track filters, `.ics` download, 1-click **Google Calendar** links (`GCal`), and zero-backend URL-hash plan sharing (`Copy Share Link`).
- **Native `₹` PDF Dossier:** Embeds subsetted **Noto Sans** (`src/features/run-sheet/notoFont.ts`) in `jsPDF` so `₹` renders crisply without falling back to `"INR"`.
- **Volunteer Board, Sponsor Tracker & City Cost Grounding:** Squad clash detection, sponsor INR pipeline metrics, registration turnout estimator, and city baselines for **Pune, Bengaluru, Mumbai, Delhi NCR, and Hyderabad**.
- **Security & Serverless Parity:** Prompt-injection delimiting (`<untrusted_user_notes>`), Zod validation, optional Upstash Redis REST rate limiting/caching with in-memory fallback, and both **Vercel** (`api/agent.ts`, `vercel.json`) and **Netlify** (`netlify/functions/agent.ts`, `netlify.toml`) handlers.

*(Full Mermaid architecture diagrams live in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).)*

---

## Agent Evaluation Benchmark (`npm run eval:agents`)

Evaluated across **12 diverse college-fest briefs** (hackathons, workshops, tech symposiums, cultural nights, tight budgets, and an injected prompt-injection brief + intentional unstaffed-slot fault):

| Metric | Measured Result |
| --- | --- |
| Briefs evaluated (`scripts/eval-agents.ts`) | `12` |
| Intentional unstaffed-slot fault caught | `100%` (`true`) |
| Risk/repair items surfaced with Before → After diffs | `100%` (`12 / 12`) |
| False alarm rate | `0%` |
| Plans passing `>= 95/100` Health Score post-auto-fix | `100%` (`12 / 12`) |

---

## Verification & Structure

```bash
npm run format:check && npm run typecheck && npm run lint
npm run test:coverage && npm run test:validators && npm run test:smoke && npm run eval:agents
npm run build && npm run test:e2e
```

- **Tests:** Vitest unit/UI/`axe-core` suites + `fast-check` property-based tests (`tests/property-math.test.ts`) + Playwright E2E (`tests/e2e/festflow.spec.ts`).
- **Stack:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Zod v4, `jspdf` + Noto Sans, Vitest, `fast-check`, Playwright, Vercel & Netlify Functions.
- **License:** [MIT License](LICENSE)
