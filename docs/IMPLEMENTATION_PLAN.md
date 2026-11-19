# AssetsAI MVP — Implementation Plan (v1, awaiting approval)

Status: **PROPOSED**. No application code is written until this plan is approved.
Source of truth: `docs/UX_BRIEF.md`. Where this plan deviates or extends, it is marked **[DEVIATION]** or **[DECISION NEEDED]**.

---

## 0. Findings from reading the brief (before planning)

These change the plan. Each is either resolved here or escalated to section 5.

| # | Finding | Effect |
|---|---|---|
| F1 | Repo is empty: no `package.json`, no `public/brand/logo.svg`, no git remote. | Phase 1 starts with scaffolding. Logo → placeholder + OPEN_QUESTIONS. Work in an ephemeral cloud container is **lost unless pushed** — a remote is needed before Phase 1 ends. |
| F2 | Additional contrast failures not listed in 4.2: Slate `#6B7280` on Mist `#F5F5F5` = **4.43:1** (fails body text in light mode). Electric Blue as a light-mode focus ring = **2.12:1** (fails the 3:1 non-text requirement, WCAG 1.4.11 / 2.4.13). Graphite `#2B2B2B` hairline on Obsidian = **1.40:1** (fine for decorative dividers, fails 3:1 for input boundaries). | Contrast script also checks non-text pairs: focus ring, input borders, chart focus series. `border` (decorative) and `border-strong` (≥3:1, used on interactive controls) are split by rule. |
| F3 | Phase dependency: Phase 2 exit requires prompt 5 to route to the Strategy builder, which is built in Phase 4. Phase 2 assistant blocks (asset card, comparison, chart) need fixtures specified for Phase 3. | Types, fixtures and mock repositories move into **Phase 1**. Phase 2 ships a minimal `/strategies/new` that renders the parsed draft spec read-only; Phase 4 makes it editable. |
| F4 | "Hold-to-confirm" is a timed pointer gesture; it is hard to operate by keyboard / switch / screen reader and interacts with WCAG 2.2.1 / 2.5.x. | Default to **typed confirmation** (type the strategy short-name or `SIMULATE`). Hold-to-confirm not built. Hard constraint (a11y) wins — flagged. |
| F5 | The authorization "dedicated review screen" is not in the route list (5.2). | Implement as a full-width step inside `/strategies/[id]` (`?step=authorize`) — no new route. **[DECISION NEEDED]** Q6. |
| F6 | "Compare these three companies" has no defined three. | If ≥2 assets are attached as context chips, use them; otherwise the response asks which three (clarification block) and offers the last three viewed. No silent default. |
| F7 | "No raw number renders without a formatter" cannot be fully enforced by ESLint. | Enforced by construction: numeric display only through `StatValue` / `Delta` / `<Num>` and table cell renderers that require a typed value; plus a CI grep check for `{someNumber}` patterns in JSX is impractical — we rely on types (`Money`, `Pct`, `Qty` branded types not assignable to `ReactNode`). |
| F8 | Floating-point money is a financial-integrity risk even in a mock. | `Money` = integer minor units + ISO 4217 code; quantities as decimal strings with scale; ratios as numbers only inside formatters. **[DECISION NEEDED]** Q9 (confirm). |
| F9 | MENA is a target market; RTL is not in scope. | No Arabic now, but use CSS logical properties (`ms-*`, `me-*`, `start/end`) from day one so RTL is a later config change, not a refactor. Zero cost now. |

---

## 1. Phase-by-phase implementation plan

Every phase ends with: `typecheck` · `lint` · `vitest` · `next build` · `contrast` · `no-hex check` · Playwright smoke + axe · screenshots (1440 + 390, dark + light) for new routes → `docs/screens/` · report → `docs/phase-reports/phase-N.md` (built / mocked / open / deviations).

### Phase 1 — Foundations (+ data layer, per F3)

