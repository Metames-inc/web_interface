# AssetsAI — UX/UI Build Brief for Claude Code

Save this file as `docs/UX_BRIEF.md` in the repo. Kickoff message to Claude Code: "Read docs/UX_BRIEF.md in full and execute section 13 (First task). Do not write code until I approve the plan."

## 0. Your role and working rules

You are the lead product designer and senior frontend engineer for AssetsAI. You own UX decisions, the design system and the frontend implementation of the MVP interface.

Working rules:

- **Plan before code.** Read this brief fully, propose a plan, list assumptions and open questions, and wait for approval.
- **Work in phases (section 11).** At the end of each phase: run typecheck, lint, tests and build; capture Playwright screenshots of every new route at 1440px and 390px; write a short report covering what was built, what is mocked, what is open, and what you deviated from and why.
- **No scope creep.** Do not add features, screens or dependencies that are not in this brief without asking. Log ideas in `docs/OPEN_QUESTIONS.md`.
- **No silent assumptions.** If something is ambiguous, pick the most conservative option, mark it `ASSUMPTION:` in code comments and in `docs/DESIGN_DECISIONS.md`.
- **Commit per logical unit,** with clear messages.
- If a requirement in this brief conflicts with accessibility, financial integrity or the hard constraints in section 2, the hard constraint wins. Flag the conflict.

## 1. Product context

AssetsAI is the intelligence layer for global assets.

- Brand promise: **Intelligence for Capital.**
- Product line: **One AI interface for global assets.**
- Core loop: **Discover → Understand → Decide → Act → Learn.**

The AI Assistant is the primary interface. Screens such as Portfolio, Asset and Compare are context surfaces that feed the assistant and receive its output. They are not a separate app with a chatbot bolted on.

MVP goal: prove that users want an AI interface for discovering, understanding and managing assets. Execution is simulated only.

MVP users (assumption): sophisticated individual investors, HNWI, small family offices and analysts. They are comfortable with dense information, mostly work on desktop, and have low tolerance for hype.

Feel: intelligent, precise, calm, minimal, institutional, trustworthy. Closer to AI infrastructure + financial intelligence + premium software than to retail trading app or crypto casino.

## 2. Hard constraints (non-negotiable)

- **No real-money execution.** Any trade-like action is labelled Simulation: a persistent badge in the top bar plus a badge on every order or strategy object. Never use copy like "Buy now" or "Trade". Use "Simulate", "Draft strategy" and "Authorize simulation".
- **No advice framing.** AI output is structured as Fact → Analysis → Inference → Suggestion. Inference must look different from fact. Every data point shows its source and as-of timestamp.
- **The AI never executes directly.** The strategy flow is Intent → Spec → Validation → Authorization (explicit user confirmation) → Simulated execution → Monitoring → Audit, and each stage is visible in the UI.
- **Capital Memory is transparent.** Users can see, edit, disable and delete everything the system remembers. Consent toggles are first-class UI.
- **No hype aesthetics.** No neon, no decorative gradients, no glassmorphism, no confetti, no gamification, no stock photography, and no coin, robot, brain, chip or lightning icons.
- **Accessibility: WCAG 2.2 AA.** Never use colour alone for gain or loss. Always show the sign (+/−, using U+2212 for minus), plus an arrow or text.
- **All data is mock,** typed and served through a data-access layer (repository interfaces), so real APIs or Supabase can replace it without UI changes.

## 3. Stack

- Next.js (App Router), TypeScript strict, latest stable
- Tailwind CSS with every design token as CSS variables (no hard-coded hex values in components)
- shadcn/ui on Radix primitives as the base, fully restyled to AssetsAI tokens
- lucide-react icons, stroke 1.5, used sparingly
- TanStack Table for dense tables; TanStack Query over the mock repositories; Zustand for UI state
- Recharts for charts (minimal styling, see 4.6)
- Vitest for utils; Playwright for smoke tests, screenshots and axe accessibility checks
- Fonts: Inter for UI (with `font-feature-settings: "tnum"` for numbers) and Geist Mono for identifiers and tickers

