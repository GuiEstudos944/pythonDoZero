import type { CollectionKey, DataSnapshot, UserSettings, EntityOf } from "@/types";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createInitialSnapshot,
  emptyCollections,
  type DataAdapter,
} from "./adapter";

const STORAGE_KEY = "pyjourney:data:v1";

function safeParse(raw: string | null): DataSnapshot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<DataSnapshot>;
    return {
      ...emptyCollections(),
      ...parsed,
      settings: { ...createInitialSnapshot().settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return null;
  }
}

/**
 * Persistencia local via localStorage. Usada quando o Supabase nao esta
 * configurado (modo fallback, sem login).
 */
export class LocalAdapter implements DataAdapter {
  private snapshot: DataSnapshot;

  constructor() {
    this.snapshot = this.read();
  }

  private read(): DataSnapshot {
    if (typeof window === "undefined") return createInitialSnapshot();
    return safeParse(window.localStorage.getItem(STORAGE_KEY)) ?? createInitialSnapshot();
  }

  private persist() {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.snapshot));
  }

  async load(): Promise<DataSnapshot> {
    this.snapshot = this.read();
    return this.snapshot;
  }

  async insert<K extends CollectionKey>(collection: K, row: EntityOf<K>): Promise<void> {
    const list = this.snapshot[collection] as EntityOf<K>[];
    list.push(row);
    this.persist();
  }

  async update<K extends CollectionKey>(
    collection: K,
    id: string,
    patch: Partial<EntityOf<K>>,
  ): Promise<void> {
    const list = this.snapshot[collection] as Array<{ id: string }>;
    const index = list.findIndex((item) => item.id === id);
    if (index >= 0) {
      list[index] = { ...list[index], ...patch };
      this.persist();
    }
  }

  async remove<K extends CollectionKey>(collection: K, id: string): Promise<void> {
    const list = this.snapshot[collection] as Array<{ id: string }>;
    this.snapshot[collection] = list.filter((item) => item.id !== id) as never;
    this.persist();
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    this.snapshot.settings = settings;
    this.persist();
  }

  async replaceAll(snapshot: DataSnapshot): Promise<void> {
    this.snapshot = {
      ...emptyCollections(),
      ...snapshot,
      settings: { ...createInitialSnapshot().settings, ...(snapshot.settings ?? {}) },
    };
    this.persist();
  }

  async clear(): Promise<void> {
    this.snapshot = createInitialSnapshot();
    this.persist();
  }
}

/** Escolhe o adaptador adequado conforme a configuracao de ambiente. */
export function isLocalMode(): boolean {
  return !isSupabaseConfigured;
}
