# Shubh Utsav

**Shubh Utsav** is an AI-assisted planner for Indian family celebrations — Haldi, Mehendi, Sangeet, Weddings, Engagements, and Pujas — featuring a streaming chat assistant, synchronized ₹ budget calculator, family guest list, and WhatsApp invitation generator.

## Features

- **Streaming Planning Assistant (`api/chat.ts`):** Word-by-word streaming replies with quick-reply chips (`"Plan a haldi"`, `"Guest list for 150"`, `"Veg menu under ₹500/plate"`), follow-up questions, `localStorage` chat persistence, and a **New chat** reset.
- **Synchronized Plan Panel:** Desktop side panel and mobile slide-up sheet with 4 live tabs:
  - **Plan:** Ritual timeline, Pure Veg / Jain / Mixed menu ideas, and family checklist.
  - **Guests:** Track family RSVPs (`confirmed`, `pending`, `declined`), dietary preferences (`Veg`, `Jain`, `Non-Veg`), and plus-one headcount.
  - **Budget:** Live INR (`₹`) budget & per-plate catering calculator with category breakdown.
  - **Invite:** Customizable Indian family invitation builder with one-tap WhatsApp copy.
- **Apple-Inspired Minimal UI:** Clean neutral surfaces (`#f5f5f7`), frosted-glass sticky navbar, light/dark/system themes, WCAG-compliant focus & `aria-live` support, and `prefers-reduced-motion` compliance.

## Tech Stack

- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS 4, Lucide Icons
- **Validation & API:** Zod 4, Vercel Serverless Functions (`api/chat.ts`), Gemini / OpenAI with offline deterministic fallback
- **Quality & Testing:** ESLint (`typescript-eslint`, `react-hooks`, `jsx-a11y`), Prettier, Vitest, React Testing Library, `axe-core`, GitHub Actions CI

## Run Locally

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install --legacy-peer-deps
cp .env.example .env.local
npm run dev
```

### Environment Setup

Add server-side provider keys to `.env.local` (never expose keys with `VITE_`):

```env
GEMINI_API_KEY=
OPENAI_API_KEY=
```

When neither key is set, `api/chat.ts` and the client fallback automatically generate deterministic Indian family event plans offline.

## Scripts

- `npm run dev` — Start local Vite dev server with `/api/chat` proxy
- `npm run lint` — Run ESLint (`--max-warnings=0`)
- `npm run typecheck` — Run TypeScript strict type checking
- `npm run format:check` — Verify Prettier formatting
- `npm run test` / `npm run test:coverage` — Run Vitest + React Testing Library suite
- `npm run build` — Build production bundle

## Folder Structure

```text
api/
  chat.ts                  # Streaming Vercel serverless endpoint (Zod + rate limiting)
src/
  api/chatClient.ts        # Streaming fetch client with retry & offline fallback
  components/              # ThemeProvider, ThemeToggle
  features/
    budget/                # BudgetCalculatorPanel.tsx
    chat/                  # ChatPanel.tsx, useChatPlanner.ts, types.ts
    guests/                # GuestListPanel.tsx
    invites/               # InviteGeneratorPanel.tsx
    plan/                  # PlanSidePanel.tsx
  lib/                     # utsav-math.ts, validators.ts, rate-limit.ts, cache.ts, theme.ts
tests/                     # Vitest + RTL + axe-core unit & UI tests
```

## License

MIT — © 2026 Gargi Jagtap
