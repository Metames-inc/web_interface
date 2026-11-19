"use client";

import { create } from "zustand";
import type { ContextRef, ContextUsed, ThreadId } from "@/types/assistant";

/** What the assistant currently "sees" (brief 5.1 right panel) and chips staged for the next prompt. */
export interface PendingPrompt {
  threadId: ThreadId;
  text: string;
  context: ContextRef[];
}

interface ContextState {
  view: ContextRef | null;
  attached: ContextRef[];
  /** What the most recent answer actually used (shown in the right panel). */
  lastUsed: ContextUsed | null;
  /** A prompt submitted from Home or ⌘K, picked up by the thread page after navigation. */
  pending: PendingPrompt | null;
  setLastUsed: (u: ContextUsed | null) => void;
  setPending: (p: PendingPrompt | null) => void;
  setView: (v: ContextRef | null) => void;
  attach: (c: ContextRef) => void;
  detach: (index: number) => void;
  clear: () => void;
}

const same = (a: ContextRef, b: ContextRef) => JSON.stringify(a) === JSON.stringify(b);

export const useContextStore = create<ContextState>()((set) => ({
  view: null,
  attached: [],
  lastUsed: null,
  pending: null,
  setLastUsed: (lastUsed) => set({ lastUsed }),
  setPending: (pending) => set({ pending }),
  setView: (view) => set({ view }),
  attach: (c) => set((s) => (s.attached.some((x) => same(x, c)) ? s : { attached: [...s.attached, c] })),
  detach: (i) => set((s) => ({ attached: s.attached.filter((_, j) => j !== i) })),
  clear: () => set({ attached: [] }),
}));
