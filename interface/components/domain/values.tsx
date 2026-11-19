"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { formatDelta, formatMoney, formatNumber, formatPct, formatQuantity, type DeltaInput } from "@/lib/format";
import { useFormatPrefs } from "@/lib/format/use-format";
import { cn } from "@/lib/utils/cn";
import type { Money, Quantity } from "@/types/money";
import type { SourceId } from "@/types/source";
import type { ISODateTime } from "@/types/money";
import { Provenance } from "./provenance";

/** The only way a number reaches the screen (brief 4.5). */
export type NumValue =
  | { kind: "money"; value: Money | null | undefined; compact?: boolean; display?: "code" | "symbol" }
  | { kind: "pct"; value: number | null | undefined; digits?: number }
  | { kind: "number"; value: number | null | undefined; digits?: number; compact?: boolean; unit?: string }
  | { kind: "quantity"; value: Quantity | null | undefined };

export function useFormatValue() {
  const { locale } = useFormatPrefs();
  return (v: NumValue): string => {
    switch (v.kind) {
      case "money":
        return formatMoney(v.value, { locale, compact: v.compact ?? false, display: v.display ?? "code" });
      case "pct":
        return formatPct(v.value, { locale, ...(v.digits !== undefined ? { digits: v.digits } : {}) });
      case "number": {
        const s = formatNumber(v.value, { locale, compact: v.compact ?? false, ...(v.digits !== undefined ? { digits: v.digits } : {}) });
        return v.unit ? `${s} ${v.unit}` : s;
      }
      case "quantity":
        return formatQuantity(v.value?.value, { locale });
    }
  };
}

export function Num({ value, className }: { value: NumValue; className?: string }) {
  const fmt = useFormatValue();
  return <span className={cn("tabular", className)}>{fmt(value)}</span>;
}

const DIR_STYLE = {
  up: { cls: "text-positive", Icon: ArrowUpRight },
  down: { cls: "text-negative", Icon: ArrowDownRight },
  flat: { cls: "text-text-secondary", Icon: Minus },
  unknown: { cls: "text-text-muted", Icon: Minus },
} as const;

/** Gain/loss: sign + arrow + colour + screen-reader phrase. Colour is never the only signal (brief 2). */
export function Delta({ value, className, size = "md" }: { value: DeltaInput; className?: string; size?: "sm" | "md" }) {
  const { locale } = useFormatPrefs();
  const d = formatDelta(value, { locale });
  const { cls, Icon } = DIR_STYLE[d.direction];
  return (
    <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap tabular", size === "sm" ? "text-12" : "text-13", cls, className)}>
      <Icon className={size === "sm" ? "size-3" : "size-3.5"} strokeWidth={1.5} aria-hidden />
      <span aria-hidden>{d.text}</span>
      <span className="sr-only">{d.srLabel}</span>
    </span>
  );
}

const STAT_SIZE = { sm: "text-16", md: "text-20", lg: "text-32" } as const;

export function StatValue({
  label,
  value,
  delta,
  deltaLabel,
  sourceId,
  asOf,
  staleAfterMinutes,
  size = "md",
  footnote,
  className,
}: {
  label: string;
  value: NumValue;
  delta?: DeltaInput;
  deltaLabel?: string;
  sourceId?: SourceId;
  asOf?: ISODateTime;
  staleAfterMinutes?: number;
  size?: keyof typeof STAT_SIZE;
  footnote?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-12 text-text-secondary">{label}</span>
      <Num value={value} className={cn(STAT_SIZE[size], "font-semibold text-text-primary")} />
      {delta && (
        <span className="flex items-center gap-1.5">
          <Delta value={delta} />
          {deltaLabel && <span className="text-12 text-text-muted">{deltaLabel}</span>}
        </span>
      )}
      {footnote && <span className="text-12 text-text-muted">{footnote}</span>}
      {sourceId && asOf && (
        <Provenance sourceId={sourceId} asOf={asOf} {...(staleAfterMinutes !== undefined ? { staleAfterMinutes } : {})} />
      )}
    </div>
  );
}