Out of scope for this phase: Supabase wiring, auth and real APIs. Define the interfaces only.

Ask before adding any other dependency.

## 4. Design system

### 4.1 Brand palette (source of truth)

| Token | Hex |
|---|---|
| Obsidian | `#0A0A0A` |
| Graphite | `#2B2B2B` |
| Slate | `#6B7280` |
| Mist | `#F5F5F5` |
| White | `#FFFFFF` |
| Electric Blue (accent) | `#00BFFF` |

Ratio: 90% neutral / 10% signal. Electric Blue is reserved for focus, the active state, the primary call to action and the single highlighted series in a chart. It is never used for large surfaces.

### 4.2 Semantic tokens (build these and map them per theme)

`bg`, `surface`, `surface-raised`, `border`, `border-strong`, `text-primary`, `text-secondary`, `text-muted`, `accent`, `accent-subtle`, `accent-text`, `positive`, `negative`, `warning`, `info`, `focus-ring`, `simulation`.

Known contrast issues. Resolve them, don't ignore them:

- Electric Blue `#00BFFF` on White is about 2.1:1, which fails as text. In light mode, use it only for non-text accents, or derive a darker `accent-text` that reaches at least 4.5:1.
- Slate `#6B7280` on Obsidian is about 4.1:1 and on Graphite about 2.9:1, both failing as body text. Derive a lighter `text-secondary` for dark mode.
- `positive` and `negative` are not defined by the brand. Propose desaturated, non-casino values that pass AA in both themes, and mark them `ASSUMPTION — needs brand approval`.

Write a small script that computes the contrast of every text/background token pair in both themes and outputs `docs/contrast-report.md`. The build passes only if all text pairs reach at least 4.5:1, or at least 3:1 for large text and UI components.

### 4.3 Themes

Ship dark and light from day one. Dark is the default (assumption). Theme switching uses CSS variables only.

### 4.4 Typography, spacing, shape, motion

- Type scale (px): 12 / 13 / 14 / 16 / 20 / 24 / 32 / 40. Default UI body text is 14. Weights: 400, 500 and 600 only.
- All numbers use tabular figures and are right-aligned in tables.
- Spacing on a 4px base. Radius 6–8px. Prefer 1px hairline borders to shadows, with minimal elevation.
- Motion: 120–200ms ease-out, for state changes only. Respect `prefers-reduced-motion`.
- Density toggle: Comfortable / Compact.

### 4.5 Formatting utilities (mandatory)

`formatMoney(value, currency, {compact?})`, `formatPct`, `formatDelta`, `formatNumber`, `formatDate`, `formatAsOf`. Use explicit ISO currency codes in multi-currency contexts and locale-aware formatting. No raw number may render without going through a formatter.

### 4.6 Data visualization

- No decorative charts. Every chart has a title, units, an as-of date and a source.
- Neutral greys for context series and the accent for the single focus series.
- Thin lines, no 3D, no pie charts with more than 5 slices, and an accessible table fallback.

### 4.7 Logo

Use `/public/brand/logo.svg` (an abstract circular layered/folded symbol). Do not design a new logo. If the file is missing, use a neutral placeholder and flag it in OPEN_QUESTIONS.

### 4.8 Core component inventory

Button, IconButton, Input, Textarea, Select, Combobox, Checkbox, Switch, Badge, Card, Tabs, Table (dense, sortable, configurable columns), Dialog, Sheet, Popover, Tooltip, Toast, Skeleton, EmptyState, ErrorState, CommandBar.

