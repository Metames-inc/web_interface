"use client";

/**
 * Living design system (brief 4.8). Every component, every state, both themes side by side.
 * Specimens use fixture data directly — this is a reference route, not a product screen.
 */
import { BookOpen, LayoutDashboard, LineChart, MoreHorizontal, Plus, Settings, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { LineChartMini } from "@/components/charts/chart-frame";
import { AsOf, Provenance, SourceChip } from "@/components/domain/provenance";
import {
  AskAboutThis,
  AssetClassTag,
  ConfidenceTag,
  ContextChip,
  DisclaimerLine,
  FactBlock,
  InferenceBlock,
  RiskFlag,
  SampleDataLabel,
  SimulationBadge,
  StatusTimeline,
} from "@/components/domain/tags";
import { Delta, Num, StatValue } from "@/components/domain/values";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { Checkbox, Switch } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { CommandBar } from "@/components/ui/command-bar";
import { DialogContent, DialogRoot, DialogTrigger } from "@/components/ui/dialog";
import { SheetContent } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { LoadingBlock, Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, InsufficientEvidenceState, StaleBanner } from "@/components/ui/states";
import { DataTable, type DataColumn } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { MOCK_NOW_ISO, daysAgo, minutesAgo } from "@/lib/data/mock/clock";
import { assets } from "@/lib/data/mock/fixtures/assets";
import { portfolio, positions } from "@/lib/data/mock/fixtures/portfolio";
import { SRC } from "@/lib/data/mock/fixtures/sources";
import { fromMajor } from "@/lib/money/money";
import { useUiStore } from "@/stores/ui.store";
import { useContextStore } from "@/stores/context.store";
import { ASSET_CLASSES, type AssetId, type Position } from "@/types";
import { ccy } from "@/types/money";
import { STRATEGY_STATUSES } from "@/types/strategy";
import { Dialog as D } from "radix-ui";

const USD = ccy("USD");

/* ---------- layout helpers ---------- */

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="flex scroll-mt-20 flex-col gap-4">
      <div>
        <h2 id={`${id}-h`} className="text-20 font-semibold text-text-primary">
          {title}
        </h2>
        {description && <p className="mt-1 max-w-3xl text-14 text-text-secondary">{description}</p>}
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

/** Renders the same specimen in dark and light, side by side (stacked on narrow screens). */
function Specimen({ title, note, children }: { title: string; note?: string; children: (theme: "dark" | "light") => ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className="text-14 font-medium text-text-primary">{title}</h3>
        {note && <p className="text-12 text-text-muted">{note}</p>}
      </div>
      <div className="grid gap-px overflow-hidden rounded-md border border-border-strong bg-border-strong lg:grid-cols-2">
        {(["dark", "light"] as const).map((th) => (
          <div key={th} data-theme={th} className="flex min-w-0 flex-col gap-3 bg-bg p-4 text-text-primary">
            <span className="text-12 text-text-muted">{th === "dark" ? "Dark" : "Light"}</span>
            {children(th)}
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-12 text-text-muted">{label}</span>}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/* ---------- foundations ---------- */

const SEMANTIC = [
  "bg", "surface", "surface-raised", "surface-hover", "border", "border-strong",
  "text-primary", "text-secondary", "text-muted",
  "accent", "accent-fill", "accent-subtle", "accent-text",
  "positive", "negative", "warning", "info", "simulation", "focus-ring",
  "chart-focus", "chart-context-1", "chart-context-2", "chart-context-3",
] as const;

function Swatches() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {SEMANTIC.map((name) => (
        <div key={name} className="flex items-center gap-2">
          <span className="size-6 shrink-0 rounded-sm border border-border-strong" style={{ background: `var(--${name})` }} aria-hidden />
          <span className="truncate font-mono text-12 text-text-secondary">{name}</span>
        </div>
      ))}
    </div>
  );
}

const TYPE_SCALE = [
  ["text-40", "40 / Display"],
  ["text-32", "32 / Page title"],
  ["text-24", "24 / Section"],
  ["text-20", "20 / Subsection"],
  ["text-16", "16 / Lead"],
  ["text-14", "14 / Body (default)"],
  ["text-13", "13 / Secondary"],
  ["text-12", "12 / Caption"],
] as const;

/* ---------- table specimen ---------- */

function usePositionColumns(): DataColumn<Position>[] {
  return useMemo(
    () => [
      { id: "name", header: "Asset", primary: true, sortValue: (p) => p.name, cell: (p) => (
          <span className="flex flex-col">
            <span className="text-text-primary">{p.name}</span>
            <span className="font-mono text-12 text-text-muted">{p.symbol}</span>
          </span>
        ) },
      { id: "class", header: "Class", hideable: true, sortValue: (p) => p.assetClass, cell: (p) => <AssetClassTag assetClass={p.assetClass} /> },
      { id: "qty", header: "Quantity", align: "right", hideable: true, defaultHidden: true, sortValue: (p) => Number(p.quantity.value), cell: (p) => <Num value={{ kind: "quantity", value: p.quantity }} /> },
      { id: "price", header: "Price", align: "right", hideable: true, sortValue: (p) => p.price.value.minor, cell: (p) => <Num value={{ kind: "money", value: p.price.value }} /> },
      { id: "value", header: "Value (USD)", align: "right", sortValue: (p) => p.marketValueBase.minor, cell: (p) => <Num value={{ kind: "money", value: p.marketValueBase, compact: true }} /> },
      { id: "weight", header: "Weight", align: "right", sortValue: (p) => p.weight, cell: (p) => <Num value={{ kind: "pct", value: p.weight, digits: 1 }} /> },
      { id: "chg", header: "1D", align: "right", sortValue: (p) => p.change1d, cell: (p) => <Delta value={{ kind: "pct", value: p.change1d }} size="sm" /> },
      { id: "pnl", header: "Unrealised P&L", align: "right", hideable: true, sortValue: (p) => p.unrealizedPnlPct, cell: (p) => <Delta value={{ kind: "pct", value: p.unrealizedPnlPct }} size="sm" /> },
    ],
    [],
  );
}

/* ---------- interactive specimens ---------- */

function FormSpecimens() {
  const [sel, setSel] = useState<string | undefined>("USD");
  const [combo, setCombo] = useState<string | null>(null);
  const [cb, setCb] = useState(true);
  const [sw, setSw] = useState(true);
  const opts = assets.slice(0, 12).map((a) => ({ value: a.id, label: a.name, hint: a.identifier.value }));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Default input" hint="Hint text explains the expected format.">
        {({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} placeholder="e.g. 100" />}
      </Field>
      <Field label="Invalid input" error="Enter a positive number.">
        {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} defaultValue="-5" />}
      </Field>
      <Field label="Disabled input">{({ id }) => <Input id={id} disabled defaultValue="Read only" />}</Field>
      <Field label="Textarea">{({ id }) => <Textarea id={id} placeholder="Describe what to simulate" />}</Field>
      <Field label="Select">
        {({ id, describedBy }) => (
          <Select id={id} aria-describedby={describedBy} value={sel} onValueChange={setSel} options={[{ value: "USD", label: "USD" }, { value: "GBP", label: "GBP" }, { value: "AED", label: "AED" }, { value: "SAR", label: "SAR", disabled: true }]} />
        )}
      </Field>
      <Field label="Combobox (asset picker)">
        {({ id }) => <Combobox id={id} value={combo} onValueChange={setCombo} options={opts} placeholder="Choose an asset" searchPlaceholder="Search assets" />}
      </Field>
      <div className="flex flex-col gap-2">
        <Checkbox checked={cb} onCheckedChange={setCb} label="Checkbox" description="With a description." />
        <Checkbox checked="indeterminate" onCheckedChange={() => {}} label="Indeterminate" />
        <Checkbox checked={false} onCheckedChange={() => {}} label="Disabled" disabled />
      </div>
      <div className="flex flex-col gap-3">
        <Switch checked={sw} onCheckedChange={setSw} label="Use portfolio data" description="State is shown in text as well." />
        <Switch checked={false} onCheckedChange={() => {}} label="Disabled switch" disabled />
      </div>
    </div>
  );
}

function OverlaySpecimens() {
  const toast = useToast();
  const [cmd, setCmd] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <Row>
        <DialogRoot>
          <DialogTrigger asChild>
            <Button>Open dialog</Button>
          </DialogTrigger>
          <DialogContent
            title="Cancel simulated strategy"
            description="The strategy stops monitoring immediately. This cannot be undone."
            footer={
              <>
                <D.Close asChild>
                  <Button variant="ghost">Keep strategy</Button>
                </D.Close>
                <D.Close asChild>
                  <Button variant="destructive">Cancel strategy</Button>
                </D.Close>
              </>
            }
          />
        </DialogRoot>
        <DialogRoot>
          <DialogTrigger asChild>
            <Button>Open sheet</Button>
          </DialogTrigger>
          <SheetContent title="Audit event" description="au_050 · strategy.authorize">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-13">
              <dt className="text-text-muted">Actor</dt>
              <dd>User</dd>
              <dt className="text-text-muted">Status</dt>
              <dd>Success</dd>
            </dl>
          </SheetContent>
        </DialogRoot>
        <PopoverRoot>
          <PopoverTrigger asChild>
            <Button>Open popover</Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Methodology">
            <p className="text-13 text-text-secondary">Methodology details appear in popovers like this.</p>
          </PopoverContent>
        </PopoverRoot>
        <Tooltip content="Tooltips supplement visible labels.">
          <Button variant="ghost">Hover or focus for tooltip</Button>
        </Tooltip>
        <Button
          onClick={() =>
            toast({ title: "Memory item deleted", description: "It will no longer be used.", action: { label: "Undo", onClick: () => toast({ title: "Restored" }) } })
          }
        >
          Show toast
        </Button>
        <Button variant="primary" onClick={() => setCmd(true)}>
          Open command bar
        </Button>
      </Row>
      {asked && <p className="text-13 text-text-secondary">Command bar sent to assistant: “{asked}” (routing arrives in Phase 2).</p>}
      <CommandBar
        open={cmd}
        onOpenChange={setCmd}
        contextLabel="Design system"
        onAsk={setAsked}
        items={[
          { id: "nav-portfolio", group: "Go to", label: "Portfolio", icon: <LayoutDashboard strokeWidth={1.5} />, onSelect: () => {} },
          { id: "nav-explore", group: "Go to", label: "Explore", icon: <LineChart strokeWidth={1.5} />, onSelect: () => {} },
          { id: "nav-settings", group: "Go to", label: "Settings", icon: <Settings strokeWidth={1.5} />, onSelect: () => {} },
          { id: "help", group: "Help", label: "Disclaimers", icon: <BookOpen strokeWidth={1.5} />, onSelect: () => {} },
        ]}
      />
    </div>
  );
}

function AttachedContext() {
  const attached = useContextStore((s) => s.attached);
  const detach = useContextStore((s) => s.detach);
  if (!attached.length) return <p className="text-12 text-text-muted">Nothing attached yet. Use “Ask about this”.</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {attached.map((c, i) => (
        <ContextChip key={`${c.kind}-${i}`} context={c} onRemove={() => detach(i)} />
      ))}
    </div>
  );
}


// Deterministic illustrative series; product charts read from AssetRepository.getSeries.
const SERIES = (() => {
  const out: { t: string; v: number }[] = [];
  let v = 128;
  for (let i = 0; i < 30; i++) {
    v = v * (1 + Math.sin(i * 1.7) * 0.012 + 0.004);
    out.push({ t: new Date(Date.UTC(2026, 9, 2 + i)).toISOString().slice(0, 10), v: Number(v.toFixed(2)) });
  }
  return out;
})();
const BENCH = SERIES.map((p, i) => ({ t: p.t, v: Number((128 * (1 + i * 0.003)).toFixed(2)) }));

/* ---------- page ---------- */

const NAV = [
  ["foundations", "Foundations"],
  ["actions", "Actions"],
  ["forms", "Forms"],
  ["display", "Display"],
  ["table", "Table"],
  ["overlays", "Overlays"],
  ["states", "States"],
  ["data", "Data & provenance"],
  ["ai", "AI output"],
  ["strategy", "Strategy & risk"],
  ["charts", "Charts"],
] as const;

export function DesignSystemGallery() {
  const { theme, density, setTheme, setDensity } = useUiStore();
  const columns = usePositionColumns();
  const nvli = assets.find((a) => a.id === "eq_nvli")!;

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 border-b border-border bg-bg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-sm">
              <Logo />
            </Link>
            <span className="text-14 text-text-secondary">Design system</span>
            <SimulationBadge />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select aria-label="Theme" value={theme} onValueChange={(v) => setTheme(v as "dark" | "light")} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} className="w-28" />
            <Select aria-label="Density" value={density} onValueChange={(v) => setDensity(v as "comfortable" | "compact")} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} className="w-36" />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-8">
        <nav aria-label="Design system sections" className="sticky top-20 hidden h-fit w-44 shrink-0 lg:block">
          <ul className="flex flex-col gap-0.5">
            {NAV.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-sm px-2 py-1 text-13 text-text-secondary hover:bg-surface-hover hover:text-text-primary">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main id="main" className="flex min-w-0 flex-1 flex-col gap-12">
          <div>
            <h1 className="text-32 font-semibold text-text-primary">Design system</h1>
            <p className="mt-2 max-w-3xl text-14 text-text-secondary">
              Every component in every state, in both themes. The page theme and density controls above apply globally; each specimen also renders in both themes side by side.
              Colour values come only from semantic tokens and are checked by the contrast gate.
            </p>
          </div>

          <Section id="foundations" title="Foundations" description="90% neutral, 10% signal. Electric Blue is reserved for focus, active state, the primary action and the single focus series in a chart.">
            <Specimen title="Semantic tokens">{() => <Swatches />}</Specimen>
            <Specimen title="Type scale" note="Inter 400 / 500 / 600; Geist Mono for identifiers. Numbers use tabular figures.">
              {() => (
                <div className="flex flex-col gap-1">
                  {TYPE_SCALE.map(([cls, label]) => (
                    <div key={cls} className="flex items-baseline gap-3">
                      <span className="w-36 shrink-0 font-mono text-12 text-text-muted">{label}</span>
                      <span className={`${cls} truncate text-text-primary`}>Intelligence for Capital</span>
                    </div>
                  ))}
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="w-36 shrink-0 font-mono text-12 text-text-muted">Mono / identifiers</span>
                    <span className="font-mono text-14">NVLI · XS0000000A31</span>
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="w-36 shrink-0 font-mono text-12 text-text-muted">Tabular figures</span>
                    <span className="flex flex-col text-right">
                      <Num value={{ kind: "money", value: fromMajor(1111.11, USD) }} />
                      <Num value={{ kind: "money", value: fromMajor(88888.88, USD) }} />
                    </span>
                  </div>
                </div>
              )}
            </Specimen>
            <Specimen title="Spacing, radius, elevation" note="4px grid; radius 6 / 8; hairline borders instead of shadows.">
              {() => (
                <div className="flex flex-wrap items-end gap-4">
                  {[1, 2, 3, 4, 6, 8, 12].map((n) => (
                    <div key={n} className="flex flex-col items-center gap-1">
                      <span className="block bg-accent" style={{ width: n * 4, height: n * 4 }} aria-hidden />
                      <span className="font-mono text-12 text-text-muted">{n * 4}</span>
                    </div>
                  ))}
                  <span className="rounded-sm border border-border-strong px-3 py-2 text-12">radius 6</span>
                  <span className="rounded-md border border-border-strong px-3 py-2 text-12">radius 8</span>
                </div>
              )}
            </Specimen>
          </Section>

          <Section id="actions" title="Actions">
            <Specimen title="Button" note="Variants × states. Copy rule: Simulate, Draft strategy, Authorize simulation — never Buy now or Trade.">
              {() => (
                <>
                  <Row label="Default">
                    <Button variant="primary">Authorize simulation</Button>
                    <Button>Draft strategy</Button>
                    <Button variant="ghost">Compare</Button>
                    <Button variant="destructive">Cancel strategy</Button>
                    <Button variant="link">View methodology</Button>
                  </Row>
                  <Row label="Small">
                    <Button size="sm" variant="primary">Simulate</Button>
                    <Button size="sm">Add to watchlist</Button>
                    <Button size="sm" variant="ghost">Dismiss</Button>
                  </Row>
                  <Row label="Disabled and loading">
                    <Button variant="primary" disabled>Authorize simulation</Button>
                    <Button disabled>Disabled</Button>
                    <Button variant="primary" loading>Validating</Button>
                    <Button loading>Exporting</Button>
                  </Row>
                </>
              )}
            </Specimen>
            <Specimen title="IconButton" note="Accessible name is required by type and shown as a tooltip.">
              {() => (
                <Row>
                  <IconButton label="Add" icon={<Plus strokeWidth={1.5} />} />
                  <IconButton label="More actions" icon={<MoreHorizontal strokeWidth={1.5} />} variant="secondary" />
                  <IconButton label="Delete" icon={<Trash2 strokeWidth={1.5} />} variant="destructive" />
                  <IconButton label="Settings" icon={<Settings strokeWidth={1.5} />} size="sm" />
                  <IconButton label="Disabled" icon={<Plus strokeWidth={1.5} />} disabled />
                </Row>
              )}
            </Specimen>
          </Section>

          <Section id="forms" title="Forms">
            <Specimen title="Inputs, select, combobox, checkbox, switch">{() => <FormSpecimens />}</Specimen>
          </Section>

          <Section id="display" title="Display">
            <Specimen title="Badge" note="Meaning is always in the text; colour is secondary.">
              {() => (
                <Row>
                  <Badge>Neutral</Badge>
                  <Badge tone="accent">Active</Badge>
                  <Badge tone="positive">Passed</Badge>
                  <Badge tone="negative">Failed</Badge>
                  <Badge tone="warning">Needs input</Badge>
                  <Badge tone="info">Info</Badge>
                  <SimulationBadge />
                  <SampleDataLabel />
                </Row>
              )}
            </Specimen>
            <Specimen title="Asset class tags">{() => <Row>{ASSET_CLASSES.map((c) => <AssetClassTag key={c} assetClass={c} />)}</Row>}</Specimen>
            <Specimen title="Card">
              {(th) => (
                <Card>
                  <CardHeader title="Exposure by currency" description="Share of total portfolio value" actions={<AskAboutThis context={{ kind: "portfolio", portfolioId: portfolio.id, label: `Currency exposure (${th})`, slice: "currency" }} />} headingLevel="h4" />
                  <CardBody>
                    <p className="text-14 text-text-secondary">Card body content. Hairline border, no shadow.</p>
                  </CardBody>
                  <CardFooter>
                    <Provenance sourceId={SRC.model} asOf={MOCK_NOW_ISO} />
                  </CardFooter>
                </Card>
              )}
            </Specimen>
            <Specimen title="Tabs">
              {() => (
                <Tabs defaultValue="overview">
                  <TabsList aria-label="Asset sections">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="financials">Financials</TabsTrigger>
                    <TabsTrigger value="risks">Risks</TabsTrigger>
                    <TabsTrigger value="sources">Sources</TabsTrigger>
                  </TabsList>
                  <TabsContent value="overview"><p className="text-14 text-text-secondary">Overview panel.</p></TabsContent>
                  <TabsContent value="financials"><p className="text-14 text-text-secondary">Financials panel.</p></TabsContent>
                  <TabsContent value="risks"><p className="text-14 text-text-secondary">Risks panel.</p></TabsContent>
                  <TabsContent value="sources"><p className="text-14 text-text-secondary">Sources panel.</p></TabsContent>
                </Tabs>
              )}
            </Specimen>
          </Section>

          <Section id="table" title="Table" description="Dense, sortable, configurable columns, numeric columns right-aligned with tabular figures. Collapses into cards below 768px.">
            <Specimen title="Positions (sample portfolio)">
              {() => <DataTable data={positions.slice(0, 8)} columns={columns} caption="Sample positions" getRowId={(p) => p.id} initialSort={[{ id: "value", desc: true }]} />}
            </Specimen>
            <Specimen title="Empty table">
              {() => <DataTable data={[] as Position[]} columns={columns.slice(0, 3)} caption="Empty" getRowId={(p) => p.id} emptyState={<EmptyState body="No positions match these filters." />} />}
            </Specimen>
          </Section>

          <Section id="overlays" title="Overlays and command bar" description="Overlays render in a portal and follow the page theme selected above.">
            <OverlaySpecimens />
          </Section>

          <Section id="states" title="States" description="Every screen has loading, empty, error and stale states. Insufficient evidence is a first-class outcome, not an error.">
            <Specimen title="Loading">
              {() => (
                <div className="flex flex-col gap-3">
                  <LoadingBlock rows={3} />
                  <div className="flex gap-2">
                    <Skeleton className="h-16 w-24" />
                    <Skeleton className="h-16 flex-1" />
                  </div>
                </div>
              )}
            </Specimen>
            <Specimen title="Empty, error, insufficient evidence">
              {() => (
                <div className="grid gap-3 xl:grid-cols-3">
                  <EmptyState body="No strategies yet. Describe one to the assistant to create a draft." />
                  <ErrorState onRetry={() => {}} />
                  <InsufficientEvidenceState />
                </div>
              )}
            </Specimen>
            <Specimen title="Stale data">
              {() => <StaleBanner>Digital-asset prices were last updated 48 minutes ago. Freshness threshold is 15 minutes.</StaleBanner>}
            </Specimen>
          </Section>

          <Section id="data" title="Data and provenance" description="Every number goes through a formatter; every data point shows a source and an as-of time.">
            <Specimen title="StatValue">
              {() => (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                  <StatValue label="Total value" size="lg" value={{ kind: "money", value: portfolio.totalValue.value }} delta={{ kind: "pct", value: portfolio.dayChangePct }} deltaLabel="today" sourceId={portfolio.totalValue.sourceId} asOf={portfolio.asOf} />
                  <StatValue label="Cash" value={{ kind: "money", value: portfolio.cash.value }} sourceId={SRC.ledger} asOf={MOCK_NOW_ISO} />
                  <StatValue label="Dividend yield" value={{ kind: "pct", value: 0.0462 }} sourceId={SRC.filings} asOf={daysAgo(30)} footnote="Trailing 12 months" />
                </div>
              )}
            </Specimen>
            <Specimen title="Delta" note="Sign (U+2212 for minus) + arrow + colour + screen-reader phrase.">
              {() => (
                <Row>
                  <Delta value={{ kind: "pct", value: 0.0347 }} />
                  <Delta value={{ kind: "pct", value: -0.0184 }} />
                  <Delta value={{ kind: "pct", value: 0 }} />
                  <Delta value={{ kind: "pct", value: null }} />
                  <Delta value={{ kind: "money", value: fromMajor(-1250, USD) }} />
                  <Delta value={{ kind: "money", value: fromMajor(18420.5, USD), compact: true }} />
                </Row>
              )}
            </Specimen>
            <Specimen title="Formatted values">
              {() => (
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-14">
                  <dt className="text-text-muted">Money, ISO code</dt><dd><Num value={{ kind: "money", value: fromMajor(1234567.89, USD) }} /></dd>
                  <dt className="text-text-muted">Money, compact</dt><dd><Num value={{ kind: "money", value: fromMajor(96_400_000_000, USD), compact: true }} /></dd>
                  <dt className="text-text-muted">BHD (3 decimals)</dt><dd><Num value={{ kind: "money", value: { minor: 1500, currency: ccy("BHD") } }} /></dd>
                  <dt className="text-text-muted">Negative</dt><dd><Num value={{ kind: "money", value: fromMajor(-5000, ccy("GBP")) }} /></dd>
                  <dt className="text-text-muted">Percent</dt><dd><Num value={{ kind: "pct", value: 0.0425 }} /></dd>
                  <dt className="text-text-muted">Quantity (exact)</dt><dd><Num value={{ kind: "quantity", value: { value: "19473210.50000000" } }} /></dd>
                  <dt className="text-text-muted">Missing</dt><dd><Num value={{ kind: "pct", value: null }} /></dd>
                </dl>
              )}
            </Specimen>
            <Specimen title="SourceChip and AsOf">
              {() => (
                <div className="flex flex-col gap-2">
                  <Row label="Fresh">
                    <SourceChip sourceId={SRC.market} />
                    <AsOf asOf={minutesAgo(4)} staleAfterMinutes={15} />
                  </Row>
                  <Row label="Stale">
                    <SourceChip sourceId={SRC.market} />
                    <AsOf asOf={minutesAgo(48)} staleAfterMinutes={15} />
                  </Row>
                  <Row label="Quarterly valuation">
                    <Provenance sourceId={SRC.valuations} asOf={daysAgo(44)} />
                  </Row>
                </div>
              )}
            </Specimen>
          </Section>

          <Section id="ai" title="AI output" description="Fact → Analysis → Inference → Suggestion. Inference is visually distinct, labelled, and always carries confidence and its reason.">
            <Specimen title="FactBlock and InferenceBlock">
              {() => (
                <div className="flex flex-col gap-4">
                  <FactBlock>
                    <p className="flex flex-col gap-1">
                      <span>
                        Halden Utilities trailing dividend yield is <Num value={{ kind: "pct", value: 0.0462 }} />.
                      </span>
                      <Provenance sourceId={SRC.filings} asOf={daysAgo(30)} />
                    </p>
                    <p className="flex flex-col gap-1">
                      <span>
                        30-day annualised volatility is <Num value={{ kind: "pct", value: 0.112, digits: 1 }} />.
                      </span>
                      <Provenance sourceId={SRC.market} asOf={MOCK_NOW_ISO} />
                    </p>
                  </FactBlock>
                  <InferenceBlock confidence="medium" reason="Based on 12 months of sample data; regulated-rate decisions are not modelled.">
                    This suggests the yield is supported by stable regulated earnings rather than a falling share price.
                  </InferenceBlock>
                  <DisclaimerLine />
                </div>
              )}
            </Specimen>
            <Specimen title="ConfidenceTag">
              {() => (
                <div className="flex flex-col gap-2">
                  <ConfidenceTag level="low" reason="Only two comparable data points." />
                  <ConfidenceTag level="medium" reason="Consistent across two sources, short history." />
                  <ConfidenceTag level="high" reason="Directly reported figure, verified against filings." />
                </div>
              )}
            </Specimen>
            <Specimen title="ContextChip and AskAboutThis" note="AskAboutThis stages the widget's context for the assistant.">
              {(th) => (
                <div className="flex flex-col gap-2">
                  <Row>
                    <ContextChip context={{ kind: "asset", assetId: nvli.id as AssetId, label: "Northvale Industrial" }} onRemove={() => {}} />
                    <ContextChip context={{ kind: "portfolio", portfolioId: portfolio.id, label: "Sample portfolio" }} />
                    <ContextChip context={{ kind: "comparison", assetIds: [], label: "NVLI vs MRTG vs HLDU" }} />
                    <AskAboutThis context={{ kind: "asset", assetId: nvli.id as AssetId, label: `Northvale Industrial (${th})` }} />
                  </Row>
                  <AttachedContext />
                </div>
              )}
            </Specimen>
          </Section>

          <Section id="strategy" title="Strategy and risk">
            <Specimen title="StatusTimeline" note="Every lifecycle state.">
              {() => (
                <div className="flex flex-col gap-3">
                  {STRATEGY_STATUSES.map((s) => (
                    <StatusTimeline key={s} status={s} />
                  ))}
                </div>
              )}
            </Specimen>
            <Specimen title="RiskFlag and SimulationBadge">
              {() => (
                <div className="flex flex-col gap-2">
                  <RiskFlag severity="high">High-volatility holdings drive most day-to-day swings</RiskFlag>
                  <RiskFlag severity="medium">Technology sector concentration</RiskFlag>
                  <RiskFlag severity="low">Non-USD exposure is unhedged</RiskFlag>
                  <Row>
                    <SimulationBadge />
                    <span className="text-13 text-text-secondary">Persistent in the top bar and on every order or strategy object.</span>
                  </Row>
                </div>
              )}
            </Specimen>
          </Section>

          <Section id="charts" title="Charts" description="Title, units, as-of and source on every chart; one accent focus series, grey context series, and a data table fallback.">
            <Specimen title="LineChartMini">
              {() => (
                <LineChartMini
                  title="Northvale Industrial, closing price (sample)"
                  units="USD per share"
                  sourceId={SRC.market}
                  asOf={MOCK_NOW_ISO}
                  focus={SERIES}
                  focusLabel="NVLI"
                  context={[{ label: "Sector index (rebased)", points: BENCH }]}
                />
              )}
            </Specimen>
          </Section>
        </main>
      </div>
    </div>
  );
}
