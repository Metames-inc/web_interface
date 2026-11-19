# AssetsAI — web interface

Intelligence for Capital. One AI interface for global assets.

MVP frontend: the AI Assistant as the primary interface, with Portfolio, Asset, Compare, Strategies,
Monitoring, Activity and Capital Memory as context surfaces. All data is fictional sample data and
all execution is simulated.

## Layout

- `interface/` — Next.js app (TypeScript strict, Tailwind tokens, shadcn/Radix, TanStack, Zustand, Recharts)
- `docs/UX_BRIEF.md` — product and UX brief (source of truth)
- `docs/IMPLEMENTATION_PLAN.md` — phases, structure, data-access interfaces
- `docs/DESIGN_DECISIONS.md` — every assumption and deviation, with reasons
- `docs/OPEN_QUESTIONS.md` — decisions waiting on the product owner
- `docs/phase-reports/` — per-phase reports; `docs/screens/` — screenshots; `docs/contrast-report.md` — contrast gate output

## Run

```bash
cd interface
pnpm install
pnpm dev            # http://localhost:3000, design system at /design-system
pnpm verify         # typecheck, lint, unit tests, build (includes contrast and colour-literal gates)
pnpm test:e2e       # Playwright: axe accessibility, keyboard, screenshots (needs a production build)
```

Status: Phases 1–4 and 6 complete (full simulated interface with transactions, compliance, tax, payouts, listings and billing). Reports in `docs/phase-reports/`.
