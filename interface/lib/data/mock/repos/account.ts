import { evaluateEligibility, tierAtLeast } from "@/lib/compliance/rules";
import { headlineOf } from "@/lib/assets/derive";
import { maskAccount, validateAbaRouting, validateIban } from "@/lib/banking/validate";
import { fromMajor, money, toMajor } from "@/lib/money/money";
import { VAT_ON_FEES } from "@/lib/tax/estimate";
import { priceOrder } from "@/lib/trading/quote";
import type { BankingRepository, BillingRepository, ComplianceRepository, ListingRepository, TradingRepository } from "@/lib/data/repositories";
import type { Asset, AssetId, KycLevel, KycProfile, KycTier, Listing, Money, Order, OrderQuote, OrderRequest, PayoutBreakdown, RealEstateAsset, PrivateCompanyAsset, SupportedJurisdiction } from "@/types";
import { ccy, isoDate } from "@/types/money";
import { MOCK_NOW } from "../clock";
import { APPROVED_BANKS, PLANS, bankAccounts, billing, kyc, listings, orders, pendingDistributions, withdrawals } from "../fixtures/account";
import { assetById, assets } from "../fixtures/assets";
import { passports } from "../fixtures/passports";
import { CASH, applyCashMovement, applySimulatedFill, fxToUsd, portfolio, positions } from "../fixtures/portfolio";
import { SRC } from "../fixtures/sources";
import { appendAudit, delay, nowIso } from "../util";

const USD = ccy("USD");
const ORDER: KycTier[] = ["basic", "advanced", "enhanced"];
const now = () => new Date(MOCK_NOW.getTime() + (Date.now() - BOOT));
const BOOT = Date.now();

function recomputeLevel(p: KycProfile) {
  let level: KycLevel = "none";
  for (const t of ORDER) {
    if (p.steps[t].status === "approved") level = t;
    else break;
  }
  p.level = level;
}

const isPrivate = (a: Asset) => a.class === "private_company" || a.class === "real_estate";

function volume30dUsd(): number {
  const since = now().getTime() - 30 * 86_400_000;
  return orders.filter((o) => o.request.side === "buy" && new Date(o.createdAt).getTime() >= since).reduce((s, o) => s + Math.abs(o.quote.netCashBase.minor) / 100, 0);
}
function withdrawnTodayUsd(): number {
  const day = now().toISOString().slice(0, 10);
  return withdrawals.filter((w) => w.createdAt.slice(0, 10) === day).reduce((s, w) => s + w.breakdown.gross.minor / 100, 0);
}

export function check(req: Parameters<ComplianceRepository["check"]>[0]) {
  const a = req.assetId ? assetById.get(req.assetId) : undefined;
  return evaluateEligibility(
    { ...req, ...(a ? { assetClass: a.class, assetCountry: a.country, isPrivatePlacement: isPrivate(a) } : {}) },
    kyc,
    { now: now(), ...(a?.restrictedIn ? { restrictedIn: a.restrictedIn } : {}), isUsDomiciledFund: a?.class === "etf" && a.country === "US", volume30dUsd: volume30dUsd(), withdrawnTodayUsd: withdrawnTodayUsd() },
  );
}

