# Prompts Log — The Agent Trio

## Part 1: Build Prompts Used During Development

1. **"Make a prototype based on The Agent Trio Participant Help Kit PDF."**
   - Produced the initial 3-agent AI Event Planner (Mastermind, Workhorse, Devil's Advocate), max 3 rework rounds, mistake log, and human approval gate.
2. **"Rearrange the page: event form on the left, agent cards/pipeline on the right, move approval above activity feed once finished."**
   - Produced the two-column workflow layout and dynamic results-first completion state.
3. **"Highlight active agent card with glowing border, loading animation, and Idle/Working/Done colors; improve readability."**
   - Produced distinct status indicators, contrast improvements, and collapsible mistake/activity panels.
4. **"Change budget from USD to INR (₹) everywhere and make the whole page responsive on mobile."**
   - Produced `en-IN` currency formatting, `₹` inputs/exports, and mobile-responsive grids and controls.
5. **"Completely redesign into a clean light off-white 3-screen UI with deep orange accent, vertical timeline, SVG donut chart, and fixed Approve bar."**
   - Produced `StartScreen.tsx`, `WorkingScreen.tsx`, and `ResultScreen.tsx` with smooth screen transitions.
6. **"Rebuild the engine to match AGENT_ENGINE.md, separate prompts into individual files, add Plan Health Score, live debate, PDF download, Saved Plans, Inline Editing, Invites, What-If Scaler, `.ics` export, Zod validation, and provider fallback."**
   - Produced `src/engine/`, `src/lib/{validators,plan-math}.ts`, `api/agent.ts`, `src/utils/*.ts`, `SPEC.md`, `scripts/`, and `README.md`.
7. **"Audit and improve Code Quality, Security, Efficiency, Testing, Accessibility, and Problem Statement Alignment."**
   - Produced `React.lazy` code-splitting + dynamic PDF import (55% smaller initial JS bundle), `src/lib/cache.ts` (TTL cache), `src/lib/errors.ts`, `src/lib/rate-limit.ts`, `Promise.all` parallel revision re-checks, split `src/components/result/*`, Vercel security headers, Dependabot config, strict ESLint + Prettier, and Vitest + `axe-core` test suites (`tests/`).
8. **"Add Night Mode (Light / Dark / System theme) with pre-paint flash prevention, dark palette + SVG donut styling, light-only PDF/print/.ics exports, and WCAG AA accessibility tests."**
   - Produced `src/lib/theme.ts`, CSP-safe `public/theme-init.js`, `@custom-variant dark` + `@media print` / `prefers-reduced-motion` tokens in `src/index.css`, `ThemeProvider.tsx`, lazy `ThemeToggle.tsx`, dark-styled screens/charts, and `tests/theme.test.tsx`.
9. **"Align package and utility naming with Event Manager, add contributor/architecture documentation, and organize clean multi-commit Git history."**
   - Renamed package/brand to `event-manager` (`package.json`, `index.html`, `src/App.tsx`), standardized helpers (`src/utils/event-*.ts`, `src/lib/rate-limit.ts`), and added `AGENTS.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, and `docs/ARCHITECTURE.md`.
10. **"Rename GitHub repository to `event-manager-ai`, set repository description and topics, clean stray README lines, and update repo links."**
    - Renamed remote repo to `dongarearnav124-oss/event-manager-ai`, configured GitHub About description and topics (`react`, `vite`, `typescript`, `gemini`, `ai-agents`, `event-planner`), and synced repository links in `README.md`, `CONTRIBUTING.md`, and `PROMPTS.md`.
11. **"Final quality, security, efficiency, and coverage audit (pushing coverage above 90% without breaking existing features)."**
    - Modularized `api/agent.ts` (`parseProxyRequest`, `forwardOpenAI`, `forwardGemini`, `nosniff`), promoted `@typescript-eslint/explicit-module-boundary-types` to `'error'`, added JSDoc to export utilities, expanded edge-case/PDF/ICS/API/timeout tests (`tests/exports-and-edge-cases.test.ts`), and raised test coverage to 91.59% statements / 93.76% lines with 0 `npm audit` vulnerabilities.
12. **"Update README: reorganize section sequence, remove old Mermaid diagrams, and add new diagrams covering system architecture, 3-screen state lifecycle, parallel revision re-checks, and resilient caching/fallback."**
    - Reordered `README.md` (Quick Start -> Visual Architecture -> Problem & Solution -> Structure -> Verification & Metrics -> Stack & Limits) and replaced the 3 previous diagrams with 4 updated Mermaid diagrams.
13. **"Add Night Mode toggle button directly on the StartScreen card and publish clean repository history under `jagtapgargi568-beep/prompt-war-X-syntax-squad-`."**
    - Added first-page Night Mode / Light Mode toggle inside `StartScreen.tsx` synced with `ThemeProvider`, added StartScreen toggle test assertions in `tests/theme.test.tsx`, and synced repo links for `jagtapgargi568-beep/prompt-war-X-syntax-squad-`.
14. **"Refresh Mermaid diagrams, configure GitHub repository description and topics, and tag release `v1.0.0`."**
    - Replaced diagrams in `README.md` (added Agent Trio `classDiagram` and Plan Health Score guardrail flow) and `docs/ARCHITECTURE.md`, set repository About metadata + topic tags, and created annotated release tag `v1.0.0`.
15. **"Publish structured Event Manager history, tags, and documentation under `fuckflagm/syntax-squad-`."**
    - Synced repository links in `README.md`, `CONTRIBUTING.md`, and `PROMPTS.md` and configured multi-commit history + `v1.0.0` release for `fuckflagm/syntax-squad-`.
16. **"Sync all latest Event Manager changes (StartScreen Night Mode toggle, updated Mermaid diagrams, tests, and `v1.0.0` release/tags) to `dongarearnav124-oss/event-manager-ai`."**
    - Switched active account back to `dongarearnav124-oss`, synced repository URLs in `README.md`, `CONTRIBUTING.md`, and `PROMPTS.md`, and published complete history + `v1.0.0` release on `dongarearnav124-oss/event-manager-ai`.

---

## Part 2: Agent System Prompts (`src/engine/prompts/`)

Each agent prompt lives in its own file with **Role**, **Task**, **Rules**, and **Output Format** (JSON-only).

### 1. The Mastermind ([`src/engine/prompts/mastermind.ts`](src/engine/prompts/mastermind.ts))
- **Produces:** `{ "steps": [{ "id": "schedule|budget|checklist", "instruction": "...", "rules": ["..."] }] }`
- **Rules:** Breaks the brief into 3 ordered steps with 3–5 acceptance rules; never executes the steps itself.

### 2. The Workhorse ([`src/engine/prompts/workhorse.ts`](src/engine/prompts/workhorse.ts))
- **Produces:** Step-specific `{ "items": [...] }` matching Schedule (`start`, `end`, `title`, `owner`), Budget (`category`, `amount`, `note`), or Checklist (`task`, `owner`, `due`).
- **Rules:** Follows acceptance rules, preserves valid items, and fixes all issues from Code Checks, Devil's Advocate, or Human Revision.

### 3. Devil's Advocate ([`src/engine/prompts/devilsAdvocate.ts`](src/engine/prompts/devilsAdvocate.ts))
- **Produces:** `{ "verdict": "pass" | "fail", "issues": [{ "severity": "critical|major|minor", "problem": "...", "fix": "..." }] }`
- **Rules:** Flags real broken rules, missing essentials, unrealistic costs/timings, or safety risks; fails only for `critical` or `major` issues.
