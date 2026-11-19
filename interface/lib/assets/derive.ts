/** Pure derivations over the Asset union. Shared by UI and data implementations. */
import type { Asset, AssetSummary, VolatilityBucket } from "@/types/asset";
import type { Money, Ratio } from "@/types/money";
import type { Sourced } from "@/types/source";

/** Headline price + 1-day change for any asset class. */
export function headlineOf(a: Asset): { price: Sourced<Money>; change1d?: Sourced<Ratio> } {
  switch (a.class) {
    case "equity":
      return { price: a.equity.price, change1d: a.equity.change1d };
    case "etf":
      return { price: a.etf.nav, change1d: a.etf.change1d };
    case "bond":
      return { price: a.bond.cleanPrice, change1d: a.bond.change1d };
    case "crypto":
      return { price: a.crypto.price, change1d: a.crypto.change1d };
    case "private_company":
      return { price: a.privateCo.lastValuation ?? { value: { minor: 0, currency: a.currency }, sourceId: a.sourceIds[0]!, asOf: a.asOf } };
    case "real_estate":
      return { price: a.realEstate.estimatedValue };
  }
}

export function volatilityOf(a: Asset): Sourced<Ratio> | undefined {
  switch (a.class) {
    case "equity":
      return a.equity.volatility30d;
    case "etf":
      return a.etf.volatility30d;
    case "crypto":
      return a.crypto.volatility30d;
    default:
      return undefined;
  }
}
export function volatilityBucket(a: Asset): VolatilityBucket | undefined {
  if (a.class === "bond") return a.bond.duration.value > 5 ? "moderate" : "low";
  const v = volatilityOf(a)?.value;
  if (v === undefined) return undefined;
  return v < 0.15 ? "low" : v <= 0.3 ? "moderate" : "high";
}
export function yieldOf(a: Asset): Sourced<Ratio> | undefined {
  switch (a.class) {
    case "equity":
      return a.equity.dividendYield;
    case "etf":
      return a.etf.distributionYield;
    case "bond":
      return a.bond.yieldToMaturity;
    case "real_estate":
      return a.realEstate.capRate;
    default:
      return undefined;
  }
}

export function summaryOf(a: Asset): AssetSummary {
  const { price, change1d } = headlineOf(a);
  const y = yieldOf(a);
  const vb = volatilityBucket(a);
  return {
    id: a.id,
    class: a.class,
    name: a.name,
    identifier: a.identifier,
    region: a.region,
    currency: a.currency,
    headline: price,
    ...(change1d ? { change1d } : {}),
    ...(y ? { yield: y } : {}),
    ...(vb ? { volatility: vb } : {}),
    isSample: true,
  };
}

