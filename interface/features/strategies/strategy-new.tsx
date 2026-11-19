"use client";

import { useEffect, useState } from "react";
import { SimulationBadge } from "@/components/domain/tags";
import { Page, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Field, Textarea } from "@/components/ui/input";
import { useAssetSearch, useInvalidateStrategy } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { SCRIPTED_PROMPTS } from "@/lib/copy/prompts";
import { useAppRouter, useAppSearchParams } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import type { AssetId, StrategySpecDraft } from "@/types";
import { StrategyDraftCard } from "./draft-card";

/** Intent → Spec. Parsing never executes; the draft opens in the builder for validation. */
export function StrategyNew() {
  const params = useAppSearchParams();
  const r = useRepositories();
  const router = useAppRouter();
  const invalidate = useInvalidateStrategy();
  const { data: assets } = useAssetSearch({});
  const [assetId, setAssetId] = useState<string | null>(params.get("asset"));
  const [text, setText] = useState<string>(SCRIPTED_PROMPTS.strategy);
  const [draft, setDraft] = useState<StrategySpecDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/strategies/new", label: "New strategy" }), [setView]);
  const asset = assets?.items.find((a) => a.id === assetId);

  return (
    <Page className="max-w-3xl">
      <PageHeader title="Draft a strategy" description="Describe what you want to simulate. AssetsAI turns it into a structured spec you can edit, validate and authorize." meta={<SimulationBadge />} />
      <Card>
        <CardBody className="flex flex-col gap-4">
          <Field label="Instruction" hint="Example: Buy 100 shares if price reaches $150 and sell at $200.">
            {({ id, describedBy }) => <Textarea id={id} aria-describedby={describedBy} rows={3} value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          <Field label="Asset" hint="Optional here; the spec will flag it if missing.">
            {({ id }) => <Combobox id={id} value={assetId} onValueChange={setAssetId} placeholder="Choose an asset" searchPlaceholder="Search assets" options={(assets?.items ?? []).map((a) => ({ value: a.id, label: a.name, hint: a.identifier.value }))} />}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              loading={busy}
              disabled={!text.trim()}
              onClick={async () => {
                setBusy(true);
                const d = await r.strategies.parseIntent(text, assetId ? [{ kind: "asset", assetId: assetId as AssetId, label: asset?.name ?? assetId }] : []);
                setDraft(d);
                setBusy(false);
              }}
            >
              Parse into spec
            </Button>
            {draft && (
              <Button onClick={async () => { const s = await r.strategies.saveDraft(draft); await invalidate(s.id); router.push(`/strategies/${s.id}`); }}>
                Save draft and edit
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
      {draft && <StrategyDraftCard draft={draft} />}
    </Page>
  );
}
