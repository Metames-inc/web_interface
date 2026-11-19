"use client";

import { FileCheck2, FileClock, FileX2 } from "lucide-react";
import { AsOf } from "@/components/domain/provenance";
import { Num } from "@/components/domain/values";
import { Page } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useInvalidateAccount, useListing } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { formatDate } from "@/lib/format";
import { AppLink } from "@/lib/nav";
import { JURISDICTION_LABEL } from "@/types";
import { LISTING_STATUS } from "./listings-view";

const DOC_ICON = { verified: FileCheck2, pending: FileClock, expired: FileX2, missing: FileX2 };

export function ListingDetail({ id }: { id: string }) {
  const { data: l, isLoading } = useListing(id);
  const r = useRepositories();
  const invalidate = useInvalidateAccount();
  const toast = useToast();
  if (isLoading) return <Page><LoadingBlock rows={8} /></Page>;
  if (!l) return <Page><EmptyState title="Listing not found" body={<AppLink href="/listings" className="text-accent-text underline">My listings</AppLink>} /></Page>;
  const missing = l.documents.filter((d) => d.required && d.status === "missing");
  const act = async (fn: () => Promise<unknown>, msg: string) => { try { await fn(); await invalidate(); toast({ title: msg }); } catch (e) { toast({ title: "Not possible yet", description: (e as Error).message }); } };
  return (
    <Page className="max-w-5xl">
      <header className="flex flex-col gap-2">
        <AppLink href="/listings" className="text-13 text-text-muted hover:text-text-primary">My listings</AppLink>
        <div className="flex flex-wrap items-center gap-2"><h1 className="text-24 font-semibold">{l.title}</h1><Badge tone={LISTING_STATUS[l.status].tone}>{LISTING_STATUS[l.status].label}</Badge></div>
        <p className="text-13 text-text-secondary">{l.assetClass === "real_estate" ? "Real estate" : "Private company"} · {JURISDICTION_LABEL[l.jurisdiction]} · {l.offeringRegime}</p>
      </header>
      <div className="flex flex-wrap gap-2">
        {(l.status === "draft" || l.status === "changes_requested") && <Button variant="primary" disabled={missing.length > 0} onClick={() => act(() => r.listings.submit(l.id), "Submitted for compliance review")}>Submit for review</Button>}
        {l.status === "in_review" && (
          <>
            <span className="self-center text-12 text-text-muted">Preview only: stand in for the compliance reviewer.</span>
            <Button variant="primary" onClick={() => act(() => r.listings.simulateReview(l.id, "approve"), "Listing approved and live")}>Simulate approval</Button>
            <Button onClick={() => act(() => r.listings.simulateReview(l.id, "request_changes"), "Changes requested")}>Simulate change request</Button>
          </>
        )}
        {l.status === "live" && l.assetId && <Button onClick={() => void 0} asChild><AppLink href={`/assets/${l.assetId}`}>View live listing</AppLink></Button>}
        {l.status !== "withdrawn" && l.status !== "live" && <Button variant="destructive" onClick={() => act(() => r.listings.withdraw(l.id), "Listing withdrawn")}>Withdraw</Button>}
      </div>
      {missing.length > 0 && <p role="status" className="rounded-sm border border-warning px-3 py-2 text-13">Missing required documents: {missing.map((d) => d.title).join(", ")}.</p>}
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader title="Offering" headingLevel="h2" />
            <CardBody>
              <dl className="grid grid-cols-[minmax(0,10rem)_1fr] gap-x-4 gap-y-2 text-13">
                <dt className="text-text-muted">Description</dt><dd>{l.description}</dd>
                <dt className="text-text-muted">Legal structure</dt><dd>{l.legalStructure}</dd>
                {l.acquiredAt && <><dt className="text-text-muted">Acquired</dt><dd>{formatDate(l.acquiredAt, { timeZone: "UTC" })}</dd></>}
                {l.valuation && <><dt className="text-text-muted">Valuation</dt><dd><Num value={{ kind: "money", value: l.valuation }} /></dd></>}
                {l.targetRaise && <><dt className="text-text-muted">Target raise</dt><dd><Num value={{ kind: "money", value: l.targetRaise }} /></dd></>}
                {l.minTicket && <><dt className="text-text-muted">Minimum</dt><dd><Num value={{ kind: "money", value: l.minTicket }} /></dd></>}
                <dt className="text-text-muted">Eligible investors</dt><dd>{l.eligibleInvestors.join(", ") || "Not set"}</dd>
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Document checklist" headingLevel="h2" />
            <CardBody>
              <ul className="flex flex-col gap-2">
                {l.documents.map((d) => { const Icon = DOC_ICON[d.status]; return (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-13">
                    <span className="flex items-center gap-2"><Icon className="size-4 text-text-secondary" strokeWidth={1.5} aria-hidden />{d.title}{!d.required && <span className="text-text-muted">(optional)</span>}</span>
                    <Badge tone={d.status === "verified" ? "positive" : d.status === "pending" ? "warning" : "neutral"}>{d.status === "missing" ? "Missing" : d.status === "pending" ? "Uploaded, pending check" : d.status}</Badge>
                  </li>
                ); })}
              </ul>
            </CardBody>
          </Card>
        </div>
        <Card className="h-fit">
          <CardHeader title="Review history" headingLevel="h2" />
          <CardBody>
            {l.reviewNotes.length === 0 ? <p className="text-13 text-text-muted">Not submitted yet.</p> : (
              <ol className="flex flex-col gap-3">
                {l.reviewNotes.map((n, i) => (
                  <li key={i} className="flex flex-col gap-0.5 border-l-2 border-border-strong pl-3 text-13">
                    <span className="text-text-primary">{n.by === "reviewer" ? "Compliance reviewer" : "System"}</span>
                    <span className="text-text-secondary">{n.note}</span>
                    <span className="text-12 text-text-muted"><AsOf asOf={n.at} /></span>
                  </li>
                ))}
              </ol>
            )}
          </CardBody>
        </Card>
      </div>
    </Page>
  );
}
