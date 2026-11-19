"use client";

import { X } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Provenance } from "@/components/domain/provenance";
import { AskAboutThis, DisclaimerLine, FactBlock, InferenceBlock, SampleDataLabel } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Page, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { EmptyState } from "@/components/ui/states";
import { summaryOf } from "@/lib/assets/derive";
import { useAssetSearch, useAssets } from "@/lib/data/hooks";
import { useAppRouter, useAppSearchParams } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import type { AssetId } from "@/types";
import { CompareTable } from "./compare-table";

function Verdict({ ids }: { ids: AssetId[] }) {
  const { data: assets } = useAssets(ids);
  if (!assets || assets.length < 2) return null;
  const s = assets.map(summaryOf);
  const withYield = s.filter((x) => x.yield).sort((a, b) => b.yield!.value - a.yield!.value);
  const volOrder = { low: 0, moderate: 1, high: 2 } as const;
  const withVol = s.filter((x) => x.volatility).sort((a, b) => volOrder[a.volatility!] - volOrder[b.volatility!]);
  const classes = new Set(s.map((x) => x.class));
  return (
    <Card>
      <CardHeader title="AI verdict" description="Facts and inference are kept separate." />
      <CardBody className="flex flex-col gap-4">
        <FactBlock>
          <ul className="flex flex-col gap-2">
            {withYield[0] && <li className="flex flex-col gap-1"><span>Highest yield: {withYield[0].name} at <Num value={{ kind: "pct", value: withYield[0].yield!.value }} />.</span><Provenance sourceId={withYield[0].yield!.sourceId} asOf={withYield[0].yield!.asOf} /></li>}
            {withVol[0] && <li className="flex flex-col gap-1"><span>Lowest volatility bucket: {withVol[0].name} ({withVol[0].volatility}).</span><Provenance sourceId={withVol[0].headline.sourceId} asOf={withVol[0].headline.asOf} /></li>}
            <li>{classes.size === 1 ? "All assets are in the same class." : `${classes.size} different asset classes are compared; some metrics apply to only some of them.`}</li>
          </ul>
        </FactBlock>
        <InferenceBlock confidence={classes.size === 1 ? "medium" : "low"} reason={classes.size === 1 ? "Same-class metrics are broadly comparable; business mix is not assessed." : "Cross-class comparisons rely on different yield and risk definitions."}>
          {withYield.length >= 2 && withVol.length >= 2
            ? `This suggests a trade-off between income and stability: ${withYield[0]!.name} leads on yield while ${withVol[0]!.name} has the calmer price history.`
            : "This suggests the assets differ more in kind than in degree; compare them against your goals rather than against each other."}
        </InferenceBlock>
        <DisclaimerLine />
      </CardBody>
    </Card>
  );
}

export function CompareView() {
  const params = useAppSearchParams();
  const router = useAppRouter();
  const ids = useMemo(() => (params.get("ids") ?? "").split(",").filter(Boolean).slice(0, 4) as AssetId[], [params]);
  const { data: universe } = useAssetSearch({});
  const { data: assets } = useAssets(ids);
  const setView = useContextStore((s) => s.setView);
  const label = assets?.map((a) => a.identifier.value).join(" vs ") ?? "Comparison";
  useEffect(() => setView(ids.length ? { kind: "comparison", assetIds: ids, label } : { kind: "view", route: "/compare", label: "Compare" }), [setView, ids, label]);
  const setIds = (next: string[]) => router.replace(next.length ? `/compare?ids=${next.join(",")}` : "/compare");

  return (
    <Page wide>
      <PageHeader
        title="Compare"
        description="Two to four assets side by side, with aligned metrics and normalization notes."
        meta={<SampleDataLabel />}
        actions={ids.length >= 2 ? <AskAboutThis context={{ kind: "comparison", assetIds: ids, label }} /> : null}
      />
      <div className="flex flex-wrap items-center gap-2">
        {(assets ?? []).map((a) => (
          <span key={a.id} className="inline-flex h-8 items-center gap-1 rounded-sm border border-border-strong pr-1 pl-2.5 text-13">
            {a.name}
            <button type="button" aria-label={`Remove ${a.name}`} className="rounded-sm p-1 text-text-secondary hover:text-text-primary" onClick={() => setIds(ids.filter((x) => x !== a.id))}><X className="size-3.5" strokeWidth={1.5} aria-hidden /></button>
          </span>
        ))}
        {ids.length < 4 && (
          <div className="w-full sm:w-64">
            <Combobox aria-label="Add an asset to compare" value={null} placeholder="Add an asset" searchPlaceholder="Search assets" options={(universe?.items ?? []).filter((a) => !ids.includes(a.id)).map((a) => ({ value: a.id, label: a.name, hint: a.identifier.value }))} onValueChange={(v) => setIds([...ids, v])} />
          </div>
        )}
        {ids.length > 0 && <Button variant="ghost" size="sm" onClick={() => setIds([])}>Clear</Button>}
      </div>
      {ids.length < 2 ? (
        <EmptyState title="Choose at least two assets" body="Add assets above, select them in Explore, or ask the assistant to compare." action={<Button onClick={() => setIds(["eq_nvli", "eq_mrtg", "eq_hldu"])}>Load an example comparison</Button>} />
      ) : (
        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <CompareTable ids={ids} />
          <Verdict ids={ids} />
        </div>
      )}
    </Page>
  );
}
