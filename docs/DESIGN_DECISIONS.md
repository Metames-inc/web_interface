# Design decisions

Every ASSUMPTION and DEVIATION from `UX_BRIEF.md`, with the reason. Newest at the bottom.

| # | Area | Decision | Type | Reason |
|---|---|---|---|---|
| D1 | Contrast | Slate is not used for body text in either theme. Dark `text-secondary` #A3A3A3, `text-muted` #8A8F98; light `text-muted` #5C616B. | Resolution | Slate fails 4.5:1 on Graphite (2.9) and on Mist (4.43). |
| D2 | Contrast | Light theme splits accent: `accent-fill` = Electric Blue (button fill, label carries meaning), `accent` #0088B5 for graphics, `accent-text` #006A9E, `focus-ring` #006A9E. | DEVIATION (adds tokens `accent-fill`, `accent-on`) | Electric Blue is 2.12:1 on white: fails text (4.5) and meaningful graphics/focus (3.0). |
| D3 | Contrast | `border` (decorative) vs `border-strong` (control boundaries, ≥3:1). | Resolution | Graphite on Obsidian is 1.40:1; fails WCAG 1.4.11 for inputs. |
| D4 | Colour | positive #4CAF8A / #1A6B4A, negative #D9776B / #A63D35, warning #D4A54A / #8A5A00, info, simulation. | ASSUMPTION — needs brand approval | Brand does not define them. Desaturated, AA in both themes on all four surfaces. |
| D5 | Simulation | Simulation badge = dashed outline + "SIMULATION" label in a muted amber. | ASSUMPTION | Dashed outline signals "not real" by shape, not only colour. |
| D6 | Money | `Money` = integer minor units + ISO code; quantities as decimal strings. `formatMoney(value: Money, opts)` instead of `(value, currency, opts)`. | DEVIATION | Financial integrity: currency can never be mismatched; a unit test caught 1.005 → 100 cents with float maths. |
| D7 | Formatting | ISO currency code is the default display (`USD 1,234.56`). Symbol only on request. | ASSUMPTION | Brief requires explicit codes in multi-currency contexts; the whole product is multi-currency. |
| D8 | Time | Absolute timestamps shown in UTC with the zone name until a user time-zone setting exists. Mock "now" fixed at 2026-11-13 21:00 UTC. | ASSUMPTION | Deterministic screenshots; explicit zone avoids ambiguity. |
| D9 | Data | All instruments are fictional (no real tickers). | ASSUMPTION (Q3 default) | Reputational / data-licensing risk of real names with fake prices. |
| D10 | Strategy | Authorization by typed confirmation only (type the strategy name). No hold-to-confirm. | DEVIATION | Hold-to-confirm is a timed pointer gesture; fails keyboard and assistive-tech users. Hard constraint (a11y) wins. |
| D11 | Strategy | Editing a validated spec returns it to Draft and clears authorization; active strategies are not editable. | ASSUMPTION | Prevents authorizing one spec and running another. |
| D12 | Tailwind | Default palette, type sizes, radii and shadows are reset; only token utilities exist. | Decision | Makes "no hex / no off-system styling" structural, not a review item. |
| D13 | Themes | `[data-theme]` also works on subtrees, so /design-system shows both themes side by side. Portalled overlays follow the page theme. | Decision | Brief 4.8 requires every state in both themes. |
| D14 | Toast | Radix Toast instead of `sonner`. | Decision | Avoids a dependency outside the approved list. |
| D15 | Logo | Neutral two-circle placeholder, flagged Q7. | ASSUMPTION | `public/brand/logo.svg` not supplied. |
| D16 | Preview deploy | Phase previews are published as a private claude.ai Artifact from a static export (`STATIC_EXPORT=1`), with paths rewritten to relative. Only /design-system is included in Phase 1. | Decision | No hosting account or Git remote yet (Q1). Private by default. |
