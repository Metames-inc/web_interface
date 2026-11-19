"use client";

import { TriangleAlert } from "lucide-react";
import { Provenance } from "@/components/domain/provenance";
import { Num } from "@/components/domain/values";
import { LoadingBlock } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { useExposure } from "@/lib/data/hooks";
import type { ExposureDimension } from "@/types";

/** Horizontal bars with the value written next to each bar, so the list is its own data table. */
export function ExposureBars({ dimension, limit = 6 }: { dimension: ExposureDimension; limit?: number }) {
  const { data, isLoading, isError, refetch } = useExposure(dimension);
  if (isLoading) return <LoadingBlock rows={4} />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;
  const warned = new Set(data.warnings.map((w) => w.bucketKey));
  const max = Math.max(...data.buckets.map((b) => b.weight));
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {data.buckets.slice(0, limit).map((b, i) => (
          <li key={b.key} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-13">
              <span className="flex min-w-0 items-center gap-1.5 truncate text-text-primary">
                {warned.has(b.key) && <TriangleAlert className="size-3.5 shrink-0 text-warning" strokeWidth={1.5} aria-label="Above concentration threshold" />}
                <span className="truncate">{b.label}</span>
              </span>
              <span className="flex shrink-0 gap-2 text-text-secondary">
                <Num value={{ kind: "money", value: b.value, compact: true }} className="hidden sm:inline" />
                <Num value={{ kind: "pct", value: b.weight, digits: 1 }} className="w-14 text-right text-text-primary" />
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-surface-hover" aria-hidden>
              <div className={i === 0 ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-border-strong"} style={{ width: `${(b.weight / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {data.buckets.length > limit && <p className="text-12 text-text-muted">{data.buckets.length - limit} smaller buckets not shown.</p>}
      {data.warnings.map((w) => (
        <p key={w.bucketKey} className="flex items-start gap-1.5 text-13 text-text-primary">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" strokeWidth={1.5} aria-hidden />
          <span><span className="font-medium text-warning">Concentration: </span>{w.message}</span>
        </p>
      ))}
      <Provenance sourceId={data.sourceId} asOf={data.asOf} />
    </div>
  );
}
