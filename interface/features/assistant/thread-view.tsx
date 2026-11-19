"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ContextChip } from "@/components/domain/tags";
import { Button } from "@/components/ui/button";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { keys, useThread } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { AppLink } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import type { AIBlock, ContextRef, ContextUsed, MessageOutcome, ThreadId } from "@/types";
import { AnswerView } from "./blocks";
import { Composer } from "./composer";
import { suggestedPrompts } from "./suggested";

interface Live {
  /** Number of persisted messages when this request started; later ones belong to the live answer. */
  base: number;
  question: string;
  context: ContextRef[];
  phase: "thinking" | "retrieving" | "composing" | "streaming" | "error" | "stopped";
  blocks: AIBlock[];
  streamingId: string | null;
  used: ContextUsed | null;
  error?: string;
}

const PHASE_LABEL = { thinking: "Thinking", retrieving: "Retrieving sources", composing: "Composing answer" } as const;

export function ThreadView({ id }: { id: ThreadId }) {
  const r = useRepositories();
  const qc = useQueryClient();
  const { data: thread, isLoading, isError, refetch } = useThread(id);
  const { pending, setPending, attached, clear, setLastUsed } = useContextStore();
  const [live, setLive] = useState<Live | null>(null);
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const send = useCallback(
    async (text: string, context: ContextRef[]) => {
      abort.current?.abort();
      const ac = new AbortController();
      abort.current = ac;
      const base = qc.getQueryData<{ messages: unknown[] } | null>(keys.thread(id))?.messages.length ?? 0;
      setLive({ base, question: text, context, phase: "thinking", blocks: [], streamingId: null, used: null });
      try {
        for await (const ev of r.assistant.send(id, { text, context }, { signal: ac.signal })) {
          setLive((prev) => {
            if (!prev) return prev;
            switch (ev.type) {
              case "status":
                return { ...prev, phase: ev.phase };
              case "block_start":
                return { ...prev, phase: "streaming", blocks: [...prev.blocks, ev.block], streamingId: ev.block.id };
              case "block_delta":
                return {
                  ...prev,
                  blocks: prev.blocks.map((b) => (b.id === ev.blockId && "text" in b ? ({ ...b, text: b.text + ev.text } as AIBlock) : b)),
                };
              case "block_end":
                return { ...prev, streamingId: null };
              case "context_used":
                setLastUsed(ev.context);
                return { ...prev, used: ev.context };
              case "error":
                return { ...prev, phase: "error", error: ev.message };
              default:
                return prev;
            }
          });
        }
        await qc.invalidateQueries({ queryKey: keys.thread(id) });
        await qc.invalidateQueries({ queryKey: keys.threads });
        setLive((prev) => (prev?.phase === "error" ? prev : null));
      } catch (e) {
        if ((e as Error).name === "AbortError") setLive((prev) => (prev ? { ...prev, phase: "stopped", streamingId: null } : prev));
        else setLive((prev) => (prev ? { ...prev, phase: "error", error: "The request failed. Nothing was changed." } : prev));
      }
    },
    [id, r, qc, setLastUsed],
  );

  // Pick up a prompt submitted from Home or ⌘K.
  useEffect(() => {
    if (pending && pending.threadId === id) {
      const { text, context } = pending;
      setPending(null);
      void Promise.resolve().then(() => send(text, context));
    }
  }, [pending, id, send, setPending]);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [live?.blocks.length, thread?.messages.length]);

  if (isLoading) return <div className="mx-auto max-w-3xl p-6"><LoadingBlock rows={6} /></div>;
  if (isError) return <div className="mx-auto max-w-3xl p-6"><ErrorState onRetry={() => void refetch()} /></div>;
  if (!thread) return <div className="mx-auto max-w-3xl p-6"><EmptyState title="Thread not found" body={<AppLink href="/" className="text-accent-text underline">Start a new thread</AppLink>} /></div>;

  const messages = thread.messages;
  const lastQuestion = [...messages].reverse().find((m) => m.role === "user");
  const busy = !!live && live.phase !== "error" && live.phase !== "stopped";
  // While a request is live, show only messages that existed before it; the live view renders the rest.
  const shown = live ? messages.slice(0, live.base) : messages;

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-6 md:px-6">
        <h1 className="text-20 font-semibold text-text-primary">{thread.title}</h1>
        {shown.length === 0 && !live && <EmptyState title="No messages yet" body="Ask a question below." />}
        {shown.map((m) =>
          m.role === "user" ? (
            <UserBubble key={m.id} text={m.text} context={m.context} />
          ) : (
            <article key={m.id} aria-label="Assistant answer" className="flex flex-col gap-4">
              <AnswerView blocks={m.blocks} used={m.contextUsed} outcome={m.outcome} at={m.at} />
            </article>
          ),
        )}
        {live && (
          <>
            <UserBubble text={live.question} context={live.context} />
            <article aria-label="Assistant answer" aria-busy={busy} className="flex flex-col gap-4">
              {(live.phase === "thinking" || live.phase === "retrieving" || live.phase === "composing") && (
                <p role="status" className="flex items-center gap-2 text-13 text-text-secondary">
                  <span aria-hidden className="size-2 animate-pulse rounded-full bg-accent" />
                  {PHASE_LABEL[live.phase]}
                </p>
              )}
              <AnswerView blocks={live.blocks} used={live.used} outcome={null} streamingId={live.streamingId} />
              {live.phase === "stopped" && (
                <div role="status" className="flex flex-wrap items-center gap-2 text-13 text-text-secondary">
                  Generation stopped. The partial answer above is not saved.
                  <Button size="sm" onClick={() => void send(live.question, live.context)}><RotateCcw strokeWidth={1.5} aria-hidden />Regenerate</Button>
                </div>
              )}
              {live.phase === "error" && (
                <div role="alert" className="flex flex-col gap-2 rounded-sm border border-negative p-3 text-13">
                  <p><span className="font-medium text-negative">Error. </span>{live.error}</p>
                  <div><Button size="sm" onClick={() => void send(live.question, live.context)}><RotateCcw strokeWidth={1.5} aria-hidden />Retry</Button></div>
                </div>
              )}
            </article>
          </>
        )}
        <div ref={bottom} />
      </div>
      <div className="sticky bottom-0 border-t border-border bg-bg">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-3 md:px-6">
          {!busy && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {suggestedPrompts(attached.length ? attached : (lastQuestion?.role === "user" ? lastQuestion.context : [])).slice(0, 3).map((s) => (
                <Button key={s.label} size="sm" variant="ghost" className="shrink-0 border border-border" onClick={() => { const ctx = attached; clear(); void send(s.text, ctx); }}>
                  {s.label}
                </Button>
              ))}
            </div>
          )}
          <Composer
            streaming={busy}
            onStop={() => abort.current?.abort()}
            onSend={(text) => {
              const ctx = attached;
              clear();
              void send(text, ctx);
            }}
          />
        </div>
      </div>
    </div>
  );
}

function UserBubble({ text, context }: { text: string; context: ContextRef[] }) {
  return (
    <div className="flex flex-col items-end gap-1.5">
      <p className="max-w-[85%] rounded-md bg-surface-hover px-3 py-2 text-14 text-text-primary">{text}</p>
      {context.length > 0 && <div className="flex flex-wrap justify-end gap-1">{context.map((c, i) => <ContextChip key={`${c.label}-${i}`} context={c} />)}</div>}
    </div>
  );
}

export type { MessageOutcome };
