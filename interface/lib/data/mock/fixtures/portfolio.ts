/**
 * One multi-currency sample portfolio (USD base) with 15 positions across USD, GBP, AED and SAR.
 * Values are derived from asset fixtures so every number is internally consistent.
 */
import { add, convert, fromMajor, multiplyByQuantity, subtract, sum, toMajor } from "@/lib/money/money";
import type { AssetId } from "@/types/asset";
import { ratio, type CurrencyCode, type Money } from "@/types/money";
import type { Account, AccountId, FxRate, Portfolio, PortfolioId, Position } from "@/types/portfolio";
import { MOCK_NOW_ISO } from "../clock";
import { AED, EUR, GBP, SAR, USD, getAsset } from "./assets";
import { headlineOf } from "@/lib/assets/derive";
export { headlineOf };
import { SRC } from "./sources";

export const PORTFOLIO_ID = "pf_sample" as PortfolioId;
const acc = (s: string) => s as AccountId;

export const accounts: Account[] = [
  { id: acc("ac_core"), name: "Core (simulated)", mode: "simulated" },
  { id: acc("ac_mena"), name: "MENA allocation (simulated)", mode: "simulated" },
  { id: acc("ac_linked"), name: "Brokerage account", mode: "linked_placeholder", institution: "Connection coming soon" },
];

export const fxRates: FxRate[] = [
  { base: GBP, quote: USD, rate: 1.27, asOf: MOCK_NOW_ISO, sourceId: SRC.fx },
  { base: AED, quote: USD, rate: 0.2723, asOf: MOCK_NOW_ISO, sourceId: SRC.fx },
  { base: SAR, quote: USD, rate: 0.2667, asOf: MOCK_NOW_ISO, sourceId: SRC.fx },
  { base: EUR, quote: USD, rate: 1.08, asOf: MOCK_NOW_ISO, sourceId: SRC.fx },
];

export function fxToUsd(c: CurrencyCode): number {
  if (c === USD) return 1;
  const r = fxRates.find((f) => f.base === c && f.quote === USD);
  if (!r) throw new Error(`No FX rate for ${c}/USD`);
  return r.rate;
}

interface Holding {
  account: string;
  assetId: string;
  qty: string;
  cost: number; // average cost per unit, local currency, major units
}

// Bond quantities are in units of 100 nominal; price is per 100 nominal.
export const holdings: Holding[] = [
  { account: "ac_core", assetId: "eq_nvli", qty: "400", cost: 121.5 },
  { account: "ac_core", assetId: "eq_hldu", qty: "900", cost: 58.2 },
  { account: "ac_core", assetId: "eq_mrtg", qty: "1500", cost: 41.1 },
  { account: "ac_core", assetId: "eq_asts", qty: "250", cost: 168.0 },
  { account: "ac_core", assetId: "eq_kstl", qty: "180", cost: 172.4 },
  { account: "ac_core", assetId: "eq_crvp", qty: "2200", cost: 27.1 },
  { account: "ac_core", assetId: "eq_bwbk", qty: "15000", cost: 2.65 },
  { account: "ac_core", assetId: "etf_sdvl", qty: "1200", cost: 51.3 },
  { account: "ac_core", assetId: "etf_sgab", qty: "2500", cost: 47.9 },
  { account: "ac_core", assetId: "etf_semk", qty: "1800", cost: 43.8 },
  { account: "ac_core", assetId: "bd_sova31", qty: "2000", cost: 98.4 },
  { account: "ac_core", assetId: "cr_lgl", qty: "1.25", cost: 48300 },
  { account: "ac_mena", assetId: "bd_gcc30", qty: "1500", cost: 99.8 },
  { account: "ac_mena", assetId: "eq_orxl", qty: "60000", cost: 4.92 },
  { account: "ac_mena", assetId: "eq_qsrp", qty: "3000", cost: 91.2 },
];

export let CASH: Money = fromMajor(84250, USD);

