/**
 * Deterministic mock assistant (brief 8). Six scripted intents; everything else returns
 * Insufficient evidence. Output always follows Fact → Analysis → Inference → Suggestion,
 * every fact carries a source and as-of, and nothing is ever executed.
 */
import { formatMoney, formatPct } from "@/lib/format";
import type { AIBlock, Asset, AssetId, ContextRef, ContextUsed, MemoryItemId, MessageOutcome, StrategySpecDraft } from "@/types";
import { MOCK_NOW_ISO, daysAgo } from "../clock";
import { assetById, assets } from "../fixtures/assets";
import { BENCHMARK_LAST_MONTH, BENCHMARK_NAME, PORTFOLIO_LAST_MONTH, contributions } from "../fixtures/performance";
import { PORTFOLIO_ID, headlineOf, positions } from "../fixtures/portfolio";
import { SRC } from "../fixtures/sources";
import { summaryOf, volatilityBucket } from "../repos/assets";
import { parseIntentText } from "../repos/strategies";
import { check, quoteFor } from "../repos/account";
import { kyc } from "../fixtures/account";
import { TIER_ACCESS } from "@/lib/compliance/tiers";
import { toMajor, fromMajor as fromMajorMoney } from "@/lib/money/money";
import { ccy } from "@/types/money";

export type ScriptId = "order" | "withdraw" | "tax" | "eligibility" | "kyc" | "list_asset" | "screen" | "risks" | "compare" | "opportunities" | "strategy" | "underperformance" | "out_of_coverage" | "insufficient" | "test_error" | "test_partial";

export interface ScriptResult {
  id: ScriptId;
  title: string;
  blocks: AIBlock[];
  contextUsed: ContextUsed;
  outcome: MessageOutcome;
  handoff?: StrategySpecDraft;
  error?: { code: string; message: string };
}

export { SCRIPTED_PROMPTS } from "@/lib/copy/prompts";

const OUT_OF_COVERAGE = /\b(options?|futures|commodit(y|ies)|forex|fx swaps?|art|wine|collectibles|derivatives?)\b/i;

export function matchIntent(text: string): ScriptId {
  const t = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (t.startsWith("test: error")) return "test_error";
  if (t.startsWith("test: partial")) return "test_partial";
  if (/(buy|sell|simulate buying)\b.*\b(if|when)\b.*\$?\d/.test(t)) return "strategy";
  if (/^(please\s+)?(simulate\s+)?(buy|sell)\s+[\d,.]+/.test(t)) return "order";
  if (/\b(withdraw|pay ?out)\b/.test(t)) return "withdraw";
  if (/\b(list|sell|offer)\s+my\s+(property|company|building|asset|business)/.test(t)) return "list_asset";
  if (/\btax(es)?\b/.test(t)) return "tax";
  if (/\b(can i (invest|buy)|am i (eligible|allowed)|eligib)/.test(t)) return "eligibility";
  if (/\b(verif|kyc|unlock|my limits?|verification level)/.test(t)) return "kyc";
  if (/dividend yield|yield\s*>|low volatility/.test(t) && /(find|screen|match)/.test(t)) return "screen";
  if (/underperform|why .*(down|lost|fell)|last month/.test(t)) return "underperformance";
  if (/(biggest|main|top|key) risks?|risks? in my portfolio/.test(t)) return "risks";
  if (/\bcompare\b/.test(t)) return "compare";
  if (/opportunit|\$\s?100,?000|moderate risk/.test(t)) return "opportunities";
  if (OUT_OF_COVERAGE.test(t)) return "out_of_coverage";
  return "insufficient";
}

let blockSeq = 0;
const id = () => `blk_${++blockSeq}`;
const pct = (v: number, d = 1) => formatPct(v, { digits: d });
const money = (a: Asset) => formatMoney(headlineOf(a).price.value);
const ctxAssets = (ctx: ContextRef[]): AssetId[] =>
  ctx.flatMap((c) => (c.kind === "asset" ? [c.assetId] : c.kind === "comparison" ? c.assetIds : []));
