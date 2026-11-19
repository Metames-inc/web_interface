"use client";

import { ArrowUp, Sparkles } from "lucide-react";
import { useId, useState } from "react";
import { useStartThread } from "@/features/assistant/use-start-thread";
import { useContextStore } from "@/stores/context.store";

/** Ask the assistant from anywhere; the current page and attached modules go with the question (D36). */
export function QuickAsk({ onSent, placeholder = "Ask the assistant" }: { onSent?: () => void; placeholder?: string }) {
  const [text, setText] = useState("");
  const id = useId();
  const start = useStartThread();
  const { view, attached, clear } = useContextStore();
  const send = () => {
    const v = text.trim();
    if (!v) return;
    const ctx = [...(view && view.kind !== "view" ? [view] : []), ...attached];
    clear();
    setText("");
    onSent?.();
    void start(v, ctx);
  };
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); send(); }}
      className="flex items-center gap-1 rounded-sm border border-border-strong bg-surface-raised pl-2 transition-state focus-within:border-accent"
    >
      <Sparkles className="size-4 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden />
      <label className="sr-only" htmlFor={id}>Ask the assistant about this page</label>
      <input id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="h-(--control-h) min-w-0 flex-1 bg-transparent text-13 text-text-primary placeholder:text-text-muted focus-visible:outline-none" />
      <button type="submit" aria-label="Send question" disabled={!text.trim()} className="mr-1 grid size-7 place-items-center rounded-sm text-text-secondary hover:bg-surface-hover hover:text-text-primary disabled:opacity-50"><ArrowUp className="size-4" strokeWidth={1.5} aria-hidden /></button>
    </form>
  );
}
