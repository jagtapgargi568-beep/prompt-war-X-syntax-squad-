# Contributing to FestFlow

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Add `GEMINI_API_KEY` or `OPENAI_API_KEY` inside `.env.local` for live AI runs; without server keys FestFlow operates cleanly in offline **Demo Mode**.

## Code & Testing Rules

1. Keep deterministic calculations and rule validation inside `src/lib/fest-math.ts` and `src/lib/validators.ts`.
2. Organize UI and domain logic inside `src/features/<feature>/`.
3. Never commit secrets or bypass ESLint (`--max-warnings=0`).

```bash
npm run format:check
npm run typecheck
npm run lint
npm run test:coverage
npm run test:validators
npm run test:smoke
npm run build
```
