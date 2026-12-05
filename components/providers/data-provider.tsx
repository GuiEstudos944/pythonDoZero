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
import type { CollectionKey, DataSnapshot, EntityOf, UserSettings } from "@/types";
import {
  DEFAULT_SETTINGS,
  createAdapter,
  createInitialSnapshot,
  isSupabaseConfigured,
  type DataAdapter,
} from "@/lib/data";
import { uid } from "@/lib/utils";
import { useAuth } from "./auth-provider";

export type NewEntity<K extends CollectionKey> = Omit<EntityOf<K>, "id" | "created_at"> &
  Partial<Pick<EntityOf<K>, "id" | "created_at">>;

interface DataContextValue {
  data: DataSnapshot | null;
  loading: boolean;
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

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Ocorreu um erro inesperado ao salvar os dados.";
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DataSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const adapterRef = useRef<DataAdapter | null>(null);
  const dataRef = useRef<DataSnapshot | null>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const load = useCallback(async (userId: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const adapter = createAdapter(userId);
      adapterRef.current = adapter;
      const snapshot = await adapter.load();
      setData(snapshot);
    } catch (err) {
      setError(describeError(err));
      setData(createInitialSnapshot());
    } finally {
      setLoading(false);
    }
  }, []);

  const reload = useCallback(async () => {
    await load(user?.id ?? null);
  }, [load, user?.id]);

  useEffect(() => {
    if (authLoading) return;
    if (isSupabaseConfigured && !user) {
      adapterRef.current = null;
      setData(null);
      setLoading(false);
      return;
    }
    void load(user?.id ?? null);
  }, [authLoading, user, load]);

  const clearError = useCallback(() => setError(null), []);

  const add = useCallback(
    async <K extends CollectionKey,>(collection: K, input: NewEntity<K>) => {
      const row = {
        id: uid(),
        created_at: new Date().toISOString(),
        ...input,
      } as EntityOf<K>;

      setData((prev) =>
        prev
          ? ({ ...prev, [collection]: [...(prev[collection] as EntityOf<K>[]), row] } as DataSnapshot)
          : prev,
      );

      try {
        await adapterRef.current?.insert(collection, row);
      } catch (err) {
        setError(describeError(err));
        await reload();
      }
      return row;
    },
    [reload],
  );

  const update = useCallback(
    async <K extends CollectionKey,>(collection: K, id: string, patch: Partial<EntityOf<K>>) => {
      setData((prev) =>
        prev
          ? ({
              ...prev,
              [collection]: (prev[collection] as Array<{ id: string }>).map((item) =>
                item.id === id ? { ...item, ...patch } : item,
              ),
            } as DataSnapshot)
          : prev,
      );

      try {
        await adapterRef.current?.update(collection, id, patch);
      } catch (err) {
        setError(describeError(err));
        await reload();
      }
    },
    [reload],
  );

  const remove = useCallback(
    async <K extends CollectionKey,>(collection: K, id: string) => {
      const adapter = adapterRef.current;
      const snapshot = dataRef.current;

      try {
        if (adapter && snapshot) {
          if (collection === "phases") {
            const children = snapshot.topics.filter((topic) => topic.phase_id === id);
            await Promise.all(children.map((topic) => adapter.remove("topics", topic.id)));
          }
          if (collection === "projects") {
            const children = snapshot.projectTasks.filter((task) => task.project_id === id);
            await Promise.all(children.map((task) => adapter.remove("projectTasks", task.id)));
          }
          await adapter.remove(collection, id);
        }
      } catch (err) {
        setError(describeError(err));
      }

      setData((prev) => {
        if (!prev) return prev;
        const next = {
          ...prev,
          [collection]: (prev[collection] as Array<{ id: string }>).filter((item) => item.id !== id),
        } as DataSnapshot;
        if (collection === "phases") {
          next.topics = next.topics.filter((topic) => topic.phase_id !== id);
        }
        if (collection === "projects") {
          next.projectTasks = next.projectTasks.filter((task) => task.project_id !== id);
        }
        return next;
      });
    },
    [],
  );

  const updateSettings = useCallback(async (patch: Partial<UserSettings>) => {
    const current = dataRef.current?.settings ?? { ...DEFAULT_SETTINGS };
    const next = { ...current, ...patch };
    setData((prev) => (prev ? { ...prev, settings: next } : prev));
    try {
      await adapterRef.current?.saveSettings(next);
    } catch (err) {
      setError(describeError(err));
    }
  }, []);

  const importSnapshot = useCallback(async (snapshot: DataSnapshot) => {
    try {
      await adapterRef.current?.replaceAll(snapshot);
      setData(snapshot);
    } catch (err) {
      setError(describeError(err));
      throw err;
    }
  }, []);

  const resetData = useCallback(async () => {
    try {
      await adapterRef.current?.clear();
      const fresh = await adapterRef.current?.load();
      if (fresh) setData(fresh);
    } catch (err) {
      setError(describeError(err));
    }
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      loading,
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