const used = (p: Partial<ContextUsed> & { contextRefs: ContextRef[] }): ContextUsed => ({ memoryItemIds: [], sourceIds: [], ...p });
const mem = (...ids: string[]) => ids as MemoryItemId[];

function screen(ctx: ContextRef[]): ScriptResult {
  const matches = assets
    .filter((a) => a.currency === "USD" && volatilityBucket(a) === "low")
    .map(summaryOf)
    .filter((s) => s.yield && s.yield.value > 0.04)
    .sort((a, b) => b.yield!.value - a.yield!.value);
  const top = matches.slice(0, 4);
  return {
    id: "screen",
    title: "Dividend yield above 4%, low volatility, USD",
    outcome: "complete",
    contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.market, SRC.filings, SRC.model] }),
    blocks: [
      { id: id(), type: "summary", text: `${matches.length} assets in the sample universe match all three criteria. The highest yield is ${top[0]!.name} at ${pct(top[0]!.yield!.value, 2)}.` },
      {
        id: id(),
        type: "fact",
        items: top.map((s) => ({ text: `${s.name} (${s.identifier.value}): yield ${pct(s.yield!.value, 2)}, price ${formatMoney(s.headline.value)}.`, sourceId: s.yield!.sourceId, asOf: s.yield!.asOf })),
      },
      ...top.slice(0, 3).map((s) => ({ id: id(), type: "asset_card" as const, assetId: s.id })),
      { id: id(), type: "analysis", text: "Low volatility means 30-day annualised volatility under 15% for equities and funds, and duration under 5 years for bonds. Yield is dividend yield for equities, distribution yield for funds and yield to maturity for bonds, so the figures are not strictly comparable across classes." },
      { id: id(), type: "inference", text: "This suggests the screen is dominated by utilities, telecoms and short-dated fixed income. A result set like this is concentrated in rate-sensitive assets.", confidence: "medium", reason: "Based on sector membership of the matches; rate sensitivity is not modelled directly." },
      {
        id: id(),
        type: "suggestion",
        items: [
          { label: "Compare top 3", action: "open_compare", assetIds: top.slice(0, 3).map((s) => s.id) },
          { label: `Add ${top[0]!.identifier.value} to watchlist`, action: "add_watchlist", assetIds: [top[0]!.id] },
        ],
      },
    ],
  };
}

function risks(ctx: ContextRef[]): ScriptResult {
  const vol = positions.filter((p) => ["eq_asts", "eq_kstl", "cr_lgl"].includes(p.assetId));
  const volW = vol.reduce((a, p) => a + p.weight, 0);
  const tech = positions.filter((p) => ["eq_asts", "eq_kstl"].includes(p.assetId)).reduce((a, p) => a + p.weight, 0);
  const nonUsd = positions.filter((p) => p.marketValue.currency !== "USD").reduce((a, p) => a + p.weight, 0);
  return {
    id: "risks",
    title: "Biggest risks in my portfolio",
    outcome: "complete",
    contextUsed: used({ contextRefs: ctx, portfolio: { portfolioId: PORTFOLIO_ID, fields: ["positions", "weights", "volatility", "currency"] }, memoryItemIds: mem("mem_04", "mem_05"), sourceIds: [SRC.ledger, SRC.market, SRC.model, SRC.fx] }),
    blocks: [
      { id: id(), type: "summary", text: "Three risks stand out: a small group of high-volatility holdings, two volatile technology stocks that move the total more than their weight suggests, and unhedged non-USD exposure." },
      {
        id: id(),
        type: "fact",
        items: [
          { text: `Asterion Semiconductors, Kestrel Software and Ledgerline are ${pct(volW)} of the portfolio, each with 30-day volatility above 35%.`, sourceId: SRC.market, asOf: MOCK_NOW_ISO },
          { text: `Information Technology single stocks are ${pct(tech)} of the portfolio.`, sourceId: SRC.model, asOf: MOCK_NOW_ISO },
          { text: `${pct(nonUsd)} of the portfolio is held in GBP, AED and SAR.`, sourceId: SRC.fx, asOf: MOCK_NOW_ISO },
        ],
      },
      { id: id(), type: "exposure", portfolioId: PORTFOLIO_ID, dimension: "sector" },
      { id: id(), type: "analysis", text: "Your stated limit is no single position above 10% and a 12% peak-to-trough drawdown. No single position breaches 10%, but the three volatile holdings together move the portfolio more than their weight suggests." },
      { id: id(), type: "inference", text: "This suggests the drawdown limit is more exposed than the position limit. In a broad technology sell-off, these three holdings would likely account for most of the loss.", confidence: "medium", reason: "Correlation between the three holdings is estimated from 90 days of sample data only." },
      { id: id(), type: "suggestion", items: [{ label: "Compare the three volatile holdings", action: "open_compare", assetIds: ["eq_asts", "eq_kstl", "cr_lgl"] as AssetId[] }, { label: "Open Asterion Semiconductors", action: "open_asset", assetIds: ["eq_asts" as AssetId] }] },
    ],
  };
}

