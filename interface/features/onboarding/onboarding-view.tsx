"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RadioGroup as RG } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { SimulationBadge } from "@/components/domain/tags";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/checkbox";
import { Select } from "@/components/ui/select";
import { DISCLAIMER_SHORT } from "@/lib/copy/legal";
import { keys } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { useAppRouter } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";
import type { Jurisdiction, OnboardingState } from "@/types";

const GOALS = ["Preserve capital", "Generate income", "Long-term growth", "Diversify internationally", "Research specific companies"];
const HORIZONS: [NonNullable<OnboardingState["horizon"]>, string][] = [["lt_1y", "Less than 1 year"], ["1_3y", "1 to 3 years"], ["3_7y", "3 to 7 years"], ["gt_7y", "More than 7 years"]];
const QUESTIONS = [
  { q: "If your portfolio fell 15% in a month, what would you most likely do?", a: ["Reduce risk to limit further losses", "Wait and review the reasons", "Add to positions that still meet my criteria"] },
  { q: "Which matters more to you over the next few years?", a: ["Stable value", "A balance of stability and growth", "Higher growth, accepting larger swings"] },
  { q: "How much of a temporary decline could you hold through?", a: ["Up to 5%", "Up to 15%", "More than 15%"] },
];

function Radio({ label, value, options, onChange }: { label: string; value: string | null; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-14 font-medium text-text-primary">{label}</legend>
      <RG.Root value={value ?? ""} onValueChange={onChange} className="flex flex-col gap-2" aria-label={label}>
        {options.map(([v, l]) => (
          <label key={v} className={cn("flex cursor-pointer items-center gap-3 rounded-sm border px-3 py-2.5 text-14", value === v ? "border-accent bg-accent-subtle" : "border-border-strong hover:bg-surface-hover")}>
            <RG.Item value={v} className="grid size-4 shrink-0 place-items-center rounded-full border border-border-strong data-[state=checked]:border-accent">
              <RG.Indicator className="size-2 rounded-full bg-accent" />
            </RG.Item>
            {l}
          </label>
        ))}
      </RG.Root>
    </fieldset>
  );
}

export function OnboardingView() {
  const r = useRepositories();
  const qc = useQueryClient();
  const router = useAppRouter();
  const [step, setStep] = useState(0);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [horizon, setHorizon] = useState<OnboardingState["horizon"]>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([null, null, null]);
  const [residency, setResidency] = useState<string>("none");
  const [sample, setSample] = useState(true);
  const STEPS = ["Goals", "Horizon", "Risk", "Residency", "Accounts"];

  const tolerance = (() => {
    const done = answers.filter((x): x is number => x !== null);
    if (done.length < 3) return null;
    const avg = done.reduce((a, b) => a + b, 0) / done.length;
    return avg < 0.75 ? "conservative" : avg < 1.5 ? "moderate" : "growth";
  })() as OnboardingState["riskTolerance"];

  const finish = async () => {
    await r.user.saveOnboarding({ completed: true, skippedSteps: skipped, goals, horizon, riskTolerance: tolerance, residency: residency === "none" ? null : (residency as Jurisdiction), useSamplePortfolio: sample });
    if (goals.length) await r.memory.create({ category: "goals_profile", content: `Goals: ${goals.join(", ").toLowerCase()}.` });
    if (horizon) await r.memory.create({ category: "goals_profile", content: `Investment horizon: ${HORIZONS.find((h) => h[0] === horizon)![1].toLowerCase()}.` });
    if (tolerance) await r.memory.create({ category: "risk_preferences", content: `Risk tolerance from questionnaire: ${tolerance}.` });
    await Promise.all([qc.invalidateQueries({ queryKey: keys.memory }), qc.invalidateQueries({ queryKey: keys.user }), qc.invalidateQueries({ queryKey: keys.onboarding })]);
    router.push("/");
  };
  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : void finish());
  const skip = () => { setSkipped((s) => [...s, STEPS[step]!]); next(); };

  const body: ReactNode[] = [
    <fieldset key="g" className="flex flex-col gap-2"><legend className="mb-2 text-14 font-medium">What are you using AssetsAI for? Choose any.</legend>{GOALS.map((g) => <Checkbox key={g} checked={goals.includes(g)} onCheckedChange={(v) => setGoals((s) => (v ? [...s, g] : s.filter((x) => x !== g)))} label={g} />)}</fieldset>,
    <Radio key="h" label="Over what period do you expect to hold most investments?" value={horizon} options={HORIZONS} onChange={(v) => setHorizon(v as OnboardingState["horizon"])} />,
    <div key="r" className="flex flex-col gap-6">
      <p className="text-13 text-text-secondary">Three questions. There are no right answers; this only shapes how answers are framed.</p>
      {QUESTIONS.map((q, i) => <Radio key={q.q} label={q.q} value={answers[i] === null ? null : String(answers[i])} options={q.a.map((a, j) => [String(j), a])} onChange={(v) => setAnswers((s) => s.map((x, k) => (k === i ? Number(v) : x)))} />)}
      {tolerance && <p role="status" className="text-14">Your answers suggest a <span className="font-medium">{tolerance}</span> risk tolerance. You can change this in Capital Memory.</p>}
    </div>,
    <div key="res" className="flex flex-col gap-3">
      <p className="text-14 font-medium">Where are you resident for tax and regulatory purposes?</p>
      <p className="text-13 text-text-secondary">This affects which assets can be shown. Some asset classes are not covered in every jurisdiction.</p>
      <Select aria-label="Residency" value={residency} onValueChange={setResidency} options={[{ value: "none", label: "Prefer not to say" }, { value: "US", label: "United States" }, { value: "UK", label: "United Kingdom" }, { value: "AE", label: "United Arab Emirates" }, { value: "SA", label: "Saudi Arabia" }, { value: "EU", label: "European Union" }]} />
    </div>,
    <div key="acc" className="flex flex-col gap-4">
      <div className="rounded-md border border-dashed border-border-strong p-4">
        <p className="text-14 font-medium">Connect a brokerage account</p>
        <p className="mt-1 text-13 text-text-secondary">Read-only account connections are coming soon. No credentials are requested in this version.</p>
        <Button className="mt-3" disabled>Connect account (coming soon)</Button>
      </div>
      <Switch label="Start with the sample portfolio" description="A simulated multi-currency portfolio so every screen has data." checked={sample} onCheckedChange={setSample} />
    </div>,
  ];

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-8 px-4 py-10">
      <div className="flex items-center justify-between"><Logo /><SimulationBadge /></div>
      <div className="flex flex-col gap-2">
        <p className="text-13 text-text-muted">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
        <div className="flex gap-1" aria-hidden>{STEPS.map((s, i) => <span key={s} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-accent" : "bg-surface-hover")} />)}</div>
      </div>
      <h1 className="text-24 font-semibold">{["Your goals", "Your horizon", "Your risk tolerance", "Your residency", "Accounts and data"][step]}</h1>
      {body[step]}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={skip}>Skip</Button>
          <Button variant="primary" onClick={next}>{step === STEPS.length - 1 ? "Finish" : "Continue"}</Button>
        </div>
      </div>
      <p className="text-12 text-text-muted">{DISCLAIMER_SHORT}</p>
    </main>
  );
}
