import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/skeleton";
import { StrategyDetail } from "@/features/strategies/strategy-detail";
import { staticStrategyIds } from "@/lib/static-params";
import type { StrategyId } from "@/types";

export function generateStaticParams() {
  return staticStrategyIds().map((id) => ({ id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Suspense fallback={<div className="p-6"><LoadingBlock rows={6} /></div>}><StrategyDetail key={id} id={id as StrategyId} /></Suspense>;
}