const DEFAULT_TRIO = ["eq_nvli", "eq_mrtg", "eq_hldu"] as AssetId[];

function compare(ctx: ContextRef[]): ScriptResult {
  const fromCtx = ctxAssets(ctx).filter((i) => assetById.has(i));
  const ids = (fromCtx.length >= 2 ? fromCtx : DEFAULT_TRIO).slice(0, 4);
  const list = ids.map((i) => assetById.get(i)!);
  const s = list.map(summaryOf);
  const byYield = [...s].filter((x) => x.yield).sort((a, b) => b.yield!.value - a.yield!.value);
  const blocks: AIBlock[] = [];
  blocks.push({
    id: id(),
    type: "summary",
    text:
      fromCtx.length >= 2
        ? `Side-by-side comparison of ${list.map((a) => a.name).join(", ")}.`
        : `No companies were attached, so this uses the three you viewed most recently: ${list.map((a) => a.name).join(", ")}. Attach others with "Ask about this" or the context button.`,
  });
  blocks.push({
    id: id(),
    type: "fact",
    items: s.map((x) => ({
      text: `${x.name}: price ${formatMoney(x.headline.value)}${x.yield ? `, yield ${pct(x.yield.value, 2)}` : ""}${x.volatility ? `, ${x.volatility} volatility` : ""}.`,
      sourceId: x.headline.sourceId,
      asOf: x.headline.asOf,
    })),
  });
  blocks.push({ id: id(), type: "comparison", assetIds: ids });
  if (byYield.length >= 2) {
    blocks.push({ id: id(), type: "analysis", text: `${byYield[0]!.name} has the highest yield; ${byYield[byYield.length - 1]!.name} the lowest. Margins and P/E are reported on a trailing basis and in each company's own currency.` });
  }
  blocks.push({ id: id(), type: "inference", text: "This suggests the companies sit at different points on the income versus growth spectrum rather than being close substitutes.", confidence: "low", reason: "Based on four headline metrics; business mix and balance sheets are not compared." });
  blocks.push({ id: id(), type: "suggestion", items: [{ label: "Open full comparison", action: "open_compare", assetIds: ids }] });
  return { id: "compare", title: `Compare ${list.map((a) => a.identifier.value).join(", ")}`, outcome: fromCtx.length >= 2 ? "complete" : "partial", contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.market, SRC.filings] }), blocks };
}

