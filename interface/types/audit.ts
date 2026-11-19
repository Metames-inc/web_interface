import type { ISODateTime } from "./money";
import type { SourceId } from "./source";
import type { Actor } from "./strategy";

export type AuditEventId = string & { readonly __audit: true };
export type AuditStatus = "success" | "failed" | "pending" | "cancelled";

export interface AuditEvent {
  id: AuditEventId;
  at: ISODateTime;
  actor: Actor;
  action: string; // machine name, e.g. "strategy.authorize"
  summary: string; // human sentence
  parameters: Record<string, string>;
  status: AuditStatus;
  sourceId?: SourceId;
  entity?: { kind: "strategy" | "asset" | "portfolio" | "memory" | "settings" | "thread"; id: string };
}

export interface AuditFilter {
  actor?: Actor[];
  status?: AuditStatus[];
  actionPrefix?: string;
  from?: ISODateTime;
  to?: ISODateTime;
  text?: string;
}
