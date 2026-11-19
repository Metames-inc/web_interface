import { describe, expect, it } from "vitest";
import { validateAbaRouting, validateIban } from "@/lib/banking/validate";
import { estimateTax, dividendWithholdingRate } from "@/lib/tax/estimate";
import { addBusinessDays } from "@/lib/trading/quote";
import { isoDateTime } from "@/types/money";
import type { KycProfile } from "@/types";
import { evaluateEligibility } from "./rules";

const now = new Date("2026-11-13T21:00:00Z");
const base = (over: Partial<KycProfile> = {}): KycProfile => ({
  level: "advanced",
  steps: {} as KycProfile["steps"],
  investor: { usAccredited: "unknown", euClient: "retail", ukCategory: "not_set", aeProfessional: false, knowledgeTestPassed: false },
  tax: { residency: "US", residencySource: "verified", usPerson: true, selfCertification: "w9", wrappers: ["none"], incomeBand: "higher" },
  ...over,
});

describe("compliance rules", () => {
  it("blocks private placements for non-accredited US investors and needs enhanced KYC", () => {
    const r = evaluateEligibility({ action: "subscribe", assetClass: "private_company", amountUsd: 50_000 }, base(), { now });
    expect(r.allowed).toBe(false);
    expect(r.checks.map((c) => c.id)).toEqual(expect.arrayContaining(["kyc", "us-accredited"]));
    expect(r.requiredTier).toBe("enhanced");
  });
  it("allows an accredited, enhanced US investor", () => {
    const p = base({ level: "enhanced", investor: { ...base().investor, usAccredited: "net_worth" } });
    expect(evaluateEligibility({ action: "subscribe", assetClass: "private_company", amountUsd: 50_000 }, p, { now }).allowed).toBe(true);
  });
  it("blocks EU retail from US-domiciled ETFs (no PRIIPs KID)", () => {
    const p = base({ tax: { ...base().tax, residency: "DE" } });
    const r = evaluateEligibility({ action: "buy", assetClass: "etf" }, p, { now, isUsDomiciledFund: true });
    expect(r.checks.find((c) => c.id === "priips")?.severity).toBe("block");
  });
  it("enforces the UK 24h cooling-off for first-time high-risk investments", () => {
    const p = base({ level: "enhanced", tax: { ...base().tax, residency: "UK" }, investor: { ...base().investor, ukCategory: "sophisticated", firstHighRiskRequestAt: isoDateTime("2026-11-13T10:00:00Z") } });
    const r = evaluateEligibility({ action: "subscribe", assetClass: "real_estate", amountUsd: 10_000 }, p, { now });
    expect(r.checks.find((c) => c.id === "uk-cooling")?.severity).toBe("block");
    const later = evaluateEligibility({ action: "subscribe", assetClass: "real_estate", amountUsd: 10_000 }, p, { now: new Date("2026-11-14T12:00:00Z") });
    expect(later.checks.find((c) => c.id === "uk-cooling")).toBeUndefined();
  });
  it("blocks unsupported residency", () => {
    const r = evaluateEligibility({ action: "buy", assetClass: "equity" }, base({ tax: { ...base().tax, residency: "SA" } }), { now });
    expect(r.checks.find((c) => c.id === "residency")?.severity).toBe("block");
  });
});

