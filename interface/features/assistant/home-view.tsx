"use client";

import { LogoMark } from "@/components/brand/logo";
import { DisclaimerLine } from "@/components/domain/tags";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { useContextStore } from "@/stores/context.store";
import { Composer } from "./composer";
import { actionPrompts, suggestedPrompts } from "./suggested";
import { useStartThread } from "./use-start-thread";
import { useEffect } from "react";

export function AssistantHome() {
  const start = useStartThread();
  const { attached, clear, setView } = useContextStore();
  useEffect(() => setView({ kind: "view", route: "/", label: "Assistant" }), [setView]);
  const go = (text: string) => {
    const ctx = attached;
    clear();
    void start(text, ctx);
  };
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] w-full max-w-3xl flex-col justify-center gap-8 px-4 py-10 md:px-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <LogoMark className="size-12 text-text-primary" />
        <h1 className="text-24 font-semibold text-text-primary text-balance">{t.app.tagline}</h1>
        <p className="max-w-lg text-14 text-text-secondary">Ask about any asset, your portfolio or a strategy. Answers separate facts from inference and show where every number comes from.</p>
      </div>
      <Composer onSend={go} autoFocus />
      <section aria-labelledby="suggested-h" className="flex flex-col gap-2">
        <h2 id="suggested-h" className="text-12 font-medium tracking-wide text-text-muted uppercase">{attached.length ? "Suggested for the attached context" : "Research"}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {suggestedPrompts(attached).map((s) => (
            <Button key={s.label} variant="secondary" className="h-auto min-h-(--control-h) justify-start py-2 text-left whitespace-normal" onClick={() => go(s.text)}>
              {s.label}
            </Button>
          ))}
        </div>
      </section>
      {!attached.length && (
        <section aria-labelledby="act-h" className="flex flex-col gap-2">
          <h2 id="act-h" className="text-12 font-medium tracking-wide text-text-muted uppercase">Act through the assistant</h2>
          <p className="text-13 text-text-secondary">The assistant prepares orders, payouts and checks. You confirm every action, and execution is simulated.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {actionPrompts().map((s) => (
              <Button key={s.label} variant="secondary" className="h-auto min-h-(--control-h) justify-start py-2 text-left whitespace-normal" onClick={() => go(s.text)}>{s.label}</Button>
            ))}
          </div>
        </section>
      )}
      <DisclaimerLine className="text-center" />
    </div>
  );
}