function opportunities(ctx: ContextRef[]): ScriptResult {
  const picks = ["etf_sgab", "bd_gcc30", "etf_sdvl", "re_amf"].map((i) => summaryOf(assetById.get(i as AssetId)!));
  const fixedIncomeWeight = positions.filter((p) => p.assetClass === "bond").reduce((a, p) => a + p.weight, 0);
  return {
    id: "opportunities",
    title: "Opportunities for USD 100,000 at moderate risk",
    outcome: "complete",
    contextUsed: used({ contextRefs: ctx, portfolio: { portfolioId: PORTFOLIO_ID, fields: ["asset class weights"] }, memoryItemIds: mem("mem_01", "mem_04", "mem_05", "mem_14", "mem_16"), sourceIds: [SRC.market, SRC.filings, SRC.valuations, SRC.model] }),
    blocks: [
      { id: id(), type: "summary", text: "Based on your stated preferences (moderate risk, 12% maximum drawdown, 5–7 year horizon), four assets in the sample universe fit the profile and would also reduce existing concentrations. This is information, not a recommendation." },
      {
        id: id(),
        type: "fact",
        items: [
          { text: `Bonds are ${pct(fixedIncomeWeight)} of the current portfolio.`, sourceId: SRC.ledger, asOf: MOCK_NOW_ISO },
          ...picks.map((p) => ({ text: `${p.name}: ${p.yield ? `yield ${pct(p.yield.value, 2)}` : "no yield data"}${p.volatility ? `, ${p.volatility} volatility` : ""}.`, sourceId: p.headline.sourceId, asOf: p.headline.asOf })),
        ],
      },
      ...picks.slice(0, 2).map((p) => ({ id: id(), type: "asset_card" as const, assetId: p.id })),
      { id: id(), type: "analysis", text: "A notional USD 100,000 is about 7% of the current portfolio value. The candidates are a global bond fund, a sukuk (consistent with your stated preference for the MENA allocation), a dividend equity fund and a US residential real-estate fund. The real-estate fund is valued quarterly and is illiquid." },
      { id: id(), type: "inference", text: "This suggests a mix weighted to fixed income would lower overall volatility, while the dividend fund keeps some equity participation. The real-estate fund changes the liquidity profile more than the risk profile.", confidence: "medium", reason: "Uses your stated risk tolerance and sample volatility; tax and fees are not considered." },
      { id: id(), type: "suggestion", items: [{ label: "Compare the four candidates", action: "open_compare", assetIds: picks.map((p) => p.id) }, { label: "Draft a simulated strategy", action: "draft_strategy", assetIds: [picks[0]!.id] }] },
    ],
  };
}

function strategy(text: string, ctx: ContextRef[]): ScriptResult {
  const draft = parseIntentText(text, ctx);
  const asset = draft.spec.assetId ? assetById.get(draft.spec.assetId) : undefined;
  return {
    id: "strategy",
    title: asset ? `Strategy draft: ${asset.identifier.value}` : "Strategy draft",
    outcome: "complete",
    handoff: draft,
    contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.model] }),
    blocks: [
      { id: id(), type: "summary", text: "I turned your instruction into a draft strategy spec. Nothing has been executed. Trade-like instructions only run as simulations, and only after you validate and authorize them in the Strategy builder." },
      ...(asset ? [{ id: id(), type: "fact" as const, items: [{ text: `${asset.name} last price: ${money(asset)}.`, sourceId: headlineOf(asset).price.sourceId, asOf: headlineOf(asset).price.asOf }] }] : []),
      { id: id(), type: "strategy_draft", draft },
      { id: id(), type: "analysis", text: `${draft.ambiguities.length} item(s) need your input before the spec can pass validation.` },
    ],
  };
}

