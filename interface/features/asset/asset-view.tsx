"use client";

import { Bookmark, BookmarkCheck, ChevronRight, Columns3, Workflow } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { AsOf, Provenance, SourceChip } from "@/components/domain/provenance";
import { AskAboutThis, AssetClassTag, DisclaimerLine, InferenceBlock, RiskFlag, SampleDataLabel } from "@/components/domain/tags";
import { Num, StatValue, type NumValue } from "@/components/domain/values";
import { Page } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, StaleBanner } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { headlineOf, summaryOf, volatilityOf } from "@/lib/assets/derive";
import { useAsset, useAssetEvents, useBrief, usePositions, useRelationships, useToggleWatchlist, useUser, useWatchlist } from "@/lib/data/hooks";
import { formatAsOf, formatDate, formatNumber, formatPct } from "@/lib/format";
import { useSources } from "@/lib/data/queries";
import { useFormatPrefs } from "@/lib/format/use-format";
import { AppLink, useAppRouter } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import type { Asset, AssetId, AssetRelationship, ISODateTime, Sourced } from "@/types";
import { assertNever } from "@/types";
import { AssetPriceChart } from "@/features/portfolio/charts";
import { OrderTicket } from "@/features/trading/order-ticket";
import { TaxEstimateCard } from "@/features/tax/tax-estimate-card";
import { DocumentsPanel, PassportPanel } from "./passport";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { toMajor } from "@/lib/money/money";

interface Metric { label: string; value: NumValue | { kind: "text"; value: string }; src?: Sourced<unknown> }

function metrics(a: Asset): Metric[] {
  const m = (label: string, value: Metric["value"], src?: Sourced<unknown>): Metric => ({ label, value, ...(src ? { src } : {}) });
  switch (a.class) {
    case "equity": {
      const e = a.equity;
      return [
        m("Market cap", { kind: "money", value: e.marketCap.value, compact: true }, e.marketCap),
        ...(e.peRatio ? [m("P/E (trailing)", { kind: "number", value: e.peRatio.value, digits: 1 }, e.peRatio)] : []),
        ...(e.dividendYield ? [m("Dividend yield", { kind: "pct", value: e.dividendYield.value }, e.dividendYield)] : []),
        m("30-day volatility", { kind: "pct", value: e.volatility30d.value, digits: 1 }, e.volatility30d),
        ...(e.revenueTtm ? [m("Revenue (TTM)", { kind: "money", value: e.revenueTtm.value, compact: true }, e.revenueTtm)] : []),
        ...(e.netMargin ? [m("Net margin", { kind: "pct", value: e.netMargin.value, digits: 1 }, e.netMargin)] : []),
        m("Sector", { kind: "text", value: e.sector }),
      ];
    }
    case "etf": {
      const e = a.etf;
      return [
        m("Assets under management", { kind: "money", value: e.aum.value, compact: true }, e.aum),
        m("Expense ratio", { kind: "pct", value: e.expenseRatio.value }, e.expenseRatio),
        ...(e.distributionYield ? [m("Distribution yield", { kind: "pct", value: e.distributionYield.value }, e.distributionYield)] : []),
        m("30-day volatility", { kind: "pct", value: e.volatility30d.value, digits: 1 }, e.volatility30d),
        m("Holdings", { kind: "number", value: e.holdingsCount, digits: 0 }),
        m("Focus", { kind: "text", value: e.focus }),
      ];
    }
    case "bond": {
      const b = a.bond;
      return [
        m("Yield to maturity", { kind: "pct", value: b.yieldToMaturity.value }, b.yieldToMaturity),
        m("Coupon", { kind: "pct", value: b.coupon }),
        m("Maturity", { kind: "text", value: formatDate(b.maturity, { timeZone: "UTC" }) }),
        m("Duration", { kind: "number", value: b.duration.value, digits: 1, unit: "years" }, b.duration),
        ...(b.rating ? [m("Credit rating", { kind: "text", value: b.rating.value }, b.rating)] : []),
        m("Issuer", { kind: "text", value: `${b.issuer} (${b.issuerType})` }),
      ];
    }
    case "crypto": {
      const c = a.crypto;
      return [
        m("Market cap", { kind: "money", value: c.marketCap.value, compact: true }, c.marketCap),
        m("24h volume", { kind: "money", value: c.volume24h.value, compact: true }, c.volume24h),
        m("30-day volatility", { kind: "pct", value: c.volatility30d.value, digits: 1 }, c.volatility30d),
        ...(c.circulatingSupply ? [m("Circulating supply", { kind: "quantity", value: c.circulatingSupply.value }, c.circulatingSupply)] : []),
      ];
    }
    case "private_company": {
      const p = a.privateCo;
      return [
        ...(p.lastValuation ? [m("Last valuation", { kind: "money", value: p.lastValuation.value, compact: true }, p.lastValuation)] : []),
        m("Last round", { kind: "text", value: `${p.lastRound}, ${formatDate(p.lastRoundDate, { timeZone: "UTC", style: "month" })}` }),
        m("Stage", { kind: "text", value: p.stage }),
        m("Sector", { kind: "text", value: p.sector }),
        ...(p.employees ? [m("Employees", { kind: "number", value: p.employees.value, digits: 0 }, p.employees)] : []),
        m("Investors", { kind: "text", value: p.investors.join(", ") }),
      ];
    }
    case "real_estate": {
      const r = a.realEstate;
      return [
        m("Estimated value", { kind: "money", value: r.estimatedValue.value, compact: true }, r.estimatedValue),
        ...(r.capRate ? [m("Cap rate", { kind: "pct", value: r.capRate.value }, r.capRate)] : []),
        ...(r.occupancy ? [m("Occupancy", { kind: "pct", value: r.occupancy.value, digits: 0 }, r.occupancy)] : []),
        m("Property type", { kind: "text", value: r.propertyType }),
        m("Location", { kind: "text", value: r.location }),
        m("Valuation method", { kind: "text", value: r.valuationMethod }),
      ];
    }
    default:
      return assertNever(a);
  }
}

