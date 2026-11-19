import { describe, expect, it } from "vitest";
import type { AssetId } from "@/types";
import { ccy, ratio } from "@/types/money";
import { fromMajor } from "@/lib/money/money";
import { createMockRepositories } from "..";

const r = createMockRepositories();
const NVLI = "eq_nvli" as AssetId;

describe("transactions layer (simulated)", () => {
  it("blocks a buy until Advanced KYC is approved, then fills and updates the portfolio", async () => {
    const req = { assetId: NVLI, side: "buy" as const, type: "market" as const, quantity: { value: "10" } };
    const q1 = await r.trading.quote(req);
    expect(q1.allowed).toBe(false);
    expect(q1.checks.find((c) => c.id === "kyc")?.severity).toBe("block");
    await r.compliance.submitStep("advanced", { fields: { address: "Dubai", country: "AE" }, documents: [{ kind: "passport", fileName: "passport.jpg" }] });
    await r.compliance.simulateDecision("advanced", true);
    const prof = await r.compliance.getProfile();
    expect(prof.level).toBe("advanced");
    expect(prof.tax.residencySource).toBe("verified");
    await expect(r.compliance.updateTax({ residency: "UK" })).rejects.toThrow(/fixed to your verified address/);
    const before = (await r.portfolio.getPositions("pf_sample" as never)).find((p) => p.assetId === NVLI)!;
    const q2 = await r.trading.quote(req);
    expect(q2.allowed).toBe(true);
    expect(q2.settlementCycle).toBe("T+1");
    await expect(r.trading.place(req, { acknowledgedRisks: false })).rejects.toThrow();
    const o = await r.trading.place(req, { acknowledgedRisks: true });
    expect(o.isSimulation).toBe(true);
    const after = (await r.portfolio.getPositions("pf_sample" as never)).find((p) => p.assetId === NVLI)!;
    expect(Number(after.quantity.value)).toBe(Number(before.quantity.value) + 10);
  });

  it("adds UK stamp duty on UK share purchases", async () => {
    const q = await r.trading.quote({ assetId: "eq_crvp" as AssetId, side: "buy", type: "market", quantity: { value: "100" } });
    expect(q.lines.some((l) => l.label.includes("stamp duty"))).toBe(true);
  });

  it("blocks private placements for a non-professional UAE resident", async () => {
    const q = await r.trading.quote({ assetId: "re_mlp" as AssetId, side: "buy", type: "market", quantity: { value: "1" } });
    expect(q.kind).toBe("subscription");
    expect(q.allowed).toBe(false);
  });

  it("withdrawal: VAT applies to the fee only, and cash decreases", async () => {
    const [acct] = await r.banking.listAccounts();
    const preview = await r.banking.previewWithdrawal(fromMajor(1000, ccy("USD")), acct!.id);
    const vat = preview.lines.find((l) => l.label.startsWith("VAT"))!;
    expect(vat.amount.minor).toBe(25); // 5% UAE VAT on a USD 5 fee
    const cashBefore = (await r.banking.getBalance()).available.minor;
    await r.banking.withdraw(fromMajor(1000, ccy("USD")), acct!.id);
    expect((await r.banking.getBalance()).available.minor).toBe(cashBefore - 100000);
  });

  it("rejects an invalid IBAN and a bank outside the approved list", async () => {
    await expect(r.banking.addAccount({ holderName: "Demo User", bankName: "Sample Bank plc", country: "GB", currency: "GBP", scheme: "iban", number: "GB82 WEST 1234 5698 7654 33" })).rejects.toThrow(/check digits/);
    await expect(r.banking.addAccount({ holderName: "Demo User", bankName: "Unknown Bank", country: "GB", currency: "GBP", scheme: "iban", number: "GB82 WEST 1234 5698 7654 32" })).rejects.toThrow(/approved list/);
  });

  it("listing: requires Enhanced KYC, approval publishes it to Explore", async () => {
    await expect(r.listings.create({ title: "Test", assetClass: "real_estate", jurisdiction: "AE", description: "d", legalStructure: "SPV", offeringRegime: "Private", eligibleInvestors: [], documents: [] })).rejects.toThrow(/Enhanced/);
    await r.compliance.submitStep("enhanced", { fields: { aeProfessional: "yes", netWorthUsd: "2500000" }, documents: [{ kind: "source_of_wealth", fileName: "sow.pdf" }] });
    await r.compliance.simulateDecision("enhanced", true);
    const l = await r.listings.create({ title: "Test Units", assetClass: "real_estate", jurisdiction: "AE", description: "d", legalStructure: "DIFC SPV", offeringRegime: "Private placement", eligibleInvestors: ["Professional (AE)"], documents: [], valuation: fromMajor(1_000_000, ccy("USD")) });
    await r.listings.submit(l.id);
    const live = await r.listings.simulateReview(l.id, "approve");
    expect(live.status).toBe("live");
    const found = await r.assets.search({ text: "Test Units" });
    expect(found.items).toHaveLength(1);
    expect((await r.assets.getPassport(live.assetId!))?.listingType).toBe("user_listed");
    void ratio;
  });
});
