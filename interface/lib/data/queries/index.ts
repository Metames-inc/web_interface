"use client";

import { useQuery } from "@tanstack/react-query";
import type { AssetId, AssetQuery, SourceId } from "@/types";
import { useRepositories } from "../provider";

/** Query keys are centralised so mutations can invalidate precisely. */
export const qk = {
  sources: ["sources"] as const,
  asset: (id: AssetId) => ["asset", id] as const,
  assetSearch: (q: AssetQuery) => ["assets", "search", q] as const,
  portfolio: ["portfolio"] as const,
  freshness: ["freshness"] as const,
};

export function useSources() {
  const r = useRepositories();
  return useQuery({ queryKey: qk.sources, queryFn: () => r.sources.list(), staleTime: Infinity });
}

export function useSource(id: SourceId | undefined) {
  const q = useSources();
  return { ...q, data: id ? q.data?.find((s) => s.id === id) : undefined };
}

export function useAsset(id: AssetId) {
  const r = useRepositories();
  return useQuery({ queryKey: qk.asset(id), queryFn: () => r.assets.get(id) });
}

export function useAssetSearch(q: AssetQuery) {
  const r = useRepositories();
  return useQuery({ queryKey: qk.assetSearch(q), queryFn: () => r.assets.search(q) });
}

export function useFreshness() {
  const r = useRepositories();
  return useQuery({ queryKey: qk.freshness, queryFn: () => r.monitoring.getFreshness() });
}