function underperformance(ctx: ContextRef[]): ScriptResult {
  const c = contributions();
  const detractors = c.slice(0, 3);
  const gap = PORTFOLIO_LAST_MONTH - BENCHMARK_LAST_MONTH;
  const share = detractors.reduce((a, d) => a + d.contribution, 0) / PORTFOLIO_LAST_MONTH;
  return {
    id: "underperformance",
    title: "Why the portfolio underperformed last month",
    outcome: "complete",
    contextUsed: used({ contextRefs: ctx, portfolio: { portfolioId: PORTFOLIO_ID, fields: ["positions", "weights", "monthly returns"] }, memoryItemIds: mem("mem_06"), sourceIds: [SRC.ledger, SRC.market, SRC.model] }),
    blocks: [
      { id: id(), type: "summary", text: `The portfolio returned ${formatPct(PORTFOLIO_LAST_MONTH, { digits: 2, signDisplay: "exceptZero" })} last month against ${formatPct(BENCHMARK_LAST_MONTH, { digits: 2, signDisplay: "exceptZero" })} for the ${BENCHMARK_NAME}. Three holdings explain most of the gap.` },
      {
        id: id(),
        type: "fact",
        items: [
          ...detractors.map((d) => ({ text: `${d.name}: ${formatPct(d.ret, { digits: 1, signDisplay: "exceptZero" })} on a ${pct(d.weight)} weight, contributing ${formatPct(d.contribution, { digits: 2, signDisplay: "exceptZero" })}.`, sourceId: SRC.market, asOf: daysAgo(0) })),
          { text: `Difference versus benchmark: ${formatPct(gap, { digits: 2, signDisplay: "exceptZero" })}.`, sourceId: SRC.model, asOf: MOCK_NOW_ISO },
        ],
      },
      { id: id(), type: "chart", title: `Portfolio vs ${BENCHMARK_NAME}`, units: "Index, start of period = 100", series: { kind: "portfolio_vs_benchmark", portfolioId: PORTFOLIO_ID } },
      { id: id(), type: "analysis", text: `The three largest detractors account for ${pct(share, 0)} of the month's loss. Income holdings (Halden Utilities, Meridian Telecom) and fixed income contributed positively but were too small to offset them.` },
      { id: id(), type: "inference", text: "This suggests the underperformance came from position-specific moves in high-volatility holdings rather than from the overall asset allocation.", confidence: "high", reason: "Attribution is arithmetic on reported weights and returns; it does not depend on a model." },
      { id: id(), type: "suggestion", items: [{ label: "Compare the three detractors", action: "open_compare", assetIds: detractors.map((d) => d.assetId) }] },
    ],
  };
}

/** Finds the asset a message refers to: attached context first, then ticker, then name. */
export function resolveAsset(text: string, ctx: ContextRef[]): Asset | undefined {
  const fromCtx = ctxAssets(ctx).map((i) => assetById.get(i)).find(Boolean);
  if (fromCtx) return fromCtx;
  const upper = text.toUpperCase();
  const byTicker = assets.find((a) => new RegExp(`\\b${a.identifier.value.replace(/[-]/g, "\\-")}\\b`).test(upper));
  if (byTicker) return byTicker;
  const lower = text.toLowerCase();
  return assets.find((a) => lower.includes(a.name.toLowerCase()) || lower.includes(a.name.toLowerCase().split(" ")[0]!) && a.name.split(" ")[0]!.length >= 5);
}

const askWhich = (what: string, ctx: ContextRef[], id: ScriptId): ScriptResult => ({
  id, title: what, outcome: "partial", contextUsed: used({ contextRefs: ctx }),
  blocks: [{ id: `blk_q_${Date.now()}`, type: "summary", text: `Which asset do you mean? Name it (for example "NVLI" or "Marina Logistics Park"), or open the asset and use "Ask about this".` }],
});

