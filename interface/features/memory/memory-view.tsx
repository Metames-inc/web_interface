"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Download, Pencil, Plus, Sparkles, Trash2, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { AsOf } from "@/components/domain/provenance";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/checkbox";
import { DialogContent, DialogRoot } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { keys, useConsent, useMemory } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { cn } from "@/lib/utils/cn";
import { useContextStore } from "@/stores/context.store";
import { MEMORY_CATEGORIES, type MemoryCategory, type MemoryItem } from "@/types";

export const CATEGORY_LABEL: Record<MemoryCategory, string> = {
  goals_profile: "Goals and profile",
  risk_preferences: "Risk preferences",
  holdings_context: "Holdings context",
  decisions_rationale: "Decisions and rationale",
  interests: "Interests",
  behavioural_patterns: "Behavioural patterns",
};

function MemoryRow({ m }: { m: MemoryItem }) {
  const r = useRepositories();
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.content);
  const [confirm, setConfirm] = useState(false);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: keys.memory }), qc.invalidateQueries({ queryKey: ["audit"] })]);
  const derived = m.origin === "derived";
  return (
    <li className={cn("flex flex-col gap-2 rounded-md p-3", derived ? "border border-dashed border-border-strong bg-surface" : "border border-border bg-surface-raised")}>
      <div className="flex flex-wrap items-center gap-2">
        {derived ? <Badge tone="info"><Sparkles strokeWidth={1.5} aria-hidden />Derived from activity</Badge> : <Badge><UserRound strokeWidth={1.5} aria-hidden />Stated by you</Badge>}
        {!m.enabled && <Badge tone="warning">Not used</Badge>}
        <span className="text-12 text-text-muted">Added <AsOf asOf={m.createdAt} /> · used {m.useCount} time{m.useCount === 1 ? "" : "s"}</span>
      </div>
      {editing ? (
        <div className="flex flex-col gap-2">
          <Textarea aria-label="Edit memory item" value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} />
          <div className="flex gap-2">
            <Button size="sm" variant="primary" disabled={!draft.trim()} onClick={async () => { await r.memory.update(m.id, { content: draft.trim() }); setEditing(false); await refresh(); toast({ title: "Memory updated" }); }}>Save</Button>
            <Button size="sm" variant="ghost" onClick={() => { setDraft(m.content); setEditing(false); }}>Cancel</Button>
          </div>
        </div>
      ) : (
        <p className="text-14 text-text-primary">{m.content}</p>
      )}
      {derived && m.derivedFrom && <p className="text-12 text-text-muted">Source: {m.derivedFrom}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Switch label="Use this" showState checked={m.enabled} onCheckedChange={async (v) => { await r.memory.setEnabled(m.id, v); await refresh(); }} />
        <div className="flex gap-1">
          <IconButton size="sm" label="Edit" icon={<Pencil strokeWidth={1.5} />} onClick={() => setEditing(true)} />
          <IconButton size="sm" label="Delete" variant="ghost" icon={<Trash2 strokeWidth={1.5} />} onClick={() => setConfirm(true)} />
        </div>
      </div>
      <DialogRoot open={confirm} onOpenChange={setConfirm}>
        <DialogContent
          title="Delete memory item"
          description="It will no longer be used in answers. The deletion is recorded in the activity log."
          footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="destructive" onClick={async () => {
            const snapshot = { category: m.category, content: m.content };
            await r.memory.delete(m.id); setConfirm(false); await refresh();
            toast({ title: "Memory item deleted", action: { label: "Undo", onClick: async () => { await r.memory.create(snapshot); await refresh(); } } });
          }}>Delete</Button></>}
        />
      </DialogRoot>
    </li>
  );
}

export function MemoryView() {
  const { data: items, isLoading, isError, refetch } = useMemory();
  const { data: consent } = useConsent();
  const r = useRepositories();
  const qc = useQueryClient();
  const toast = useToast();
  const [cat, setCat] = useState<MemoryCategory>("goals_profile");
  const [text, setText] = useState("");
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/memory", label: "Capital Memory" }), [setView]);
  const setConsent = async (patch: Parameters<typeof r.memory.setConsent>[0]) => { await r.memory.setConsent(patch); qc.invalidateQueries({ queryKey: keys.consent }); };

  return (
    <Page>
      <PageHeader
        title="Capital Memory"
        description="Everything AssetsAI remembers about you. Edit, switch off or delete any item. Derived items are inferred from your activity and marked as such."
        actions={<Button onClick={async () => {
          const blob = await r.memory.export();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = "assetsai-memory.json"; a.click(); URL.revokeObjectURL(url);
          toast({ title: "Memory export prepared" });
        }}><Download strokeWidth={1.5} aria-hidden />Export</Button>}
      />
      <Card>
        <CardHeader title="Consent" description="These switches apply to all answers." />
        <CardBody className="flex flex-col gap-4 sm:max-w-xl">
          {!consent ? <LoadingBlock rows={3} /> : (
            <>
              <Switch label="Use Capital Memory in answers" description="When off, answers ignore every item below." checked={consent.memoryEnabled} onCheckedChange={(v) => void setConsent({ memoryEnabled: v })} />
              <Switch label="Derive new items from my activity" description="When off, only items you state are remembered." checked={consent.deriveFromActivity} onCheckedChange={(v) => void setConsent({ deriveFromActivity: v })} />
              <Switch label="Use my portfolio data" description="Positions and weights may be used to answer portfolio questions." checked={consent.usePortfolioData} onCheckedChange={(v) => void setConsent({ usePortfolioData: v })} />
            </>
          )}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Add something to remember" />
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="sm:w-56"><Select aria-label="Category" value={cat} onValueChange={(v) => setCat(v as MemoryCategory)} options={MEMORY_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))} /></div>
          <Field label="What should AssetsAI remember?" className="flex-1">{({ id }) => <Textarea id={id} rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Avoid companies with net debt above 3x EBITDA" />}</Field>
          <Button variant="primary" disabled={!text.trim()} onClick={async () => { await r.memory.create({ category: cat, content: text.trim() }); setText(""); qc.invalidateQueries({ queryKey: keys.memory }); toast({ title: "Added to Capital Memory" }); }}><Plus strokeWidth={1.5} aria-hidden />Add</Button>
        </CardBody>
      </Card>
      {consent && !consent.memoryEnabled && <p role="status" className="rounded-sm border border-warning px-3 py-2 text-13">Memory is switched off. Items are kept but not used.</p>}
      {isLoading ? <LoadingBlock rows={8} /> : isError || !items ? <ErrorState onRetry={() => void refetch()} /> : items.length === 0 ? <EmptyState title="Nothing remembered yet" /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          {MEMORY_CATEGORIES.map((c) => {
            const list = items.filter((m) => m.category === c);
            return (
              <section key={c} aria-labelledby={`mem-${c}`} className="flex flex-col gap-2">
                <h2 id={`mem-${c}`} className="text-14 font-semibold">{CATEGORY_LABEL[c]} <span className="font-normal text-text-muted">({list.length})</span></h2>
                {list.length ? <ul className="flex flex-col gap-2">{list.map((m) => <MemoryRow key={m.id} m={m} />)}</ul> : <p className="text-13 text-text-muted">Nothing in this category.</p>}
              </section>
            );
          })}
        </div>
      )}
    </Page>
  );
}
