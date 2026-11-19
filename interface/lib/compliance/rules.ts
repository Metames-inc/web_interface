/**
 * Deterministic pre-trade / pre-action compliance rules for US, UK, DE, FR, AE (D25).
 * ASSUMPTION — every threshold and rule reference below needs legal review before any real use.
 * The engine never executes anything; it only says whether an action is allowed and why.
 */
import { TIER_ACCESS, tierForClass } from "./tiers";
import { SUPPORTED_JURISDICTIONS, type AssetClass, type ComplianceCheck, type EligibilityRequest, type EligibilityResult, type Jurisdiction, type KycLevel, type KycProfile } from "@/types";

export const THRESHOLDS = {
  usAccreditedIncomeUsd: 200_000,
  usAccreditedNetWorthUsd: 1_000_000,
  ecspNonSophisticatedFloorEur: 1_000,
  ecspNonSophisticatedPctNetWorth: 0.05,
  ukRestrictedMaxPctNetAssets: 0.1,
  ukCoolingOffHours: 24,
  aeProfessionalNetAssetsUsd: 1_000_000,
  positionLimitPct: 0.1,
  eurUsd: 1.08,
} as const;

const TIER_ORDER: KycLevel[] = ["none", "basic", "advanced", "enhanced"];
export const tierAtLeast = (have: KycLevel, need: KycLevel) => TIER_ORDER.indexOf(have) >= TIER_ORDER.indexOf(need);

const EU = new Set<Jurisdiction>(["DE", "FR", "EU"]);
const PRIVATE_CLASSES = new Set<AssetClass>(["private_company", "real_estate"]);

export function requiredTier(req: EligibilityRequest): KycLevel {
  switch (req.action) {
    case "view_documents":
      return "basic";
    case "buy":
    case "sell":
      return req.isPrivatePlacement ? "enhanced" : req.assetClass ? tierForClass(req.assetClass) : "advanced";
    case "withdraw":
      return "advanced";
    case "subscribe":
    case "list_asset":
      return "enhanced";
  }
}

const TIER_LABEL: Record<KycLevel, string> = { none: "None", basic: "Basic", advanced: "Advanced", enhanced: "Enhanced" };

