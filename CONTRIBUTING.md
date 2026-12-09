# Contributing to Event Manager

Thank you for contributing to **Event Manager (The Agent Trio)**.

## Local Setup

```bash
git clone https://github.com/jagtapgargi568-beep/prompt-war-X-syntax-squad-.git
cd prompt-war-X-syntax-squad-
npm install
cp .env.example .env.local
npm run dev
```

Add `GEMINI_API_KEY` or `OPENAI_API_KEY` inside `.env.local` on the server side to enable live model runs; otherwise the app runs cleanly in clearly labeled **Demo Mode**.

## Development Workflow

1. Keep business math, schedule overlap checks, budget caps, and date rules in plain TypeScript (`src/lib/plan-math.ts`, `src/lib/validators.ts`).
2. Keep system prompts isolated per agent inside `src/engine/prompts/` and document changes in `PROMPTS.md`.
3. Never commit `.env*` secrets or hardcode API keys in `src/`.
4. Follow Prettier formatting and strict ESLint (`--max-warnings=0`).

## Pre-PR Verification Checklist

Run all checks locally before opening a pull request:

```bash
npm run format:check
npm run typecheck
npm run lint
npm run test:coverage
npm run test:validators
npm run build
```

All UI changes should preserve keyboard navigation, visible focus states, WCAG AA contrast in both Light and Dark themes, and pass the `axe-core` accessibility suites in `tests/`.
