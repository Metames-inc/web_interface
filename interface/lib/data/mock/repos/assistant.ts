import type { AssistantRepository } from "@/lib/data/repositories";
import type { AIMessage, AssistantStreamEvent, Thread, ThreadId, UserMessage } from "@/types";
import { daysAgo } from "../clock";
import { MOCK_LATENCY_MS, delay, nowIso } from "../util";

/**
 * PHASE 1 STUB. Thread CRUD is complete; `send` only returns the Insufficient evidence
 * response. The six scripted prompts are implemented in Phase 2.
 */
const threads: Thread[] = [
  { id: "th_risks" as ThreadId, title: "Biggest risks in my portfolio", pinned: true, updatedAt: daysAgo(1), messages: [] },
  { id: "th_compare" as ThreadId, title: "Compare NVLI, MRTG and HLDU", pinned: false, updatedAt: daysAgo(3), messages: [] },
  { id: "th_div" as ThreadId, title: "Dividend yield above 4%, low volatility", pinned: false, updatedAt: daysAgo(6), messages: [] },
];

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

export function createAssistantRepository(): AssistantRepository {
  let n = 0;
  const find = (id: ThreadId) => threads.find((t) => t.id === id);
  return {
    listThreads: () =>
      delay(
        threads
          .map(({ messages: _m, ...s }) => s)
          .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.updatedAt < b.updatedAt ? 1 : -1)),
      ),
    getThread: (id) => delay(find(id) ?? null),
    async createThread(init) {
      const t: Thread = { id: `th_new_${++n}` as ThreadId, title: init?.title ?? "New thread", pinned: false, updatedAt: nowIso(), messages: [] };
      threads.unshift(t);
      const { messages: _m, ...summary } = t;
      return delay(summary);
    },
    async renameThread(id, title) {
      const t = find(id);
      if (t) t.title = title;
      return delay(undefined);
    },
    async setPinned(id, pinned) {
      const t = find(id);
      if (t) t.pinned = pinned;
      return delay(undefined);
    },
    async deleteThread(id) {
      const i = threads.findIndex((t) => t.id === id);
      if (i >= 0) threads.splice(i, 1);
      return delay(undefined);
    },
    async *send(id, input, { signal }): AsyncIterable<AssistantStreamEvent> {
      const t = find(id);
      const user: UserMessage = { id: `m_${++n}`, role: "user", text: input.text, context: input.context, at: nowIso() };
      t?.messages.push(user);
      yield { type: "status", phase: "thinking" };
      await wait(MOCK_LATENCY_MS * 3, signal);
      const block = {
        id: "b1",
        type: "summary" as const,
        text: "Insufficient evidence. The available sample data does not cover this question well enough to answer it reliably.",
      };
      yield { type: "block_start", block };
      yield { type: "block_end", blockId: block.id };
      const msg: AIMessage = { id: `m_${++n}`, role: "assistant", blocks: [block], contextUsed: { memoryItemIds: [], sourceIds: [], contextRefs: input.context }, outcome: "insufficient_evidence", at: nowIso() };
      t?.messages.push(msg);
      yield { type: "context_used", context: msg.contextUsed };
      yield { type: "done", outcome: "insufficient_evidence" };
    },
  };
}
