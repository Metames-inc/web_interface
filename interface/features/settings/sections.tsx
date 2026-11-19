"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { DISCLAIMER_FULL } from "@/lib/copy/legal";
import { keys, usePrefs, useUser } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { useAppRouter } from "@/lib/nav";
import { useUiStore } from "@/stores/ui.store";
import { ccy, type Preferences } from "@/types";

function useSavePrefs() {
  const r = useRepositories();
  const qc = useQueryClient();
  return async (patch: Partial<Preferences>) => {
    await r.user.updatePreferences(patch);
    qc.invalidateQueries({ queryKey: keys.prefs });
  };
}

export function GeneralPanel() {
  const ui = useUiStore();
  const { data: prefs } = usePrefs();
  const { data: user } = useUser();
  const save = useSavePrefs();
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Profile" />
        <CardBody className="flex items-center gap-3">
          <span aria-hidden className="grid size-10 place-items-center rounded-full border border-border-strong text-14 font-medium">{user?.initials ?? "··"}</span>
          <span className="flex flex-col"><span className="text-14">{user?.displayName ?? "Loading"}</span><span className="text-12 text-text-muted">Simulated account · sample data</span></span>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Appearance" />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Theme">{({ id }) => <Select id={id} value={ui.theme} onValueChange={(v) => ui.setTheme(v as "dark" | "light")} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]} />}</Field>
          <Field label="Density" hint="Compact fits more rows in tables.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={ui.density} onValueChange={(v) => ui.setDensity(v as "comfortable" | "compact")} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />}</Field>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Language and currency" description="Your country of tax residence is managed under Tax." />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Locale" hint="Number and date formats.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={ui.locale} onValueChange={(v) => ui.setLocale(v as "en-US" | "en-GB")} options={[{ value: "en-US", label: "English (United States)" }, { value: "en-GB", label: "English (United Kingdom)" }]} />}</Field>
          <Field label="Display currency" hint="The sample portfolio is valued in USD in this version.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={prefs?.baseCurrency ?? "USD"} onValueChange={(v) => void save({ baseCurrency: ccy(v) })} options={["USD", "GBP", "EUR", "AED", "SAR"].map((c) => ({ value: c, label: c }))} />}</Field>
        </CardBody>
      </Card>
    </div>
  );
}

export function NotificationsPanel() {
  const { data: prefs } = usePrefs();
  const save = useSavePrefs();
  return (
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
  );
}

export function PrivacyPanel() {
  const router = useAppRouter();
  return (
    <div className="flex flex-col gap-4">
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
    </div>
  );
}
