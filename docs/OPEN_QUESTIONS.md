# Open Questions

Ranked by impact. Full context: `docs/IMPLEMENTATION_PLAN.md` section 5.

| # | Impact | Question | Default if unanswered | Status |
|---|---|---|---|---|
| Q1 | Critical | Git remote (container is ephemeral) | Metames-inc/web_interface | Closed |
| Q2 | High | Counsel review of advice/promotion framing before external demos (UK/US/UAE) | No external demo until reviewed | Open |
| Q3 | High | Real public tickers vs fully fictional instruments | Fully fictional | Open |
| Q4 | High | Approve positive/negative/warning colour values | Proposed values, ASSUMPTION | Open |
| Q5 | High | Typed confirmation only (no hold-to-confirm, a11y) | Typed | Open |
| Q6 | Medium | Authorization as `?step=authorize` vs new route | Query-param step | Open |
| Q7 | Medium | Official logo SVG | Vector redraw from supplied raster (D19) | Open |
| Q8 | Medium | Extra dependencies: cva, clsx, tailwind-merge, cmdk, @axe-core/playwright, tsx | Installed on "start" instruction | Closed |
| Q9 | Medium | Money as integer minor units | Adopt | Open |
| Q10 | Medium | What jurisdiction changes in MVP | Mock restrictions → out-of-coverage | Open |
| Q11 | Medium | Locale/currency defaults | USD, en-US; GBP/EUR/AED/SAR selectable | Open |
| Q12 | Low | Prompt matcher tolerance | Tolerant | Open |
| Q13 | Low | Mobile depth for non-mandatory screens | Readable, tables → cards | Open |
| Q14 | Low | Stale thresholds | 15 min market / 24 h fundamentals | Open |
| Q15 | Low | Package manager | pnpm | Open |

## Ideas parked (not in scope)
- User-test gate after Phase 3 (5–8 target users) before Phase 4 polish.
- RTL/Arabic locale for MENA — logical CSS properties used from day one so it is cheap later.
