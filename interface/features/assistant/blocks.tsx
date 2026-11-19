"use client";

import { ChevronRight, CircleSlash, Layers, MapPinOff } from "lucide-react";
import { AsOf, Provenance, SourceChip } from "@/components/domain/provenance";
import { ContextChip, DisclaimerLine, FactBlock, InferenceBlock } from "@/components/domain/tags";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { AssetCard } from "@/features/asset/asset-card";
import { CompareTable } from "@/features/compare/compare-table";
import { AssetPriceChart, PortfolioPerformanceChart } from "@/features/portfolio/charts";
import { ExposureBars } from "@/features/portfolio/exposure-bars";
import { StrategyDraftCard } from "@/features/strategies/draft-card";
import { useMemory, useToggleWatchlist } from "@/lib/data/hooks";
import { t } from "@/lib/i18n";
import { useAppRouter } from "@/lib/nav";
import type { AIBlock, ContextUsed, ExposureDimension, ISODateTime, MessageOutcome } from "@/types";
import { EligibilityBlock, KycStatusBlock, OrderDraftBlock, PayoutDraftBlock, TaxBlock } from "./action-blocks";

function Label({ children }: { children: string }) {
  return <h4 className="text-12 font-medium tracking-wide text-text-secondary uppercase">{children}</h4>;
}

function Suggestions({ block }: { block: Extract<AIBlock, { type: "suggestion" }> }) {
  const router = useAppRouter();
  const toggle = useToggleWatchlist();
  const toast = useToast();
  return (
    <section aria-label={t.blocks.suggestion} className="flex flex-col gap-2">
      <Label>{t.blocks.suggestion}</Label>
      <div className="flex flex-wrap gap-2">
        {block.items.map((it) => (
          <Button
            key={it.label}
            size="sm"
            onClick={async () => {
              const ids = it.assetIds ?? [];
              if (it.action === "open_compare") router.push(`/compare?ids=${ids.join(",")}`);
              else if (it.action === "open_asset" && ids[0]) router.push(`/assets/${ids[0]}`);
              else if (it.action === "navigate" && it.href) router.push(it.href);
              else if (it.action === "draft_strategy") router.push(`/strategies/new${ids[0] ? `?asset=${ids[0]}` : ""}`);
              else if (it.action === "add_watchlist" && ids[0]) {
                await toggle.mutateAsync({ id: ids[0], on: true });
                toast({ title: "Added to watchlist", description: "You can follow it from Monitoring." });
              }
            }}
          >
            {it.label}
            <ChevronRight strokeWidth={1.5} aria-hidden />
          </Button>
        ))}
      </div>
      <p className="text-12 text-text-muted">Suggested next steps open a view or a draft. Nothing is executed.</p>
    </section>
  );
}

export function BlockView({ block, streaming }: { block: AIBlock; streaming?: boolean }) {
  const cursor = streaming ? <span aria-hidden className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-accent" /> : null;
  switch (block.type) {
    case "summary":
      return <p className="text-16 leading-6 text-text-primary">{block.text}{cursor}</p>;
    case "fact":
      return (
        <FactBlock>
          <ul className="flex flex-col gap-2">
            {block.items.map((f) => (
              <li key={f.text} className="flex flex-col gap-1">
                <span>{f.text}</span>
                <Provenance sourceId={f.sourceId} asOf={f.asOf} />
              </li>
            ))}
          </ul>
        </FactBlock>
      );
    case "analysis":
      return (
        <section aria-label={t.blocks.analysis} className="flex flex-col gap-1.5">
          <Label>{t.blocks.analysis}</Label>
          <p className="text-14 leading-6 text-text-primary">{block.text}{cursor}</p>
        </section>
      );
    case "inference":
      return <InferenceBlock confidence={block.confidence} reason={block.reason}>{block.text}{cursor}</InferenceBlock>;
    case "suggestion":
      return <Suggestions block={block} />;
    case "asset_card":
      return <AssetCard id={block.assetId} />;
    case "comparison":
      return <CompareTable ids={block.assetIds} showNotes={false} />;
    case "chart":
      return block.series.kind === "portfolio_vs_benchmark" ? (
        <PortfolioPerformanceChart title={block.title} />
      ) : (
        <AssetPriceChart id={block.series.assetId} name={block.title} units={block.units} initial={block.series.range} />
      );
    case "exposure":
      return (
        <section aria-label="Exposure" className="flex flex-col gap-2 rounded-md border border-border p-3">
          <Label>Exposure by sector</Label>
          <ExposureBars dimension={block.dimension as ExposureDimension} limit={5} />
        </section>
      );
    case "strategy_draft":
      return <StrategyDraftCard draft={block.draft} />;
    case "order_draft":
      return <OrderDraftBlock block={block} />;
    case "payout_draft":
      return <PayoutDraftBlock block={block} />;
    case "tax_estimate":
      return <TaxBlock block={block} />;
    case "eligibility":
      return <EligibilityBlock block={block} />;
    case "kyc_status":
      return <KycStatusBlock />;
    case "notice":
      return (
        <div role="status" className="flex items-start gap-2 rounded-sm border border-warning px-3 py-2 text-13 text-text-primary">
          {block.tone === "partial" ? <Layers className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.5} aria-hidden /> : <MapPinOff className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.5} aria-hidden />}
          <span><span className="font-medium text-warning">{block.tone === "partial" ? "Partial data. " : "Out of coverage. "}</span>{block.text}</span>
        </div>
      );
  }
}

