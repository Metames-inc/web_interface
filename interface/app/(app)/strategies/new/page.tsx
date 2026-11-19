import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/skeleton";
import { StrategyNew } from "@/features/strategies/strategy-new";

export const metadata: Metadata = { title: "Draft strategy" };
export default function Page() {
  return <Suspense fallback={<div className="p-6"><LoadingBlock rows={6} /></div>}><StrategyNew /></Suspense>;
}
