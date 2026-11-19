"use client";

import { ChevronRight } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Provenance } from "@/components/domain/provenance";
import { AskAboutThis, AssetClassTag, RiskFlag, SampleDataLabel, SimulationBadge } from "@/components/domain/tags";
import { Delta, Num, StatValue } from "@/components/domain/values";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { DataTable, type DataColumn } from "@/components/ui/table";
import { PORTFOLIO, usePortfolio, usePositions, useRisks } from "@/lib/data/hooks";
import { useAppRouter } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import type { ExposureDimension, Position } from "@/types";
import { PortfolioPerformanceChart } from "./charts";
import { ExposureBars } from "./exposure-bars";
import { CashCard, OrdersCard } from "@/features/account/cash-and-orders";

const EXPOSURES: { dim: ExposureDimension; title: string }[] = [
  { dim: "asset_class", title: "Asset class" },
  { dim: "geography", title: "Geography" },
  { dim: "sector", title: "Sector" },
  { dim: "currency", title: "Currency" },
  { dim: "liquidity", title: "Liquidity" },
];

function usePositionColumns(): DataColumn<Position>[] {
  return useMemo(
    () => [
      { id: "name", header: "Asset", primary: true, sortValue: (p) => p.name, cell: (p) => (
        <span className="flex flex-col"><span className="text-text-primary">{p.name}</span><span className="font-mono text-12 text-text-muted">{p.symbol}</span></span>
      ) },
      { id: "class", header: "Class", hideable: true, sortValue: (p) => p.assetClass, cell: (p) => <AssetClassTag assetClass={p.assetClass} /> },
      { id: "qty", header: "Quantity", align: "right", hideable: true, sortValue: (p) => Number(p.quantity.value), cell: (p) => <Num value={{ kind: "quantity", value: p.quantity }} /> },
      { id: "price", header: "Price", align: "right", hideable: true, sortValue: (p) => p.price.value.minor, cell: (p) => <Num value={{ kind: "money", value: p.price.value }} /> },
      { id: "value", header: "Value (USD)", align: "right", sortValue: (p) => p.marketValueBase.minor, cell: (p) => <Num value={{ kind: "money", value: p.marketValueBase }} /> },
      { id: "weight", header: "Weight", align: "right", sortValue: (p) => p.weight, cell: (p) => <Num value={{ kind: "pct", value: p.weight, digits: 1 }} /> },
      { id: "chg", header: "1D", align: "right", sortValue: (p) => p.change1d, cell: (p) => <Delta value={{ kind: "pct", value: p.change1d }} size="sm" /> },
      { id: "pnl", header: "Unrealised P&L", align: "right", hideable: true, sortValue: (p) => p.unrealizedPnlBase.minor, cell: (p) => <Delta value={{ kind: "money", value: p.unrealizedPnlBase, compact: true }} size="sm" /> },
      { id: "pnlPct", header: "P&L %", align: "right", hideable: true, defaultHidden: true, sortValue: (p) => p.unrealizedPnlPct, cell: (p) => <Delta value={{ kind: "pct", value: p.unrealizedPnlPct }} size="sm" /> },
      { id: "local", header: "Value (local)", align: "right", hideable: true, defaultHidden: true, sortValue: (p) => p.marketValue.minor, cell: (p) => <Num value={{ kind: "money", value: p.marketValue, compact: true }} /> },
    ],
    [],
  );
}

