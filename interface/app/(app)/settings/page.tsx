import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/skeleton";
import { SettingsView } from "@/features/settings/settings-view";

export const metadata: Metadata = { title: "Settings" };
export default function Page() {
  return <Suspense fallback={<div className="p-6"><LoadingBlock rows={6} /></div>}><SettingsView /></Suspense>;
}
