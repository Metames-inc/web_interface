"use client";

import { FileCheck2, FileClock, FileWarning, FileX2, Lock } from "lucide-react";
import { KycBadge } from "@/components/domain/compliance";
import { Num } from "@/components/domain/values";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { tierAtLeast } from "@/lib/compliance/rules";
import { useKyc, usePassport } from "@/lib/data/hooks";
import { formatDate } from "@/lib/format";
import { AppLink } from "@/lib/nav";
import { JURISDICTION_LABEL, type AssetDocument, type AssetId, type KycLevel } from "@/types";

const LISTING_LABEL = { exchange: "Exchange-listed", platform_private: "Private placement on AssetsAI", user_listed: "Listed by a verified member", otc: "Over the counter" } as const;
const EVENT_LABEL = { acquired: "Acquired", listed: "Listed", transfer: "Transfer", refinanced: "Refinanced", valuation: "Valuation", funding_round: "Funding round", ipo: "Listing" } as const;
const ACCESS_NEED: Record<AssetDocument["access"], KycLevel | "nda"> = { public: "none", kyc_advanced: "advanced", kyc_enhanced: "enhanced", nda: "nda" };
const STATUS = {
  verified: { Icon: FileCheck2, tone: "positive" as const, label: "Verified" },
  pending: { Icon: FileClock, tone: "warning" as const, label: "Pending" },
  expired: { Icon: FileWarning, tone: "negative" as const, label: "Expired" },
  missing: { Icon: FileX2, tone: "neutral" as const, label: "Not available" },
};
const d = (s?: string) => (s ? formatDate(s, { timeZone: "UTC" }) : "Not disclosed");

/** "Asset card": who owns it, since when, how it is held, who may invest. */
export function PassportPanel({ id }: { id: AssetId }) {
  const { data: p, isLoading } = usePassport(id);
  if (isLoading) return <LoadingBlock rows={6} />;
  if (!p) return <EmptyState title="No asset passport yet" />;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Ownership and structure" headingLevel="h3" />
        <CardBody>
          <dl className="grid grid-cols-[minmax(0,10rem)_1fr] gap-x-4 gap-y-2 text-13">
            <dt className="text-text-muted">Owner</dt><dd>{p.owner.display}</dd>
            <dt className="text-text-muted">Legal structure</dt><dd>{p.legalStructure}</dd>
            <dt className="text-text-muted">Acquired</dt><dd>{d(p.acquiredAt)}</dd>
            <dt className="text-text-muted">Listed</dt><dd>{d(p.listedAt)}</dd>
            <dt className="text-text-muted">Venue</dt><dd>{p.listingVenue} <Badge className="ml-1">{LISTING_LABEL[p.listingType]}</Badge></dd>
            <dt className="text-text-muted">Encumbrances</dt><dd>{p.encumbrances.length ? p.encumbrances.join("; ") : "None recorded"}</dd>
            <dt className="text-text-muted">Exit route</dt><dd>{p.exitRoute}</dd>
            {p.verifiedAt && <><dt className="text-text-muted">Last verified</dt><dd>{d(p.verifiedAt)}</dd></>}
          </dl>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Who can invest" headingLevel="h3" />
        <CardBody className="flex flex-col gap-3 text-13">
          <div className="flex flex-wrap items-center gap-2"><span className="text-text-muted">Verification needed:</span><KycBadge level={p.eligibility.kycTier} /></div>
          {p.minInvestment && <p><span className="text-text-muted">Minimum investment: </span><Num value={{ kind: "money", value: p.minInvestment }} /></p>}
          {p.lockupMonths !== undefined && <p><span className="text-text-muted">Lock-up: </span>{p.lockupMonths} months</p>}
          <p><span className="text-text-muted">Investor types: </span>{p.eligibility.investorTypes.join(", ")}</p>
          <p><span className="text-text-muted">Jurisdictions: </span>{p.eligibility.jurisdictions.map((j) => JURISDICTION_LABEL[j]).join(", ")}</p>
        </CardBody>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader title="History" headingLevel="h3" />
        <CardBody>
          <ol className="flex flex-col gap-3">
            {p.history.map((h, i) => (
              <li key={`${h.at}-${i}`} className="flex flex-col gap-0.5 border-l-2 border-border-strong pl-3 text-13">
                <span className="text-text-primary"><span className="tabular text-text-muted">{d(h.at)} · </span>{EVENT_LABEL[h.event]}</span>
                <span className="text-text-secondary">{h.description}</span>
              </li>
            ))}
          </ol>
        </CardBody>
      </Card>
    </div>
  );
}

export function DocumentsPanel({ id }: { id: AssetId }) {
  const { data: p, isLoading } = usePassport(id);
  const { data: kyc } = useKyc();
  const toast = useToast();
  if (isLoading || !kyc) return <LoadingBlock rows={6} />;
  if (!p || p.documents.length === 0) return <EmptyState title="No documents" />;
  return (
    <Card>
      <CardHeader title="Documents and data room" headingLevel="h3" description="Documents marked with a lock open after the required verification. Files are not available in this preview." />
      <CardBody>
        <ul className="flex flex-col divide-y divide-border">
          {p.documents.map((doc) => {
            const need = ACCESS_NEED[doc.access];
            const locked = need === "nda" ? true : !tierAtLeast(kyc.level, need);
            const { Icon, tone, label } = STATUS[doc.status];
            return (
              <li key={doc.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-2">
                  <Icon className="mt-0.5 size-4 shrink-0 text-text-secondary" strokeWidth={1.5} aria-hidden />
                  <div className="flex min-w-0 flex-col">
                    <span className="text-14 text-text-primary">{doc.title}</span>
                    <span className="text-12 text-text-muted">{doc.issuedBy}{doc.issuedAt ? ` · ${d(doc.issuedAt)}` : ""}{doc.expiresAt ? ` · expires ${d(doc.expiresAt)}` : ""}{doc.jurisdiction ? ` · ${JURISDICTION_LABEL[doc.jurisdiction]}` : ""}</span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Badge tone={tone}>{label}</Badge>
                  {locked ? (
                    <AppLink href={need === "nda" ? "#" : "/settings?tab=verification"} onClick={(e) => { if (need === "nda") { e.preventDefault(); toast({ title: "NDA required", description: "The owner shares this document after an NDA is signed. Not available in this preview." }); } }} className="inline-flex items-center gap-1 text-12 text-text-secondary hover:text-text-primary">
                      <Lock className="size-3.5" strokeWidth={1.5} aria-hidden />{need === "nda" ? "NDA required" : `Needs ${need} verification`}
                    </AppLink>
                  ) : doc.status === "missing" ? null : (
                    <button type="button" className="text-12 text-accent-text underline" onClick={() => toast({ title: `${doc.title}`, description: "Sample document. File viewing is not part of this preview." })}>Open</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}
