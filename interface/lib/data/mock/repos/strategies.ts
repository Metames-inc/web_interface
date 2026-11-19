import { fromMajor, toMajor } from "@/lib/money/money";
import { assertTransition, isEditable } from "@/lib/strategy/machine";
import { validateSpec } from "@/lib/strategy/validate";
import type { StrategyRepository } from "@/lib/data/repositories";
import type {
  AmbiguityFlag,
  Actor,
  AssetId,
  ContextRef,
  Strategy,
  StrategyId,
  StrategySpec,
  StrategySpecDraft,
  StrategyStatus,
} from "@/types";
import { assetById } from "../fixtures/assets";
import { headlineOf } from "../fixtures/portfolio";
import { strategies, strategyEvents } from "../fixtures/strategies";
import { appendAudit, delay, nowIso } from "../util";

/**
 * Deterministic intent parser (mock for the AI step). Never fills gaps silently:
 * anything it cannot determine becomes an ambiguity flag the user must resolve.
 */
export function parseIntentText(text: string, context: ContextRef[] = []): StrategySpecDraft {
  const t = text.toLowerCase();
  const ambiguities: AmbiguityFlag[] = [];
  const ctxAsset = context.find((c): c is Extract<ContextRef, { kind: "asset" }> => c.kind === "asset");
  const asset = ctxAsset ? assetById.get(ctxAsset.assetId) : undefined;
  const assetId: AssetId | null = asset?.id ?? null;
  const currency = asset?.currency ?? ("USD" as StrategySpec["conditions"][number]["threshold"]["currency"]);

  if (!assetId) {
    ambiguities.push({ field: "assetId", phrase: "shares", message: "'shares' — which asset? Choose the exact instrument." });
  }

  const qty = /(?:buy|simulate buying)\s+([\d,]+)\s+(?:shares|units)/.exec(t)?.[1]?.replace(/,/g, "");
  const entry = /(?:reaches|hits|falls to|drops to|at or below)\s+\$?([\d,.]+)/.exec(t)?.[1]?.replace(/,/g, "");
  const exit = /sell\s+(?:at|if it reaches|when it reaches)\s+\$?([\d,.]+)/.exec(t)?.[1]?.replace(/,/g, "");

  const conditions: StrategySpec["conditions"] = [];
  if (entry && assetId) {
    const ref = asset ? toMajor(headlineOf(asset).price.value) : undefined;
    const comparator = ref !== undefined && Number(entry) < ref ? "lte" : "gte";
    conditions.push({ id: "c1", kind: "price", assetId, comparator, threshold: fromMajor(Number(entry), currency), action: "simulate_buy" });
    if (/reaches|hits/.test(t)) {
      ambiguities.push({ field: "conditions", phrase: `reaches $${entry}`, message: `'reaches $${entry}' — from above or from below? Confirm the direction of the trigger.` });
    }
  } else if (entry) {
    ambiguities.push({ field: "conditions", phrase: `$${entry}`, message: "Price condition cannot be attached until the asset is chosen." });
  }
  if (exit && assetId) {
    conditions.push({ id: "c2", kind: "price", assetId, comparator: "gte", threshold: fromMajor(Number(exit), currency), action: "simulate_sell" });
  }
  if (/cheapest qualifying/.test(t)) {
    ambiguities.push({ field: "assetId", phrase: "cheapest qualifying asset", message: "'cheapest qualifying asset' — define the qualifying criteria." });
  }
  ambiguities.push({ field: "maxLoss", phrase: "(not stated)", message: "No maximum loss was stated. Set one before authorizing." });
  ambiguities.push({ field: "expiresAt", phrase: "(not stated)", message: "No expiry was stated. Open-ended strategies are not allowed." });

  return {
    sourceText: text,
    ambiguities,
    spec: {
      title: asset ? `${asset.identifier.value} entry and exit` : "Untitled strategy",
      assetId,
      conditions,
      size: qty ? { kind: "quantity", quantity: { value: qty } } : null,
      limits: { maxOrders: conditions.length || 1 },
      maxLoss: null,
      expiresAt: null,
      notifications: { onTrigger: true, onExpiry: true, channel: "in_app" },
    },
  };
}