export function evaluateEligibility(
  req: EligibilityRequest,
  p: KycProfile,
  ctx: { now: Date; restrictedIn?: Jurisdiction[]; isUsDomiciledFund?: boolean; positionWeightAfter?: number; volume30dUsd?: number; withdrawnTodayUsd?: number },
): EligibilityResult {
  const checks: ComplianceCheck[] = [];
  const res = p.tax.residency;
  const need = requiredTier(req);
  const privatePlacement = req.isPrivatePlacement ?? (req.assetClass ? PRIVATE_CLASSES.has(req.assetClass) : false);

  checks.push(
    tierAtLeast(p.level, need)
      ? { id: "kyc", label: `Verification: ${TIER_LABEL[need]}`, severity: "pass", explanation: `Your verification level (${TIER_LABEL[p.level]}) covers this action.` }
      : { id: "kyc", label: `Verification: ${TIER_LABEL[need]} required`, severity: "block", explanation: `This action needs ${TIER_LABEL[need]} verification. Your current level is ${TIER_LABEL[p.level]}.${req.assetClass && need === "enhanced" && p.level === "advanced" ? " Advanced covers listed equities, ETFs and bonds only." : ""}`, rule: "AML/KYC: BSA/FinCEN CIP (US), EU AMLR, UK MLR 2017, UAE AML Law", fixHref: "/settings/verification" },
  );

  // Tier limits (D33). Only evaluated once the tier itself is sufficient.
  const access = TIER_ACCESS[p.level];
  if (tierAtLeast(p.level, need) && req.amountUsd !== undefined && (req.action === "buy" || req.action === "subscribe")) {
    if (req.amountUsd > access.orderLimitUsd) {
      checks.push({ id: "order-limit", label: "Above your per-order limit", severity: "block", explanation: `${TIER_LABEL[p.level]} verification allows up to USD ${access.orderLimitUsd.toLocaleString("en-US")} per order.`, fixHref: "/settings/verification" });
    } else if ((ctx.volume30dUsd ?? 0) + req.amountUsd > access.monthlyLimitUsd) {
      checks.push({ id: "monthly-limit", label: "Above your 30-day limit", severity: "block", explanation: `${TIER_LABEL[p.level]} verification allows up to USD ${access.monthlyLimitUsd.toLocaleString("en-US")} per 30 days. Used so far: USD ${Math.round(ctx.volume30dUsd ?? 0).toLocaleString("en-US")}.`, fixHref: "/settings/verification" });
    }
  }
  if (req.action === "withdraw" && tierAtLeast(p.level, need) && req.amountUsd !== undefined && (ctx.withdrawnTodayUsd ?? 0) + req.amountUsd > access.dailyWithdrawalUsd) {
    checks.push({ id: "withdraw-limit", label: "Above your daily payout limit", severity: "block", explanation: `${TIER_LABEL[p.level]} verification allows payouts up to USD ${access.dailyWithdrawalUsd.toLocaleString("en-US")} a day.`, fixHref: "/settings/verification" });
  }

  if (!res) {
    checks.push({ id: "residency", label: "Residency", severity: "block", explanation: "Set your country of residence so the correct rules apply.", fixHref: "/settings/tax" });
  } else if (!(SUPPORTED_JURISDICTIONS as readonly string[]).includes(res)) {
    checks.push({ id: "residency", label: "Residency not supported yet", severity: "block", explanation: "Investing is available to residents of the US, UK, Germany, France and the UAE in this version." });
  } else {
    checks.push({ id: "residency", label: "Residency supported", severity: "pass", explanation: "Rules for your country of residence are applied." });
  }

  if (res && ctx.restrictedIn?.includes(res)) {
    checks.push({ id: "restricted", label: "Not available in your jurisdiction", severity: "block", explanation: "This asset cannot be offered to residents of your country." });
  }

  if (req.action === "buy" && res && EU.has(res) && ctx.isUsDomiciledFund && p.investor.euClient !== "professional") {
    checks.push({ id: "priips", label: "No PRIIPs KID", severity: "block", explanation: "US-domiciled funds do not publish an EU Key Information Document, so they cannot be sold to EU retail investors. A UCITS fund with similar exposure may be available.", rule: "EU PRIIPs Regulation 1286/2014" });
  }

  if (privatePlacement && (req.action === "buy" || req.action === "subscribe") && res) {
    const amountUsd = req.amountUsd ?? 0;
    if (res === "US") {
      const ok = ["income", "net_worth", "professional_cert"].includes(p.investor.usAccredited);
      checks.push(ok
        ? { id: "us-accredited", label: "Accredited investor", severity: "pass", explanation: "Accredited status is on file.", rule: "SEC Reg D Rule 506(c)" }
        : { id: "us-accredited", label: "Accredited investor status required", severity: "block", explanation: `Private placements are limited to accredited investors (income above USD ${THRESHOLDS.usAccreditedIncomeUsd.toLocaleString("en-US")} or net worth above USD ${THRESHOLDS.usAccreditedNetWorthUsd.toLocaleString("en-US")} excluding the primary residence), verified by the platform.`, rule: "SEC Reg D Rule 501(a), 506(c)", fixHref: "/settings/verification" });
    } else if (EU.has(res)) {
      if (p.investor.euClient === "professional") {
        checks.push({ id: "eu-client", label: "Professional client", severity: "pass", explanation: "Professional client status is on file.", rule: "MiFID II Annex II" });
      } else {
        checks.push(p.investor.knowledgeTestPassed
          ? { id: "ecsp-test", label: "Entry knowledge test", severity: "pass", explanation: "Knowledge test passed.", rule: "EU ECSP Regulation 2020/1503 Art. 21" }
          : { id: "ecsp-test", label: "Entry knowledge test required", severity: "block", explanation: "Non-sophisticated investors must pass a knowledge test before investing in private offerings.", rule: "EU ECSP Regulation 2020/1503 Art. 21", fixHref: "/settings/verification" });
        const nwUsd = p.investor.netWorth ? p.investor.netWorth.minor / 100 : 0;
        const capUsd = Math.max(THRESHOLDS.ecspNonSophisticatedFloorEur * THRESHOLDS.eurUsd, nwUsd * THRESHOLDS.ecspNonSophisticatedPctNetWorth);
        if (amountUsd > capUsd) checks.push({ id: "ecsp-cap", label: "Above the investment warning limit", severity: "warn", explanation: "This amount is above the higher of EUR 1,000 or 5% of your net worth. You will need to confirm that you understand the risk.", rule: "EU ECSP Regulation 2020/1503 Art. 21(7)" });
      }
    } else if (res === "UK") {
      if (p.investor.ukCategory === "not_set") {
        checks.push({ id: "uk-category", label: "Investor categorisation required", severity: "block", explanation: "Confirm whether you are a restricted, high-net-worth or sophisticated investor before investing in non-readily realisable securities.", rule: "FCA COBS 4.12A", fixHref: "/settings/verification" });
      } else {
        checks.push({ id: "uk-category", label: "Investor categorisation on file", severity: "pass", explanation: "Your FCA investor category is recorded.", rule: "FCA COBS 4.12A" });
        const nwUsd = p.investor.netWorth ? p.investor.netWorth.minor / 100 : 0;
        if (p.investor.ukCategory === "restricted" && amountUsd > nwUsd * THRESHOLDS.ukRestrictedMaxPctNetAssets) {
          checks.push({ id: "uk-10pct", label: "Above 10% of net assets", severity: "block", explanation: "Restricted investors confirm they will not invest more than 10% of net assets in these investments.", rule: "FCA COBS 4.12A, restricted investor statement" });
        }
      }
      const first = p.investor.firstHighRiskRequestAt ? new Date(p.investor.firstHighRiskRequestAt) : null;
      const hours = first ? (ctx.now.getTime() - first.getTime()) / 3_600_000 : 0;
      if (!first || hours < THRESHOLDS.ukCoolingOffHours) {
        checks.push({ id: "uk-cooling", label: "24-hour cooling-off", severity: "block", explanation: first ? `First-time investors must wait 24 hours. About ${Math.ceil(THRESHOLDS.ukCoolingOffHours - hours)} hours remain.` : "First-time investors must wait 24 hours after their first request. The timer starts now.", rule: "FCA PS22/10 (high-risk investments)" });
      }
    } else if (res === "AE") {
      checks.push(p.investor.aeProfessional
        ? { id: "ae-professional", label: "Professional client", severity: "pass", explanation: "Professional client status is on file.", rule: "DFSA COB 2.3" }
        : { id: "ae-professional", label: "Professional client status required", severity: "block", explanation: `Private placements are limited to professional clients (for individuals, net assets of at least USD ${THRESHOLDS.aeProfessionalNetAssetsUsd.toLocaleString("en-US")}).`, rule: "DFSA COB 2.3; ADGM COBS", fixHref: "/settings/verification" });
    }
  }

  if (req.assetClass === "crypto" && req.action === "buy" && res === "UK") {
    checks.push({ id: "uk-crypto", label: "Crypto risk warning", severity: "warn", explanation: "Crypto assets are high risk and not protected by the FSCS or the Financial Ombudsman. An appropriateness check applies.", rule: "FCA PS23/6" });
  }

  if (ctx.positionWeightAfter !== undefined && ctx.positionWeightAfter > THRESHOLDS.positionLimitPct) {
    checks.push({ id: "position-limit", label: "Above your 10% position limit", severity: "warn", explanation: "From Capital Memory: you asked to keep any single position at or below 10% of the portfolio.", rule: "Your stated preference" });
  }

  return { allowed: checks.every((c) => c.severity !== "block"), checks, requiredTier: need };
}