function order(text: string, ctx: ContextRef[]): ScriptResult {
  const a = resolveAsset(text, ctx);
  if (!a) return askWhich("Order", ctx, "order");
  const t = text.toLowerCase();
  const side = /\bsell\b/.test(t) ? "sell" : "buy";
  const qty = /([\d,.]+)/.exec(t)?.[1]?.replace(/,/g, "") ?? "1";
  const isPriv = a.class === "private_company" || a.class === "real_estate";
  const req = { assetId: a.id, side: side as "buy" | "sell", type: "market" as const, quantity: { value: isPriv ? String(Math.max(Number(qty), 1)) : qty } };
  const q = quoteFor(req);
  const blocked = q.checks.filter((c) => c.severity === "block");
  return {
    id: "order", title: `${side === "buy" ? "Buy" : "Sell"} ${qty} ${a.identifier.value}`, outcome: "complete",
    contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.market, SRC.ledger], memoryItemIds: mem("mem_05") }),
    blocks: [
      { id: id(), type: "summary", text: blocked.length ? `I prepared the order, but it cannot go through yet: ${blocked.map((b) => b.label.toLowerCase()).join("; ")}. Nothing has been executed.` : `I prepared a simulated ${side} of ${qty} ${a.identifier.value}. Review the costs and checks, then confirm. Nothing executes until you do.` },
      { id: id(), type: "fact", items: [{ text: `${a.name} last price: ${money(a)}.`, sourceId: headlineOf(a).price.sourceId, asOf: headlineOf(a).price.asOf }] },
      { id: id(), type: "order_draft", request: req, quote: q },
    ],
  };
}

function withdraw(text: string, ctx: ContextRef[]): ScriptResult {
  const amt = Number(/\$?\s?([\d,.]+)/.exec(text)?.[1]?.replace(/,/g, "") ?? "0") || 1000;
  const elig = check({ action: "withdraw", amountUsd: amt });
  return {
    id: "withdraw", title: `Withdraw USD ${amt.toLocaleString("en-US")}`, outcome: "complete",
    contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.ledger] }),
    blocks: [
      { id: id(), type: "summary", text: elig.allowed ? `I prepared a payout of USD ${amt.toLocaleString("en-US")}. The breakdown shows the fee, VAT on the fee and currency conversion. Confirm to send it (simulated).` : `A payout is not possible yet: ${elig.checks.filter((c) => c.severity === "block").map((c) => c.label.toLowerCase()).join("; ")}.` },
      { id: id(), type: "payout_draft", amount: fromMajorMoney(amt, ccy("USD")) },
    ],
  };
}

function tax(text: string, ctx: ContextRef[]): ScriptResult {
  const a = resolveAsset(text, ctx);
  if (!a) return askWhich("Tax", ctx, "tax");
  const held = positions.find((p) => p.assetId === a.id);
  const gain = held ? Math.max(0, Math.round(toMajor(held.unrealizedPnlBase))) : 10_000;
  const dividend = /dividend|income|distribution/.test(text.toLowerCase());
  return {
    id: "tax", title: `Tax on ${a.identifier.value}`, outcome: "complete",
    contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.ledger, SRC.model], ...(held ? { portfolio: { portfolioId: PORTFOLIO_ID, fields: ["cost basis", "market value"] } } : {}) }),
    blocks: [
      { id: id(), type: "summary", text: `${held ? `Your unrealised gain on ${a.name} is about USD ${gain.toLocaleString("en-US")}.` : `You do not hold ${a.name}; the estimate uses an illustrative USD 10,000.`} Below is the estimate for your tax residency, including withholding, credits and reliefs. It is indicative, not tax advice.` },
      { id: id(), type: "tax_estimate", assetId: a.id, amount: gain, kind: dividend ? "dividend" : "capital_gain" },
    ],
  };
}

function eligibility(text: string, ctx: ContextRef[]): ScriptResult {
  const a = resolveAsset(text, ctx);
  if (!a) return askWhich("Eligibility", ctx, "eligibility");
  const isPriv = a.class === "private_company" || a.class === "real_estate";
  const r = check({ action: isPriv ? "subscribe" : "buy", assetId: a.id, amountUsd: 25_000 });
  return {
    id: "eligibility", title: `Can I invest in ${a.name}?`, outcome: "complete",
    contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.user] }),
    blocks: [
      { id: id(), type: "summary", text: r.allowed ? `Yes. With your current verification and residency you can ${isPriv ? "request a subscription to" : "buy"} ${a.name} (simulated).` : `Not yet. ${r.checks.filter((c) => c.severity === "block").length} check(s) block ${isPriv ? "a subscription" : "an order"}; each one says how to resolve it.` },
      { id: id(), type: "eligibility", assetId: a.id, result: r },
    ],
  };
}

