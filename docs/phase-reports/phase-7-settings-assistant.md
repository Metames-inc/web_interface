# Phase 7 report — settings page, KYC tiers, verified residency, assistant as engine

## Built
- Settings as a separate page with its own left sidebar (7 sections), opened from the account menu; no duplicate in the main sidebar; mobile section switcher.
- KYC tiers with a visible matrix: Basic (explore), Advanced (listed equities, ETFs, bonds with limits), Enhanced (everything). Per-order, 30-day and daily payout limits enforced.
- Tax residency fixed to the verified country after Advanced approval; read-only in Settings → Tax.
- Assistant actions: "Buy 10 shares of NVLI", "Withdraw $1,000…", "What tax would I pay if I sell NVLI?", "Can I invest in Marina Logistics Park?", "What does my verification level unlock?", "I want to list my property". Drafts open the order ticket or payout dialog for confirmation.
- Quick ask in the left sidebar on every page.

## Checks
typecheck, lint clean · 69 unit tests · build clean · 130 e2e tests (incl. settings structure, tier limits, verified residency lock, assistant order draft, quick ask).
