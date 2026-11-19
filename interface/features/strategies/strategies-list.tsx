"use client";

import { Plus } from "lucide-react";
import { useEffect, useMemo } from "react";
import { AsOf } from "@/components/domain/provenance";
import { SimulationBadge } from "@/components/domain/tags";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { DataTable, type DataColumn } from "@/components/ui/table";
import { useAssetSearch, useStrategies } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { useAppRouter } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import type { StrategyStatus, StrategySummary } from "@/types";

export const STATUS_TONE: Record<StrategyStatus, "neutral" | "accent" | "positive" | "negative" | "warning" | "info"> = {
  draft: "neutral", validated: "info", authorized: "info", active: "accent", paused: "warning", triggered: "accent", completed: "positive", cancelled: "negative", expired: "neutral",
};

export function StrategiesList() {
  const { data, isLoading, isError, refetch } = useStrategies();
  const { data: assets } = useAssetSearch({});
  const router = useAppRouter();
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/strategies", label: "Strategies" }), [setView]);
  const names = useMemo(() => new Map((assets?.items ?? []).map((a) => [a.id, a.name])), [assets]);
  const columns: DataColumn<StrategySummary>[] = useMemo(
    () => [
      { id: "title", header: "Strategy", primary: true, sortValue: (s) => s.title, cell: (s) => <span className="text-text-primary">{s.title}</span> },
      { id: "asset", header: "Asset", sortValue: (s) => names.get(s.assetId ?? ("" as never)) ?? "", cell: (s) => (s.assetId ? names.get(s.assetId) ?? s.assetId : <span className="text-warning">Not specified</span>) },
      { id: "status", header: "Status", sortValue: (s) => s.status, cell: (s) => <Badge tone={STATUS_TONE[s.status]}>{t.strategyStatus[s.status]}</Badge> },
      { id: "sim", header: "Mode", cell: () => <SimulationBadge compact /> },
      { id: "updated", header: "Updated", align: "right", sortValue: (s) => s.updatedAt, cell: (s) => <AsOf asOf={s.updatedAt} /> },
    ],
    [names],
  );
  return (
    <Page>
      <PageHeader
        title="Strategies"
        description="Every strategy runs as a simulation and moves through Draft, Validated, Authorized and Active. The assistant can draft; only you can authorize."
        actions={<Button variant="primary" onClick={() => router.push("/strategies/new")}><Plus strokeWidth={1.5} aria-hidden />Draft strategy</Button>}
      />
      {isLoading ? <LoadingBlock rows={4} /> : isError || !data ? <ErrorState onRetry={() => void refetch()} /> : (
        <DataTable
          data={data}
          columns={columns}
          caption="Strategies"
          getRowId={(s) => s.id}
          onRowClick={(s) => router.push(`/strategies/${s.id}`)}
          emptyState={<EmptyState title="No strategies yet" body="Describe one in plain language to create a draft." action={<Button onClick={() => router.push("/strategies/new")}>Draft strategy</Button>} />}
        />
      )}
    </Page>
  );
}
