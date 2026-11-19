"use client";

import { Provenance } from "@/components/domain/provenance";
import { AssetClassTag } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { LoadingBlock } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { useAssets, useComparison } from "@/lib/data/hooks";
import { AppLink } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";
import type { AssetId, ComparisonRow, Money } from "@/types";

function Cell({ row, i }: { row: ComparisonRow; i: number }) {
  const v = row.values[i];
  if (!v) return <span className="text-text-muted">Not applicable</span>;
  const content =
    row.valueKind === "money" ? <Num value={{ kind: "money", value: v.value as Money, compact: true }} /> :
    row.valueKind === "ratio" ? <Num value={{ kind: "pct", value: v.value as number }} /> :
    row.valueKind === "number" ? <Num value={{ kind: "number", value: v.value as number, digits: 1, ...(row.unit ? { unit: row.unit } : {}) }} /> :
    <span>{String(v.value)}</span>;
  return <span className="flex flex-col items-end gap-0.5">{content}</span>;
}

/** Aligned metric rows; the notable difference is marked with text, not colour alone (brief 6.4). */
export function CompareTable({ ids, showNotes = true }: { ids: AssetId[]; showNotes?: boolean }) {
  const { data: cmp, isLoading, isError, refetch } = useComparison(ids);
  const { data: assets } = useAssets(ids);
  if (isLoading) return <LoadingBlock rows={4} />;
  if (isError || !cmp) return <ErrorState onRetry={() => void refetch()} />;
  const byId = new Map((assets ?? []).map((a) => [a.id, a]));
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative overflow-x-auto rounded-md border border-border" tabIndex={0} role="region" aria-label="Comparison table">
        <table className="w-full min-w-[32rem] border-collapse text-13">
          <caption className="sr-only">Comparison of {ids.length} assets</caption>
          <thead>
            <tr className="border-b border-border bg-surface">
              <th scope="col" className="px-3 py-2 text-left text-12 font-medium text-text-secondary">Metric</th>
              {ids.map((id) => {
                const a = byId.get(id);
                return (
                  <th key={id} scope="col" className="px-3 py-2 text-right align-bottom">
                    <AppLink href={`/assets/${id}`} className="block text-13 font-medium text-text-primary hover:underline">{a?.name ?? id}</AppLink>
                    {a && <span className="mt-1 inline-flex gap-1"><span className="font-mono text-12 text-text-muted">{a.identifier.value}</span><AssetClassTag assetClass={a.class} /></span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {cmp.rows.map((row) => (
              <tr key={row.key} className="border-b border-border last:border-b-0">
                <th scope="row" className="px-3 py-2 text-left font-normal text-text-secondary">{row.label}</th>
                {ids.map((id, i) => (
                  <td key={id} className={cn("px-3 py-2 text-right tabular", row.notableIndex === i && "bg-accent-subtle")}>
                    <Cell row={row} i={i} />
                    {row.notableIndex === i && <span className="mt-0.5 block text-12 text-accent-text">Highest</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showNotes && (
        <div className="flex flex-col gap-1.5 rounded-sm border border-border p-3">
          <h4 className="text-12 font-medium tracking-wide text-text-muted uppercase">Normalization notes</h4>
          <ul className="list-disc pl-4 text-13 text-text-secondary">{cmp.normalizationNotes.map((n) => <li key={n}>{n}</li>)}</ul>
          {cmp.rows[0]?.values[0] && <Provenance sourceId={cmp.rows[0].values[0].sourceId} asOf={cmp.rows[0].values[0].asOf} />}
        </div>
      )}
    </div>
  );
}