export function createStrategyRepository(): StrategyRepository {
  let n = 0;
  const find = (id: StrategyId): Strategy => {
    const s = strategies.find((x) => x.id === id);
    if (!s) throw new Error(`Unknown strategy ${id}`);
    return s;
  };
  const move = (s: Strategy, to: StrategyStatus, actor: Actor, note: string) => {
    assertTransition(s.status, to);
    const from = s.status;
    s.status = to;
    s.updatedAt = nowIso();
    strategyEvents.push({ id: `se_${Date.now()}_${++n}`, strategyId: s.id, from, to, actor, at: s.updatedAt, note });
    appendAudit({ actor, action: `strategy.${to}`, summary: `${s.spec.title}: ${from} → ${to}`, parameters: { strategy: s.id }, status: "success", entity: { kind: "strategy", id: s.id } });
  };

  return {
    list: () =>
      delay(strategies.map((s) => ({ id: s.id, title: s.spec.title, status: s.status, assetId: s.spec.assetId, updatedAt: s.updatedAt, isSimulation: true as const }))),
    get: (id) => delay(strategies.find((s) => s.id === id) ?? null),
    parseIntent: (text, ctx) => delay(parseIntentText(text, ctx)),
    async saveDraft(draft) {
      const at = nowIso();
      const s: Strategy = { id: `st_new_${++n}` as StrategyId, status: "draft", spec: draft.spec, sourceText: draft.sourceText, createdAt: at, updatedAt: at, ambiguities: draft.ambiguities, isSimulation: true };
      strategies.unshift(s);
      strategyEvents.push({ id: `se_new_${n}`, strategyId: s.id, from: null, to: "draft", actor: "ai", at, note: "Spec drafted from your instruction." });
      appendAudit({ actor: "ai", action: "strategy.draft", summary: `Drafted strategy '${s.spec.title}'`, parameters: { strategy: s.id }, status: "success", entity: { kind: "strategy", id: s.id } });
      return delay(s);
    },
    async updateSpec(id, patch) {
      const s = find(id);
      if (!isEditable(s.status)) throw new Error(`Strategy in status ${s.status} cannot be edited`);
      s.spec = { ...s.spec, ...patch };
      // An ambiguity is resolved once the user sets the field it refers to.
      if (s.ambiguities) s.ambiguities = s.ambiguities.filter((a) => !(a.field in patch) || (patch as Record<string, unknown>)[a.field as string] == null);
      if (s.status === "validated") move(s, "draft", "user", "Spec edited; validation must run again.");
      delete s.validation;
      delete s.authorization;
      s.updatedAt = nowIso();
      return delay(s);
    },
    async validate(id) {
      const s = find(id);
      const asset = s.spec.assetId ? assetById.get(s.spec.assetId) : undefined;
      const result = validateSpec(s.spec, nowIso(), asset ? { referencePrice: toMajor(headlineOf(asset).price.value) } : {});
      s.validation = result;
      if (result.ok && s.status === "draft") move(s, "validated", "system", `${result.checks.length} checks passed.`);
      else appendAudit({ actor: "system", action: "strategy.validate", summary: `Validation ${result.ok ? "passed" : "blocked"} for '${s.spec.title}'`, parameters: { strategy: s.id }, status: result.ok ? "success" : "failed", entity: { kind: "strategy", id: s.id } });
      return delay(result);
    },
    async authorize(id, proof) {
      const s = find(id);
      if (proof.typed.trim() !== s.spec.title.trim()) throw new Error("Confirmation text does not match the strategy name.");
      s.authorization = proof;
      move(s, "authorized", "user", "Authorized by typed confirmation.");
      move(s, "active", "system", "Simulated monitoring started.");
      s.lastCheckedAt = nowIso();
      return delay(s);
    },
    async pause(id) {
      const s = find(id);
      move(s, "paused", "user", "Paused by user.");
      return delay(s);
    },
    async resume(id) {
      const s = find(id);
      move(s, "active", "user", "Resumed by user.");
      return delay(s);
    },
    async cancel(id, reason) {
      const s = find(id);
      move(s, "cancelled", "user", reason ? `Cancelled: ${reason}` : "Cancelled by user.");
      return delay(s);
    },
    async runSimulatedCheck(id) {
      const s = find(id);
      if (s.status !== "active") throw new Error(`Only active strategies are checked (status: ${s.status})`);
      s.lastCheckedAt = nowIso();
      const done = new Set((s.fills ?? []).map((f) => f.conditionId));
      const next = s.spec.conditions.find((c) => !done.has(c.id));
      if (!next) {
        move(s, "triggered", "system", "All conditions already met.");
        move(s, "completed", "system", "Nothing left to monitor.");
        return delay(s);
      }
      // Deterministic simulation: the next price check reaches the next condition's threshold.
      const qty = s.spec.size?.kind === "quantity" ? s.spec.size.quantity : { value: "0" };
      s.fills = [...(s.fills ?? []), { conditionId: next.id, at: nowIso(), price: next.threshold, quantity: qty, action: next.action }];
      const verb = next.action === "simulate_buy" ? "Simulated buy" : "Simulated sell";
      move(s, "triggered", "system", `${verb} of ${qty.value} recorded at the threshold price. No real order was placed.`);
      appendAudit({ actor: "system", action: "simulation.fill", summary: `${verb} of ${qty.value} for '${s.spec.title}'`, parameters: { strategy: s.id, condition: next.id }, status: "success", entity: { kind: "strategy", id: s.id } });
      const maxOrders = s.spec.limits.maxOrders ?? s.spec.conditions.length;
      if (s.fills.length >= Math.min(maxOrders, s.spec.conditions.length)) move(s, "completed", "system", "All conditions met; strategy complete.");
      else move(s, "active", "system", "Monitoring continues for the remaining condition.");
      return delay(s);
    },
    getEvents: (id) => delay(strategyEvents.filter((e) => e.strategyId === id).sort((a, b) => (a.at < b.at ? -1 : 1))),
  };
}
