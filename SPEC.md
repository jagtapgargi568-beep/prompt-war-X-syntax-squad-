# SPEC.md — FestFlow System Specification

## Problem in 3 Lines
College fest and hackathon organizers struggle with disconnected spreadsheets for campus permissions, sponsor deliverables, day-of stage timings, and student volunteer shifts.
Single-prompt AI planners produce generic advice that misses same-venue schedule clashes, double-booked volunteers, and realistic campus turnout math.
**FestFlow** combines a 2-stage AI pipeline (**Planner → Volunteer Coordinator**) with deterministic TypeScript validators in a unified sidebar dashboard.

---

## Feature & Requirement Coverage

| Requirement | Implementation |
| --- | --- |
| 2-Stage Pipeline (`Planner` -> `Volunteer Coordinator`) | `src/features/pipeline/{prompts,orchestrator,llmClient,backupEngine}.ts` |
| College Event Focus (permissions, venues, sponsors, teams) | `src/features/pipeline/prompts.ts`, `OverviewView.tsx` |
| Volunteer & Team Assignment Board (roles, shifts, status) | `src/features/volunteers/VolunteerBoardView.tsx`, `checkVolunteerAlerts()` |
| Sponsor Tracker (tier, ₹ amount, deliverables, status) | `src/features/sponsors/SponsorTrackerView.tsx`, `computeSponsorMetrics()` |
| Day-of Run Sheet with Live Timeline + ICS/PDF export | `src/features/run-sheet/{RunSheetView.tsx,exportRunSheet.ts}` |
| Registration Count Estimator by Event Type | `src/features/estimator/RegistrationEstimatorView.tsx`, `estimateRegistrations()` |
| Dashboard Layout with Sidebar Nav + Light/Dark Theme | `src/App.tsx`, `SidebarNav.tsx`, `src/lib/theme.ts`, `ThemeProvider.tsx` |
| Deterministic Shift, Venue & Budget Math + Zod Validation | `src/lib/{validators,fest-math}.ts` |
| Server-side AI Proxy + Rate Limiting + Provider Fallback | `api/agent.ts`, `src/lib/{rate-limit,cache,errors}.ts` |

---

## Shared Data Contracts (`src/features/pipeline/types.ts`)

- **`FestBrief`:** Event metadata (`festName`, `category`, `collegeName`, `date`, `expectedFootfall`, `budgetInr`, `campusReach`, `ticketPriceInr`, `teamSizeAvg`, `venues`, `notes`).
- **`PlannerAgentOutput`:** `{ summary, runSheet, permissions, sponsors }`.
- **`CoordinatorAgentOutput`:** `{ summary, volunteerTeams, briefingNotes }`.
- **`FestPlanState`:** Hydrated dashboard state combining brief, stage summaries, run-sheet statuses (`upcoming | live | done`), permissions (`pending | submitted | approved`), sponsor deals (`pledged | confirmed | paid`), and volunteer shifts (`assigned | active | completed`).
