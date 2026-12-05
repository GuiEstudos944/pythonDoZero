"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useIsRestoring, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CollectionKey, DataSnapshot, EntityOf, UserSettings } from "@/types";
import {
  DEFAULT_SETTINGS,
  createAdapter,
  isSupabaseConfigured,
} from "@/lib/data";
import { uid } from "@/lib/utils";
import { useAuth } from "./auth-provider";

export type NewEntity<K extends CollectionKey> = Omit<EntityOf<K>, "id" | "created_at"> &
  Partial<Pick<EntityOf<K>, "id" | "created_at">>;

interface DataContextValue {
  /** Snapshot atual (vem do cache em memoria/localStorage enquanto revalida). */
  data: DataSnapshot | null;
  /** Verdadeiro apenas na primeira carga sem nenhum dado em cache. */
  loading: boolean;
  /** Verdadeiro na primeira visita absoluta (sem cache) e enquanto restaura. */
  isFirstLoad: boolean;
  /** Verdadeiro durante qualquer revalidacao em segundo plano. */
  isFetching: boolean;
  error: string | null;
  clearError: () => void;
  add: <K extends CollectionKey,>(
    collection: K,
    input: NewEntity<K>,
  ) => Promise<EntityOf<K>>;
  update: <K extends CollectionKey,>(
    collection: K,
    id: string,
    patch: Partial<EntityOf<K>>,
  ) => Promise<void>;
  remove: <K extends CollectionKey,>(collection: K, id: string) => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  importSnapshot: (snapshot: DataSnapshot) => Promise<void>;
  resetData: () => Promise<void>;
  reload: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

/** Chave unica do snapshot: cache compartilhado por toda a aplicacao. */
const SNAPSHOT_KEY = ["pyjourney", "snapshot"] as const;

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Ocorreu um erro inesperado ao salvar os dados.";
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const isRestoring = useIsRestoring();

  const userId = user?.id ?? null;
  const [error, setError] = useState<string | null>(null);

  /** Adaptador estavel por usuario (Supabase quando logado, senao local). */
  const adapter = useMemo(() => createAdapter(userId), [userId]);

  const authResolved = !authLoading;
  const enabled = authResolved && (!isSupabaseConfigured || Boolean(user));

  const query = useQuery({
    queryKey: SNAPSHOT_KEY,
    queryFn: () => adapter.load(),
    enabled,
  });