describe("tax estimates", () => {
  const profile = { wrappers: ["none" as const], incomeBand: "higher" as const, selfCertification: "w8ben" as const };
  it("UAE residents pay no personal tax on gains", () => {
    const t = estimateTax({ residency: "AE", kind: "capital_gain", amount: 10_000, holdingDays: 400, assetClass: "equity", sourceCountry: "US", profile });
    expect(t.totalTax).toBe(0);
  });
  it("UAE resident gets 30% US withholding on US dividends (no treaty)", () => {
    expect(dividendWithholdingRate("US", "AE", "w8ben")).toBe(0.3);
    expect(dividendWithholdingRate("US", "UK", "w8ben")).toBe(0.15);
  });
  it("Germany: 26.375% after the EUR 1,000 allowance", () => {
    const t = estimateTax({ residency: "DE", kind: "capital_gain", amount: 11_000, holdingDays: 100, assetClass: "equity", sourceCountry: "DE", profile });
    expect(t.totalTax).toBeCloseTo(10_000 * 0.26375, 2);
  });
  it("Germany: property held over 10 years is tax-free", () => {
    expect(estimateTax({ residency: "DE", kind: "capital_gain", amount: 200_000, holdingDays: 3700, assetClass: "real_estate", sourceCountry: "DE", profile }).totalTax).toBe(0);
  });
  it("UK ISA shelters gains", () => {
    expect(estimateTax({ residency: "UK", kind: "capital_gain", amount: 50_000, holdingDays: 400, assetClass: "equity", sourceCountry: "UK", profile: { ...profile, wrappers: ["uk_isa"] } }).totalTax).toBe(0);
  });
  it("France: 30% flat tax", () => {
    expect(estimateTax({ residency: "FR", kind: "dividend", amount: 1_000, holdingDays: 100, assetClass: "equity", sourceCountry: "FR", profile }).totalTax).toBeCloseTo(300, 2);
  });
  it("UK dividend from US with treaty: credit avoids double tax", () => {
    const t = estimateTax({ residency: "UK", kind: "dividend", amount: 10_500, holdingDays: 400, assetClass: "equity", sourceCountry: "US", profile });
    // withholding 15% = 1575; UK tax on 10,000 at 33.75% = 3375; credit 1575 → total burden 3375
    expect(t.withholding).toBe(1575);
    expect(t.totalTax).toBeCloseTo(3375, 2);
  });
});

describe("banking validation", () => {
  it("validates IBAN check digits", () => {
    expect(validateIban("GB82 WEST 1234 5698 7654 32").ok).toBe(true);
    expect(validateIban("GB82 WEST 1234 5698 7654 33").ok).toBe(false);
    expect(validateIban("DE89 3704 0044 0532 0130 00").ok).toBe(true);
  });
  it("validates ABA routing numbers", () => {
    expect(validateAbaRouting("011000015")).toBe(true);
    expect(validateAbaRouting("011000016")).toBe(false);
  });
});

describe("settlement", () => {
  it("skips weekends", () => {
    expect(addBusinessDays(new Date("2026-11-13T21:00:00Z"), 1)).toBe("2026-11-16");
  });
});

describe("tier access (D33)", () => {
  it("Basic cannot trade; Advanced trades listed equities but not crypto; Enhanced trades crypto", () => {
    expect(evaluateEligibility({ action: "buy", assetClass: "equity", amountUsd: 1000 }, base({ level: "basic" }), { now }).allowed).toBe(false);
    expect(evaluateEligibility({ action: "buy", assetClass: "equity", amountUsd: 1000 }, base({ level: "advanced" }), { now }).allowed).toBe(true);
    const crypto = evaluateEligibility({ action: "buy", assetClass: "crypto", amountUsd: 1000 }, base({ level: "advanced" }), { now });
    expect(crypto.allowed).toBe(false);
    expect(crypto.requiredTier).toBe("enhanced");
    expect(evaluateEligibility({ action: "buy", assetClass: "crypto", amountUsd: 1000 }, base({ level: "enhanced" }), { now }).allowed).toBe(true);
  });
  it("enforces per-order and 30-day limits for Advanced", () => {
    const big = evaluateEligibility({ action: "buy", assetClass: "equity", amountUsd: 30_000 }, base(), { now });
    expect(big.checks.find((c) => c.id === "order-limit")?.severity).toBe("block");
    const month = evaluateEligibility({ action: "buy", assetClass: "equity", amountUsd: 20_000 }, base(), { now, volume30dUsd: 90_000 });
    expect(month.checks.find((c) => c.id === "monthly-limit")?.severity).toBe("block");
  });
});
