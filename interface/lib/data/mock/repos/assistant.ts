import type { AssistantRepository } from "@/lib/data/repositories";
import type { AIBlock, AIMessage, AssistantStreamEvent, Thread, ThreadId, UserMessage } from "@/types";
import { runScript } from "../assistant/engine";
import { daysAgo } from "../clock";
import { MOCK_LATENCY_MS, appendAudit, delay, nowIso } from "../util";

/** Threads are in-memory; answers come from the deterministic script engine (../assistant/engine). */
const threads: Thread[] = [
  { id: "th_risks" as ThreadId, title: "Biggest risks in my portfolio", pinned: true, updatedAt: daysAgo(1), messages: [] },
  { id: "th_compare" as ThreadId, title: "Compare NVLI, MRTG and HLDU", pinned: false, updatedAt: daysAgo(3), messages: [] },
  { id: "th_div" as ThreadId, title: "Dividend yield above 4%, low volatility", pinned: false, updatedAt: daysAgo(6), messages: [] },
];

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (ms <= 0 && !signal?.aborted) return resolve();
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
      if (t && (t.title === "New thread" || t.messages.length === 1)) t.title = input.text.length > 60 ? `${input.text.slice(0, 57)}…` : input.text;
      if (t) t.updatedAt = nowIso();

      const step = Math.max(MOCK_LATENCY_MS, 0);
      yield { type: "status", phase: "thinking" };
      await wait(step * 4, signal);
      const result = runScript(input.text, input.context);
      if (result.error) {
        yield { type: "error", code: result.error.code, message: result.error.message, retryable: true };
        return;
      }
      yield { type: "status", phase: "retrieving" };
      await wait(step * 3, signal);
      yield { type: "status", phase: "composing" };

      const finished: AIBlock[] = [];
      for (const block of result.blocks) {
        const streamable = block.type === "summary" || block.type === "analysis" || block.type === "inference";
        if (streamable) {
          const full = block.text;
          yield { type: "block_start", block: { ...block, text: "" } };
          const words = full.split(/(\s+)/);
          for (let i = 0; i < words.length; i += 6) {
            await wait(step / 3, signal);
            yield { type: "block_delta", blockId: block.id, text: words.slice(i, i + 6).join("") };
          }
        } else {
          await wait(step, signal);
          yield { type: "block_start", block };
        }
        yield { type: "block_end", blockId: block.id };
        finished.push(block);
      }
      yield { type: "context_used", context: result.contextUsed };
      if (result.handoff) yield { type: "handoff", target: "strategy_builder", draft: result.handoff };
      const msg: AIMessage = { id: `m_${++n}`, role: "assistant", blocks: finished, contextUsed: result.contextUsed, outcome: result.outcome, at: nowIso() };
      t?.messages.push(msg);
      appendAudit({ actor: "ai", action: "assistant.answer", summary: `Answered: ${t?.title ?? input.text}`, parameters: { thread: id, outcome: result.outcome }, status: "success", entity: { kind: "thread", id } });
      yield { type: "done", outcome: result.outcome };
    },
  };
}
