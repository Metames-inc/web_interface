# Phase 1 report — Foundations

Status: **complete**. Preview: https://claude.ai/artifact/MerW39CPmWEUEfQjP6FgCc (private)

## Built
- Next.js 16.4.6 app in `interface/`, TypeScript strict (+ `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Tailwind v4 reduced to tokens only.
- `styles/tokens.css`: brand primitives → semantic tokens for dark (default) and light; density (comfortable / compact); motion; reduced motion.
- Contrast gate `scripts/contrast.ts` → `docs/contrast-report.md`: **126 pairs, all pass** (text 4.5:1, non-text 3:1). Runs in `prebuild`. It caught one real failure during the phase (light chart grey, fixed).
- No-colour-literal gate `scripts/check-no-hex.ts` in `prebuild`.
- Money in integer minor units; formatters `formatMoney / Pct / Delta / Number / Quantity / Date / AsOf` (U+2212 minus, ISO codes, JPY/BHD exponents, exact decimal quantities).
- Types for the whole domain, repository interfaces (10 repositories), mock implementations, fixtures: 30 fictional assets across 6 classes, 15-position portfolio in USD/GBP/AED/SAR, 3 strategies, 50 audit events, 20 memory items.
- Strategy state machine + deterministic validation (pulled forward from Phase 4 because the data layer needed it).
- Core components (21) and domain components (StatValue, Delta, Num, SourceChip, AsOf, Provenance, ConfidenceTag, FactBlock, InferenceBlock, SimulationBadge, SampleDataLabel, AssetClassTag, RiskFlag, StatusTimeline, ContextChip, AskAboutThis, DisclaimerLine, ChartFrame, LineChartMini).
- `/design-system`: every component and state, dark and light side by side, density toggle.

## Checks
| Check | Result |
|---|---|
| typecheck | clean |
| lint | clean |
| unit tests (Vitest) | 42 passed |
| build (with contrast + hex gates) | clean |
| e2e (Playwright) | 11 passed: axe 0 serious/critical on / and /design-system × 2 themes × 2 widths; skip link; table sort with aria-sort; theme persists |
| screenshots | `docs/screens/` (8 images) |

## Mocked
- All data. Assistant `send` returns Insufficient evidence only (scripted prompts are Phase 2).
- `/` is a placeholder until the Assistant home (Phase 2).

## Open
- Q1 Git remote (work is committed locally only; container is ephemeral).
- Q3 real vs fictional tickers, Q4 signal colours, Q7 logo — see `OPEN_QUESTIONS.md`.
- Fonts in the Artifact preview may fall back to system fonts if the viewer blocks same-origin fonts.
- In the preview, the logo link points to `/` and does not work inside the Artifact frame.

## Deviations
D2, D6, D10 in `DESIGN_DECISIONS.md`. Data layer and strategy machine were pulled into Phase 1 (plan F3).