function MetricGrid({ items }: { items: Metric[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-1">
          <dt className="text-12 text-text-secondary">{it.label}</dt>
          <dd className="text-14 text-text-primary">{it.value.kind === "text" ? it.value.value : <Num value={it.value} />}</dd>
          {it.src && <dd><Provenance sourceId={it.src.sourceId} asOf={it.src.asOf} /></dd>}
        </div>
      ))}
    </dl>
  );
}

function RelationshipGraph({ name, rels }: { name: string; rels: AssetRelationship[] }) {
  const n = rels.length;
  const W = 320, H = 220, cx = W / 2, cy = H / 2, R = 80;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-md" role="img" aria-label={`Relationship graph for ${name}. The list beside it contains the same information.`}>
      {rels.map((r, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
        return (
          <g key={`${r.targetName}-${i}`}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--border-strong)" strokeWidth={1} strokeDasharray={r.kind === "investor" ? "3 3" : undefined} />
            <circle cx={x} cy={y} r={5} fill="var(--surface-raised)" stroke="var(--chart-context-1)" />
            <text x={x} y={y + (y > cy ? 18 : -10)} textAnchor="middle" fontSize={11} fill="var(--text-secondary)">{r.targetName.length > 20 ? `${r.targetName.slice(0, 18)}…` : r.targetName}</text>
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={8} fill="var(--accent)" />
      <text x={cx} y={cy + 24} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--text-primary)">{name.length > 24 ? `${name.slice(0, 22)}…` : name}</text>
    </svg>
  );
}

function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} headingLevel="h3" {...(actions ? { actions } : {})} />
      <CardBody>{children}</CardBody>
    </Card>
  );
}

