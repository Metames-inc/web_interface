# Phases 2–4 report — full interface

Status: **complete** (Phase 5 polish partly done: axe, keyboard, no horizontal scroll, screenshots).

## Built
- **Shell**: left sidebar (logo, New thread, 8 sections, pinned and recent threads with rename / pin / delete, account menu), top bar (⌘K command bar, data-freshness popover, Simulation badge, theme toggle, context panel toggle), right "What the assistant sees" panel (current view, attached context, sources and Capital Memory used by the last answer). Mobile drawer and sheet.
- **Assistant**: home with context-aware suggested prompts, threads, streamed answers (thinking → retrieving → composing → streaming), all block types (summary, fact, analysis, inference, suggestion, asset card, comparison, chart, exposure, strategy draft, notice), "Context used" on every answer, stop generation, regenerate, error with retry, partial data, out of coverage, Insufficient evidence.
- **Six scripted prompts** run on the same data as the screens (prompt 6 attribution reconciles to the performance series).
- **Portfolio**: header, accounts (simulated / linked placeholder), top 3 risks with methodology and data, performance vs benchmark, 5 exposure modules with concentration warnings, positions table with configurable columns, AskAboutThis on every module.
- **Explore**: filters (text, class, volatility, region, currency, yield), results table, multi-select into Compare.
- **Asset**: identity header, AI brief with expandable reasoning, tabs Overview / Financials / Risks / Relationships (list + graph) / News & Events / Sources, class-specific metrics for all 6 classes with no "N/A" walls, watchlist, Compare, Draft strategy, residency out-of-coverage banner.
- **Compare**: 2–4 assets, add/remove, aligned rows with "Highest" marked in text, normalization notes, AI verdict with Fact and Inference separated.
- **Strategies**: list, Intent → Spec parser, editable spec, ambiguity flags, deterministic validation, dedicated authorization review with plain-language summary and typed confirmation, lifecycle timeline, Pause / Resume / Cancel always visible (sticky), simulated checks and fills, per-strategy audit trail.
- **Monitoring**: strategies and watch conditions with last-check time and staleness, watchlist, alert feed with acknowledge, stale-feed banner.
- **Activity**: append-only log, filters, detail drawer, CSV export (mocked).
- **Capital Memory**: consent switches, add item, 6 categories, stated vs derived visually distinct, edit / switch off / delete with undo, JSON export.
- **Settings**: theme, density, locale, base currency, residency, notifications, data and privacy, full disclaimers.
- **Onboarding**: 5 skippable steps; answers become stated memory items.

## Checks
| Check | Result |
|---|---|
| typecheck, lint | clean |
| unit tests | 42 passed |
| build (contrast + colour-literal gates) | clean, 132 static pages |
| e2e | **83 passed**: axe 0 serious/critical and no horizontal scroll on 18 screens × 2 themes × 2 widths; prompts 1–6; Insufficient evidence; full strategy lifecycle with audit; memory edit/delete; AskAboutThis + ⌘K; keyboard |
| screenshots | `docs/screens/` (72 images) |

## Bugs found by the checks and fixed
- An answer was briefly rendered twice between stream end and refetch.
- Draft strategy lost the selected asset if "Parse" was pressed before the asset list loaded.
- Account button's accessible name did not match its visible text.
- Disabled memory items dropped below contrast because of opacity.
- Compare table widened the page on phones.
- Risk copy overstated technology concentration (D24).

## Mocked
All data, the assistant, execution, CSV/JSON export, account linking. Prices are fictional and never live.

## Open
Q1 closed (repo: Metames-inc/web_interface). Still open: Q2 legal review, Q3 real vs fictional tickers, Q4 signal colours, Q7 official logo SVG.