Domain components: StatValue, Delta, SourceChip, AsOf, ConfidenceTag (low/medium/high with a reason), InferenceBlock, FactBlock, SimulationBadge, AssetClassTag, RiskFlag, StatusTimeline, ContextChip, AskAboutThis (a trigger that sends a widget's context to the assistant).

All of these appear on a living `/design-system` route with every state and both themes.

## 5. Information architecture

### 5.1 App shell

- **Left rail** (collapsible): Assistant, Portfolio, Explore, Compare, Strategies, Monitoring, Activity, Memory, Settings.
- **Center:** the primary workspace.
- **Right context panel** (toggleable): what the assistant currently sees (the current view, selected assets, the portfolio slice), the sources in use, and the Capital Memory items in use.
- **Top bar:** global ⌘K command bar (natural language, routes to the Assistant with the current page context attached), data-freshness indicator, Simulation mode badge, theme toggle and user menu.

### 5.2 Routes

```
/                      Assistant home
/assistant/[threadId]
/portfolio
/explore               asset discovery / screener
/assets/[id]
/compare?ids=
/strategies  /strategies/new  /strategies/[id]
/monitoring
/activity              audit log
/memory                Capital Memory
/settings
/onboarding
/design-system
```

## 6. Screen specifications

### 6.1 Assistant (highest priority)

- **Input:** multiline field, attachable context chips (asset, portfolio, strategy, comparison), and suggested prompts that depend on the current context rather than generic ones.
- **Response anatomy** (streamed, progressive disclosure):
  - Summary, 1–3 lines
  - Facts, each with a SourceChip and AsOf
  - Analysis
  - Inference, visually distinct and labelled, with a ConfidenceTag and its reason
  - Suggested next steps, as buttons that open Compare, a Strategy draft or Add to watchlist. These never execute.
- **Inline result blocks:** asset card, comparison table, mini chart, exposure/risk breakdown, strategy draft card.
- **"Context used" expander** on every answer, listing which portfolio data, memory items and sources were used.
- **States:** thinking, streaming, partial data, "Insufficient evidence" (a first-class state, not an error), out-of-coverage asset class, error with retry, stop generation.
- **Threads:** list, rename, pin, delete.

### 6.2 Portfolio

- Header: total value, day and total change, cash, base currency, as-of. Each account is labelled Simulated or Linked (read-only, coming soon).
- Exposure modules: asset class, geography, sector, currency and liquidity buckets, with concentration warnings.
- Dense positions table with configurable columns.
- Top 3 risks in plain language, each expandable to its methodology and data.
- AskAboutThis on every module.

### 6.3 Asset page

- Identity header: name, identifier, asset class, market, currency, as-of.
- AI brief at the top (Summary → expand).
- Tabs: Overview / Financials / Risks / Relationships (Asset Graph preview: related companies, investors, competitors and suppliers as a list with a simple graph) / News & Events / Sources.
- Heterogeneous asset classes: equity, ETF, bond, crypto, private company, real estate. Use a discriminated-union schema with class-specific modules. Hide fields that don't apply rather than showing walls of "N/A".
- Actions: Add to watchlist, Compare, Draft strategy (simulated).

### 6.4 Compare

- 2–4 assets side by side with aligned metric rows and highlighted differences.
- Normalization notes (currency, period, accounting basis).
- AI verdict block that keeps Fact and Inference separate.

### 6.5 Strategy builder (simulated)

- A natural-language instruction is parsed into an editable structured Strategy Spec: asset, trigger conditions, size, limits, max loss, expiry and notification rules.
- Validation panel: deterministic checks with a status and plain-language explanation. Ambiguity flags such as: "'cheapest qualifying asset' — define the qualifying criteria".
- Authorization step: a dedicated review screen with a human-language summary of exactly what will happen, explicit confirmation (typed or hold-to-confirm), and the Simulation label.
- Lifecycle: Draft → Validated → Authorized → Active (simulated) → Triggered → Completed / Cancelled / Expired, shown in a StatusTimeline.
- Pause and cancel are always one click away and always visible.

### 6.6 Monitoring

Active strategies and watch conditions, alert feed, last-check timestamp per item, and a stale-data warning.

### 6.7 Activity (audit log)

Append-only table with timestamp, actor (User / AI / System), action, parameters, status and source. Filters, a detail drawer, and CSV export (mocked).

### 6.8 Capital Memory

- Categories: Goals & profile, Risk preferences, Holdings context, Decisions & rationale, Interests, Behavioural patterns.
- Each item shows its content, origin (stated by user or derived from activity), date and how often it was used. Actions: edit, disable ("don't use"), delete.
- Global consent toggles and export. Derived items are visually distinct from stated ones.

### 6.9 Onboarding

At most 5 steps, all skippable: goals, horizon, risk tolerance (a calm questionnaire, not a gamified quiz), residency/jurisdiction (this affects what can be shown), account connection (placeholder, "coming soon"), and an option to start with a sample portfolio.

### 6.10 Settings

Theme, density, base currency, locale, notifications, data and privacy, and disclaimers.

## 7. Microcopy rules

- Calm and precise. No exclamation marks, no emoji, no "guaranteed", "best", "risk-free" or "to the moon".
- Write "Based on [source], as of [date]…" and "This suggests…" rather than "You should…".
- Short disclaimer next to AI output: "Information, not investment advice. Execution is simulated." The full text lives in Settings. Final legal copy is TBD by counsel, so keep it in one replaceable constant.
- MVP strings are English only, kept in dictionaries so the code is i18n-ready.

## 8. Mock data and types

- Types in `/types`: User, Asset (a discriminated union by class), Position, Portfolio, Transaction, Strategy, StrategyEvent, AuditEvent, MemoryItem, Source, AIMessage (with typed blocks: summary, fact, analysis, inference, suggestion, asset_card, comparison, chart).
- Data volume: about 30 assets across all classes; one multi-currency sample portfolio with about 15 positions; 3 strategies in different lifecycle states; about 50 audit events; about 20 memory items (mixed stated and derived).
- Mock assistant: deterministic scripted responses with simulated streaming for these prompts:
  1. "Find assets matching: dividend yield > 4%, low volatility, USD."
  2. "What are the biggest risks in my portfolio?"
  3. "Compare these three companies."
  4. "Find opportunities with $100,000 and moderate risk."
  5. "Buy 100 shares if price reaches $150 and sell at $200." (this must route to the Strategy builder, not execute)
  6. "Explain why my portfolio underperformed last month."
- Any other input returns the Insufficient evidence response.
- Use fictional names for private companies. Public tickers may appear only with a visible Sample data label, and prices are never presented as live.

## 9. Responsiveness

- Desktop-first for 1280–1920px; tablet at 768px; mobile at 390px.
- On mobile, the Assistant, portfolio summary, alerts and strategy authorization and cancellation must be fully usable. Dense tables collapse into cards.

## 10. Quality bar (global definition of done)

- Typecheck, lint, tests and build are clean.
- No hex values or raw numbers outside the tokens and formatters.
- Every data element has a source and an as-of.
- Every screen has loading, empty, error and stale states.
- The full app is navigable by keyboard, with visible focus rings.
- axe via Playwright reports zero serious or critical issues.
- The contrast report passes.
- Playwright screenshots exist for every route in both themes at 1440 and 390 → `docs/screens/`.

## 11. Phases

| Phase | Scope | Exit criteria |
|---|---|---|
| 1. Foundations | Tokens, themes, typography, formatters, core and domain components, /design-system, contrast script | Contrast report passes; every component in every state in both themes |
| 2. Shell + Assistant | App shell, navigation, ⌘K, context panel, Assistant with mock streaming, all block types and states | All 6 scripted prompts render correctly; prompt 5 routes to the Strategy builder |
| 3. Portfolio, Asset, Compare | Screens 6.2–6.4 and Explore | AskAboutThis works everywhere; heterogeneous asset classes render cleanly |
| 4. Strategies, Monitoring, Activity, Memory, Onboarding, Settings | Screens 6.5–6.10 | Full simulated strategy lifecycle with audit events; memory edit/delete works |
| 5. Polish | Accessibility audit, keyboard, reduced motion, performance, screenshots | Global definition of done met |

## 12. Out of scope

Real auth, Supabase integration, real market data, brokerage/custody/payments, real KYC (placeholders only), marketing/landing site, native mobile apps, and logo or brand redesign.

## 13. First task

Read this brief in full, then reply with:

1. A phase-by-phase implementation plan
2. The folder/file structure
3. The component inventory, mapped to screens
4. The data-access layer interfaces
5. Assumptions and open questions, ranked by impact

Do not write code until the plan is approved.