1. **Scaffold**: Next.js (latest stable, exact version pinned), TS strict (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Tailwind (v4, CSS-first `@theme`), ESLint flat config, Prettier, Vitest, Playwright. pnpm.
2. **Tokens** (`styles/tokens.css`): brand primitives → semantic tokens per theme (`[data-theme="dark"|"light"]`), type scale, spacing, radius, motion, density (`[data-density="compact"]` changes row heights / paddings only). Tailwind maps every utility colour to `var(--…)`. No hex outside `tokens.css`.
3. **Proposed semantic values** (verified ratios; final numbers come from the script):

   | Token | Dark | Light | Note |
   |---|---|---|---|
   | bg | `#0A0A0A` | `#FFFFFF` | |
   | surface | `#111111` | `#F5F5F5` | |
   | surface-raised | `#1A1A1A` | `#FFFFFF` | |
   | border (decorative) | `#2B2B2B` | `#E5E5E5` | not for control boundaries |
   | border-strong (controls) | ≥3:1 vs surface, derived | ≥3:1, derived | F2 |
   | text-primary | `#F5F5F5` | `#0A0A0A` | |
   | text-secondary | `#A3A3A3` (6.9:1 on #1A1A1A) | `#525252`-range | Slate fails both themes as body text |
   | text-muted | ≥4.5:1, derived | ≥4.5:1, derived | muted ≠ illegible |
   | accent | `#00BFFF` | `#00BFFF` (non-text only) | |
   | accent-text | `#00BFFF` (9.3:1) | `#006A9E` (5.4:1 on Mist) | derived from brand hue |
   | primary button | Obsidian text on Electric Blue (9.3:1) | same | one rule, both themes |
   | focus-ring | `#00BFFF` | `#006A9E` | F2 |
   | positive | `#4CAF8A` (7.4:1) | `#1E7A55` (4.9:1 on Mist) | ASSUMPTION — needs brand approval |
   | negative | `#D9776B` (6.4:1) | `#B4433A` (5.1:1 on Mist) | ASSUMPTION — needs brand approval |
   | warning | `#D4A54A` | `#8A5A00` | ASSUMPTION |
   | simulation | neutral outline + text label | same | not a colour signal; label carries meaning |

4. **Contrast script** (`scripts/contrast.ts`): reads tokens from `tokens.css`, evaluates a declared pair matrix (text×background, non-text×background) per theme, writes `docs/contrast-report.md`, exits non-zero on failure. Wired into `pnpm build` via `prebuild`.
5. **No-hex check** (`scripts/check-no-hex.ts`): fails on `#[0-9a-f]{3,8}` / `rgb(` outside `styles/tokens.css`.
6. **Formatters** (`lib/format/*`): `formatMoney`, `formatPct`, `formatDelta` (sign always shown, U+2212 minus, returns `{text, direction, srLabel}`), `formatNumber`, `formatDate`, `formatAsOf` (relative + absolute, TZ-explicit). Locale + base currency from settings store. Full Vitest coverage incl. zero, negative zero, NaN guard, compact, JPY (0 decimals), BHD/KWD (3 decimals — MENA), very large and very small crypto values.
7. **i18n + copy**: `lib/i18n/en.ts` dictionary, typed `t()`; `lib/copy/legal.ts` with `DISCLAIMER_SHORT` / `DISCLAIMER_FULL` as the single replaceable constants.
8. **Types** (`/types`) and **repository interfaces** (section 4) + **mock implementations** + **fixtures** (30 assets, 1 portfolio / 15 positions / 4 currencies, 3 strategies, ~50 audit events, ~20 memory items, sources). Fixed clock `MOCK_NOW` so screenshots are deterministic.
9. **Core components** (shadcn/ui generated, then restyled) and **domain components** (section 3).
10. **`/design-system`** route: every component × every state × both themes × both densities, side-by-side theme panes.

Exit: contrast report passes; every component in every state in both themes; formatter tests green.

### Phase 2 — Shell + Assistant

1. App shell: collapsible left rail, top bar (⌘K, freshness indicator, Simulation badge, theme toggle, user menu), toggleable right context panel; mobile: rail → bottom sheet nav, context panel → sheet.
2. Context system (Zustand `useAssistantContext`): pages register what is visible (view, selected assets, portfolio slice); `AskAboutThis` and ⌘K attach it as `ContextChip`s.
3. CommandBar (⌘K / Ctrl+K): natural-language input + navigation items; submitting routes to `/assistant/[new]` with context attached.
4. Assistant: composer (multiline, chips, context-aware suggested prompts), thread list (rename / pin / delete), streamed rendering of all block types, "Context used" expander, disclaimer line, stop generation.
5. Mock assistant engine: intent matcher over normalized input → 6 scripts; anything else → Insufficient evidence. Streaming via `AsyncIterable` events with deterministic delays (0 in tests). Fault injection flags for partial data / out-of-coverage / error-with-retry so every state is demonstrable.
6. Prompt 5 → emits `route` event with a parsed `StrategySpecDraft`; UI shows a strategy draft card with "Open in Strategy builder" (no auto-navigation, no execution). Minimal read-only `/strategies/new?draft=…`.

Exit: 6 scripted prompts render correctly; prompt 5 lands in the Strategy builder; all states reachable.

### Phase 3 — Portfolio, Asset, Compare, Explore

1. Portfolio: header, account labels (Simulated / Linked — coming soon), 5 exposure modules with concentration warnings, positions table (TanStack Table, sortable, configurable columns persisted in store; cards on mobile), top 3 risks with methodology expanders, AskAboutThis on every module.
2. Asset page: identity header, AI brief, 6 tabs, class-specific modules via exhaustive `switch` on `asset.class` (compile-time error if a class is unhandled), Relationships list + simple SVG graph (no graph library), actions.
3. Compare: 2–4 assets, aligned metric rows (union of applicable metrics, class-aware), difference highlighting (not colour-only), normalization notes, verdict block.
4. Explore: screener (filters: class, region, currency, yield, volatility bucket), results table, add-to-compare selection.

Exit: AskAboutThis works everywhere; all 6 asset classes render with no "N/A" walls.

### Phase 4 — Strategies, Monitoring, Activity, Memory, Onboarding, Settings

1. Strategy builder: NL → editable spec; deterministic validation engine (`lib/strategy/validate.ts`, pure, unit-tested); ambiguity flags; authorization step with typed confirmation; lifecycle state machine (`lib/strategy/machine.ts`, illegal transitions impossible by type); StatusTimeline; sticky Pause / Cancel on every strategy view and on mobile. Every transition appends an audit event.
2. Monitoring: watch items, alert feed, last-check per item, stale warning (threshold configurable in mock).
3. Activity: append-only table, filters, detail drawer, CSV export (generated client-side from mock; real export later).
4. Capital Memory: 6 categories, stated vs derived visually distinct (label + icon, not colour only), edit / disable / delete (with undo toast), consent toggles, JSON export.
5. Onboarding: 5 skippable steps, outside the shell layout; writes stated memory items.
6. Settings: theme, density, base currency, locale, notifications, data & privacy, disclaimers (full text).

Exit: full simulated lifecycle Draft → … → Completed/Cancelled/Expired with audit trail; memory edit/delete works.

### Phase 5 — Polish

Keyboard pass (focus order, skip link, rail/panel shortcuts), reduced motion, axe zero serious/critical on all routes, performance (route-level code splitting, Recharts lazy-loaded), loading/empty/error/stale for every screen verified, full screenshot set (≈16 routes × 2 themes × 2 widths ≈ 64 images), final report.

### Validation gate (recommendation, not scope change)

The MVP goal is to prove demand. After Phase 3 the core loop (Discover → Understand → Decide) is demonstrable. Recommend 5–8 sessions with target users at that point before investing in Phase 4 polish. This plan does not depend on it.

---

## 2. Folder / file structure

```
/
├─ app/
│  ├─ layout.tsx                    # html, fonts, theme/density attrs, providers
│  ├─ globals.css                   # imports styles/tokens.css + Tailwind
│  ├─ (app)/                        # routes inside the shell
│  │  ├─ layout.tsx                 # AppShell: rail, top bar, context panel
│  │  ├─ page.tsx                   # /  Assistant home
│  │  ├─ assistant/[threadId]/page.tsx
│  │  ├─ portfolio/page.tsx
│  │  ├─ explore/page.tsx
│  │  ├─ assets/[id]/page.tsx
│  │  ├─ compare/page.tsx
│  │  ├─ strategies/page.tsx
│  │  ├─ strategies/new/page.tsx
│  │  ├─ strategies/[id]/page.tsx   # includes ?step=authorize (F5)
│  │  ├─ monitoring/page.tsx
│  │  ├─ activity/page.tsx
│  │  ├─ memory/page.tsx
│  │  ├─ settings/page.tsx
│  │  ├─ loading.tsx  error.tsx  not-found.tsx
│  ├─ onboarding/page.tsx           # outside shell
│  └─ design-system/page.tsx        # outside shell
├─ components/
│  ├─ ui/                           # restyled shadcn primitives (section 3)
│  ├─ domain/                       # StatValue, Delta, SourceChip, …
│  ├─ charts/                       # LineChartMini, ExposureBar, ChartFrame (title/units/as-of/source + table fallback)
│  └─ shell/                        # AppRail, TopBar, ContextPanel, CommandBar, FreshnessIndicator, ThemeToggle
├─ features/
│  ├─ assistant/  (composer/, blocks/, threads/, engine-client.ts, use-stream.ts)
│  ├─ portfolio/  asset/  compare/  explore/
│  ├─ strategies/ monitoring/  activity/  memory/  onboarding/  settings/
├─ lib/
│  ├─ format/        money.ts pct.ts delta.ts number.ts date.ts asof.ts *.test.ts
│  ├─ money/         money.ts (minor-unit arithmetic, ISO 4217 exponents)
│  ├─ i18n/          en.ts t.ts
│  ├─ copy/          legal.ts           # DISCLAIMER_* constants
│  ├─ strategy/      validate.ts machine.ts summarize.ts *.test.ts
│  ├─ data/
│  │  ├─ repositories.ts               # interfaces (section 4)
│  │  ├─ provider.tsx                  # RepositoryProvider (DI)
│  │  ├─ queries/                      # TanStack Query hooks per domain
│  │  └─ mock/
│  │     ├─ fixtures/  assets.ts portfolio.ts strategies.ts audit.ts memory.ts sources.ts threads.ts
│  │     ├─ assistant/ scripts/*.ts matcher.ts stream.ts
│  │     ├─ clock.ts                    # MOCK_NOW
│  │     └─ *.repository.ts
│  └─ utils/         cn.ts
├─ stores/            ui.store.ts (theme, density, rail, panel)  context.store.ts  settings.store.ts
├─ styles/            tokens.css
├─ types/             asset.ts portfolio.ts strategy.ts audit.ts memory.ts source.ts assistant.ts money.ts user.ts index.ts
├─ scripts/           contrast.ts check-no-hex.ts screenshots.ts
├─ tests/e2e/         smoke.spec.ts a11y.spec.ts assistant.spec.ts strategy-lifecycle.spec.ts screenshots.spec.ts
├─ public/brand/      logo.svg (placeholder until provided)
└─ docs/
   ├─ UX_BRIEF.md  IMPLEMENTATION_PLAN.md  DESIGN_DECISIONS.md  OPEN_QUESTIONS.md
   ├─ contrast-report.md
   ├─ phase-reports/phase-1.md …
   └─ screens/{route}--{theme}--{width}.png
```

---

## 3. Component inventory mapped to screens

Legend: A Assistant · P Portfolio · E Explore · AS Asset · C Compare · S Strategies · M Monitoring · AC Activity · ME Memory · O Onboarding · ST Settings · SH Shell · DS design-system (all).

### Core (restyled shadcn/Radix)

| Component | Used in | Notes |
|---|---|---|
| Button / IconButton | all | variants: primary (accent), secondary, ghost, destructive; IconButton requires `aria-label` by type |
| Input / Textarea | A, S, E, ME, O, ST | Textarea auto-grow in composer |
| Select / Combobox | E, S, ST, C | Combobox for asset picker (Compare, Strategy spec) |
| Checkbox / Switch | E, ME, ST, O | Switch for consent toggles |
| Badge | all | base for SimulationBadge, AssetClassTag |
| Card | P, AS, C, A blocks | hairline, no shadow |
| Tabs | AS, ME, ST | |
| Table (TanStack) | P, E, AC, M, C | dense, sortable, column config, right-aligned tabular numerics, mobile card mode |
| Dialog | S (cancel confirm), ME (delete) | |
| Sheet | SH (mobile nav, context panel), AC (detail drawer) | |
| Popover / Tooltip | SourceChip, ConfidenceTag, AsOf | tooltip never sole carrier of info |
| Toast | ME undo, S state changes, AC export | built on Radix Toast — no extra dep (see Q8) |
| Skeleton / EmptyState / ErrorState | every screen | plus StaleState banner (from domain) |
| CommandBar | SH | requires `cmdk` (Q8) |

### Domain

| Component | Used in | Contract |
|---|---|---|
| StatValue | P, AS, C, A, M | takes `Money | Pct | Qty` + `Sourced` meta; renders via formatter only |
| Delta | P, AS, C, A, M | sign + arrow + sr-text; colour secondary |
| SourceChip | everywhere data appears | source name → popover (provider, dataset, link, licence note) |
| AsOf | everywhere | relative + absolute timestamp, stale styling past threshold |
| ConfidenceTag | A, C, AS | low/medium/high + required `reason` |
| FactBlock | A, C, AS | items with SourceChip + AsOf mandatory |
| InferenceBlock | A, C, AS | labelled "Inference", distinct treatment (left rule + label + italic-free tinted surface), ConfidenceTag mandatory |
| SimulationBadge | SH top bar, S, M, A strategy cards, AC | text label always |
| AssetClassTag | A, E, AS, C, P | text, no icons of coins etc. |
| RiskFlag | P, AS, S validation | severity by text + icon shape |
| StatusTimeline | S, M | lifecycle stages, current/complete/blocked |
| ContextChip | A composer, SH context panel | removable |
| AskAboutThis | P (each module), AS, C, E, M | pushes typed context → assistant |
| ChartFrame | P, AS, A mini chart | title, units, as-of, source, data-table toggle |
| DisclaimerLine | A, C verdict, AS brief | reads `DISCLAIMER_SHORT` |
| SampleDataLabel | anywhere a public ticker appears | per 8 |
| FreshnessIndicator | SH | global last-update / stale |

### Assistant blocks (`features/assistant/blocks`)
SummaryBlock, FactBlock, AnalysisBlock, InferenceBlock, SuggestionBlock (buttons: Compare / Draft strategy / Add to watchlist — never execute), AssetCardBlock, ComparisonBlock, ChartBlock, ExposureBlock, StrategyDraftBlock, ClarificationBlock (F6), InsufficientEvidenceBlock, OutOfCoverageBlock, ContextUsedExpander.

---

## 4. Data-access layer interfaces

Principles: UI depends only on interfaces in `lib/data/repositories.ts`, injected via `RepositoryProvider`; TanStack Query hooks wrap them. Swapping to Supabase / APIs = new implementations, no UI change. Every data value that is displayed carries provenance at the type level.

```ts
// types/money.ts
export type CurrencyCode = string & { readonly __brand: 'ISO4217' };
export interface Money { readonly minor: number; readonly currency: CurrencyCode } // integer minor units (F8)
export interface Quantity { readonly value: string; readonly scale: number }     // decimal string
export type Ratio = number & { readonly __brand: 'Ratio' };                         // 0.042 = 4.2%

// types/source.ts
export interface Source { id: SourceId; name: string; kind: 'market_data' | 'filing' | 'news' | 'model' | 'user' | 'sample'; url?: string; licenseNote?: string; isSample: boolean }
export interface Sourced<T> { value: T; sourceId: SourceId; asOf: ISODateTime }

// types/asset.ts — discriminated union
interface AssetBase { id: AssetId; class: AssetClass; name: string; identifier: { kind: 'ticker'|'isin'|'cusip'|'internal'; value: string }; market?: string; currency: CurrencyCode; asOf: ISODateTime; sourceIds: SourceId[]; isSample: boolean; jurisdictionRestrictions?: Jurisdiction[] }
export type Asset =
  | (AssetBase & { class: 'equity'; equity: { price: Sourced<Money>; marketCap: Sourced<Money>; pe?: Sourced<number>; dividendYield?: Sourced<Ratio>; sector: string; volatility30d: Sourced<Ratio> } })
  | (AssetBase & { class: 'etf'; etf: { nav: Sourced<Money>; expenseRatio: Sourced<Ratio>; aum: Sourced<Money>; topHoldings: Holding[] } })
  | (AssetBase & { class: 'bond'; bond: { price: Sourced<Money>; coupon: Ratio; ytm: Sourced<Ratio>; maturity: ISODate; rating?: Sourced<string>; issuer: string } })
  | (AssetBase & { class: 'crypto'; crypto: { price: Sourced<Money>; volume24h: Sourced<Money>; circulatingSupply?: Sourced<Quantity> } })
  | (AssetBase & { class: 'private_company'; private: { lastValuation?: Sourced<Money>; lastRound?: string; stage: string; investors: string[] } })
  | (AssetBase & { class: 'real_estate'; realEstate: { estimatedValue: Sourced<Money>; capRate?: Sourced<Ratio>; occupancy?: Sourced<Ratio>; propertyType: string; location: string } });

// lib/data/repositories.ts
export interface Page<T> { items: T[]; nextCursor?: string; total?: number }

export interface AssetRepository {
  search(q: AssetQuery): Promise<Page<AssetSummary>>;            // Explore / screener
  get(id: AssetId): Promise<Asset | null>;
  getMany(ids: AssetId[]): Promise<Asset[]>;
  getSeries(id: AssetId, range: SeriesRange): Promise<Sourced<TimeSeries>>;
  getRelationships(id: AssetId): Promise<AssetRelationship[]>;
  getEvents(id: AssetId, page?: PageReq): Promise<Page<AssetEvent>>;
  getBrief(id: AssetId): Promise<AIMessage>;                       // AI brief on asset page
  compare(ids: AssetId[]): Promise<Comparison>;                    // aligned rows + normalization notes
}

export interface PortfolioRepository {
  list(): Promise<PortfolioSummary[]>;
  get(id: PortfolioId): Promise<Portfolio>;                        // header, accounts (simulated | linked_placeholder)
  getPositions(id: PortfolioId): Promise<Position[]>;
  getExposure(id: PortfolioId, dim: ExposureDimension): Promise<Exposure>;   // asset_class | geography | sector | currency | liquidity
  getRisks(id: PortfolioId): Promise<PortfolioRisk[]>;             // incl. methodology + data refs
  getTransactions(id: PortfolioId, page?: PageReq): Promise<Page<Transaction>>;
}

export interface WatchlistRepository {
  list(): Promise<AssetId[]>;
  add(id: AssetId): Promise<void>;
  remove(id: AssetId): Promise<void>;
}

export interface AssistantRepository {
  listThreads(): Promise<ThreadSummary[]>;
  getThread(id: ThreadId): Promise<Thread>;
  createThread(init?: { context?: ContextRef[] }): Promise<ThreadSummary>;
  renameThread(id: ThreadId, title: string): Promise<void>;
  setPinned(id: ThreadId, pinned: boolean): Promise<void>;
  deleteThread(id: ThreadId): Promise<void>;
  send(id: ThreadId, input: UserTurn, opts: { signal: AbortSignal }): AsyncIterable<AssistantStreamEvent>;
}
export type AssistantStreamEvent =
  | { type: 'status'; phase: 'thinking' | 'retrieving' | 'composing' }
  | { type: 'block_start'; block: AIBlock }
  | { type: 'block_delta'; blockId: string; text: string }
  | { type: 'block_end'; blockId: string }
  | { type: 'context_used'; context: ContextUsed }                // portfolio refs, memory ids, source ids
  | { type: 'handoff'; target: 'strategy_builder'; draft: StrategySpecDraft } // prompt 5 — never executes
  | { type: 'done'; outcome: 'complete' | 'partial' | 'insufficient_evidence' | 'out_of_coverage' }
  | { type: 'error'; code: string; retryable: boolean };

export interface StrategyRepository {
  list(): Promise<StrategySummary[]>;
  get(id: StrategyId): Promise<Strategy>;
  parseIntent(text: string, context?: ContextRef[]): Promise<StrategySpecDraft>; // + ambiguity flags
  saveDraft(spec: StrategySpec): Promise<Strategy>;
  updateSpec(id: StrategyId, patch: Partial<StrategySpec>): Promise<Strategy>;   // only in draft/validated; resets to draft
  validate(id: StrategyId): Promise<ValidationResult>;                 // deterministic (lib/strategy/validate.ts)
  authorize(id: StrategyId, proof: { method: 'typed'; typed: string; at: ISODateTime }): Promise<Strategy>;
  pause(id: StrategyId): Promise<Strategy>;
  resume(id: StrategyId): Promise<Strategy>;
  cancel(id: StrategyId, reason?: string): Promise<Strategy>;
  getEvents(id: StrategyId): Promise<StrategyEvent[]>;
}

export interface MonitoringRepository {
  listWatchItems(): Promise<WatchItem[]>;                           // strategies + watch conditions, lastCheckedAt
  listAlerts(page?: PageReq): Promise<Page<Alert>>;
  acknowledgeAlert(id: AlertId): Promise<void>;
  getFreshness(): Promise<DataFreshness>;                           // global indicator + per-feed staleness
}

export interface AuditRepository {                                  // append-only: no update/delete exposed
  list(filter: AuditFilter, page?: PageReq): Promise<Page<AuditEvent>>;
  get(id: AuditEventId): Promise<AuditEvent>;
  exportCsv(filter: AuditFilter): Promise<Blob>;                    // mocked
}
// Appends happen server-side (mock: inside other repositories), never from UI.

export interface MemoryRepository {
  list(filter?: { category?: MemoryCategory; origin?: 'stated' | 'derived'; enabled?: boolean }): Promise<MemoryItem[]>;
  create(item: NewStatedMemoryItem): Promise<MemoryItem>;           // onboarding, user edits
  update(id: MemoryItemId, patch: { content?: string }): Promise<MemoryItem>;
  setEnabled(id: MemoryItemId, enabled: boolean): Promise<MemoryItem>;
  delete(id: MemoryItemId): Promise<void>;
  getConsent(): Promise<MemoryConsent>;
  setConsent(patch: Partial<MemoryConsent>): Promise<MemoryConsent>;
  export(): Promise<Blob>;                                          // JSON
}

export interface UserRepository {
  getCurrentUser(): Promise<User>;
  getPreferences(): Promise<Preferences>;                          // theme, density, base currency, locale, notifications
  updatePreferences(patch: Partial<Preferences>): Promise<Preferences>;
  getOnboarding(): Promise<OnboardingState>;
  saveOnboarding(patch: Partial<OnboardingState>): Promise<OnboardingState>;
}

export interface SourceRepository {
  get(id: SourceId): Promise<Source>;
  getMany(ids: SourceId[]): Promise<Source[]>;
}

export interface Repositories {
  assets: AssetRepository; portfolio: PortfolioRepository; watchlist: WatchlistRepository;
  assistant: AssistantRepository; strategies: StrategyRepository; monitoring: MonitoringRepository;
  audit: AuditRepository; memory: MemoryRepository; user: UserRepository; sources: SourceRepository;
}
```

Strategy lifecycle (enforced in `lib/strategy/machine.ts`):
`draft → validated → authorized → active → triggered → completed`; `paused` reachable from `active`; `cancelled` from any non-terminal; `expired` from `active|paused|authorized`. Editing a validated/authorized spec returns it to `draft` and invalidates authorization. Every transition emits a `StrategyEvent` and an `AuditEvent` (actor User / AI / System).

---

## 5. Assumptions and open questions — ranked by impact

| # | Impact | Question | Proposed default (used if no answer) |
|---|---|---|---|
| Q1 | **Critical** | Git remote: the container is ephemeral; uncommitted/unpushed work is lost. Which GitHub repo should this push to? | Local git only until provided; **blocks end of Phase 1**. |
| Q2 | **High (legal/reputation)** | "Find opportunities with $100,000 and moderate risk" + suggestions in UK/US/UAE can be read as a personal recommendation / financial promotion even when simulated. Will counsel review copy before any external user test? | Build per brief; all disclaimer copy in one constant; no external demo until reviewed. |
| Q3 | **High** | Public tickers: brief allows them with a "Sample data" label. Real names + fake prices are a reputational and IP/data-licensing risk in screenshots and demos. | **Fictional instruments everywhere** (realistic structure, fictional names/identifiers). Switch to real tickers only on explicit approval. |
| Q4 | High | `positive` / `negative` / `warning` values (table in Phase 1). | Use proposed values, marked ASSUMPTION — needs brand approval. |
| Q5 | High | Authorization confirmation: typed only (F4)? | Typed confirmation; no hold-to-confirm. |
| Q6 | Medium | Authorization screen as `/strategies/[id]?step=authorize` vs a new route `/strategies/[id]/authorize`. | Query-param step (no new route). |
| Q7 | Medium | Logo file missing. | Neutral placeholder; logged in OPEN_QUESTIONS. |
| Q8 | Medium | **Dependencies beyond section 3** (approval requested): `class-variance-authority`, `clsx`, `tailwind-merge` (shadcn baseline), `cmdk` (⌘K), `@axe-core/playwright` (axe in Playwright), `tsx` (run TS scripts). Radix packages pulled in by shadcn components. Explicitly **not** adding: `sonner` (Radix Toast instead), zod, date-fns (Intl is enough), graph libraries, icon packs. | Wait for approval. |
| Q9 | Medium | Money as integer minor units + decimal-string quantities (F8). | Adopt. |
| Q10 | Medium | Jurisdiction effect (onboarding step 4): what changes per jurisdiction in the MVP? | Mock rule set: some asset classes flagged `jurisdictionRestrictions` → out-of-coverage state + banner. No real compliance logic. |
| Q11 | Medium | Defaults: base currency USD, locale en-US, timezone = browser with explicit offset in AsOf, dark theme, comfortable density. Offer en-GB / AED / GBP in settings? | USD, en-US; GBP, EUR, AED, SAR selectable. |
| Q12 | Low | Prompt matching: tolerant (normalized keywords) or exact strings? | Tolerant matcher + suggested-prompt buttons that send exact text. |
| Q13 | Low | Mobile scope for non-mandatory screens (Explore, Compare, Activity, Memory): fully usable or readable? | Readable and navigable; tables → cards; no mobile-specific features. |
| Q14 | Low | Stale-data threshold. | 15 min for "market" feeds, 24 h for fundamentals; config constant. |
| Q15 | Low | Package manager. | pnpm. |

Logged at `docs/OPEN_QUESTIONS.md`.
