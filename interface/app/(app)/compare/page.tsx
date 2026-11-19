import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/skeleton";
import { CompareView } from "@/features/compare/compare-view";

export const metadata: Metadata = { title: "Compare" };
export default function Page() {
  return <Suspense fallback={<div className="p-6"><LoadingBlock rows={6} /></div>}><CompareView /></Suspense>;
}
