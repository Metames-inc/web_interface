"use client";

import { CheckCircle2, CircleAlert, CircleX, Pause, Play, Plus, ShieldCheck, Trash2, TriangleAlert, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AsOf } from "@/components/domain/provenance";
import { AskAboutThis, SimulationBadge, StatusTimeline } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Page } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { DialogContent, DialogRoot } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useAssetSearch, useInvalidateStrategy, useStrategy, useStrategyEvents } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { t } from "@/lib/i18n";
import { fromMajor, toMajor } from "@/lib/money/money";
import { AppLink, useAppRouter, useAppSearchParams } from "@/lib/nav";
import { canCancel, canPause, isEditable } from "@/lib/strategy/machine";
import { summarizeSpec } from "@/lib/strategy/summarize";
import { useContextStore } from "@/stores/context.store";
import { ccy, isoDateTime, ratio, type AssetId, type Strategy, type StrategyId, type StrategySpec, type TriggerCondition } from "@/types";
import { STATUS_TONE } from "./strategies-list";

function ControlBar({ s, onDone }: { s: Strategy; onDone: () => void }) {
  const r = useRepositories();
  const toast = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast({ title: msg });
      onDone();
    } catch (e) {
      toast({ title: "Action not possible", description: (e as Error).message });
    }
  };
  if (!canPause(s.status) && s.status !== "paused" && !canCancel(s.status)) return null;
  return (
    <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-bg px-4 py-3 md:top-14 md:bottom-auto md:mx-0 md:rounded-md md:border">
      <span className="mr-auto hidden text-13 text-text-secondary md:inline">Pause and cancel are always available.</span>
      {canPause(s.status) && <Button onClick={() => run(() => r.strategies.pause(s.id), "Strategy paused")}><Pause strokeWidth={1.5} aria-hidden />Pause</Button>}
      {s.status === "paused" && <Button onClick={() => run(() => r.strategies.resume(s.id), "Strategy resumed")}><Play strokeWidth={1.5} aria-hidden />Resume</Button>}
      {canCancel(s.status) && <Button variant="destructive" onClick={() => setConfirmCancel(true)}><X strokeWidth={1.5} aria-hidden />Cancel strategy</Button>}
      <DialogRoot open={confirmCancel} onOpenChange={setConfirmCancel}>
        <DialogContent
          title="Cancel this strategy?"
          description="Simulated monitoring stops immediately. Cancelled strategies cannot be restarted; you can draft a new one."
          footer={<><Button variant="ghost" onClick={() => setConfirmCancel(false)}>Keep strategy</Button><Button variant="destructive" onClick={() => { setConfirmCancel(false); void run(() => r.strategies.cancel(s.id), "Strategy cancelled"); }}>Cancel strategy</Button></>}
        />
      </DialogRoot>
    </div>
  );
}

