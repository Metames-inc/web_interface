"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { keys } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { useAppRouter } from "@/lib/nav";
import { useContextStore } from "@/stores/context.store";
import type { ContextRef } from "@/types";

/** Creates a thread, stages the prompt and opens the thread page, which sends it. */
export function useStartThread() {
  const r = useRepositories();
  const qc = useQueryClient();
  const router = useAppRouter();
  const setPending = useContextStore((s) => s.setPending);
  return useCallback(
    async (text: string, context: ContextRef[]) => {
      const t = await r.assistant.createThread({ title: text.length > 60 ? `${text.slice(0, 57)}…` : text, context });
      setPending({ threadId: t.id, text, context });
      await qc.invalidateQueries({ queryKey: keys.threads });
      router.push(`/assistant/${t.id}`);
    },
    [r, qc, router, setPending],
  );
}
