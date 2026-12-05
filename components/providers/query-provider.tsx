"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";

/** Chave usada para guardar o cache no localStorage. */
const PERSIST_KEY = "pyjourney:query-cache:v1";
/** Tempo maximo (24h) em que o cache persistido e reaproveitado. */
const MAX_AGE = 1000 * 60 * 60 * 24;

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Stale-while-revalidate: mostra o dado em cache e revalida em segundo plano.
        staleTime: 0,
        gcTime: MAX_AGE,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: 1,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

/**
 * Provider do TanStack Query com cache em memoria compartilhado por toda a
 * aplicacao e persistido no localStorage (sobrevive a recarregamentos).
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const [persister] = useState(() =>
    createSyncStoragePersister({
      storage: typeof window === "undefined" ? undefined : window.localStorage,
      key: PERSIST_KEY,
      throttleTime: 1000,
    }),
  );

  // Em SSR caímos no provider simples (o persister nao tem storage).
  if (typeof window === "undefined") {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: MAX_AGE }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
