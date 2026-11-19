# Phase 6 report — transactions, compliance, tax, payouts, listings, billing

Status: **complete (simulated)**. Owner decisions: simulated gateway, private listings with moderation, US/UK/DE/FR/AE.

## Built
- **Order ticket** on every asset: Simulate buy / Simulate sell (listed) or Request subscription (private). Market and limit orders, cost breakdown (commission, UK stamp duty 0.5%, French FTT where applicable, FX conversion), settlement cycle (T+0 crypto, T+1 US, T+2 others, closing for private), pre-trade compliance checks, explicit acknowledgement. Fills update positions, cash and the audit log.
- **Compliance engine** (pure, tested): KYC tier gating, residency, PRIIPs, Reg D 506(c), ECSP, FCA COBS 4.12A + 24h cooling-off, DFSA professional, crypto warning, position limit.
- **KYC in 3 tiers** (Settings → Verification) with per-jurisdiction investor classification and the ECSP knowledge test.
- **Tax** (Settings → Tax; asset page → Tax tab): residency, income band, TIN (masked), FATCA/CRS self-certification, ISA/PEA; per-asset estimate with withholding, foreign tax credit and reliefs.
- **Bank accounts and payouts** (Settings → Bank accounts; Portfolio → Cash and payouts): approved banks, IBAN/ABA validation, micro-deposit verification, withdrawal breakdown (fee, VAT on the fee, FX), pending distributions with tax withheld at source.
- **Asset passport** (Explore → Asset cards; asset page → Passport): owner, structure, acquisition and listing dates, venue, encumbrances, exit route, minimum, lock-up, eligibility, history.
- **Documents / data room** (asset page → Documents): jurisdiction-specific documents (DLD title deed, HM Land Registry, Grundbuch, Form D, PRIIPs KID…), status (verified / pending / expired / missing), access gated by KYC tier or NDA.
- **Listings** (sidebar → Listings): 5-step wizard, country-specific document checklist and offering regimes, submit, simulated compliance review, approved listings appear in Explore as private, eligibility-gated assets.
- **Billing** (Settings → Billing): plans, usage, VAT ID, invoices with VAT.

## Checks
typecheck and lint clean · **63 unit tests** · build clean · **118 e2e tests** (axe on 25 screens × 2 themes × 2 widths, plus KYC → buy, stamp duty, passport, documents, tax, IBAN, listing, billing).

## Bugs found and fixed
- Order ticket reused a stale cached quote after KYC approval (showed "Blocked").
- Clickable table rows were not keyboard-operable.

## Not real
Execution, KYC decisions, bank verification, payouts, listing review and billing are simulated. Every legal threshold and tax rate needs review by counsel and a tax adviser before any real use.