function build(): { positions: Position[]; portfolio: Portfolio } {
  const draft = holdings.map((h, i) => {
    const asset = getAsset(h.assetId);
    const { price, change1d } = headlineOf(asset);
    const fx = fxToUsd(asset.currency);
    const marketValue = multiplyByQuantity(price.value, h.qty);
    const marketValueBase = convert(marketValue, USD, fx);
    const costBasisBase = convert(multiplyByQuantity(fromMajor(h.cost, asset.currency), h.qty), USD, fx);
    const chg = change1d?.value ?? ratio(0);
    // Yesterday's value = today / (1 + chg); day P&L in base currency.
    const prevBase = fromMajor(toMajor(marketValueBase) / (1 + chg), USD);
    return {
      id: `pos_${String(i + 1).padStart(2, "0")}`,
      accountId: h.account as AccountId,
      assetId: asset.id as AssetId,
      assetClass: asset.class,
      name: asset.name,
      symbol: asset.identifier.value,
      quantity: { value: h.qty },
      price,
      marketValue,
      marketValueBase,
      costBasisBase,
      change1d: chg,
      dayPnlBase: subtract(marketValueBase, prevBase),
    };
  });

  const invested = sum(draft.map((d) => d.marketValueBase), USD);
  const total = add(invested, CASH);
  const cost = add(sum(draft.map((d) => d.costBasisBase), USD), CASH);
  const dayChange = sum(draft.map((d) => d.dayPnlBase), USD);
  const totalChange = subtract(total, cost);

  const positions: Position[] = draft.map(({ dayPnlBase: _ignored, ...d }) => {
    const pnl = subtract(d.marketValueBase, d.costBasisBase);
    return {
      ...d,
      weight: ratio(d.marketValueBase.minor / total.minor),
      unrealizedPnlBase: pnl,
      unrealizedPnlPct: ratio(d.costBasisBase.minor === 0 ? 0 : pnl.minor / d.costBasisBase.minor),
    };
  });

  const portfolio: Portfolio = {
    id: PORTFOLIO_ID,
    name: "Sample portfolio",
    baseCurrency: USD,
    accounts,
    totalValue: { value: total, sourceId: SRC.ledger, asOf: MOCK_NOW_ISO },
    cash: { value: CASH, sourceId: SRC.ledger, asOf: MOCK_NOW_ISO },
    dayChange,
    dayChangePct: ratio(dayChange.minor / (total.minor - dayChange.minor)),
    totalChange,
    totalChangePct: ratio(totalChange.minor / cost.minor),
    asOf: MOCK_NOW_ISO,
    isSample: true,
  };
  return { positions, portfolio };
}

export let positions: Position[];
export let portfolio: Portfolio;
function rebuild() {
  const r = build();
  positions = r.positions;
  portfolio = r.portfolio;
}
rebuild();

/** Applies a simulated fill (ledger mutation in the mock only). ES live bindings update importers. */
export function applySimulatedFill(f: { assetId: string; side: "buy" | "sell"; quantity: string; netCashBase: Money }) {
  const i = holdings.findIndex((h) => h.assetId === f.assetId);
  const q = Number(f.quantity);
  const price = Math.abs(f.netCashBase.minor) / 100 / q;
  if (f.side === "buy") {
    if (i >= 0) {
      const h = holdings[i]!;
      const newQty = Number(h.qty) + q;
      h.cost = (h.cost * Number(h.qty) + price * q / fxToUsd(getAsset(h.assetId).currency)) / newQty;
      h.qty = String(newQty);
    } else {
      holdings.push({ account: "ac_core", assetId: f.assetId, qty: f.quantity, cost: price / fxToUsd(getAsset(f.assetId).currency) });
    }
  } else if (i >= 0) {
    const left = Number(holdings[i]!.qty) - q;
    if (left <= 0) holdings.splice(i, 1);
    else holdings[i]!.qty = String(left);
  }
  CASH = add(CASH, f.netCashBase);
  rebuild();
}

/** Cash leaves the portfolio when a withdrawal is paid. */
export function applyCashMovement(delta: Money) {
  CASH = add(CASH, delta);
  rebuild();
}
