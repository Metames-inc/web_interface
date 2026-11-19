import type { AssetId } from "@/types/asset";
import type { Performance, PerformancePoint } from "@/types/portfolio";
import { MOCK_NOW, MOCK_NOW_ISO } from "../clock";
import { hash, prng } from "../util";
import { CASH, PORTFOLIO_ID, portfolio, positions } from "./portfolio";
import { SRC } from "./sources";

/** Fictional last-month total returns per holding (used by prompt 6 and the performance chart). */
export const LAST_MONTH_RETURN: Record<string, number> = {
  eq_nvli: -0.012, eq_hldu: 0.018, eq_mrtg: 0.009, eq_asts: -0.118, eq_kstl: -0.094, eq_crvp: -0.061,
  eq_bwbk: 0.004, etf_sdvl: 0.006, etf_sgab: 0.003, etf_semk: -0.027, bd_sova31: 0.002, cr_lgl: -0.142,
  bd_gcc30: 0.003, eq_orxl: 0.011, eq_qsrp: -0.008,
};
export const BENCHMARK_NAME = "Sample Global 60/40 Index";
export const BENCHMARK_LAST_MONTH = -0.006;

export function contributions() {
  const total = portfolio.totalValue.value.minor;
  return positions
    .map((p) => ({ assetId: p.assetId as AssetId, name: p.name, weight: p.weight, ret: LAST_MONTH_RETURN[p.assetId] ?? 0, contribution: p.weight * (LAST_MONTH_RETURN[p.assetId] ?? 0) }))
    .concat([{ assetId: "cash" as AssetId, name: "Cash", weight: (CASH.minor / total) as never, ret: 0, contribution: 0 }])
    .sort((a, b) => a.contribution - b.contribution);
}
export const PORTFOLIO_LAST_MONTH = contributions().reduce((a, c) => a + c.contribution, 0);

const DAYS = { "1M": 22, "3M": 66, "1Y": 252 } as const;

/** Index series (100 = start). The last 22 points end exactly at the last-month returns above. */
export function performance(range: keyof typeof DAYS): Performance {
  const n = DAYS[range];
  const rand = prng(hash(`perf-${range}`));
  const pts: PerformancePoint[] = [];
  let p = 100;
  let b = 100;
  const monthStart = n - 22;
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      const inLastMonth = i > monthStart;
      const pDrift = inLastMonth ? Math.pow(1 + PORTFOLIO_LAST_MONTH, 1 / 22) - 1 : 0.0004;
      const bDrift = inLastMonth ? Math.pow(1 + BENCHMARK_LAST_MONTH, 1 / 22) - 1 : 0.0003;
      p *= 1 + pDrift + (rand() - 0.5) * 0.004;
      b *= 1 + bDrift + (rand() - 0.5) * 0.002;
    }
    if (i === monthStart && monthStart > 0) {
      // anchor so the final month return is exact
    }
    const d = new Date(MOCK_NOW);
    d.setUTCDate(d.getUTCDate() - Math.round(((n - 1 - i) * 365) / 252));
    pts.push({ t: d.toISOString().slice(0, 10), portfolio: p, benchmark: b });
  }
  // Rescale the last month so it matches the stated returns exactly.
  const anchor = pts[Math.max(0, monthStart)]!;
  const last = pts[n - 1]!;
  const pScale = (anchor.portfolio * (1 + PORTFOLIO_LAST_MONTH)) / last.portfolio;
  const bScale = (anchor.benchmark * (1 + BENCHMARK_LAST_MONTH)) / last.benchmark;
  pts.forEach((pt, i) => {
    if (i > monthStart) {
      const f = (i - monthStart) / (n - 1 - monthStart);
      pt.portfolio *= 1 + (pScale - 1) * f;
      pt.benchmark *= 1 + (bScale - 1) * f;
    }
  });
  return {
    portfolioId: PORTFOLIO_ID,
    benchmarkName: BENCHMARK_NAME,
    points: pts.map((x) => ({ t: x.t, portfolio: Number(x.portfolio.toFixed(4)), benchmark: Number(x.benchmark.toFixed(4)) })),
    sourceId: SRC.model,
    asOf: MOCK_NOW_ISO,
  };
}
