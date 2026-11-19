"use client";

import { Bell, BellOff, OctagonAlert, Info, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AsOf, Provenance, SourceChip } from "@/components/domain/provenance";
import { AskAboutThis, SimulationBadge } from "@/components/domain/tags";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, StaleBanner } from "@/components/ui/states";
import { keys, useAlerts, useFreshness, useWatchItems, useWatchlist, useAssets } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { formatAsOf } from "@/lib/format";
import { useFormatPrefs } from "@/lib/format/use-format";
import { AppLink } from "@/lib/nav";
import { STALE_AFTER_MINUTES } from "@/lib/data/mock/clock";
import { useContextStore } from "@/stores/context.store";
import { headlineOf } from "@/lib/assets/derive";
import { Delta, Num } from "@/components/domain/values";

const SEV = {
  info: { Icon: Info, tone: "info" as const, label: "Info" },
  warning: { Icon: TriangleAlert, tone: "warning" as const, label: "Warning" },
  critical: { Icon: OctagonAlert, tone: "negative" as const, label: "Critical" },
};

export function MonitoringView() {
  const { data: items, isLoading, isError, refetch } = useWatchItems();
  const { data: alerts } = useAlerts();
  const { data: fresh } = useFreshness();
  const { data: watch } = useWatchlist();
  const { data: watched } = useAssets(watch ?? []);
  const r = useRepositories();
  const qc = useQueryClient();
  const { now } = useFormatPrefs();
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/monitoring", label: "Monitoring" }), [setView]);
  const staleFeeds = (fresh?.feeds ?? []).filter((f) => formatAsOf(f.lastUpdatedAt, { now, staleAfterMinutes: f.staleAfterMinutes }).isStale);

  return (
    <Page>
      <PageHeader title="Monitoring" description="Active simulated strategies, watch conditions and alerts. Each item shows when it was last checked." meta={<SimulationBadge />} actions={<AskAboutThis context={{ kind: "view", route: "/monitoring", label: "Monitoring" }} />} />
      {staleFeeds.length > 0 && <StaleBanner>{staleFeeds.map((f) => f.feed).join(", ")} feed{staleFeeds.length > 1 ? "s are" : " is"} past the freshness threshold. Conditions that depend on {staleFeeds.length > 1 ? "them" : "it"} may be checked late.</StaleBanner>}
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader title="Strategies and watch conditions" />
            <CardBody>
              {isLoading ? <LoadingBlock rows={4} /> : isError || !items ? <ErrorState onRetry={() => void refetch()} /> : items.length === 0 ? <EmptyState title="Nothing is being monitored" /> : (
                <ul className="flex flex-col divide-y divide-border">
                  {items.map((w) => {
                    const href = w.strategyId ? `/strategies/${w.strategyId}` : w.assetId ? `/assets/${w.assetId}` : "/monitoring";
                    return (
                      <li key={w.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <AppLink href={href} className="text-14 font-medium text-text-primary hover:underline">{w.label}</AppLink>
                            <Badge>{w.kind === "strategy" ? "Strategy" : "Watch condition"}</Badge>
                            {w.kind === "strategy" && <SimulationBadge compact />}
                          </span>
                          <span className="text-13 text-text-secondary">{w.condition}</span>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2 text-12 text-text-muted">
                          Last check <AsOf asOf={w.lastCheckedAt} staleAfterMinutes={w.sourceId === "src_valuations" ? STALE_AFTER_MINUTES.valuations : STALE_AFTER_MINUTES.market * 2} />
                          <SourceChip sourceId={w.sourceId} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Watchlist" />
            <CardBody>
              {!watched ? <LoadingBlock rows={3} /> : watched.length === 0 ? <EmptyState title="Watchlist is empty" body="Add assets from their page or from an assistant answer." /> : (
                <ul className="flex flex-col divide-y divide-border">
                  {watched.map((a) => { const h = headlineOf(a); return (
                    <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <AppLink href={`/assets/${a.id}`} className="min-w-0 truncate text-14 text-text-primary hover:underline">{a.name}</AppLink>
                      <span className="flex shrink-0 items-center gap-3"><Num value={{ kind: "money", value: h.price.value, compact: a.class === "private_company" }} />{h.change1d && <Delta value={{ kind: "pct", value: h.change1d.value }} size="sm" />}</span>
                    </li>
                  ); })}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
        <Card className="h-fit">
          <CardHeader title="Alerts" />
          <CardBody>
            {!alerts ? <LoadingBlock rows={3} /> : alerts.items.length === 0 ? <EmptyState title="No alerts" /> : (
              <ol className="flex flex-col gap-4">
                {alerts.items.map((a) => { const { Icon, tone, label } = SEV[a.severity]; return (
                  <li key={a.id} className="flex flex-col gap-1.5">
                    <span className="flex items-center gap-2"><Badge tone={tone}><Icon strokeWidth={1.5} aria-hidden />{label}</Badge>{a.acknowledged && <span className="text-12 text-text-muted">Acknowledged</span>}</span>
                    <span className="text-14 font-medium text-text-primary">{a.title}</span>
                    <span className="text-13 text-text-secondary">{a.body}</span>
                    <Provenance sourceId={a.sourceId} asOf={a.at} />
                    {!a.acknowledged && <div><Button size="sm" variant="ghost" onClick={async () => { await r.monitoring.acknowledgeAlert(a.id); qc.invalidateQueries({ queryKey: keys.alerts }); }}><BellOff strokeWidth={1.5} aria-hidden />Acknowledge</Button></div>}
                  </li>
                ); })}
              </ol>
            )}
            <p className="mt-4 flex items-center gap-1.5 text-12 text-text-muted"><Bell className="size-3.5" strokeWidth={1.5} aria-hidden />Notification settings are in Settings.</p>
          </CardBody>
        </Card>
      </div>
    </Page>
  );
}
