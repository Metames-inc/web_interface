"use client";

import { Provenance } from "@/components/domain/provenance";
import { AssetClassTag, SampleDataLabel } from "@/components/domain/tags";
import { Delta, Num } from "@/components/domain/values";
import { Skeleton } from "@/components/ui/skeleton";
import { useAsset } from "@/lib/data/hooks";
import { headlineOf, summaryOf } from "@/lib/assets/derive";
import { AppLink } from "@/lib/nav";
import type { AssetId } from "@/types";

export function AssetCard({ id }: { id: AssetId }) {
  const { data: a, isLoading } = useAsset(id);
  if (isLoading) return <Skeleton className="h-28 w-full" />;
  if (!a) return null;
  const s = summaryOf(a);
  const { price, change1d } = headlineOf(a);
  return (
    <article className="flex flex-col gap-2 rounded-md border border-border bg-surface-raised p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <AppLink href={`/assets/${a.id}`} className="block truncate text-14 font-medium text-text-primary hover:underline">{a.name}</AppLink>
          <span className="font-mono text-12 text-text-muted">{a.identifier.value}</span>
        </div>
        <div className="flex shrink-0 gap-1"><AssetClassTag assetClass={a.class} /><SampleDataLabel /></div>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <Num value={{ kind: "money", value: price.value }} className="text-16 font-semibold" />
        {change1d && <Delta value={{ kind: "pct", value: change1d.value }} />}
        {s.yield && <span className="text-13 text-text-secondary">Yield <Num value={{ kind: "pct", value: s.yield.value }} /></span>}
        {s.volatility && <span className="text-13 text-text-secondary">Volatility: {s.volatility}</span>}
      </div>
      <Provenance sourceId={price.sourceId} asOf={price.asOf} />
    </article>
  );
}