export function createComplianceRepository(): ComplianceRepository {
  return {
    getProfile: () => delay(kyc),
    async submitStep(tier, input) {
      const idx = ORDER.indexOf(tier);
      if (idx > 0 && kyc.steps[ORDER[idx - 1]!].status !== "approved") throw new Error("Complete the previous level first.");
      kyc.steps[tier] = { tier, status: "in_review", submittedAt: nowIso(), fields: input.fields, documents: input.documents };
      appendAudit({ actor: "user", action: "kyc.submit", summary: `Submitted ${tier} verification`, parameters: { tier, documents: String(input.documents.length) }, status: "pending" });
      return delay(kyc);
    },
    async simulateDecision(tier, approve) {
      const s = kyc.steps[tier];
      s.status = approve ? "approved" : "rejected";
      s.decidedAt = nowIso();
      if (!approve) s.rejectionReason = "The document image was unreadable. Upload a clearer copy.";
      else delete s.rejectionReason;
      if (approve && tier === "advanced" && s.fields.country) {
        // Tax residency is fixed to the country proven by the verified address (D34).
        kyc.tax.residency = s.fields.country as KycProfile["tax"]["residency"];
        kyc.tax.residencySource = "verified";
        kyc.tax.residencyVerifiedAt = nowIso();
      }
      if (approve && tier === "enhanced") {
        const f = s.fields;
        if (f.usAccredited) kyc.investor.usAccredited = f.usAccredited as never;
        if (f.ukCategory) kyc.investor.ukCategory = f.ukCategory as never;
        if (f.euClient) kyc.investor.euClient = f.euClient as never;
        if (f.aeProfessional) kyc.investor.aeProfessional = f.aeProfessional === "yes";
        if (f.knowledgeTest === "passed") kyc.investor.knowledgeTestPassed = true;
        if (f.netWorthUsd) kyc.investor.netWorth = fromMajor(Number(f.netWorthUsd), USD);
      }
      recomputeLevel(kyc);
      appendAudit({ actor: "system", action: `kyc.${approve ? "approved" : "rejected"}`, summary: `${tier[0]!.toUpperCase()}${tier.slice(1)} verification ${approve ? "approved" : "rejected"} (simulated review)`, parameters: { tier }, status: approve ? "success" : "failed" });
      return delay(kyc);
    },
    async updateInvestor(patch) {
      Object.assign(kyc.investor, patch);
      return delay(kyc);
    },
    async updateTax(patch) {
      if (patch.residency !== undefined && kyc.tax.residencySource === "verified" && patch.residency !== kyc.tax.residency) {
        throw new Error("Your tax residency is fixed to your verified address. To change it, verify a new proof of address.");
      }
      Object.assign(kyc.tax, patch);
      appendAudit({ actor: "user", action: "tax.profile", summary: "Updated tax profile", parameters: Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])), status: "success" });
      return delay(kyc);
    },
    check: (req) => delay(check(req)),
  };
}

export function quoteFor(req: OrderRequest): OrderQuote {
  const a = assetById.get(req.assetId);
  if (!a) throw new Error(`Unknown asset ${req.assetId}`);
  // Private placements are priced per unit of 1.00 in the asset's currency: quantity = amount invested.
  const market = isPrivate(a) ? fromMajor(1, a.currency) : headlineOf(a).price.value;
  const price = req.type === "limit" && req.limitPrice ? req.limitPrice : market;
  const calc = priceOrder(a, req.side, req.quantity.value, price, fxToUsd(a.currency), USD, now());
  const held = positions.find((p) => p.assetId === a.id);
  const total = portfolio.totalValue.value.minor;
  const notionalUsd = Math.abs(calc.netCashBase.minor);
  const weightAfter = req.side === "buy" ? ((held?.marketValueBase.minor ?? 0) + notionalUsd) / total : undefined;
  const elig = check({ action: isPrivate(a) ? "subscribe" : req.side, assetId: a.id, amountUsd: notionalUsd / 100 });
  const checks = [...elig.checks];
  if (req.side === "sell" && (!held || Number(held.quantity.value) < Number(req.quantity.value))) {
    checks.push({ id: "holding", label: "Not enough units held", severity: "block", explanation: held ? `You hold ${held.quantity.value} units.` : "You do not hold this asset." });
  }
  if (req.side === "buy" && -calc.netCashBase.minor > CASH.minor) {
    checks.push({ id: "cash", label: "Not enough cash", severity: "block", explanation: "The simulated cash balance does not cover this order including costs." });
  }
  if (weightAfter !== undefined && weightAfter > 0.1) {
    checks.push({ id: "position-limit", label: "Above your 10% position limit", severity: "warn", explanation: "From Capital Memory: you asked to keep any single position at or below 10% of the portfolio." });
  }
  const passport = passports.get(a.id);
  if (isPrivate(a) && passport?.minInvestment && notionalUsd < passport.minInvestment.minor) {
    checks.push({ id: "min-ticket", label: "Below the minimum investment", severity: "block", explanation: `The minimum for this offering is USD ${toMajor(passport.minInvestment).toLocaleString("en-US")}.` });
  }
  if (req.type === "limit" && req.limitPrice) {
    const away = Math.abs(req.limitPrice.minor - market.minor) / market.minor;
    if (away > 0.2) checks.push({ id: "limit-away", label: "Limit far from last price", severity: "warn", explanation: "Your limit is more than 20% away from the last price. Check for a typo." });
  }
  return {
    request: req,
    price,
    lines: calc.lines,
    netCashBase: calc.netCashBase,
    settlementDate: calc.settlementDate,
    settlementCycle: calc.settlementLabel,
    checks,
    allowed: checks.every((c) => c.severity !== "block"),
    kind: isPrivate(a) ? "subscription" : "order",
  };
}