  // Evita vazar cache entre contas quando o usuario muda.
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const previous = prevUserIdRef.current;
    if (previous !== undefined && previous !== userId) {
      queryClient.removeQueries({ queryKey: SNAPSHOT_KEY });
    }
    prevUserIdRef.current = userId;
  }, [userId, queryClient]);

  const data = query.data ?? null;
  const loading = !authLoading && !isRestoring && enabled && query.isPending;
  // Skeleton discreto apenas quando nao ha nenhum dado em cache para mostrar.
  const isFirstLoad = !data && !isRestoring && (authLoading || (enabled && query.isPending));

  const clearError = useCallback(() => setError(null), []);

  /**
   * Aplica uma atualizacao otimista no cache e devolve o snapshot anterior
   * (para rollback em caso de erro).
   */
  const applyOptimistic = useCallback(
    (updater: (prev: DataSnapshot) => DataSnapshot): DataSnapshot | undefined => {
      const previous = queryClient.getQueryData<DataSnapshot>(SNAPSHOT_KEY);
      if (previous) queryClient.setQueryData<DataSnapshot>(SNAPSHOT_KEY, updater(previous));
      return previous;
    },
    [queryClient],
  );

  const rollback = useCallback(
    (previous: DataSnapshot | undefined) => {
      if (previous) {
        queryClient.setQueryData<DataSnapshot>(SNAPSHOT_KEY, previous);
      } else {
        void queryClient.invalidateQueries({ queryKey: SNAPSHOT_KEY });
      }
    },
    [queryClient],
  );

  const add = useCallback(
    async <K extends CollectionKey,>(collection: K, input: NewEntity<K>) => {
      const row = {
        id: uid(),
        created_at: new Date().toISOString(),
        ...input,
      } as EntityOf<K>;

      const previous = applyOptimistic(
        (prev) =>
          ({
            ...prev,
            [collection]: [...(prev[collection] as EntityOf<K>[]), row],
          }) as DataSnapshot,
      );

      try {
        await adapter.insert(collection, row);
      } catch (err) {
        setError(describeError(err));
        rollback(previous);
      }
      return row;
    },
    [adapter, applyOptimistic, rollback],
  );

  const update = useCallback(
    async <K extends CollectionKey,>(
      collection: K,
      id: string,
      patch: Partial<EntityOf<K>>,
    ) => {
      const previous = applyOptimistic(
        (prev) =>
          ({
            ...prev,
            [collection]: (prev[collection] as Array<{ id: string }>).map((item) =>
              item.id === id ? { ...item, ...patch } : item,
            ),
          }) as DataSnapshot,
      );

      try {
        await adapter.update(collection, id, patch);
      } catch (err) {
        setError(describeError(err));
        rollback(previous);
      }
    },
    [adapter, applyOptimistic, rollback],
  );

  const remove = useCallback(
    async <K extends CollectionKey,>(collection: K, id: string) => {
      const previous = applyOptimistic((prev) => {
        const next = {
          ...prev,
          [collection]: (prev[collection] as Array<{ id: string }>).filter(
            (item) => item.id !== id,
          ),
        } as DataSnapshot;
        if (collection === "phases") {
          next.topics = next.topics.filter((topic) => topic.phase_id !== id);
        }
        if (collection === "projects") {
          next.projectTasks = next.projectTasks.filter((task) => task.project_id !== id);
        }
        return next;
      });

      try {
        if (collection === "phases") {
          const children = previous?.topics.filter((topic) => topic.phase_id === id) ?? [];
          await Promise.all(children.map((topic) => adapter.remove("topics", topic.id)));
        }
        if (collection === "projects") {
          const children =
            previous?.projectTasks.filter((task) => task.project_id === id) ?? [];
          await Promise.all(children.map((task) => adapter.remove("projectTasks", task.id)));
        }
        await adapter.remove(collection, id);
      } catch (err) {
        setError(describeError(err));
        rollback(previous);
      }
    },
    [adapter, applyOptimistic, rollback],
  );

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const previous = applyOptimistic((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      const next = { ...(previous?.settings ?? DEFAULT_SETTINGS), ...patch };
      try {
        await adapter.saveSettings(next);
      } catch (err) {
        setError(describeError(err));
        rollback(previous);
      }
    },
    [adapter, applyOptimistic, rollback],
  );

  const importSnapshot = useCallback(
    async (snapshot: DataSnapshot) => {
      try {
        await adapter.replaceAll(snapshot);
        queryClient.setQueryData<DataSnapshot>(SNAPSHOT_KEY, snapshot);
      } catch (err) {
        setError(describeError(err));
        throw err;
      }
    },
    [adapter, queryClient],
  );

  const resetData = useCallback(async () => {
    try {
      await adapter.clear();
      const fresh = await adapter.load();
      queryClient.setQueryData<DataSnapshot>(SNAPSHOT_KEY, fresh);
    } catch (err) {
      setError(describeError(err));
    }
  }, [adapter, queryClient]);

  const reload = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: SNAPSHOT_KEY });
  }, [queryClient]);

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      loading,
      isFirstLoad,
      isFetching: query.isFetching,
      error,
      clearError,
      add,
      update,
      remove,
      updateSettings,
      importSnapshot,
      resetData,
      reload,
    }),
    [
      data,
      loading,
      isFirstLoad,
      query.isFetching,
      error,
      clearError,
      add,
      update,
      remove,
      updateSettings,
      importSnapshot,
      resetData,
      reload,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData precisa estar dentro de <DataProvider>.");
  return context;
}