function SpecEditor({ s, assetCurrency, onSaved }: { s: Strategy; assetCurrency: string; onSaved: () => void }) {
  const r = useRepositories();
  const toast = useToast();
  const { data: assets } = useAssetSearch({});
  const editable = isEditable(s.status);
  const [spec, setSpec] = useState<StrategySpec>(s.spec);
  const cur = ccy(assets?.items.find((a) => a.id === spec.assetId)?.currency ?? assetCurrency);
  const setCond = (i: number, patch: Partial<TriggerCondition>) => setSpec((p) => ({ ...p, conditions: p.conditions.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  const dirty = JSON.stringify(spec) !== JSON.stringify(s.spec);

  return (
    <Card>
      <CardHeader title="Strategy spec" description={editable ? "Edit any field. Saving returns the strategy to Draft so it is validated again." : "Locked after authorization. Cancel and draft a new strategy to change it."} />
      <CardBody className="flex flex-col gap-5">
        <fieldset disabled={!editable} className="flex flex-col gap-5 [&_button:disabled]:opacity-100 [&_input:disabled]:opacity-100 [&_input:disabled]:text-text-secondary">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">{({ id }) => <Input id={id} value={spec.title} onChange={(e) => setSpec({ ...spec, title: e.target.value })} disabled={!editable} />}</Field>
            <Field label="Asset">
              {({ id }) => editable ? (
                <Combobox id={id} value={spec.assetId} placeholder="Choose an asset" searchPlaceholder="Search assets" options={(assets?.items ?? []).map((a) => ({ value: a.id, label: a.name, hint: a.identifier.value }))}
                  onValueChange={(v) => setSpec({ ...spec, assetId: v as AssetId, conditions: spec.conditions.map((c) => ({ ...c, assetId: v as AssetId })) })} />
              ) : <Input id={id} disabled value={assets?.items.find((a) => a.id === spec.assetId)?.name ?? "Not specified"} />}
            </Field>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h4 className="text-13 font-medium">Trigger conditions</h4>
              {editable && spec.assetId && (
                <Button size="sm" variant="ghost" onClick={() => setSpec({ ...spec, conditions: [...spec.conditions, { id: `c${Date.now()}`, kind: "price", assetId: spec.assetId!, comparator: "gte", threshold: fromMajor(0, cur), action: "simulate_sell" }] })}>
                  <Plus strokeWidth={1.5} aria-hidden />Add condition
                </Button>
              )}
            </div>
            {spec.conditions.length === 0 && <p className="text-13 text-warning">No conditions yet{spec.assetId ? "." : ". Choose an asset first."}</p>}
            {spec.conditions.map((c, i) => (
              <div key={c.id} className="grid grid-cols-1 items-end gap-2 rounded-sm border border-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                <Select aria-label={`Condition ${i + 1} action`} value={c.action} onValueChange={(v) => setCond(i, { action: v as TriggerCondition["action"] })} options={[{ value: "simulate_buy", label: "Simulate buy" }, { value: "simulate_sell", label: "Simulate sell" }]} disabled={!editable} />
                <Select aria-label={`Condition ${i + 1} comparison`} value={c.comparator} onValueChange={(v) => setCond(i, { comparator: v as "gte" | "lte" })} options={[{ value: "lte", label: "Price at or below" }, { value: "gte", label: "Price at or above" }]} disabled={!editable} />
                <Input aria-label={`Condition ${i + 1} threshold in ${cur}`} type="number" inputMode="decimal" min="0" step="0.01" value={String(toMajor(c.threshold))} onChange={(e) => setCond(i, { threshold: fromMajor(Number(e.target.value || 0), cur) })} disabled={!editable} />
                {editable && <IconButton label={`Remove condition ${i + 1}`} icon={<Trash2 strokeWidth={1.5} />} onClick={() => setSpec({ ...spec, conditions: spec.conditions.filter((_, j) => j !== i) })} />}
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Size (units)">{({ id }) => <Input id={id} type="number" min="0" step="1" value={spec.size?.kind === "quantity" ? spec.size.quantity.value : ""} onChange={(e) => setSpec({ ...spec, size: e.target.value ? { kind: "quantity", quantity: { value: e.target.value } } : null })} disabled={!editable} />}</Field>
            <Field label="Max loss (%)">{({ id }) => <Input id={id} type="number" min="0" max="100" step="0.5" value={spec.maxLoss?.kind === "pct" ? String(Number((spec.maxLoss.value * 100).toFixed(2))) : ""} onChange={(e) => setSpec({ ...spec, maxLoss: e.target.value ? { kind: "pct", value: ratio(Number(e.target.value) / 100) } : null })} disabled={!editable} />}</Field>
            <Field label="Max simulated orders">{({ id }) => <Input id={id} type="number" min="1" step="1" value={spec.limits.maxOrders ? String(spec.limits.maxOrders) : ""} onChange={(e) => setSpec({ ...spec, limits: { ...spec.limits, ...(e.target.value ? { maxOrders: Number(e.target.value) } : {}) } })} disabled={!editable} />}</Field>
            <Field label="Expiry date (UTC)">{({ id }) => <Input id={id} type="date" value={spec.expiresAt ? spec.expiresAt.slice(0, 10) : ""} onChange={(e) => setSpec({ ...spec, expiresAt: e.target.value ? isoDateTime(`${e.target.value}T21:00:00.000Z`) : null })} disabled={!editable} />}</Field>
          </div>

          <div className="flex flex-col gap-3 sm:max-w-md">
            <Switch label="Notify when triggered" checked={spec.notifications.onTrigger} onCheckedChange={(v) => setSpec({ ...spec, notifications: { ...spec.notifications, onTrigger: v } })} disabled={!editable} />
            <Switch label="Notify at expiry" checked={spec.notifications.onExpiry} onCheckedChange={(v) => setSpec({ ...spec, notifications: { ...spec.notifications, onExpiry: v } })} disabled={!editable} />
          </div>
        </fieldset>
        {editable && (
          <div className="flex gap-2">
            <Button variant="primary" disabled={!dirty} onClick={async () => { await r.strategies.updateSpec(s.id, spec); toast({ title: "Spec saved", description: "Run validation before authorizing." }); onSaved(); }}>Save spec</Button>
            {dirty && <Button variant="ghost" onClick={() => setSpec(s.spec)}>Discard changes</Button>}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

const CHECK_ICON = { pass: <CheckCircle2 className="size-4 text-positive" strokeWidth={1.5} aria-hidden />, warn: <CircleAlert className="size-4 text-warning" strokeWidth={1.5} aria-hidden />, fail: <CircleX className="size-4 text-negative" strokeWidth={1.5} aria-hidden /> };

function ValidationPanel({ s, onDone }: { s: Strategy; onDone: () => void }) {
  const r = useRepositories();
  const router = useAppRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <CardHeader title="Validation" description="Deterministic checks. The assistant is not involved." />
      <CardBody className="flex flex-col gap-3">
        {s.ambiguities && s.ambiguities.length > 0 && (
          <ul className="flex flex-col gap-1.5 text-13">
            {s.ambiguities.map((a) => <li key={`${a.field}-${a.phrase}`} className="flex items-start gap-1.5"><TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" strokeWidth={1.5} aria-hidden /><span><span className="font-medium text-warning">Ambiguity: </span>{a.message}</span></li>)}
          </ul>
        )}
        {s.validation ? (
          <ul className="flex flex-col gap-2">
            {s.validation.checks.map((c) => (
              <li key={c.id} className="flex items-start gap-2 text-13">
                {CHECK_ICON[c.status]}
                <span className="flex flex-col"><span className="text-text-primary">{c.label} <span className="sr-only">: {c.status}</span><Badge tone={c.status === "pass" ? "positive" : c.status === "warn" ? "warning" : "negative"} className="ml-1">{c.status === "pass" ? "Pass" : c.status === "warn" ? "Check" : "Fail"}</Badge></span><span className="text-text-secondary">{c.explanation}</span></span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-13 text-text-secondary">{isEditable(s.status) ? "Not validated yet." : "Validated before authorization."}</p>
        )}
        <div className="flex flex-wrap gap-2">
          {isEditable(s.status) && <Button loading={busy} onClick={async () => { setBusy(true); await r.strategies.validate(s.id); setBusy(false); onDone(); }}>Run validation</Button>}
          {s.status === "validated" && <Button variant="primary" onClick={() => router.push(`/strategies/${s.id}?step=authorize`)}><ShieldCheck strokeWidth={1.5} aria-hidden />Review and authorize</Button>}
        </div>
      </CardBody>
    </Card>
  );
}

function AuthorizeStep({ s, assetName, onDone }: { s: Strategy; assetName: string | null; onDone: () => void }) {
  const r = useRepositories();
  const router = useAppRouter();
  const toast = useToast();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const lines = useMemo(() => summarizeSpec(s.spec, assetName), [s.spec, assetName]);
  const matches = typed.trim() === s.spec.title.trim();
  if (s.status !== "validated") {
    return <EmptyState title="Nothing to authorize" body={`This strategy is ${t.strategyStatus[s.status].toLowerCase()}. Only validated strategies can be authorized.`} action={<Button onClick={() => router.replace(`/strategies/${s.id}`)}>Back to strategy</Button>} />;
  }
  return (
    <Card className="border-simulation">
      <CardHeader title="Review and authorize simulation" description="Read exactly what will happen. Authorization starts simulated monitoring; it does not place real orders." actions={<SimulationBadge />} />
      <CardBody className="flex flex-col gap-5">
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-14 text-text-primary">{lines.map((l) => <li key={l}>{l}</li>)}</ol>
        <Field label={`Type the strategy name to confirm: ${s.spec.title}`} {...(error ? { error } : {})} hint="Typed confirmation works with keyboard and assistive technology.">
          {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} value={typed} onChange={(e) => { setTyped(e.target.value); setError(null); }} autoComplete="off" />}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" disabled={!matches} onClick={async () => {
            try {
              await r.strategies.authorize(s.id, { method: "typed", typed, at: isoDateTime(new Date().toISOString()) });
              toast({ title: "Simulation authorized", description: "Monitoring started. No real order was placed." });
              onDone();
              router.replace(`/strategies/${s.id}`);
            } catch (e) {
              setError((e as Error).message);
            }
          }}>
            <ShieldCheck strokeWidth={1.5} aria-hidden />Authorize simulation
          </Button>
          <Button variant="ghost" onClick={() => router.replace(`/strategies/${s.id}`)}>Back</Button>
        </div>
      </CardBody>
    </Card>
  );
}

export function StrategyDetail({ id }: { id: StrategyId }) {
  const { data: s, isLoading, isError, refetch } = useStrategy(id);
  const { data: events } = useStrategyEvents(id);
  const { data: assets } = useAssetSearch({});
  const params = useAppSearchParams();
  const invalidate = useInvalidateStrategy();
  const r = useRepositories();
  const toast = useToast();
  const setView = useContextStore((st) => st.setView);
  useEffect(() => {
    if (s) setView({ kind: "strategy", strategyId: s.id, label: s.spec.title });
  }, [s, setView]);
  if (isLoading) return <Page><LoadingBlock rows={8} /></Page>;
  if (isError) return <Page><ErrorState onRetry={() => void refetch()} /></Page>;
  if (!s) return <Page><EmptyState title="Strategy not found" body={<AppLink href="/strategies" className="text-accent-text underline">All strategies</AppLink>} /></Page>;
  const asset = assets?.items.find((a) => a.id === s.spec.assetId);
  const refresh = () => void invalidate(s.id);
  const authorizing = params.get("step") === "authorize";

  return (
    <Page className="max-w-5xl">
      <header className="flex flex-col gap-3">
        <AppLink href="/strategies" className="text-13 text-text-muted hover:text-text-primary">Strategies</AppLink>
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-2">
            <h1 className="text-24 font-semibold">{s.spec.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-13 text-text-secondary">
              <SimulationBadge />
              <Badge tone={STATUS_TONE[s.status]}>{t.strategyStatus[s.status]}</Badge>
              {asset && <AppLink href={`/assets/${asset.id}`} className="hover:underline">{asset.name}</AppLink>}
              <span>Updated <AsOf asOf={s.updatedAt} /></span>
            </div>
          </div>
          <AskAboutThis context={{ kind: "strategy", strategyId: s.id, label: s.spec.title }} />
        </div>
        <StatusTimeline status={s.status} />
        <p className="text-13 text-text-muted">Instruction: “{s.sourceText}”</p>
      </header>

      <ControlBar s={s} onDone={refresh} />

      {authorizing ? (
        <AuthorizeStep s={s} assetName={asset?.name ?? null} onDone={refresh} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <SpecEditor key={s.updatedAt} s={s} assetCurrency={asset?.currency ?? "USD"} onSaved={refresh} />
            {(s.status === "active" || s.status === "paused" || s.fills?.length) && (
              <Card>
                <CardHeader title="Simulated monitoring" description={s.lastCheckedAt ? undefined : "Not checked yet."} actions={s.lastCheckedAt ? <span className="text-12 text-text-muted">Last check <AsOf asOf={s.lastCheckedAt} /></span> : undefined} />
                <CardBody className="flex flex-col gap-3">
                  {s.fills?.length ? (
                    <ul className="flex flex-col gap-1.5 text-13">{s.fills.map((f) => <li key={f.conditionId + f.at}>{f.action === "simulate_buy" ? "Simulated buy" : "Simulated sell"} of <Num value={{ kind: "quantity", value: f.quantity }} /> at <Num value={{ kind: "money", value: f.price }} /> · <AsOf asOf={f.at} /></li>)}</ul>
                  ) : <p className="text-13 text-text-secondary">No conditions met yet.</p>}
                  {s.status === "active" && (
                    <div><Button onClick={async () => { const after = await r.strategies.runSimulatedCheck(s.id); toast({ title: "Simulated price check complete", description: `Status: ${t.strategyStatus[after.status]}. No real order was placed.` }); refresh(); }}>Run simulated price check</Button></div>
                  )}
                </CardBody>
              </Card>
            )}
          </div>
          <div className="flex flex-col gap-6">
            <ValidationPanel s={s} onDone={refresh} />
            <Card>
              <CardHeader title="Audit trail" description="Every transition, with who made it." />
              <CardBody>
                {!events ? <LoadingBlock rows={3} /> : (
                  <ol className="flex flex-col gap-3">
                    {events.map((e) => (
                      <li key={e.id} className="flex flex-col gap-0.5 border-l-2 border-border-strong pl-3 text-13">
                        <span className="text-text-primary">{e.from ? `${t.strategyStatus[e.from]} → ` : ""}{t.strategyStatus[e.to]}</span>
                        <span className="text-text-secondary">{e.note}</span>
                        <span className="text-12 text-text-muted">{e.actor === "ai" ? "AI" : e.actor === "user" ? "You" : "System"} · <AsOf asOf={e.at} /></span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </Page>
  );
}