export function createTradingRepository(): TradingRepository {
  let n = 0;
  return {
    quote: (req) => delay(quoteFor(req)),
    async place(req, confirmation) {
      const q = quoteFor(req);
      if (!q.allowed) throw new Error(q.checks.find((c) => c.severity === "block")?.explanation ?? "Order not allowed.");
      if (!confirmation.acknowledgedRisks) throw new Error("Confirm that you have read the costs and risks.");
      const a = assetById.get(req.assetId)!;
      const o: Order = { id: `ord_${++n}`, request: req, quote: q, status: q.kind === "subscription" ? "subscription_pending" : "pending_settlement", createdAt: nowIso(), fillPrice: q.price, isSimulation: true };
      orders.unshift(o);
      if (q.kind === "order") applySimulatedFill({ assetId: a.id, side: req.side, quantity: req.quantity.value, netCashBase: q.netCashBase });
      if (isPrivate(a) && kyc.tax.residency === "UK" && !kyc.investor.firstHighRiskRequestAt) kyc.investor.firstHighRiskRequestAt = nowIso();
      appendAudit({ actor: "user", action: q.kind === "subscription" ? "subscription.request" : `order.${req.side}`, summary: `${q.kind === "subscription" ? "Subscription request" : req.side === "buy" ? "Simulated buy" : "Simulated sell"}: ${req.quantity.value} ${a.identifier.value}`, parameters: { order: o.id, asset: a.id, quantity: req.quantity.value, type: req.type }, status: q.kind === "subscription" ? "pending" : "success", sourceId: SRC.market, entity: { kind: "asset", id: a.id } });
      return delay(o);
    },
    listOrders: () => delay(orders),
  };
}

const PAYOUT_FEE_USD = 5;
function breakdown(amount: Money, accountId: string): PayoutBreakdown {
  const acct = bankAccounts.find((b) => b.id === accountId);
  if (!acct) throw new Error("Unknown bank account");
  const res = (kyc.tax.residency ?? "US") as SupportedJurisdiction;
  const vatRate = VAT_ON_FEES[res] ?? 0;
  const fee = fromMajor(PAYOUT_FEE_USD, USD);
  const vat = fromMajor(PAYOUT_FEE_USD * vatRate, USD);
  const lines: PayoutBreakdown["lines"] = [
    { label: "Payout fee", amount: fee, kind: "fee" },
    { label: `VAT on the fee (${(vatRate * 100).toFixed(0)}%)`, amount: vat, kind: "tax", note: vatRate ? "VAT applies to the platform fee only, not to your investment income." : "No VAT applies in your country of residence." },
  ];
  let net = money(amount.minor - fee.minor - vat.minor, USD);
  if (acct.currency !== "USD") {
    const fx = fromMajor((net.minor / 100) * 0.0025, USD);
    lines.push({ label: `Conversion USD→${acct.currency} (0.25%)`, amount: fx, kind: "fx" });
    net = money(net.minor - fx.minor, USD);
  }
  return { gross: amount, lines, net };
}

