"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Page, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { DISCLAIMER_FULL } from "@/lib/copy/legal";
import { keys, usePrefs } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { useAppRouter, useAppSearchParams } from "@/lib/nav";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VerificationPanel } from "@/features/account/verification-panel";
import { BankingPanel } from "@/features/account/banking-panel";
import { TaxPanel } from "@/features/account/tax-panel";
import { BillingPanel } from "@/features/account/billing-panel";
import { useContextStore } from "@/stores/context.store";
import { useUiStore } from "@/stores/ui.store";
import { ccy, type Preferences } from "@/types";

export function SettingsView() {
  const ui = useUiStore();
  const { data: prefs } = usePrefs();
  const r = useRepositories();
  const qc = useQueryClient();
  const router = useAppRouter();
  const params = useAppSearchParams();
  const setView = useContextStore((s) => s.setView);
  useEffect(() => setView({ kind: "view", route: "/settings", label: "Settings" }), [setView]);
  const save = async (patch: Partial<Preferences>) => { await r.user.updatePreferences(patch); qc.invalidateQueries({ queryKey: keys.prefs }); };

  const tab = params.get("tab") ?? "general";
  return (
    <Page className="max-w-4xl">
      <PageHeader title="Settings" />
      <Tabs value={tab} onValueChange={(v) => router.replace(v === "general" ? "/settings" : `/settings?tab=${v}`)}>
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="verification">Verification</TabsTrigger>
          <TabsTrigger value="banking">Bank accounts</TabsTrigger>
          <TabsTrigger value="tax">Tax</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>
        <TabsContent value="verification"><VerificationPanel /></TabsContent>
        <TabsContent value="banking"><BankingPanel /></TabsContent>
        <TabsContent value="tax"><TaxPanel /></TabsContent>
        <TabsContent value="billing"><BillingPanel /></TabsContent>
        <TabsContent value="general" className="flex flex-col gap-6">
      <Card>
        <CardHeader title="Appearance" />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Theme">{({ id }) => <Select id={id} value={ui.theme} onValueChange={(v) => ui.setTheme(v as "dark" | "light")} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} />}</Field>
          <Field label="Density" hint="Compact fits more rows in tables.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={ui.density} onValueChange={(v) => ui.setDensity(v as "comfortable" | "compact")} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />}</Field>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Region and currency" />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Locale" hint="Number and date formats.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={ui.locale} onValueChange={(v) => ui.setLocale(v as "en-US" | "en-GB")} options={[{ value: "en-US", label: "English (United States)" }, { value: "en-GB", label: "English (United Kingdom)" }]} />}</Field>
          <Field label="Base currency" hint="The sample portfolio is valued in USD in this version.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={prefs?.baseCurrency ?? "USD"} onValueChange={(v) => void save({ baseCurrency: ccy(v) })} options={["USD", "GBP", "EUR", "AED", "SAR"].map((c) => ({ value: c, label: c }))} />}</Field>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Notifications" description="Delivered in the app. Email is not available in this version." />
        <CardBody className="flex flex-col gap-4">
          {!prefs ? <LoadingBlock rows={3} /> : (
            <>
              <Switch label="Strategy triggers" checked={prefs.notifications.strategyTriggers} onCheckedChange={(v) => void save({ notifications: { ...prefs.notifications, strategyTriggers: v } })} />
              <Switch label="Stale data warnings" checked={prefs.notifications.staleData} onCheckedChange={(v) => void save({ notifications: { ...prefs.notifications, staleData: v } })} />
              <Switch label="Weekly summary" checked={prefs.notifications.weeklySummary} onCheckedChange={(v) => void save({ notifications: { ...prefs.notifications, weeklySummary: v } })} />
            </>
          )}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Data and privacy" />
        <CardBody className="flex flex-wrap gap-2">
          <Button onClick={() => router.push("/memory")}>Manage Capital Memory</Button>
          <Button onClick={() => router.push("/activity")}>View activity log</Button>
          <Button variant="ghost" onClick={() => router.push("/onboarding")}>Restart onboarding</Button>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Disclaimers" description="Final wording is pending legal review." />
        <CardBody className="flex flex-col gap-3 text-13 text-text-secondary">{DISCLAIMER_FULL.split("\n\n").map((p) => <p key={p}>{p}</p>)}</CardBody>
      </Card>
        </TabsContent>
      </Tabs>
    </Page>
  );
}