export function ContextUsedExpander({ used }: { used: ContextUsed }) {
  const { data: memory } = useMemory();
  const mem = (memory ?? []).filter((m) => used.memoryItemIds.includes(m.id));
  const count = used.sourceIds.length + mem.length + used.contextRefs.length + (used.portfolio ? 1 : 0);
  return (
    <details className="group rounded-sm border border-border">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-13 text-text-secondary hover:text-text-primary">
        <ChevronRight className="size-3.5 transition-transform group-open:rotate-90" strokeWidth={1.5} aria-hidden />
        Context used ({count})
      </summary>
      <div className="flex flex-col gap-3 border-t border-border px-3 py-3 text-13">
        {used.portfolio && <p><span className="text-text-muted">Portfolio data: </span>{used.portfolio.fields.join(", ")}</p>}
        {used.contextRefs.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="text-text-muted">Attached: </span>{used.contextRefs.map((c, i) => <ContextChip key={`${c.label}-${i}`} context={c} />)}</div>}
        {mem.length > 0 && (
          <div>
            <p className="mb-1 text-text-muted">Capital Memory</p>
            <ul className="flex flex-col gap-1">{mem.map((m) => <li key={m.id} className="text-text-secondary">· {m.content} <span className="text-text-muted">({m.origin})</span></li>)}</ul>
          </div>
        )}
        {used.sourceIds.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="text-text-muted">Sources: </span>{used.sourceIds.map((s) => <SourceChip key={s} sourceId={s} />)}</div>}
        {count === 0 && <p className="text-text-muted">No portfolio data, memory or sources were used.</p>}
      </div>
    </details>
  );
}

export function AnswerView({ blocks, used, outcome, at, streamingId }: { blocks: AIBlock[]; used: ContextUsed | null; outcome: MessageOutcome | null; at?: ISODateTime; streamingId?: string | null }) {
  if (outcome === "insufficient_evidence") {
    return (
      <div className="flex flex-col gap-3">
        <div role="status" className="flex items-start gap-3 rounded-md border border-dashed border-border-strong p-4">
          <CircleSlash className="mt-0.5 size-5 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden />
          <div className="flex flex-col gap-1">
            <p className="text-14 font-medium text-text-primary">Insufficient evidence</p>
            <p className="text-13 text-text-secondary">The available sample data does not support a reliable answer, so nothing has been inferred. Try one of the suggested questions, or attach an asset or your portfolio as context.</p>
          </div>
        </div>
        {used && <ContextUsedExpander used={used} />}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {blocks.map((b) => <BlockView key={b.id} block={b} streaming={streamingId === b.id} />)}
      {used && <ContextUsedExpander used={used} />}
      {outcome && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <DisclaimerLine />
          {at && <AsOf asOf={at} />}
        </div>
      )}
    </div>
  );
}