export function createBankingRepository(): BankingRepository {
  let n = bankAccounts.length;
  let w = 0;
  return {
    getBalance: () => delay({ available: CASH, pendingDistributions: pendingDistributions.amount, items: pendingDistributions.items }),
    listApprovedBanks: () => delay(APPROVED_BANKS),
    listAccounts: () => delay(bankAccounts),
    async addAccount(input) {
      const approved = APPROVED_BANKS.find((b) => b.name === input.bankName);
      if (!approved) throw new Error("Payouts are only possible to banks on the approved list.");
      if (input.scheme === "iban") {
        const v = validateIban(input.number);
        if (!v.ok) throw new Error(v.reason);
      } else {
        const [routing, account] = input.number.split(":");
        if (!routing || !validateAbaRouting(routing)) throw new Error("The routing number is not valid.");
        if (!account || !/^\d{4,17}$/.test(account)) throw new Error("The account number should be 4 to 17 digits.");
      }
      if (input.holderName.trim().toLowerCase() !== "demo user") throw new Error("The account holder name must match your verified name (Demo User).");
      const acct = { id: `ba_${++n}`, holderName: input.holderName, bankName: input.bankName, country: input.country, currency: input.currency, numberMasked: maskAccount(input.number), scheme: input.scheme, regulator: approved.regulator, status: "pending_verification" as const, addedAt: nowIso() };
      bankAccounts.push(acct);
      appendAudit({ actor: "user", action: "bank.add", summary: `Added payout account at ${input.bankName}`, parameters: { account: acct.numberMasked }, status: "pending" });
      return delay(acct);
    },
    async verifyAccount(id, amounts) {
      const a = bankAccounts.find((b) => b.id === id);
      if (!a) throw new Error("Unknown account");
      if (amounts[0] !== 0.32 || amounts[1] !== 0.45) throw new Error("Those amounts do not match. In this simulation the deposits are 0.32 and 0.45.");
      a.status = "verified";
      appendAudit({ actor: "system", action: "bank.verified", summary: `Payout account ${a.numberMasked} verified`, parameters: {}, status: "success" });
      return delay(a);
    },
    async removeAccount(id) {
      const i = bankAccounts.findIndex((b) => b.id === id);
      if (i >= 0) bankAccounts.splice(i, 1);
      return delay(undefined);
    },
    previewWithdrawal: (amount, accountId) => delay(breakdown(amount, accountId)),
    async withdraw(amount, accountId) {
      const elig = check({ action: "withdraw", amountUsd: amount.minor / 100 });
      if (!elig.allowed) throw new Error(elig.checks.find((c) => c.severity === "block")?.explanation);
      const acct = bankAccounts.find((b) => b.id === accountId);
      if (acct?.status !== "verified") throw new Error("Verify the bank account first.");
      if (amount.minor <= 0 || amount.minor > CASH.minor) throw new Error("Enter an amount up to your available cash.");
      const b = breakdown(amount, accountId);
      const wd = { id: `wd_${++w}`, accountId, breakdown: b, status: "processing" as const, createdAt: nowIso(), isSimulation: true as const };
      withdrawals.unshift(wd);
      applyCashMovement(money(-amount.minor, USD));
      appendAudit({ actor: "user", action: "withdrawal.request", summary: `Simulated withdrawal of USD ${toMajor(amount).toLocaleString("en-US")} to ${acct.numberMasked}`, parameters: { withdrawal: wd.id, net: String(toMajor(b.net)) }, status: "pending" });
      return delay(wd);
    },
    listWithdrawals: () => delay(withdrawals),
  };
}

