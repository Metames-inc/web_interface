import { fromMajor, sum } from "@/lib/money/money";
import { formatPct } from "@/lib/format";
import type { PortfolioRepository } from "@/lib/data/repositories";
import type { Asset, Exposure, ExposureBucket, ExposureDimension, PortfolioRisk, Position, Transaction } from "@/types";
import { ratio, type Money } from "@/types/money";
import { MOCK_NOW_ISO, daysAgo } from "../clock";
import { USD, assetById } from "../fixtures/assets";
import { CASH, fxRates, portfolio, positions } from "../fixtures/portfolio";
import { SRC } from "../fixtures/sources";
import { delay } from "../util";
import { performance } from "../fixtures/performance";

const CONCENTRATION_THRESHOLD: Record<ExposureDimension, number> = {
  asset_class: 0.6,
  geography: 0.6,
  sector: 0.25,
  currency: 0.75,
  liquidity: 0.4,
};

const CLASS_LABEL: Record<Asset["class"], string> = {
  equity: "Equity",
  etf: "ETF",
  bond: "Bond",
  crypto: "Crypto",
  private_company: "Private company",
  real_estate: "Real estate",
};

function keyFor(p: Position, dim: ExposureDimension): [string, string] {
  const a = assetById.get(p.assetId)!;
  switch (dim) {
    case "asset_class":
      return [a.class, CLASS_LABEL[a.class]];
    case "geography":
      return [a.region, a.region];
    case "currency":
      return [a.currency, a.currency];
    case "sector": {
      const s =
        a.class === "equity" ? a.equity.sector : a.class === "etf" ? `Funds: ${a.etf.focus}` : a.class === "bond" ? "Fixed income" : a.class === "crypto" ? "Digital assets" : "Other";
      return [s, s];
    }
    case "liquidity": {
      if (a.class === "private_company" || a.class === "real_estate") return ["illiquid", "Illiquid (months)"];
      if (a.class === "bond") return ["t2", "Days (OTC bonds)"];
      return ["t1", "Daily (listed)"];
    }
  }
}

function exposure(dim: ExposureDimension): Exposure {
  const total = portfolio.totalValue.value;
  const groups = new Map<string, { label: string; values: Money[] }>();
  for (const p of positions) {
    const [k, label] = keyFor(p, dim);
    const g = groups.get(k) ?? { label, values: [] };
    g.values.push(p.marketValueBase);
    groups.set(k, g);
  }
  const cashKey = dim === "currency" ? "USD" : "cash";
  const cashLabel = dim === "currency" ? "USD" : dim === "liquidity" ? "Daily (listed)" : "Cash";
  const lk = dim === "liquidity" ? "t1" : cashKey;
  const cg = groups.get(lk) ?? { label: cashLabel, values: [] };
  cg.values.push(CASH);
  groups.set(lk, cg);

  const buckets: ExposureBucket[] = [...groups.entries()]
    .map(([key, g]) => {
      const value = sum(g.values, USD);
      return { key, label: g.label, value, weight: ratio(value.minor / total.minor) };
    })
    .sort((a, b) => b.value.minor - a.value.minor);
  const threshold = ratio(CONCENTRATION_THRESHOLD[dim]);
  const warnings = buckets
    .filter((b) => b.weight > threshold)
    .map((b) => ({
      bucketKey: b.key,
      threshold,
      message: `${b.label} is ${formatPct(b.weight, { digits: 1 })} of the portfolio, above the ${formatPct(threshold, { digits: 0 })} concentration threshold.`,
    }));
  return { dimension: dim, buckets, warnings, sourceId: SRC.model, asOf: MOCK_NOW_ISO };
}

function risks(): PortfolioRisk[] {
  const sector = exposure("sector");
  const ccy = exposure("currency");
  const tech = sector.buckets.find((b) => b.key === "Information Technology");
  const nonUsd = ccy.buckets.filter((b) => b.key !== "USD").reduce((a, b) => a + b.weight, 0);
  const vol = positions.filter((p) => ["eq_asts", "eq_kstl", "cr_lgl"].includes(p.assetId));
  const volWeight = vol.reduce((a, p) => a + p.weight, 0);
  return [
    {
      id: "r1",
      title: "High-volatility holdings drive most of the day-to-day swings",
      plainLanguage: `Three holdings (Asterion Semiconductors, Kestrel Software, Ledgerline) make up ${formatPct(volWeight, { digits: 1 })} of the portfolio but have 30-day volatility above 35%.`,
      severity: "high",
      methodology: "Each position's 30-day annualised volatility is compared with a 35% threshold. Weights use base-currency market value including cash.",
      dataPoints: vol.map((p) => ({ label: p.name, value: formatPct(p.weight, { digits: 1 }), sourceId: SRC.market, asOf: MOCK_NOW_ISO })),
    },
    {
      id: "r2",
      title: "Technology holdings are small but volatile",
      plainLanguage: `Information Technology is only ${formatPct(tech?.weight ?? 0, { digits: 1 })} of the portfolio, but both holdings have 30-day volatility above 35%, so the sector moves the total more than its weight suggests.`,
      severity: "medium",
      methodology: "Sector weights group single-stock holdings by sector; funds and bonds are grouped separately. The sector is below the 25% concentration threshold; the flag is raised on volatility, not on weight.",
      dataPoints: [{ label: "Information Technology", value: formatPct(tech?.weight ?? 0, { digits: 1 }), sourceId: SRC.model, asOf: MOCK_NOW_ISO }],
    },
    {
      id: "r3",
      title: "Non-USD currency exposure is unhedged",
      plainLanguage: `${formatPct(nonUsd, { digits: 1 })} of the portfolio is held in GBP, AED and SAR. Moves in exchange rates change the USD value even if local prices do not move.`,
      severity: "low",
      methodology: "Currency exposure uses each asset's trading currency. AED and SAR are pegged to USD in the sample model, so GBP carries most of the FX risk.",
      dataPoints: ccy.buckets.filter((b) => b.key !== "USD").map((b) => ({ label: b.label, value: formatPct(b.weight, { digits: 1 }), sourceId: SRC.fx, asOf: MOCK_NOW_ISO })),
    },
  ];
}

const transactions: Transaction[] = [
  { id: "tx1", accountId: portfolio.accounts[0]!.id, kind: "deposit", amount: fromMajor(500000, USD), at: daysAgo(60), note: "Initial simulated funding" },
  { id: "tx2", accountId: portfolio.accounts[0]!.id, assetId: positions[1]!.assetId, kind: "simulated_buy", amount: fromMajor(-18864, USD), quantity: { value: "300" }, at: daysAgo(12), note: "Strategy 'HLDU income top-up'" },
  { id: "tx3", accountId: portfolio.accounts[0]!.id, assetId: positions[1]!.assetId, kind: "dividend", amount: fromMajor(645.3, USD), at: daysAgo(25) },
];

export function createPortfolioRepository(): PortfolioRepository {
  return {
    list: () => delay([{ id: portfolio.id, name: portfolio.name, baseCurrency: portfolio.baseCurrency, totalValue: portfolio.totalValue.value, asOf: portfolio.asOf }]),
    get: () => delay(portfolio),
    getPositions: () => delay(positions),
    getExposure: (_id, dim) => delay(exposure(dim)),
    getRisks: () => delay(risks()),
    getTransactions: () => delay({ items: transactions, total: transactions.length }),
    getFxRates: () => delay(fxRates),
    getPerformance: (_id, range) => delay(performance(range)),
  };
}