export function AssetView({ id }: { id: AssetId }) {
  const { data: a, isLoading, isError, refetch } = useAsset(id);
  const { data: brief } = useBrief(id);
  const { data: rels } = useRelationships(id);
  const { data: events } = useAssetEvents(id);
  const { data: sources } = useSources();
  const { data: watch } = useWatchlist();
  const { data: user } = useUser();
  const { data: positions } = usePositions();
  const toggle = useToggleWatchlist();
  const toast = useToast();
  const router = useAppRouter();
  const { now } = useFormatPrefs();
  const [briefOpen, setBriefOpen] = useState(false);
  const [ticket, setTicket] = useState<null | "buy" | "sell">(null);
  const setView = useContextStore((s) => s.setView);
  useEffect(() => {
    if (a) setView({ kind: "asset", assetId: a.id, label: a.name });
  }, [a, setView]);

  if (isLoading) return <Page><LoadingBlock rows={8} /></Page>;
  if (isError) return <Page><ErrorState onRetry={() => void refetch()} /></Page>;
  if (!a) return <Page><EmptyState title="Asset not found" body={<AppLink href="/explore" className="text-accent-text underline">Browse assets</AppLink>} /></Page>;

  const ctx = { kind: "asset" as const, assetId: a.id, label: a.name };
  const { price, change1d } = headlineOf(a);
  const s = summaryOf(a);
  const watching = watch?.includes(a.id) ?? false;
  const restricted = user?.residency && a.restrictedIn?.includes(user.residency);
  const held = positions?.find((p) => p.assetId === a.id);
  const vol = volatilityOf(a);
  const staleness = formatAsOf(price.asOf, { now, staleAfterMinutes: a.class === "real_estate" || a.class === "private_company" ? 90 * 24 * 60 : 24 * 60 });
  const usedSources = (sources ?? []).filter((x) => a.sourceIds.includes(x.id));
  const priceLabel = a.class === "bond" ? "Clean price (per 100 nominal)" : a.class === "etf" ? "NAV" : a.class === "private_company" ? "Last valuation" : a.class === "real_estate" ? "Estimated value" : "Last price";

  return (
    <Page>
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2 text-13 text-text-muted">
          <AppLink href="/explore" className="hover:text-text-primary">Explore</AppLink><ChevronRight className="size-3.5" strokeWidth={1.5} aria-hidden /><span>{a.name}</span>
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-24 font-semibold text-text-primary">{a.name}</h1>
            <div className="flex flex-wrap items-center gap-2 text-13 text-text-secondary">
              <span className="font-mono">{a.identifier.value}</span>
              <AssetClassTag assetClass={a.class} />
              {a.market && <span>{a.market}</span>}
              <Badge>{a.currency}</Badge>
              <SampleDataLabel />
              <AsOf asOf={a.asOf} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={async () => { await toggle.mutateAsync({ id: a.id, on: !watching }); toast({ title: watching ? "Removed from watchlist" : "Added to watchlist" }); }} aria-pressed={watching}>
              {watching ? <BookmarkCheck strokeWidth={1.5} aria-hidden /> : <Bookmark strokeWidth={1.5} aria-hidden />}{watching ? "On watchlist" : "Add to watchlist"}
            </Button>
            <Button onClick={() => router.push(`/compare?ids=${a.id}`)}><Columns3 strokeWidth={1.5} aria-hidden />Compare</Button>
            <Button onClick={() => router.push(`/strategies/new?asset=${a.id}`)}><Workflow strokeWidth={1.5} aria-hidden />Draft strategy</Button>
            {(a.class === "private_company" || a.class === "real_estate") ? (
              <Button variant="primary" onClick={() => setTicket("buy")}><ArrowUpRight strokeWidth={1.5} aria-hidden />Request subscription</Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => setTicket("buy")}><ArrowUpRight strokeWidth={1.5} aria-hidden />Simulate buy</Button>
                <Button onClick={() => setTicket("sell")} disabled={!held}><ArrowDownRight strokeWidth={1.5} aria-hidden />Simulate sell</Button>
              </>
            )}
          </div>
        </div>
        {restricted && <StaleBanner>This asset class is not available for your residency ({user?.residency}). Information is shown for reference only.</StaleBanner>}
        {staleness.isStale && a.class !== "real_estate" && a.class !== "private_company" && <StaleBanner>Price last updated {staleness.relative}.</StaleBanner>}
      </header>

      <Card>
        <CardBody className="grid grid-cols-2 gap-6 md:grid-cols-4">
          <StatValue size="lg" className="col-span-2" label={priceLabel} value={{ kind: "money", value: price.value, compact: a.class === "real_estate" || a.class === "private_company" }} {...(change1d ? { delta: { kind: "pct" as const, value: change1d.value }, deltaLabel: "1 day" } : {})} sourceId={price.sourceId} asOf={price.asOf} />
          {s.yield && <StatValue label="Yield" value={{ kind: "pct", value: s.yield.value }} sourceId={s.yield.sourceId} asOf={s.yield.asOf} />}
          {held && <StatValue label="Your position" value={{ kind: "money", value: held.marketValueBase }} footnote={`${formatPct(held.weight, { digits: 1 })} of portfolio`} />}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="AI brief" description="Summary first; expand for the reasoning." actions={<AskAboutThis context={ctx} />} />
        <CardBody className="flex flex-col gap-3">
          {!brief ? <LoadingBlock rows={2} /> : (
            <>
              {brief.blocks.filter((b) => b.type === "summary").map((b) => <p key={b.id} className="text-14 text-text-primary">{"text" in b ? b.text : null}</p>)}
              <div>
                <Button size="sm" variant="ghost" aria-expanded={briefOpen} onClick={() => setBriefOpen((v) => !v)}>
                  <ChevronRight className={briefOpen ? "rotate-90" : ""} strokeWidth={1.5} aria-hidden />{briefOpen ? "Hide reasoning" : "Show reasoning"}
                </Button>
              </div>
              {briefOpen && brief.blocks.filter((b) => b.type === "inference").map((b) => b.type === "inference" && <InferenceBlock key={b.id} confidence={b.confidence} reason={b.reason}>{b.text}</InferenceBlock>)}
              <DisclaimerLine />
            </>
          )}
        </CardBody>
      </Card>

      {ticket && <OrderTicket key={ticket} asset={a} side={ticket} open={!!ticket} onOpenChange={(v) => !v && setTicket(null)} />}

      <Tabs defaultValue="overview">
        <TabsList aria-label="Asset sections">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="risks">Risks</TabsTrigger>
          <TabsTrigger value="relationships">Relationships</TabsTrigger>
          <TabsTrigger value="news">News & Events</TabsTrigger>
          <TabsTrigger value="passport">Passport</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="tax">Tax</TabsTrigger>
          <TabsTrigger value="sources">Sources</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="flex flex-col gap-4">
          <Section title="About"><p className="text-14 text-text-secondary">{a.description}</p></Section>
          {a.class !== "private_company" && (
            <Section title="Price history" actions={<AskAboutThis context={{ ...ctx, label: `${a.name} price history` }} />}>
              <AssetPriceChart id={a.id} name={a.name} units={`${a.currency}${a.class === "bond" ? " per 100 nominal" : ""}`} />
            </Section>
          )}
        </TabsContent>
        <TabsContent value="financials">
          <Section title="Key figures" actions={<AskAboutThis context={{ ...ctx, label: `${a.name} key figures` }} />}><MetricGrid items={metrics(a)} /></Section>
        </TabsContent>
        <TabsContent value="risks">
          <Section title="Risk flags">
            <ul className="flex flex-col gap-3">
              {vol && <li><RiskFlag severity={vol.value > 0.3 ? "high" : vol.value > 0.15 ? "medium" : "low"}>30-day volatility is <Num value={{ kind: "pct", value: vol.value, digits: 1 }} />.</RiskFlag></li>}
              {(a.class === "private_company" || a.class === "real_estate") && <li><RiskFlag severity="medium">Illiquid: valued periodically, not traded daily.</RiskFlag></li>}
              {a.class === "bond" && <li><RiskFlag severity={a.bond.duration.value > 5 ? "medium" : "low"}>Duration of {formatNumber(a.bond.duration.value, { digits: 1 })} years: a 1 point rise in yields lowers the price by roughly that percentage.</RiskFlag></li>}
              {held && held.weight > 0.1 && <li><RiskFlag severity="high">Position exceeds your 10% single-position limit.</RiskFlag></li>}
              {a.currency !== "USD" && <li><RiskFlag severity="low">Priced in {a.currency}; returns in USD include exchange-rate moves.</RiskFlag></li>}
              {a.restrictedIn?.length ? <li><RiskFlag severity="low">Not covered for residents of {a.restrictedIn.join(", ")}.</RiskFlag></li> : null}
            </ul>
          </Section>
        </TabsContent>
        <TabsContent value="relationships">
          <Section title="Asset graph (preview)">
            {!rels ? <LoadingBlock rows={3} /> : rels.length === 0 ? <EmptyState title="No relationships recorded" /> : (
              <div className="grid items-start gap-6 lg:grid-cols-2">
                <RelationshipGraph name={a.name} rels={rels} />
                <ul className="flex flex-col gap-2">
                  {rels.map((r, i) => (
                    <li key={`${r.targetName}-${i}`} className="flex flex-col gap-1 border-b border-border pb-2 last:border-b-0">
                      <span className="flex flex-wrap items-center gap-2 text-14">
                        <Badge>{r.kind}</Badge>
                        {r.targetAssetId ? <AppLink href={`/assets/${r.targetAssetId}`} className="text-text-primary hover:underline">{r.targetName}</AppLink> : <span>{r.targetName}</span>}
                      </span>
                      <span className="text-13 text-text-secondary">{r.note}</span>
                      <Provenance sourceId={r.sourceId} asOf={r.asOf} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
        </TabsContent>
        <TabsContent value="news">
          <Section title="News and events">
            {!events ? <LoadingBlock rows={3} /> : events.items.length === 0 ? <EmptyState title="No recent events" /> : (
              <ol className="flex flex-col gap-3">
                {events.items.map((e) => (
                  <li key={e.id} className="flex flex-col gap-1 border-b border-border pb-3 last:border-b-0">
                    <span className="flex flex-wrap items-center gap-2"><Badge>{e.kind.replace("_", " ")}</Badge><span className="text-14 font-medium text-text-primary">{e.title}</span></span>
                    <span className="text-13 text-text-secondary">{e.summary}</span>
                    <Provenance sourceId={e.sourceId} asOf={e.at as ISODateTime} />
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </TabsContent>
        <TabsContent value="passport"><PassportPanel id={a.id} /></TabsContent>
        <TabsContent value="documents"><DocumentsPanel id={a.id} /></TabsContent>
        <TabsContent value="tax"><TaxEstimateCard asset={a} {...(held ? { defaultGain: Math.max(0, toMajor(held.unrealizedPnlBase)) } : {})} /></TabsContent>
        <TabsContent value="sources">
          <Section title="Sources used on this page">
            <ul className="flex flex-col gap-3">
              {usedSources.map((src) => (
                <li key={src.id} className="flex flex-col gap-1">
                  <SourceChip sourceId={src.id} />
                  <span className="text-13 text-text-secondary">{src.description}</span>
                </li>
              ))}
            </ul>
          </Section>
        </TabsContent>
      </Tabs>
    </Page>
  );
}

