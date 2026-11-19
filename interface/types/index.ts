export * from "./money";
export * from "./source";
export * from "./asset";
export * from "./portfolio";
export * from "./strategy";
export * from "./audit";
export * from "./memory";
export * from "./user";
export * from "./assistant";
export * from "./monitoring";

export interface Page<T> {
  items: T[];
  nextCursor?: string;
  total: number;
}
export interface PageReq {
  cursor?: string;
  limit?: number;
}

export function assertNever(x: never, msg = "Unhandled variant"): never {
  throw new Error(`${msg}: ${JSON.stringify(x)}`);
}
export * from "./compliance";
export * from "./trading";
export * from "./listing";
