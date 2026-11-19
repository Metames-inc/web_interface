"use client";

import { useState } from "react";
import { LineChartMini } from "@/components/charts/chart-frame";
import { LoadingBlock } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { usePerformance, useSeries } from "@/lib/data/hooks";
import { cn } from "@/lib/utils/cn";
import type { AssetId } from "@/types";

type Range = "1M" | "3M" | "1Y";

function RangeToggle({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div role="group" aria-label="Time range" className="inline-flex self-start rounded-sm border border-border-strong p-0.5">
      {(["1M", "3M", "1Y"] as const).map((r) => (
        <button key={r} type="button" aria-pressed={value === r} onClick={() => onChange(r)} className={cn("h-7 rounded-[4px] px-2.5 text-12", value === r ? "bg-accent-subtle font-medium text-text-primary" : "text-text-secondary hover:text-text-primary")}>
          {r}
        </button>
      ))}
    </div>
  );
}

export function PortfolioPerformanceChart({ initial = "1M", title }: { initial?: Range; title?: string }) {
  const [range, setRange] = useState<Range>(initial);
  const { data, isLoading, isError, refetch } = usePerformance(range);
  return (
    <div className="flex flex-col gap-2">
      <RangeToggle value={range} onChange={setRange} />
      {isLoading ? <LoadingBlock rows={5} /> : isError || !data ? <ErrorState onRetry={() => void refetch()} /> : (
        <LineChartMini
          title={title ?? `Portfolio vs ${data.benchmarkName}`}
          units="Index, start of period = 100"
          sourceId={data.sourceId}
          asOf={data.asOf}
          focusLabel="Portfolio"
          focus={data.points.map((p) => ({ t: p.t, v: p.portfolio }))}
          context={[{ label: data.benchmarkName, points: data.points.map((p) => ({ t: p.t, v: p.benchmark })) }]}
        />
      )}
    </div>
  );
}

export function AssetPriceChart({ id, name, units, initial = "3M" }: { id: AssetId; name: string; units: string; initial?: Range }) {
  const [range, setRange] = useState<Range>(initial);
  const { data, isLoading, isError, refetch } = useSeries(id, range);
  return (
    <div className="flex flex-col gap-2">
      <RangeToggle value={range} onChange={setRange} />
      {isLoading ? <LoadingBlock rows={5} /> : isError || !data ? <ErrorState onRetry={() => void refetch()} /> : (
        <LineChartMini title={`${name}, closing value (sample)`} units={units} sourceId={data.sourceId} asOf={data.asOf} focusLabel={name} focus={data.value.points} />
      )}
    </div>
  );
}
