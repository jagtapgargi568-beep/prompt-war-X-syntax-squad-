# Prompts Log — FestFlow

## Part 1: Product Redesign Log

1. **System Architecture & Feature Split**
   - Removed the 3-agent planner, 3-screen wizard, compare modal, and mistakes sidebar; organized codebase by domain into `src/features/{pipeline,dashboard,run-sheet,volunteers,sponsors,estimator}/`.
2. **Design System & Typography (`index.html`, `src/index.css`, `src/lib/theme.ts`)**
   - Switched palette to Cool Slate + Electric Indigo (`#4F46E5`) + Teal (`#0D9488`) with `Space Grotesk`, `DM Sans`, and `JetBrains Mono` typography and CSP-safe pre-paint dark mode (`public/theme-init.js`).
3. **2-Stage College Pipeline (`src/features/pipeline/`)**
   - Built `runFestPipeline()` sequencing Stage 1 (`Fest Planner`) -> Stage 2 (`Volunteer Coordinator`) with Zod schema enforcement, bad-JSON retry, TTL cache, Gemini/OpenAI fallback, and offline Demo Mode.
4. **Campus Operations Modules**
   - Built `RunSheetView.tsx` + `exportRunSheet.ts`, `VolunteerBoardView.tsx`, `SponsorTrackerView.tsx`, `RegistrationEstimatorView.tsx`, `SidebarNav.tsx`, and `OverviewView.tsx`.
5. **Testing & Accessibility (`tests/`, `scripts/`)**
   - Rebuilt test suites covering estimator math, shift/venue validators, 2-stage API fallback, sidebar UI navigation, `.ics`/PDF exports, Dark Mode, and `axe-core` accessibility.
6. **Production Readiness, Critic Audit, Native `₹` PDF & E2E Depth**
   - Added Netlify Functions parity (`netlify/functions/agent.ts`, `netlify.toml`), optional Upstash Redis REST rate-limit/cache adapters, `<untrusted_user_notes>` prompt-injection delimiters, Independent Critic (`T=0.65`, alternate provider) with visible Before/After fixes + Health Score, embedded Noto Sans for `₹` PDFs, Google Calendar links, `#plan=` URL sharing, Indian city cost benchmarks (`src/lib/city-benchmarks.ts`), Replan-on-Change (`replanOnFestChange`), `fast-check` property tests, 12-brief agent eval (`scripts/eval-agents.ts`), Playwright E2E screenshots, and GitHub Actions CI.

---

## Part 2: 2-Stage Agent Prompts (`src/features/pipeline/prompts.ts`)

### Stage 1 — Fest Planner (`PLANNER_SYSTEM_PROMPT`)
- **Focus:** Day-of run sheet (`runSheet`), college approvals/NOCs (`permissions`), and brand deals (`sponsors`).
- **Constraints:** Zero overlapping run-sheet blocks in the same venue (`end > start`), authentic campus permission deadlines on or before the event date, realistic sponsor tiers & deliverables, JSON only.

### Stage 2 — Volunteer Coordinator (`COORDINATOR_SYSTEM_PROMPT`)
- **Focus:** Student squad rosters (`volunteerTeams`) across 6 teams (`Registration Desk`, `Tech & AV`, `Sponsor Liaison`, `Stage & Crowd`, `Hospitality & Swag`, `Permissions & Security`) plus `briefingNotes`.
- **Constraints:** Receives Stage 1 output, enforces `shiftEnd > shiftStart`, prevents double-booking any student across overlapping windows, and covers critical run-sheet slots & sponsor booths.
