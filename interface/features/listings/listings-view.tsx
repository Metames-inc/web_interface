"use client";

import { Plus } from "lucide-react";
import { useEffect } from "react";
import { KycBadge } from "@/components/domain/compliance";
import { AsOf } from "@/components/domain/provenance";
import { Num } from "@/components/domain/values";
import { Page, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { tierAtLeast } from "@/lib/compliance/rules";
import { useKyc, useListings } from "@/lib/data/hooks";
import { AppLink, useAppRouter } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import { JURISDICTION_LABEL, type ListingStatus } from "@/types";

export const LISTING_STATUS: Record<ListingStatus, { label: string; tone: "neutral" | "warning" | "info" | "positive" | "negative" }> = {
  draft: { label: "Draft", tone: "neutral" },
  submitted: { label: "Submitted", tone: "info" },
  in_review: { label: "In compliance review", tone: "info" },
  changes_requested: { label: "Changes requested", tone: "warning" },
  approved: { label: "Approved", tone: "positive" },
  live: { label: "Live (private)", tone: "positive" },
  withdrawn: { label: "Withdrawn", tone: "negative" },
};

export function ListingsView() {
  const { data: listings, isLoading } = useListings();
  const { data: kyc } = useKyc();
  const router = useAppRouter();
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/listings", label: "My listings" }), [setView]);
  const canList = kyc ? tierAtLeast(kyc.level, "enhanced") : false;
  return (
    <Page>
      <PageHeader
        title="My listings"
        description="Offer real estate or shares in a private company to verified investors. Every listing is a private placement, reviewed by compliance before it goes live."
        actions={<Button variant="primary" disabled={!canList} onClick={() => router.push("/listings/new")}><Plus strokeWidth={1.5} aria-hidden />List an asset</Button>}
        {...(kyc ? { meta: <KycBadge level={kyc.level} /> } : {})}
      />
      {kyc && !canList && (
        <p role="status" className="rounded-sm border border-warning px-3 py-2 text-13">Listing an asset needs Enhanced verification. <AppLink href="/settings?tab=verification" className="text-accent-text underline">Complete verification</AppLink>.</p>
      )}
      {isLoading || !listings ? <LoadingBlock rows={4} /> : listings.length === 0 ? <EmptyState title="No listings yet" /> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {listings.map((l) => {
            const missing = l.documents.filter((d) => d.required && d.status === "missing").length;
            return (
              <li key={l.id}>
                <Card className="h-full">
                  <CardBody className="flex h-full flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <AppLink href={`/listings/${l.id}`} className="text-14 font-medium text-text-primary hover:underline">{l.title}</AppLink>
                      <Badge tone={LISTING_STATUS[l.status].tone}>{LISTING_STATUS[l.status].label}</Badge>
                    </div>
                    <p className="text-13 text-text-secondary">{l.assetClass === "real_estate" ? "Real estate" : "Private company"} · {JURISDICTION_LABEL[l.jurisdiction]}</p>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-13">
                      {l.valuation && <><dt className="text-text-muted">Valuation</dt><dd><Num value={{ kind: "money", value: l.valuation, compact: true }} /></dd></>}
                      {l.targetRaise && <><dt className="text-text-muted">Target raise</dt><dd><Num value={{ kind: "money", value: l.targetRaise, compact: true }} /></dd></>}
                      <dt className="text-text-muted">Documents</dt><dd>{missing ? <span className="text-warning">{missing} required missing</span> : "Complete"}</dd>
                    </dl>
                    <p className="mt-auto text-12 text-text-muted">Updated <AsOf asOf={l.updatedAt} /></p>
                  </CardBody>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
