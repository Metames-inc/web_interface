import type { Metadata } from "next";
import { SettingsShell } from "@/components/settings/settings-shell";
import { SETTINGS_SECTION_IDS } from "@/lib/settings-sections";

export const metadata: Metadata = { title: "Settings" };
export const dynamicParams = false;

export function generateStaticParams() {
  return SETTINGS_SECTION_IDS.map((section) => ({ section }));
}

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <SettingsShell key={section} section={section} />;
}
