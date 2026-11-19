"use client";

import { Download, Search } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useEffect, useMemo, useState } from "react";
import { AsOf, SourceChip } from "@/components/domain/provenance";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SheetContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { DataTable, type DataColumn } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { useAudit } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { formatDate } from "@/lib/format";
import { useContextStore } from "@/stores/context.store";
import type { Actor, AuditEvent, AuditFilter, AuditStatus } from "@/types";

const ACTOR_LABEL: Record<Actor, string> = { user: "User", ai: "AI", system: "System" };
const STATUS_TONE: Record<AuditStatus, "positive" | "negative" | "warning" | "neutral"> = { success: "positive", failed: "negative", pending: "warning", cancelled: "neutral" };

export function ActivityView() {
  const [actors, setActors] = useState<Actor[]>([]);
  const [status, setStatus] = useState("any");
  const [text, setText] = useState("");
  const [open, setOpen] = useState<AuditEvent | null>(null);
  const r = useRepositories();
  const toast = useToast();
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/activity", label: "Activity log" }), [setView]);
  const filter: AuditFilter = useMemo(() => ({ ...(actors.length ? { actor: actors } : {}), ...(status !== "any" ? { status: [status as AuditStatus] } : {}), ...(text ? { text } : {}) }), [actors, status, text]);
  const { data, isLoading, isError, refetch } = useAudit(filter);

  const columns: DataColumn<AuditEvent>[] = useMemo(() => [
    { id: "at", header: "Time (UTC)", sortValue: (e) => e.at, cell: (e) => <span className="tabular text-text-secondary">{formatDate(e.at, { style: "datetime", timeZone: "UTC" })}</span> },
    { id: "actor", header: "Actor", sortValue: (e) => e.actor, cell: (e) => <Badge>{ACTOR_LABEL[e.actor]}</Badge> },
    { id: "summary", header: "Action", primary: true, sortValue: (e) => e.summary, cell: (e) => <span className="flex flex-col"><span className="text-text-primary">{e.summary}</span><span className="font-mono text-12 text-text-muted">{e.action}</span></span> },
    { id: "status", header: "Status", sortValue: (e) => e.status, cell: (e) => <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge> },
    { id: "source", header: "Source", hideable: true, cell: (e) => (e.sourceId ? <SourceChip sourceId={e.sourceId} /> : <span className="text-text-muted">None</span>) },
  ], []);

  return (
    <Page wide>
      <PageHeader
        title="Activity"
        description="Append-only audit log of everything you, the AI and the system did. Entries cannot be edited or deleted."
        actions={
          <Button onClick={async () => {
            const blob = await r.audit.exportCsv(filter);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = "assetsai-activity.csv"; a.click();
            URL.revokeObjectURL(url);
            toast({ title: "CSV export prepared", description: `${data?.total ?? 0} rows. Export is mocked in this version.` });
          }}><Download strokeWidth={1.5} aria-hidden />Export CSV</Button>
        }
      />
      <section aria-label="Filters" className="flex flex-wrap items-center gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} aria-hidden />
          <Input aria-label="Search activity" placeholder="Search actions" className="pl-9" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <fieldset className="flex items-center gap-4"><legend className="sr-only">Actor</legend>{(["user", "ai", "system"] as const).map((a) => <Checkbox key={a} checked={actors.includes(a)} onCheckedChange={(v) => setActors((s) => (v ? [...s, a] : s.filter((x) => x !== a)))} label={ACTOR_LABEL[a]} />)}</fieldset>
        <Select aria-label="Status" className="w-40" value={status} onValueChange={setStatus} options={[{ value: "any", label: "Any status" }, { value: "success", label: "Success" }, { value: "failed", label: "Failed" }, { value: "pending", label: "Pending" }]} />
      </section>
      {isLoading ? <LoadingBlock rows={8} /> : isError || !data ? <ErrorState onRetry={() => void refetch()} /> : (
        <DataTable data={data.items} columns={columns} caption="Audit log" getRowId={(e) => e.id} initialSort={[{ id: "at", desc: true }]} onRowClick={setOpen}
          toolbar={<span className="text-13 text-text-secondary">{data.total} events</span>}
          emptyState={<EmptyState title="No matching events" />} />
      )}
      <D.Root open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        {open && (
          <SheetContent title={open.summary} description={`${open.id} · ${open.action}`}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-13">
              <dt className="text-text-muted">Time</dt><dd><AsOf asOf={open.at} /> <span className="text-text-secondary">({formatDate(open.at, { style: "datetime", timeZone: "UTC" })})</span></dd>
              <dt className="text-text-muted">Actor</dt><dd>{ACTOR_LABEL[open.actor]}</dd>
              <dt className="text-text-muted">Status</dt><dd><Badge tone={STATUS_TONE[open.status]}>{open.status}</Badge></dd>
              {open.entity && <><dt className="text-text-muted">Entity</dt><dd className="font-mono">{open.entity.kind}: {open.entity.id}</dd></>}
              <dt className="text-text-muted">Source</dt><dd>{open.sourceId ? <SourceChip sourceId={open.sourceId} /> : "None"}</dd>
            </dl>
            <div>
              <h3 className="mb-2 text-13 font-medium">Parameters</h3>
              {Object.keys(open.parameters).length ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-sm border border-border p-3 font-mono text-12">
                  {Object.entries(open.parameters).map(([k, v]) => <div key={k} className="contents"><dt className="text-text-muted">{k}</dt><dd className="break-all">{v}</dd></div>)}
                </dl>
              ) : <p className="text-13 text-text-muted">None</p>}
            </div>
          </SheetContent>
        )}
      </D.Root>
    </Page>
  );
}
