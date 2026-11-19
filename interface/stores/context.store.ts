"use client";

import { create } from "zustand";
import type { ContextRef } from "@/types/assistant";

/** What the assistant currently "sees" (brief 5.1 right panel) and chips staged for the next prompt. */
interface ContextState {
  view: ContextRef | null;
  attached: ContextRef[];
  setView: (v: ContextRef | null) => void;
  attach: (c: ContextRef) => void;
  detach: (index: number) => void;
  clear: () => void;
}

const same = (a: ContextRef, b: ContextRef) => JSON.stringify(a) === JSON.stringify(b);

export const useContextStore = create<ContextState>()((set) => ({
  view: null,
  attached: [],
  setView: (view) => set({ view }),
  attach: (c) => set((s) => (s.attached.some((x) => same(x, c)) ? s : { attached: [...s.attached, c] })),
  detach: (i) => set((s) => ({ attached: s.attached.filter((_, j) => j !== i) })),
  clear: () => set({ attached: [] }),
}));
