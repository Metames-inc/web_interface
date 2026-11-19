"use client";

import { ArrowLeft, Bell, CreditCard, Landmark, Lock, Receipt, ShieldCheck, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { KycBadge } from "@/components/domain/compliance";
import { SimulationBadge } from "@/components/domain/tags";
import { Select } from "@/components/ui/select";
import { BankingPanel } from "@/features/account/banking-panel";
import { BillingPanel } from "@/features/account/billing-panel";
import { TaxPanel } from "@/features/account/tax-panel";
import { VerificationPanel } from "@/features/account/verification-panel";
import { GeneralPanel, NotificationsPanel, PrivacyPanel } from "@/features/settings/sections";
import { useKyc, useUser } from "@/lib/data/hooks";
import { AppLink, useAppRouter } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";

export const SETTINGS_SECTIONS = [
  { id: "general", label: "General", group: "Account", icon: SlidersHorizontal, description: "Profile, appearance, language and display currency.", Panel: GeneralPanel },
  { id: "notifications", label: "Notifications", group: "Account", icon: Bell, description: "What AssetsAI tells you about, and when.", Panel: NotificationsPanel },
  { id: "privacy", label: "Data and privacy", group: "Account", icon: Lock, description: "Capital Memory, activity log and disclaimers.", Panel: PrivacyPanel },
  { id: "verification", label: "Verification", group: "Money", icon: ShieldCheck, description: "Your KYC level decides what you can buy, sell and withdraw.", Panel: VerificationPanel },
  { id: "banking", label: "Bank accounts", group: "Money", icon: Landmark, description: "Verified payout accounts at approved banks.", Panel: BankingPanel },
  { id: "tax", label: "Tax", group: "Money", icon: Receipt, description: "Tax residency, forms and wrappers used for estimates and withholding.", Panel: TaxPanel },
  { id: "billing", label: "Billing", group: "Money", icon: CreditCard, description: "Plan, usage and invoices.", Panel: BillingPanel },
] as const;
export type { SettingsSectionId } from "@/lib/settings-sections";
import type { SettingsSectionId } from "@/lib/settings-sections";

/** Settings is its own page with its own left sidebar (owner request D35). */
export function SettingsShell({ section }: { section: string }) {
  const current = SETTINGS_SECTIONS.find((s) => s.id === section) ?? SETTINGS_SECTIONS[0];
  const { data: user } = useUser();
  const { data: kyc } = useKyc();
  const router = useAppRouter();
  const groups = ["Account", "Money"] as const;
  const Panel = current.Panel;
  return (
    <div className="flex min-h-dvh bg-bg">
      <aside aria-label="Settings" className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-14 items-center px-3"><AppLink href="/" className="rounded-sm" aria-label="AssetsAI home"><Logo /></AppLink></div>
        <div className="px-3 pb-3">
          <AppLink href="/" className="flex h-(--control-h) items-center gap-2 rounded-sm px-2.5 text-14 text-text-secondary hover:bg-surface-hover hover:text-text-primary"><ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden />Back to app</AppLink>
        </div>
        <nav aria-label="Settings sections" className="flex-1 overflow-y-auto px-3">
          {groups.map((g) => (
            <div key={g} className="mb-4">
              <h2 className="px-2.5 pb-1 text-12 font-medium text-text-muted">{g === "Money" ? "Verification and money" : "Account"}</h2>
              <ul className="flex flex-col gap-0.5">
                {SETTINGS_SECTIONS.filter((s) => s.group === g).map((s) => {
                  const active = s.id === current.id;
                  const Icon = s.icon;
                  return (
                    <li key={s.id}>
                      <AppLink href={`/settings/${s.id}`} aria-current={active ? "page" : undefined} className={cn("flex h-(--control-h) items-center gap-2.5 rounded-sm px-2.5 text-14", active ? "bg-accent-subtle font-medium text-text-primary" : "text-text-secondary hover:bg-surface-hover hover:text-text-primary")}>
                        <Icon className={cn("size-4", active && "text-accent-text")} strokeWidth={1.5} aria-hidden />{s.label}
                      </AppLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-2.5 border-t border-border p-3">
          <span aria-hidden className="grid size-7 place-items-center rounded-full border border-border-strong text-12 font-medium">{user?.initials ?? "··"}</span>
          <span className="flex min-w-0 flex-col"><span className="truncate text-13">{user?.displayName ?? "Loading"}</span>{kyc && <KycBadge level={kyc.level} />}</span>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-bg px-4 lg:hidden">
          <AppLink href="/" className="flex items-center gap-1.5 rounded-sm text-14 text-text-secondary hover:text-text-primary"><ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden />Back</AppLink>
          <div className="ml-auto w-48"><Select aria-label="Settings section" value={current.id} onValueChange={(v) => router.push(`/settings/${v}`)} options={SETTINGS_SECTIONS.map((s) => ({ value: s.id, label: s.label }))} /></div>
        </header>
        <main id="main" className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
          <header className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="text-24 font-semibold">{current.label}</h1><SimulationBadge /></div>
            <p className="text-14 text-text-secondary">{current.description}</p>
          </header>
          <Panel />
        </main>
      </div>
    </div>
  );
}

export function SettingsSectionLink({ id, children }: { id: SettingsSectionId; children: ReactNode }) {
  return <AppLink href={`/settings/${id}`} className="text-accent-text underline">{children}</AppLink>;
}
