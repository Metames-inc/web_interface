export const MINUS = "−";
export const EM_DASH = "—";
export const DEFAULT_LOCALE = "en-US";

/** Replaces the locale's minus sign part with U+2212 (brief 2). */
export function joinParts(parts: Intl.NumberFormatPart[]): string {
  return parts.map((p) => (p.type === "minusSign" ? MINUS : p.value)).join("");
}

export function isFiniteNumber(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n);
}
