/**
 * What each KYC tier unlocks (owner decision D33):
 * Basic = explore only; Advanced = "half" (listed equities, ETFs, bonds, with limits);
 * Enhanced = everything (crypto, private placements, real estate, listing) with higher limits.
 * ASSUMPTION — limits are illustrative and need compliance sign-off.
 */
import type { AssetClass, KycLevel } from "@/types";

export interface TierAccess {
  tier: KycLevel;
  label: string;
  summary: string;
  tradeClasses: AssetClass[];
  orderLimitUsd: number;
  monthlyLimitUsd: number;
  dailyWithdrawalUsd: number;
  canList: boolean;
  features: string[];
}

export const TIER_ACCESS: Record<KycLevel, TierAccess> = {
  none: { tier: "none", label: "Not verified", summary: "Sign up to explore.", tradeClasses: [], orderLimitUsd: 0, monthlyLimitUsd: 0, dailyWithdrawalUsd: 0, canList: false, features: [] },
  basic: {
    tier: "basic", label: "Basic", summary: "Explore and try everything. No trading.",
    tradeClasses: [], orderLimitUsd: 0, monthlyLimitUsd: 0, dailyWithdrawalUsd: 0, canList: false,
    features: ["Assistant and research", "Sample portfolio", "Simulated strategies", "Public documents", "Self-declared country of residence"],
  },
  advanced: {
    tier: "advanced", label: "Advanced", summary: "Buy and sell listed equities, ETFs and bonds, within limits.",
    tradeClasses: ["equity", "etf", "bond"], orderLimitUsd: 25_000, monthlyLimitUsd: 100_000, dailyWithdrawalUsd: 10_000, canList: false,
    features: ["Listed equities, ETFs and bonds", "Up to USD 25,000 per order", "Up to USD 100,000 per 30 days", "Bank payouts up to USD 10,000 a day", "Tax residency fixed to your verified country", "Restricted documents"],
  },
  enhanced: {
    tier: "enhanced", label: "Enhanced", summary: "Everything, including crypto, private placements and real estate.",
    tradeClasses: ["equity", "etf", "bond", "crypto", "private_company", "real_estate"], orderLimitUsd: 1_000_000, monthlyLimitUsd: 5_000_000, dailyWithdrawalUsd: 250_000, canList: true,
    features: ["All asset classes incl. crypto, private companies and real estate", "Up to USD 1,000,000 per order", "Up to USD 5,000,000 per 30 days", "Bank payouts up to USD 250,000 a day", "Data rooms", "List your own assets"],
  },
};

const ORDER: KycLevel[] = ["none", "basic", "advanced", "enhanced"];

/** Lowest tier that can trade this asset class. */
export function tierForClass(c: AssetClass): KycLevel {
  return ORDER.find((t) => TIER_ACCESS[t].tradeClasses.includes(c)) ?? "enhanced";
}
