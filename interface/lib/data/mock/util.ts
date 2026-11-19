import type { AuditEvent, AuditEventId } from "@/types/audit";
import { isoDateTime, type ISODateTime } from "@/types/money";
import { MOCK_NOW } from "./clock";
import { auditEvents } from "./fixtures/audit";

/** Simulated network latency. 0 under test / screenshot runs. */
export const MOCK_LATENCY_MS = Number(process.env.NEXT_PUBLIC_MOCK_LATENCY_MS ?? 120);

export function delay<T>(value: T, ms = MOCK_LATENCY_MS): Promise<T> {
  if (ms <= 0) return Promise.resolve(structuredClone(value));
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
}

/** Deterministic 32-bit hash → PRNG seed. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function prng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The mock clock advances in real time from MOCK_NOW once the app is running,
 * so newly appended audit events sort after fixtures.
 */
const bootedAt = Date.now();
export function nowIso(): ISODateTime {
  return isoDateTime(new Date(MOCK_NOW.getTime() + (Date.now() - bootedAt)).toISOString());
}

let seq = 1000;
/** Internal append — the only writer to the audit log. Not exposed through AuditRepository. */
export function appendAudit(e: Omit<AuditEvent, "id" | "at">): AuditEvent {
  const event: AuditEvent = { ...e, id: `au_${++seq}` as AuditEventId, at: nowIso() };
  auditEvents.unshift(event);
  return event;
}