function kycStatus(ctx: ContextRef[]): ScriptResult {
  const next = kyc.level === "basic" ? "advanced" : kyc.level === "advanced" ? "enhanced" : null;
  return {
    id: "kyc", title: "My verification level", outcome: "complete",
    contextUsed: used({ contextRefs: ctx, sourceIds: [SRC.user] }),
    blocks: [
      { id: id(), type: "summary", text: `You are verified at ${TIER_ACCESS[kyc.level].label}: ${TIER_ACCESS[kyc.level].summary}${next ? ` ${TIER_ACCESS[next].label} unlocks: ${TIER_ACCESS[next].summary.toLowerCase()}` : ""}` },
      { id: id(), type: "kyc_status" },
    ],
  };
}

function listAsset(ctx: ContextRef[]): ScriptResult {
  return {
    id: "list_asset", title: "List an asset", outcome: "complete",
    contextUsed: used({ contextRefs: ctx }),
    blocks: [
      { id: id(), type: "summary", text: "You can offer real estate or shares in a private company to verified investors as a private placement. Compliance reviews every listing before it goes live." },
      { id: id(), type: "analysis", text: `You need Enhanced verification (you are at ${TIER_ACCESS[kyc.level].label}). Prepare the title or incorporation documents, an independent valuation under 6 months old, and hold the asset in a company or SPV.` },
      { id: id(), type: "suggestion", items: [{ label: "Start a listing", action: "navigate", href: "/listings/new" }, { label: "Open verification", action: "navigate", href: "/settings/verification" }] },
    ],
  };
}

export function runScript(text: string, ctx: ContextRef[]): ScriptResult {
  const intent = matchIntent(text);
  switch (intent) {
    case "order":
      return order(text, ctx);
    case "withdraw":
      return withdraw(text, ctx);
    case "tax":
      return tax(text, ctx);
    case "eligibility":
      return eligibility(text, ctx);
    case "kyc":
      return kycStatus(ctx);
    case "list_asset":
      return listAsset(ctx);
    case "screen":
      return screen(ctx);
    case "risks":
      return risks(ctx);
    case "compare":
      return compare(ctx);
    case "opportunities":
      return opportunities(ctx);
    case "strategy":
      return strategy(text, ctx);
    case "underperformance":
      return underperformance(ctx);
    case "test_partial": {
      const r = risks(ctx);
      return { ...r, id: "test_partial", outcome: "partial", blocks: [{ id: id(), type: "notice", tone: "partial", text: "Partial data: the FX feed did not respond, so currency exposure is missing from this answer." }, ...r.blocks.filter((b) => b.type !== "fact")] };
    }
    case "test_error":
      return { id: "test_error", title: "Error", outcome: "error", blocks: [], contextUsed: used({ contextRefs: ctx }), error: { code: "upstream_timeout", message: "The analysis service did not respond in time. Nothing was changed." } };
    case "out_of_coverage":
      return {
        id: "out_of_coverage",
        title: "Out of coverage",
        outcome: "out_of_coverage",
        contextUsed: used({ contextRefs: ctx }),
        blocks: [{ id: id(), type: "notice", tone: "out_of_coverage", text: "This asset class is not covered yet. AssetsAI covers listed equities, ETFs, bonds, selected crypto assets, private companies and real estate." }],
      };
    case "insufficient":
      return {
        id: "insufficient",
        title: text.slice(0, 60),
        outcome: "insufficient_evidence",
        contextUsed: used({ contextRefs: ctx }),
        blocks: [{ id: id(), type: "summary", text: "Insufficient evidence. The available sample data does not support a reliable answer to this question, so nothing has been inferred." }],
      };
  }
}
