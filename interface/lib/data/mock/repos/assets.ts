import { fromMajor, toMajor } from "@/lib/money/money";
import type { AssetRepository } from "@/lib/data/repositories";
import type {
  AIMessage,
  Asset,
  AssetEvent,
  AssetId,
  AssetQuery,
  AssetRelationship,
  AssetSummary,
  Comparison,
  ComparisonRow,
  SeriesRange,
  Sourced,
  TimeSeries,
  VolatilityBucket,
} from "@/types";
import { isoDate, isoDateTime, type Ratio } from "@/types/money";
import { MOCK_NOW, MOCK_NOW_ISO, daysAgo } from "../clock";
import { assetById, assets } from "../fixtures/assets";
import { headlineOf } from "../fixtures/portfolio";
import { SRC } from "../fixtures/sources";
import { delay, hash, prng } from "../util";

function volatilityOf(a: Asset): Sourced<Ratio> | undefined {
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
function yieldOf(a: Asset): Sourced<Ratio> | undefined {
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

function matches(a: Asset, q: AssetQuery): boolean {
  const s = summaryOf(a);
  if (q.text) {
    const t = q.text.toLowerCase();
    if (!a.name.toLowerCase().includes(t) && !a.identifier.value.toLowerCase().includes(t)) return false;
  }
  if (q.classes?.length && !q.classes.includes(a.class)) return false;
  if (q.regions?.length && !q.regions.includes(a.region)) return false;
  if (q.currencies?.length && !q.currencies.includes(a.currency)) return false;
  if (q.minYield !== undefined && !(s.yield && s.yield.value >= q.minYield)) return false;
  if (q.volatility?.length && !(s.volatility && q.volatility.includes(s.volatility))) return false;
  return true;
}

const RANGE_DAYS: Record<SeriesRange, number> = { "1M": 22, "3M": 66, "1Y": 252 };

function series(a: Asset, range: SeriesRange): TimeSeries {
  const last = toMajor(headlineOf(a).price.value);
  const vol = volatilityOf(a)?.value ?? 0.05;
  const n = RANGE_DAYS[range];
  const rand = prng(hash(a.id + range));
  const daily = vol / Math.sqrt(252);
  // Walk backwards from today's close so the series ends exactly at the fixture price.
  const values = [last];
  for (let i = 1; i < n; i++) {
    const shock = (rand() - 0.5) * 2 * daily * 1.7;
    values.unshift(values[0]! / (1 + shock));
  }
  const points = values.map((v, i) => {
    const d = new Date(MOCK_NOW);
    d.setUTCDate(d.getUTCDate() - Math.round(((n - 1 - i) * 365) / 252));
    return { t: isoDate(d.toISOString().slice(0, 10)), v: Number(v.toFixed(6)) };
  });
  return { assetId: a.id, currency: a.currency, points };
}

const RELATIONSHIPS: Record<string, Omit<AssetRelationship, "sourceId" | "asOf">[]> = {
  eq_nvli: [
    { kind: "competitor", targetName: "Kestrel Software", targetAssetId: "eq_kstl" as AssetId, note: "Overlaps in factory scheduling software." },
    { kind: "supplier", targetName: "Asterion Semiconductors", targetAssetId: "eq_asts" as AssetId, note: "Supplies power-management chips for drives." },
    { kind: "customer", targetName: "Oryx Logistics", targetAssetId: "eq_orxl" as AssetId, note: "Buys automated conveyor systems." },
    { kind: "peer", targetName: "Tessellate Systems", targetAssetId: "pc_tess" as AssetId, note: "Private competitor in warehouse automation." },
  ],
  pc_tess: [
    { kind: "investor", targetName: "Harbourline Ventures", note: "Led the Series B." },
    { kind: "investor", targetName: "Cobalt Peak Capital", note: "Participated in the Series B." },
    { kind: "competitor", targetName: "Northvale Industrial", targetAssetId: "eq_nvli" as AssetId, note: "Listed incumbent in automation." },
    { kind: "customer", targetName: "Parallax Freight", targetAssetId: "pc_plx" as AssetId, note: "Pilot deployment in two hubs." },
  ],
};

function relationshipsFor(a: Asset): AssetRelationship[] {
  const curated = RELATIONSHIPS[a.id];
  const base = curated ?? assets
    .filter((o) => o.id !== a.id && o.class === a.class && o.region === a.region)
    .slice(0, 3)
    .map((o) => ({ kind: "peer" as const, targetName: o.name, targetAssetId: o.id, note: `Same asset class and region (${a.region}).` }));
  return base.map((r) => ({ ...r, sourceId: a.class === "private_company" ? SRC.privateMarkets : SRC.filings, asOf: daysAgo(20) }));
}

function eventsFor(a: Asset): AssetEvent[] {
  const list: Omit<AssetEvent, "id" | "assetId">[] = [];
  if (a.class === "equity") {
    list.push(
      { kind: "earnings", title: "Quarterly results published", summary: `${a.name} reported results in line with its guidance range.`, at: daysAgo(18), sourceId: SRC.filings },
      { kind: "news", title: "Management commentary on outlook", summary: "Guidance for next year will be issued with full-year results.", at: daysAgo(6), sourceId: SRC.news },
    );
    if (a.equity.dividendYield) list.push({ kind: "corporate_action", title: "Dividend declared", summary: "Regular quarterly dividend declared; no change to the rate.", at: daysAgo(25), sourceId: SRC.filings });
  } else if (a.class === "bond" && a.bond.rating) {
    list.push({ kind: "rating", title: `Rating affirmed at ${a.bond.rating.value}`, summary: "Outlook stable.", at: a.bond.rating.asOf, sourceId: SRC.news });
  } else if (a.class === "private_company") {
    list.push({ kind: "filing", title: `${a.privateCo.lastRound} closed`, summary: `Investors: ${a.privateCo.investors.join(", ")}.`, at: isoDateTime(`${a.privateCo.lastRoundDate}T12:00:00.000Z`), sourceId: SRC.privateMarkets });
  } else if (a.class === "real_estate") {
    list.push({ kind: "filing", title: "Quarterly valuation update", summary: `Valued using ${a.realEstate.valuationMethod.toLowerCase()}.`, at: a.realEstate.estimatedValue.asOf, sourceId: SRC.valuations });
  } else {
    list.push({ kind: "news", title: "Venue volume update", summary: "Trading volume moved within its 90-day range.", at: daysAgo(2), sourceId: SRC.news });
  }
  return list.map((e, i) => ({ ...e, id: `${a.id}_ev${i}`, assetId: a.id }));
}

function briefFor(a: Asset): AIMessage {
  const s = summaryOf(a);
  return {
    id: `brief_${a.id}`,
    role: "assistant",
    at: MOCK_NOW_ISO,
    outcome: "complete",
    contextUsed: { memoryItemIds: [], sourceIds: a.sourceIds, contextRefs: [{ kind: "asset", assetId: a.id, label: a.name }] },
    blocks: [
      { id: "b1", type: "summary", text: `${a.name}: ${a.description}` },
      {
        id: "b2",
        type: "inference",
        text:
          s.volatility === "high"
            ? "Price swings have been large relative to the sample universe. This suggests position sizing matters more than entry timing here."
            : "Recent behaviour has been comparatively stable. This suggests the main drivers are fundamental rather than flow-driven.",
        confidence: "medium",
        reason: "Based on 30-day volatility only; no forward-looking data is used.",
      },
    ],
  };
}

type Num = { kind: "money" | "ratio" | "number" | "text"; get: (a: Asset) => Sourced<unknown> | null | undefined; label: string; unit?: string };
const COMPARE_ROWS: (Num & { key: string })[] = [
  { key: "headline", label: "Price / value", kind: "money", get: (a) => headlineOf(a).price },
  { key: "change1d", label: "1-day change", kind: "ratio", get: (a) => headlineOf(a).change1d },
  { key: "yield", label: "Yield", kind: "ratio", get: (a) => yieldOf(a) },
  { key: "vol", label: "30-day volatility (annualised)", kind: "ratio", get: (a) => volatilityOf(a) },
  { key: "mcap", label: "Market cap", kind: "money", get: (a) => (a.class === "equity" ? a.equity.marketCap : a.class === "crypto" ? a.crypto.marketCap : null) },
  { key: "pe", label: "P/E (trailing)", kind: "number", get: (a) => (a.class === "equity" ? a.equity.peRatio : null) },
  { key: "margin", label: "Net margin", kind: "ratio", get: (a) => (a.class === "equity" ? a.equity.netMargin : null) },
  { key: "revenue", label: "Revenue (TTM)", kind: "money", get: (a) => (a.class === "equity" ? a.equity.revenueTtm : null) },
  { key: "er", label: "Expense ratio", kind: "ratio", get: (a) => (a.class === "etf" ? a.etf.expenseRatio : null) },
  { key: "duration", label: "Duration", unit: "years", kind: "number", get: (a) => (a.class === "bond" ? a.bond.duration : null) },
  { key: "rating", label: "Credit rating", kind: "text", get: (a) => (a.class === "bond" ? a.bond.rating : null) },
];

function compare(list: Asset[]): Comparison {
  const rows: ComparisonRow[] = [];
  for (const def of COMPARE_ROWS) {
    const values = list.map((a) => (def.get(a) ?? null) as ComparisonRow["values"][number]);
    if (values.every((v) => v === null)) continue; // hide rows that apply to none (no "N/A" walls)
    let notableIndex: number | undefined;
    if (def.kind === "ratio" || def.kind === "number") {
      const nums = values.map((v) => (v && typeof v.value === "number" ? v.value : null));
      const present = nums.filter((n): n is number => n !== null);
      if (present.length >= 2) {
        const max = Math.max(...present);
        const min = Math.min(...present);
        if (max !== min && Math.abs(max - min) / (Math.abs(min) || 1) > 0.25) notableIndex = nums.indexOf(max);
      }
    }
    rows.push({ key: def.key, label: def.label, valueKind: def.kind, values, ...(def.unit ? { unit: def.unit } : {}), ...(notableIndex !== undefined ? { notableIndex } : {}) });
  }
  const currencies = [...new Set(list.map((a) => a.currency))];
  const notes = [
    currencies.length > 1
      ? `Values are shown in each asset's own currency (${currencies.join(", ")}); they are not converted.`
      : `All values are in ${currencies[0]}.`,
    "Yield means dividend yield for equities, distribution yield for ETFs, yield to maturity for bonds and cap rate for real estate.",
    "Volatility is annualised from 30 trading days of sample closing prices.",
  ];
  if (list.some((a) => a.class === "equity" && a.country !== "US")) notes.push("Financials for non-US equities follow IFRS; US equities follow US GAAP. Margins are not fully comparable.");
  return { assetIds: list.map((a) => a.id), rows, normalizationNotes: notes };
}

export function createAssetRepository(): AssetRepository {
  return {
    async search(q) {
      const items = assets.filter((a) => matches(a, q)).map(summaryOf);
      return delay({ items, total: items.length });
    },
    async get(id) {
      return delay(assetById.get(id) ?? null);
    },
    async getMany(ids) {
      return delay(ids.map((id) => assetById.get(id)).filter((a): a is Asset => !!a));
    },
    async getSeries(id, range) {
      const a = assetById.get(id);
      if (!a) throw new Error(`Unknown asset ${id}`);
      return delay({ value: series(a, range), sourceId: SRC.market, asOf: MOCK_NOW_ISO });
    },
    async getRelationships(id) {
      const a = assetById.get(id);
      return delay(a ? relationshipsFor(a) : []);
    },
    async getEvents(id) {
      const a = assetById.get(id);
      const items = a ? eventsFor(a) : [];
      return delay({ items, total: items.length });
    },
    async getBrief(id) {
      const a = assetById.get(id);
      if (!a) throw new Error(`Unknown asset ${id}`);
      return delay(briefFor(a));
    },
    async compare(ids) {
      const list = ids.map((id) => assetById.get(id)).filter((a): a is Asset => !!a);
      return delay(compare(list));
    },
  };
}

export { fromMajor };
