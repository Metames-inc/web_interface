import type { AuditEvent, AuditEventId, AuditStatus } from "@/types/audit";
import type { Actor } from "@/types/strategy";
import type { SourceId } from "@/types/source";
import { isoDateTime } from "@/types/money";
import { MOCK_NOW } from "../clock";
import { SRC } from "./sources";

type T = [Actor, string, string, Record<string, string>, AuditStatus, (SourceId | undefined)?, AuditEvent["entity"]?];

/** ~50 append-only events, newest first after sorting. Deterministic. */
const templates: T[] = [
  ["user", "session.start", "Signed in", {}, "success"],
  ["ai", "assistant.answer", "Answered: biggest risks in portfolio", { thread: "th_risks" }, "success", SRC.model],
  ["system", "data.refresh", "Market data refreshed", { feed: "market" }, "success", SRC.market],
  ["user", "watchlist.add", "Added Halden Utilities to watchlist", { asset: "HLDU" }, "success", undefined, { kind: "asset", id: "eq_hldu" }],
  ["ai", "strategy.draft", "Drafted strategy 'NVLI range entry'", { strategy: "st_nvli_band" }, "success", SRC.model, { kind: "strategy", id: "st_nvli_band" }],
  ["system", "strategy.validate", "Validated 'NVLI range entry' (7 of 7 checks passed)", { strategy: "st_nvli_band" }, "success", undefined, { kind: "strategy", id: "st_nvli_band" }],
  ["user", "strategy.authorize", "Authorized simulation 'NVLI range entry'", { strategy: "st_nvli_band", method: "typed" }, "success", undefined, { kind: "strategy", id: "st_nvli_band" }],
  ["system", "strategy.activate", "Simulated monitoring started for 'NVLI range entry'", { strategy: "st_nvli_band" }, "success", undefined, { kind: "strategy", id: "st_nvli_band" }],
  ["system", "strategy.check", "Checked 'NVLI range entry': conditions not met", { strategy: "st_nvli_band", price: "USD 148.32" }, "success", SRC.market, { kind: "strategy", id: "st_nvli_band" }],
  ["user", "memory.edit", "Edited memory item: risk tolerance", { item: "mem_04" }, "success", undefined, { kind: "memory", id: "mem_04" }],
  ["user", "memory.disable", "Disabled memory item: Monday review pattern", { item: "mem_17" }, "success", undefined, { kind: "memory", id: "mem_17" }],
  ["ai", "assistant.answer", "Answered: compare three companies", { thread: "th_compare" }, "success", SRC.model],
  ["ai", "assistant.answer", "Insufficient evidence for request", { thread: "th_misc" }, "success", SRC.model],
  ["system", "data.refresh", "Fundamentals refreshed", { feed: "fundamentals" }, "success", SRC.filings],
  ["system", "data.refresh", "News feed refresh failed; retrying", { feed: "news" }, "failed", SRC.news],
  ["system", "data.refresh", "News feed refreshed", { feed: "news" }, "success", SRC.news],
  ["user", "settings.update", "Changed density to compact", { density: "compact" }, "success", undefined, { kind: "settings", id: "density" }],
  ["user", "compare.open", "Opened comparison of 3 assets", { assets: "NVLI, MRTG, HLDU" }, "success"],
  ["ai", "strategy.draft", "Drafted strategy 'EM rotation (draft)' with 3 open questions", { strategy: "st_semk_draft" }, "success", SRC.model, { kind: "strategy", id: "st_semk_draft" }],
  ["system", "strategy.validate", "Validation blocked: asset not specified", { strategy: "st_semk_draft" }, "failed", undefined, { kind: "strategy", id: "st_semk_draft" }],
  ["system", "strategy.trigger", "'HLDU income top-up' triggered at USD 62.88", { strategy: "st_hldu_income" }, "success", SRC.market, { kind: "strategy", id: "st_hldu_income" }],
  ["system", "simulation.fill", "Simulated buy of 300 HLDU at USD 62.88", { strategy: "st_hldu_income", qty: "300" }, "success", SRC.market, { kind: "strategy", id: "st_hldu_income" }],
  ["system", "strategy.complete", "'HLDU income top-up' completed (order limit reached)", { strategy: "st_hldu_income" }, "success", undefined, { kind: "strategy", id: "st_hldu_income" }],
  ["user", "export.request", "Requested audit export (CSV)", { rows: "50" }, "pending"],
  ["user", "portfolio.view", "Viewed portfolio exposures", { dimension: "currency" }, "success", undefined, { kind: "portfolio", id: "pf_sample" }],
];

const MINUTES_STEP = 7 * 60 + 13; // spread ~50 events over ~15 days

export const auditEvents: AuditEvent[] = Array.from({ length: 50 }, (_, i) => {
  const [actor, action, summary, parameters, status, sourceId, entity] = templates[i % templates.length]!;
  return {
    id: `au_${String(50 - i).padStart(3, "0")}` as AuditEventId,
    at: isoDateTime(new Date(MOCK_NOW.getTime() - (i * MINUTES_STEP + 3) * 60_000).toISOString()),
    actor,
    action,
    summary,
    parameters,
    status,
    ...(sourceId ? { sourceId } : {}),
    ...(entity ? { entity } : {}),
  };
});
