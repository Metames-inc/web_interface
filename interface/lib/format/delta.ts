import type { Money } from "@/types/money";
import { formatMoney, type MoneyFormatOptions } from "./money";
import { formatPct } from "./pct";
import { formatNumber } from "./number";
import { EM_DASH, isFiniteNumber } from "./shared";

export type DeltaDirection = "up" | "down" | "flat" | "unknown";

export interface FormattedDelta {
  /** Always signed: "+1.20%", "−0.45%", "0.00%". */
  text: string;
  direction: DeltaDirection;
  /** Screen-reader phrase, e.g. "up 1.20%". Colour is never the only signal (brief 2). */
  srLabel: string;
}

export type DeltaInput =
  | { kind: "pct"; value: number | null | undefined; digits?: number }
  | { kind: "money"; value: Money | null | undefined; compact?: boolean }
  | { kind: "number"; value: number | null | undefined; digits?: number };

function directionOf(n: number, epsilon: number): DeltaDirection {
  if (Math.abs(n) < epsilon) return "flat";
  return n > 0 ? "up" : "down";
}

export function formatDelta(input: DeltaInput, opts: { locale?: string } = {}): FormattedDelta {
  const locale = opts.locale;
  const unknown: FormattedDelta = { text: EM_DASH, direction: "unknown", srLabel: "change not available" };

  let raw: number;
  let text: string;
  let magnitude: string;
  if (input.kind === "money") {
    if (!input.value) return unknown;
    raw = input.value.minor;
    const base: MoneyFormatOptions = { ...(locale ? { locale } : {}), compact: input.compact ?? false };
    text = formatMoney(input.value, { ...base, signDisplay: "exceptZero" });
    magnitude = formatMoney({ ...input.value, minor: Math.abs(input.value.minor) }, base);
  } else if (input.kind === "pct") {
    if (!isFiniteNumber(input.value)) return unknown;
    const digits = input.digits ?? 2;
    raw = Number(input.value.toFixed(digits + 2)); // round to displayed precision before sign decision
    text = formatPct(raw, { ...(locale ? { locale } : {}), digits, signDisplay: "exceptZero" });
    magnitude = formatPct(Math.abs(raw), { ...(locale ? { locale } : {}), digits });
  } else {
    if (!isFiniteNumber(input.value)) return unknown;
    const digits = input.digits ?? 2;
    raw = Number(input.value.toFixed(digits));
    text = formatNumber(raw, { ...(locale ? { locale } : {}), digits, signDisplay: "exceptZero" });
    magnitude = formatNumber(Math.abs(raw), { ...(locale ? { locale } : {}), digits });
  }

  const direction = directionOf(raw, input.kind === "money" ? 1 : 1e-12);
  const srLabel =
    direction === "flat" ? `unchanged, ${magnitude}` : `${direction === "up" ? "up" : "down"} ${magnitude}`;
  return { text, direction, srLabel };
}