export function createListingRepository(): ListingRepository {
  let n = listings.length;
  const find = (id: string) => {
    const l = listings.find((x) => x.id === id);
    if (!l) throw new Error("Unknown listing");
    return l;
  };
  return {
    listMine: () => delay(listings),
    get: (id) => delay(listings.find((x) => x.id === id) ?? null),
    async create(input) {
      if (!tierAtLeast(kyc.level, "enhanced")) throw new Error("Listing an asset requires Enhanced verification.");
      const at = nowIso();
      const l: Listing = { ...input, id: `ls_${++n}`, status: "draft", reviewNotes: [], createdAt: at, updatedAt: at };
      listings.unshift(l);
      appendAudit({ actor: "user", action: "listing.create", summary: `Created listing draft '${l.title}'`, parameters: { listing: l.id }, status: "success" });
      return delay(l);
    },
    async update(id, patch) {
      const l = find(id);
      Object.assign(l, patch, { updatedAt: nowIso() });
      return delay(l);
    },
    async submit(id) {
      const l = find(id);
      const missing = l.documents.filter((d) => d.required && d.status === "missing");
      if (missing.length) throw new Error(`Add the required documents first: ${missing.map((d) => d.title).join(", ")}.`);
      l.status = "in_review";
      l.reviewNotes.push({ at: nowIso(), by: "system", note: "Submitted for compliance review. Typical review time: 3–5 business days." });
      l.updatedAt = nowIso();
      appendAudit({ actor: "user", action: "listing.submit", summary: `Submitted '${l.title}' for review`, parameters: { listing: id }, status: "pending" });
      return delay(l);
    },
    async simulateReview(id, outcome) {
      const l = find(id);
      if (outcome === "request_changes") {
        l.status = "changes_requested";
        l.reviewNotes.push({ at: nowIso(), by: "reviewer", note: "Please provide a valuation report no older than 6 months." });
      } else {
        l.status = "live";
        l.reviewNotes.push({ at: nowIso(), by: "reviewer", note: "Approved. Visible privately to eligible, fully verified investors." });
        const assetId = `ul_${l.id}` as AssetId;
        const asOf = nowIso();
        const base = { id: assetId, name: l.title, identifier: { kind: "internal" as const, value: l.id.toUpperCase() }, region: (l.jurisdiction === "AE" ? "Middle East" : l.jurisdiction === "US" ? "North America" : "Europe") as Asset["region"], country: l.jurisdiction, currency: USD, asOf, sourceIds: [SRC.user], isSample: true as const, description: l.description };
        const asset: Asset = l.assetClass === "real_estate"
          ? ({ ...base, class: "real_estate", realEstate: { estimatedValue: { value: l.valuation ?? fromMajor(0, USD), sourceId: SRC.user, asOf }, propertyType: "Mixed", location: l.jurisdiction, valuationMethod: "Owner-supplied valuation (reviewed)" } } satisfies RealEstateAsset)
          : ({ ...base, class: "private_company", privateCo: { ...(l.valuation ? { lastValuation: { value: l.valuation, sourceId: SRC.user, asOf } } : {}), lastRound: "Private placement", lastRoundDate: isoDate(asOf.slice(0, 10)), stage: "Growth", sector: "Owner-listed", investors: [] } } satisfies PrivateCompanyAsset);
        assets.push(asset);
        assetById.set(assetId, asset);
        passports.set(assetId, {
          assetId, owner: { display: "Listed by a verified AssetsAI member", type: "individual_masked" }, legalStructure: l.legalStructure,
          ...(l.acquiredAt ? { acquiredAt: l.acquiredAt } : {}), listedAt: isoDate(asOf.slice(0, 10)), listingVenue: "AssetsAI private placements", listingType: "user_listed", encumbrances: [],
          ...(l.minTicket ? { minInvestment: l.minTicket } : {}), lockupMonths: 36, exitRoute: "As set out in the offering documents",
          eligibility: { kycTier: "enhanced", investorTypes: l.eligibleInvestors, jurisdictions: [l.jurisdiction] }, history: [{ at: isoDate(asOf.slice(0, 10)), event: "listed", description: "Approved and listed privately." }], documents: l.documents, verifiedAt: asOf,
        });
        l.assetId = assetId;
      }
      l.updatedAt = nowIso();
      appendAudit({ actor: "system", action: `listing.${outcome === "approve" ? "approved" : "changes"}`, summary: `Listing '${l.title}' ${outcome === "approve" ? "approved and live" : "needs changes"} (simulated review)`, parameters: { listing: id }, status: "success" });
      return delay(l);
    },
    async withdraw(id) {
      const l = find(id);
      l.status = "withdrawn";
      l.updatedAt = nowIso();
      return delay(l);
    },
  };
}

export function createBillingRepository(): BillingRepository {
  return {
    get: () => delay(billing),
    plans: () => delay(PLANS),
    async changePlan(id) {
      billing.plan = id;
      appendAudit({ actor: "user", action: "billing.plan", summary: `Changed plan to ${PLANS.find((p) => p.id === id)?.name}`, parameters: { plan: id }, status: "success" });
      return delay(billing);
    },
    async setVatId(vatId) {
      billing.vatId = vatId;
      return delay(billing);
    },
  };
}

