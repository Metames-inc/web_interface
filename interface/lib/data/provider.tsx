"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";
import { createMockRepositories } from "./mock";
import type { Repositories } from "./repositories";

const RepositoryContext = createContext<Repositories | null>(null);

/** Dependency injection point: swap createMockRepositories for real implementations here. */
export function DataProvider({ children, repositories }: { children: ReactNode; repositories?: Repositories }) {
  const [repos] = useState(() => repositories ?? createMockRepositories());
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } } }),
  );
  return (
    <RepositoryContext.Provider value={repos}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </RepositoryContext.Provider>
  );
}

export function useRepositories(): Repositories {
  const r = useContext(RepositoryContext);
  if (!r) throw new Error("useRepositories must be used inside <DataProvider>");
  return r;
}
