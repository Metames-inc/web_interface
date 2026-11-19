import type {
  AuditRepository,
  MemoryRepository,
  MonitoringRepository,
  SourceRepository,
  UserRepository,
  WatchlistRepository,
} from "@/lib/data/repositories";
import type { AssetId, AuditEvent, MemoryItemId, OnboardingState, Preferences, User, UserId } from "@/types";
import { ccy } from "@/types/money";
import { auditEvents } from "../fixtures/audit";
import { memoryConsent, memoryItems } from "../fixtures/memory";
import { alerts, freshness, watchItems } from "../fixtures/monitoring";
import { sources } from "../fixtures/sources";
import { kyc } from "../fixtures/account";
import { appendAudit, delay, nowIso } from "../util";

export function createWatchlistRepository(): WatchlistRepository {
  const ids = new Set<AssetId>(["eq_hldu", "etf_sdvl", "pc_tess"] as AssetId[]);
  return {
    list: () => delay([...ids]),
    async add(id) {
      ids.add(id);
      appendAudit({ actor: "user", action: "watchlist.add", summary: `Added ${id} to watchlist`, parameters: { asset: id }, status: "success", entity: { kind: "asset", id } });
      return delay(undefined);
    },
    async remove(id) {
      ids.delete(id);
      appendAudit({ actor: "user", action: "watchlist.remove", summary: `Removed ${id} from watchlist`, parameters: { asset: id }, status: "success", entity: { kind: "asset", id } });
      return delay(undefined);
    },
  };
}

export function createMonitoringRepository(): MonitoringRepository {
  return {
    listWatchItems: () => delay(watchItems),
    listAlerts: () => delay({ items: alerts, total: alerts.length }),
    async acknowledgeAlert(id) {
      const a = alerts.find((x) => x.id === id);
      if (a) a.acknowledged = true;
      return delay(undefined);
    },
    getFreshness: () => delay(freshness),
  };
}

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function createAuditRepository(): AuditRepository {
  const filtered = (f: Parameters<AuditRepository["list"]>[0] = {}) =>
    auditEvents
      .filter((e) => !f.actor?.length || f.actor.includes(e.actor))
      .filter((e) => !f.status?.length || f.status.includes(e.status))
      .filter((e) => !f.actionPrefix || e.action.startsWith(f.actionPrefix))
      .filter((e) => !f.from || e.at >= f.from)
      .filter((e) => !f.to || e.at <= f.to)
      .filter((e) => !f.text || e.summary.toLowerCase().includes(f.text.toLowerCase()))
      .sort((a, b) => (a.at < b.at ? 1 : -1));
  return {
    async list(filter, page) {
      const all = filtered(filter);
      const limit = page?.limit ?? all.length;
      const start = page?.cursor ? Number(page.cursor) : 0;
      const items = all.slice(start, start + limit);
      return delay({ items, total: all.length, ...(start + limit < all.length ? { nextCursor: String(start + limit) } : {}) });
    },
    get: (id) => delay(auditEvents.find((e) => e.id === id) ?? null),
    async exportCsv(filter) {
      const head = ["timestamp", "actor", "action", "summary", "parameters", "status", "source"];
      const lines = filtered(filter).map((e: AuditEvent) =>
        [e.at, e.actor, e.action, e.summary, JSON.stringify(e.parameters), e.status, e.sourceId ?? ""].map(csvCell).join(","),
      );
      return new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    },
  };
}

export function createMemoryRepository(): MemoryRepository {
  const items = memoryItems;
  const consent = { ...memoryConsent };
  const find = (id: MemoryItemId) => {
    const i = items.find((m) => m.id === id);
    if (!i) throw new Error(`Unknown memory item ${id}`);
    return i;
  };
  let n = items.length;
  return {
    list: (f = {}) =>
      delay(
        items
          .filter((m) => !f.category || m.category === f.category)
          .filter((m) => !f.origin || m.origin === f.origin)
          .filter((m) => f.enabled === undefined || m.enabled === f.enabled),
      ),
    async create(input) {
      const at = nowIso();
      const item = { ...input, id: `mem_${++n}` as MemoryItemId, origin: "stated" as const, createdAt: at, updatedAt: at, useCount: 0, enabled: true };
      items.unshift(item);
      appendAudit({ actor: "user", action: "memory.create", summary: "Added memory item", parameters: { item: item.id }, status: "success", entity: { kind: "memory", id: item.id } });
      return delay(item);
    },
    async update(id, patch) {
      const i = find(id);
      i.content = patch.content;
      i.updatedAt = nowIso();
      appendAudit({ actor: "user", action: "memory.edit", summary: "Edited memory item", parameters: { item: id }, status: "success", entity: { kind: "memory", id } });
      return delay(i);
    },
    async setEnabled(id, enabled) {
      const i = find(id);
      i.enabled = enabled;
      appendAudit({ actor: "user", action: enabled ? "memory.enable" : "memory.disable", summary: `${enabled ? "Enabled" : "Disabled"} memory item`, parameters: { item: id }, status: "success", entity: { kind: "memory", id } });
      return delay(i);
    },
    async delete(id) {
      const idx = items.findIndex((m) => m.id === id);
      if (idx >= 0) items.splice(idx, 1);
      appendAudit({ actor: "user", action: "memory.delete", summary: "Deleted memory item", parameters: { item: id }, status: "success", entity: { kind: "memory", id } });
      return delay(undefined);
    },
    getConsent: () => delay(consent),
    async setConsent(patch) {
      Object.assign(consent, patch);
      appendAudit({ actor: "user", action: "memory.consent", summary: "Changed memory consent", parameters: Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])), status: "success", entity: { kind: "settings", id: "memory_consent" } });
      return delay(consent);
    },
    async export() {
      return new Blob([JSON.stringify({ exportedAt: nowIso(), consent, items }, null, 2)], { type: "application/json" });
    },
  };
}

export function createUserRepository(): UserRepository {
  const user: User = { id: "usr_demo" as UserId, displayName: "Demo user", initials: "DU", residency: kyc.tax.residency };
  const prefs: Preferences = {
    theme: "dark",
    density: "comfortable",
    baseCurrency: ccy("USD"),
    locale: "en-US",
    notifications: { strategyTriggers: true, staleData: true, weeklySummary: false },
  };
  const onboarding: OnboardingState = { completed: false, skippedSteps: [], goals: [], horizon: null, riskTolerance: null, residency: null, useSamplePortfolio: true };
  return {
    getCurrentUser: () => delay({ ...user, residency: kyc.tax.residency }),
    getPreferences: () => delay(prefs),
    async updatePreferences(patch) {
      Object.assign(prefs, patch);
      return delay(prefs);
    },
    getOnboarding: () => delay(onboarding),
    async saveOnboarding(patch) {
      Object.assign(onboarding, patch);
      if (patch.residency !== undefined && kyc.tax.residencySource !== "verified") { user.residency = patch.residency; kyc.tax.residency = patch.residency; }
      return delay(onboarding);
    },
  };
}

export function createSourceRepository(): SourceRepository {
  return {
    list: () => delay(sources),
    get: (id) => delay(sources.find((s) => s.id === id) ?? null),
    getMany: (ids) => delay(sources.filter((s) => ids.includes(s.id))),
  };
}
