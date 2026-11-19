"use client";

import { TriangleAlert, Workflow } from "lucide-react";
import { useState } from "react";
import { SimulationBadge } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Button } from "@/components/ui/button";
import { useAsset, useInvalidateStrategy } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { useAppRouter } from "@/lib/nav";
import type { StrategySpecDraft } from "@/types";

/** Assistant hand-off for trade-like intents (prompt 5). Opens the builder; never executes. */
export function StrategyDraftCard({ draft }: { draft: StrategySpecDraft }) {
  const r = useRepositories();
  const router = useAppRouter();
  const invalidate = useInvalidateStrategy();
  const [busy, setBusy] = useState(false);
  const { data: assetData } = useAsset(draft.spec.assetId ?? ("" as never));
  const asset = draft.spec.assetId ? assetData ?? undefined : undefined;
  return (
    <article className="flex flex-col gap-3 rounded-md border border-dashed border-simulation bg-surface-raised p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-14 font-medium text-text-primary"><Workflow className="size-4 text-text-secondary" strokeWidth={1.5} aria-hidden />Strategy spec (draft)</span>
        <SimulationBadge />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-13">
        <dt className="text-text-muted">Instruction</dt><dd className="text-text-primary">“{draft.sourceText}”</dd>
        <dt className="text-text-muted">Asset</dt><dd>{asset ? `${asset.name} (${asset.identifier.value})` : <span className="text-warning">Not specified</span>}</dd>
        <dt className="text-text-muted">Size</dt><dd>{draft.spec.size?.kind === "quantity" ? <Num value={{ kind: "quantity", value: draft.spec.size.quantity }} /> : draft.spec.size ? <Num value={{ kind: "money", value: draft.spec.size.notional }} /> : <span className="text-warning">Not specified</span>}</dd>
        <dt className="text-text-muted">Conditions</dt>
        <dd>{draft.spec.conditions.length ? draft.spec.conditions.map((c) => (
          <span key={c.id} className="block">{c.action === "simulate_buy" ? "Simulate buy" : "Simulate sell"} when price {c.comparator === "lte" ? "≤" : "≥"} <Num value={{ kind: "money", value: c.threshold }} /></span>
        )) : <span className="text-warning">Pending asset selection</span>}</dd>
      </dl>
      {draft.ambiguities.length > 0 && (
        <ul className="flex flex-col gap-1 text-13">
          {draft.ambiguities.map((a) => (
            <li key={`${a.field}-${a.phrase}`} className="flex items-start gap-1.5"><TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" strokeWidth={1.5} aria-hidden /><span><span className="font-medium text-warning">Needs input: </span>{a.message}</span></li>
          ))}
        </ul>
      )}
      <div>
        <Button
          variant="primary"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            const s = await r.strategies.saveDraft(draft);
            await invalidate(s.id);
            router.push(`/strategies/${s.id}`);
          }}
        >
          Open in Strategy builder
        </Button>
      </div>
    </article>
  );
}