export function PortfolioView() {
  const { data: pf, isLoading, isError, refetch } = usePortfolio();
  const { data: positions } = usePositions();
  const { data: risks } = useRisks();
  const setView = useContextStore((s) => s.setView);
  const router = useAppRouter();
  const columns = usePositionColumns();
  useEffect(() => setView({ kind: "portfolio", portfolioId: PORTFOLIO, label: "Sample portfolio" }), [setView]);

  if (isLoading) return <Page><LoadingBlock rows={8} /></Page>;
  if (isError || !pf) return <Page><ErrorState onRetry={() => void refetch()} /></Page>;

  return (
    <Page>
      <PageHeader
        title={pf.name}
        description="All positions are simulated. Values are converted to the base currency at sample reference rates."
        meta={<><Badge>Base currency {pf.baseCurrency}</Badge><SampleDataLabel />{pf.accounts.map((a) => <Badge key={a.id} tone={a.mode === "simulated" ? "simulation" : "neutral"}>{a.name}{a.mode === "linked_placeholder" ? " · linked, read-only, coming soon" : ""}</Badge>)}</>}
        actions={<AskAboutThis context={{ kind: "portfolio", portfolioId: pf.id, label: "Sample portfolio" }} />}
      />

      <Card>
        <CardBody className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          <StatValue size="lg" label="Total value" value={{ kind: "money", value: pf.totalValue.value }} sourceId={pf.totalValue.sourceId} asOf={pf.asOf} className="col-span-2" />
          <StatValue label="Day change" value={{ kind: "money", value: pf.dayChange }} delta={{ kind: "pct", value: pf.dayChangePct }} />
          <StatValue label="Total change" value={{ kind: "money", value: pf.totalChange }} delta={{ kind: "pct", value: pf.totalChangePct }} deltaLabel="since inception" />
          <StatValue label="Cash" value={{ kind: "money", value: pf.cash.value }} />
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <CashCard />
        <OrdersCard />
      </div>

      <section aria-labelledby="risks-h" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="risks-h" className="text-16 font-semibold">Top risks</h2>
          <AskAboutThis context={{ kind: "portfolio", portfolioId: pf.id, label: "Portfolio risks", slice: "risks" }} />
        </div>
        {!risks ? <LoadingBlock rows={3} /> : (
          <ul className="grid gap-3 lg:grid-cols-3">
            {risks.map((r) => (
              <li key={r.id}>
                <Card className="h-full">
                  <CardBody className="flex flex-col gap-2">
                    <RiskFlag severity={r.severity} />
                    <h3 className="text-14 font-medium text-text-primary">{r.title}</h3>
                    <p className="text-13 text-text-secondary">{r.plainLanguage}</p>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-1 text-13 text-accent-text"><ChevronRight className="size-3.5 transition-transform group-open:rotate-90" strokeWidth={1.5} aria-hidden />Methodology and data</summary>
                      <div className="mt-2 flex flex-col gap-2 text-13">
                        <p className="text-text-secondary">{r.methodology}</p>
                        <ul className="flex flex-col gap-1.5">{r.dataPoints.map((d) => (
                          <li key={d.label} className="flex flex-col gap-0.5"><span><span className="text-text-muted">{d.label}: </span><span className="tabular">{d.value}</span></span><Provenance sourceId={d.sourceId} asOf={d.asOf} /></li>
                        ))}</ul>
                      </div>
                    </details>
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card>
        <CardHeader title="Performance" description="Simulated portfolio against a sample benchmark" actions={<AskAboutThis context={{ kind: "portfolio", portfolioId: pf.id, label: "Portfolio performance", slice: "performance" }} />} />
        <CardBody><PortfolioPerformanceChart /></CardBody>
      </Card>

      <section aria-labelledby="exp-h" className="flex flex-col gap-3">
        <h2 id="exp-h" className="text-16 font-semibold">Exposure</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {EXPOSURES.map((e) => (
            <Card key={e.dim}>
              <CardHeader title={e.title} headingLevel="h3" actions={<AskAboutThis context={{ kind: "portfolio", portfolioId: pf.id, label: `${e.title} exposure`, slice: e.dim }} />} />
              <CardBody><ExposureBars dimension={e.dim} /></CardBody>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="pos-h" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="pos-h" className="text-16 font-semibold">Positions</h2>
          <span className="flex items-center gap-2"><SimulationBadge /><AskAboutThis context={{ kind: "portfolio", portfolioId: pf.id, label: "Positions", slice: "positions" }} /></span>
        </div>
        {!positions ? <LoadingBlock rows={6} /> : (
          <DataTable data={positions} columns={columns} caption="Portfolio positions" getRowId={(p) => p.id} initialSort={[{ id: "value", desc: true }]} onRowClick={(p) => router.push(`/assets/${p.assetId}`)} />
        )}
        <Provenance sourceId={pf.totalValue.sourceId} asOf={pf.asOf} />
      </section>
    </Page>
  );
}
