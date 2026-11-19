"use client";

import { Columns3, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AskAboutThis, AssetClassTag, SampleDataLabel } from "@/components/domain/tags";
import { Delta, Num } from "@/components/domain/values";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { DataTable, type DataColumn } from "@/components/ui/table";
import { useAssetSearch } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { useAppRouter } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import { LayoutGrid, Rows3 } from "lucide-react";
import { PassportCard } from "./passport-card";
import { ASSET_CLASSES, ccy, ratio, type AssetClass, type AssetQuery, type AssetSummary, type Region, type VolatilityBucket } from "@/types";

const REGIONS: Region[] = ["North America", "Europe", "Middle East", "Global"];

export function ExploreView() {
  const [text, setText] = useState("");
  const [classes, setClasses] = useState<AssetClass[]>([]);
  const [region, setRegion] = useState("any");
  const [currency, setCurrency] = useState("any");
  const [minYield, setMinYield] = useState("any");
  const [vol, setVol] = useState<VolatilityBucket[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView2] = useState<"table" | "cards">("table");
  const router = useAppRouter();
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/explore", label: "Explore" }), [setView]);

  const query: AssetQuery = useMemo(
    () => ({
      ...(text ? { text } : {}),
      ...(classes.length ? { classes } : {}),
      ...(region !== "any" ? { regions: [region as Region] } : {}),
      ...(currency !== "any" ? { currencies: [ccy(currency)] } : {}),
      ...(minYield !== "any" ? { minYield: ratio(Number(minYield)) } : {}),
      ...(vol.length ? { volatility: vol } : {}),
    }),
    [text, classes, region, currency, minYield, vol],
  );
  const { data, isLoading, isError, refetch } = useAssetSearch(query);

  const columns: DataColumn<AssetSummary>[] = useMemo(
    () => [
      { id: "sel", header: "Compare", cell: (a) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={selected.includes(a.id)}
            disabled={!selected.includes(a.id) && selected.length >= 4}
            onCheckedChange={(v) => setSelected((s) => (v ? [...s, a.id] : s.filter((x) => x !== a.id)))}
            label={<span className="sr-only">Select {a.name} for comparison</span>}
          />
        </span>
      ) },
      { id: "name", header: "Asset", primary: true, sortValue: (a) => a.name, cell: (a) => (
        <span className="flex flex-col"><span className="text-text-primary">{a.name}</span><span className="font-mono text-12 text-text-muted">{a.identifier.value}</span></span>
      ) },
      { id: "class", header: "Class", sortValue: (a) => a.class, cell: (a) => <AssetClassTag assetClass={a.class} /> },
      { id: "region", header: "Region", hideable: true, sortValue: (a) => a.region, cell: (a) => <span className="text-text-secondary">{a.region}</span> },
      { id: "price", header: "Price / value", align: "right", sortValue: (a) => a.headline.value.minor, cell: (a) => <Num value={{ kind: "money", value: a.headline.value, compact: a.class === "private_company" || a.class === "real_estate" }} /> },
      { id: "chg", header: "1D", align: "right", sortValue: (a) => a.change1d?.value ?? null, cell: (a) => (a.change1d ? <Delta value={{ kind: "pct", value: a.change1d.value }} size="sm" /> : <span className="text-text-muted">Not traded</span>) },
      { id: "yield", header: "Yield", align: "right", sortValue: (a) => a.yield?.value ?? null, cell: (a) => (a.yield ? <Num value={{ kind: "pct", value: a.yield.value }} /> : <span className="text-text-muted">None</span>) },
      { id: "vol", header: "Volatility", hideable: true, sortValue: (a) => a.volatility ?? null, cell: (a) => (a.volatility ? <Badge>{a.volatility}</Badge> : <span className="text-text-muted">Not measured</span>) },
    ],
    [selected],
  );

  return (
    <Page wide>
      <PageHeader
        title="Explore"
        description="Screen the sample universe of 30 fictional assets across six classes."
        meta={<SampleDataLabel />}
        actions={
          <>
            <AskAboutThis context={{ kind: "view", route: "/explore", label: "Explore results" }} />
            <Button variant="primary" disabled={selected.length < 2} onClick={() => router.push(`/compare?ids=${selected.join(",")}`)}>
              <Columns3 strokeWidth={1.5} aria-hidden />Compare {selected.length > 0 ? `(${selected.length})` : ""}
            </Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <section aria-label="Filters" className="flex flex-col gap-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} aria-hidden />
            <Input aria-label="Search by name or identifier" placeholder="Search name or ticker" value={text} onChange={(e) => setText(e.target.value)} className="pl-9" />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-13 font-medium">Asset class</legend>
            {ASSET_CLASSES.map((c) => <Checkbox key={c} checked={classes.includes(c)} onCheckedChange={(v) => setClasses((s) => (v ? [...s, c] : s.filter((x) => x !== c)))} label={t.assetClass[c]} />)}
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-13 font-medium">Volatility</legend>
            {(["low", "moderate", "high"] as const).map((v) => <Checkbox key={v} checked={vol.includes(v)} onCheckedChange={(on) => setVol((s) => (on ? [...s, v] : s.filter((x) => x !== v)))} label={v[0]!.toUpperCase() + v.slice(1)} />)}
          </fieldset>
          <Select aria-label="Region" value={region} onValueChange={setRegion} options={[{ value: "any", label: "Any region" }, ...REGIONS.map((r) => ({ value: r, label: r }))]} />
          <Select aria-label="Currency" value={currency} onValueChange={setCurrency} options={[{ value: "any", label: "Any currency" }, ...["USD", "GBP", "AED", "SAR"].map((c) => ({ value: c, label: c }))]} />
          <Select aria-label="Minimum yield" value={minYield} onValueChange={setMinYield} options={[{ value: "any", label: "Any yield" }, { value: "0.02", label: "Yield above 2%" }, { value: "0.04", label: "Yield above 4%" }, { value: "0.05", label: "Yield above 5%" }]} />
          <Button variant="ghost" onClick={() => { setText(""); setClasses([]); setRegion("any"); setCurrency("any"); setMinYield("any"); setVol([]); }}>Reset filters</Button>
        </section>
        <section aria-label="Results" className="min-w-0">
          <div role="group" aria-label="View" className="mb-3 inline-flex rounded-sm border border-border-strong p-0.5">
            {([["table", "Table", <Rows3 key="t" className="size-4" strokeWidth={1.5} aria-hidden />], ["cards", "Asset cards", <LayoutGrid key="c" className="size-4" strokeWidth={1.5} aria-hidden />]] as const).map(([v, label, icon]) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView2(v)} className={view === v ? "inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-accent-subtle px-3 text-13 font-medium text-text-primary" : "inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-13 text-text-secondary hover:text-text-primary"}>{icon}{label}</button>
            ))}
          </div>
          {isLoading ? <LoadingBlock rows={8} /> : isError || !data ? <ErrorState onRetry={() => void refetch()} /> : view === "cards" ? (
            data.items.length === 0 ? <EmptyState title="No assets match" /> : <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{data.items.map((a) => <li key={a.id}><PassportCard a={a} /></li>)}</ul>
          ) : (
            <DataTable
              data={data.items}
              columns={columns}
              caption="Screening results"
              getRowId={(a) => a.id}
              onRowClick={(a) => router.push(`/assets/${a.id}`)}
              toolbar={<span className="text-13 text-text-secondary">{data.total} results{selected.length ? `, ${selected.length} selected (max 4)` : ""}</span>}
              emptyState={<EmptyState title="No assets match" body="Loosen a filter, or ask the assistant to screen with different criteria." />}
            />
          )}
        </section>
      </div>
    </Page>
  );
}
