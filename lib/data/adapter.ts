import type {
  CollectionKey,
  DataSnapshot,
  EntityOf,
  UserSettings,
} from "@/types";
import { buildRoadmapSeed } from "@/lib/roadmap-seed";

/** Mapeia a colecao do app para o nome da tabela no Supabase. */
export const TABLES: Record<CollectionKey, string> = {
  phases: "phases",
  topics: "topics",
  notes: "notes",
  snippets: "snippets",
  diary: "diary_entries",
  projects: "projects",
  projectTasks: "project_tasks",
  exercises: "exercises",
  errors: "error_logs",
  flashcards: "flashcards",
  resources: "resources",
};

export const DEFAULT_SETTINGS: UserSettings = {
  weekly_goal_hours: 7,
  display_name: null,
};

/** Colecoes vazias (sem o seed do roadmap). */
export function emptyCollections(): Omit<DataSnapshot, "settings"> {
  return {
    phases: [],
    topics: [],
    notes: [],
    snippets: [],
    diary: [],
    projects: [],
    projectTasks: [],
    exercises: [],
    errors: [],
    flashcards: [],
    resources: [],
  };
}

/** Snapshot inicial com o roadmap pre-carregado. */
export function createInitialSnapshot(): DataSnapshot {
  const seed = buildRoadmapSeed();
  return {
    ...emptyCollections(),
    phases: seed.phases,
    topics: seed.topics,
    settings: { ...DEFAULT_SETTINGS },
  };
}

/**
 * Contrato de persistencia. Duas implementacoes:
 *  - LocalAdapter   (localStorage, modo fallback)
 *  - SupabaseAdapter (Postgres, com RLS)
 */
export interface DataAdapter {
  load(): Promise<DataSnapshot>;
  insert<K extends CollectionKey>(collection: K, row: EntityOf<K>): Promise<void>;
  update<K extends CollectionKey>(
    collection: K,
    id: string,
    patch: Partial<EntityOf<K>>,
  ): Promise<void>;
  remove<K extends CollectionKey>(collection: K, id: string): Promise<void>;
  saveSettings(settings: UserSettings): Promise<void>;
  /** Substitui tudo (usado no import de backup). */
  replaceAll(snapshot: DataSnapshot): Promise<void>;
  /** Limpa todos os dados do usuario. */
  clear(): Promise<void>;
}

export type { DataSnapshot, UserSettings };
