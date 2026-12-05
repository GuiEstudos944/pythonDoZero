"use client";

import type { CollectionKey, EntityOf, UserSettings } from "@/types";
import { useData, type NewEntity } from "./data-provider";

/** Colecao tipada de uma entidade, sobre o cache compartilhado do TanStack Query. */
export interface EntityCollection<K extends CollectionKey> {
  items: EntityOf<K>[];
  /** Verdadeiro apenas na primeira carga sem cache. */
  isLoading: boolean;
  /** Verdadeiro durante revalidacoes em segundo plano. */
  isFetching: boolean;
  add: (input: NewEntity<K>) => Promise<EntityOf<K>>;
  update: (id: string, patch: Partial<EntityOf<K>>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

/** Hook generico: le uma colecao e expoe mutacoes ja vinculadas a ela. */
export function useCollection<K extends CollectionKey>(collection: K): EntityCollection<K> {
  const { data, add, update, remove, loading, isFetching } = useData();

  return {
    items: (data?.[collection] ?? []) as EntityOf<K>[],
    isLoading: loading,
    isFetching,
    add: (input) => add(collection, input),
    update: (id, patch) => update(collection, id, patch),
    remove: (id) => remove(collection, id),
  };
}

export const useNotes = () => useCollection("notes");
export const useSnippets = () => useCollection("snippets");
export const useDiary = () => useCollection("diary");
export const useProjects = () => useCollection("projects");
export const useProjectTasks = () => useCollection("projectTasks");
export const useExercises = () => useCollection("exercises");
export const useErrorLogs = () => useCollection("errors");
export const useFlashcards = () => useCollection("flashcards");
export const useResources = () => useCollection("resources");

/** Hook do roadmap (fases + topicos) com mutacoes nomeadas. */
export function useRoadmap() {
  const phases = useCollection("phases");
  const topics = useCollection("topics");

  return {
    phases: phases.items,
    topics: topics.items,
    isLoading: phases.isLoading,
    isFetching: phases.isFetching || topics.isFetching,
    addPhase: phases.add,
    updatePhase: phases.update,
    removePhase: phases.remove,
    addTopic: topics.add,
    updateTopic: topics.update,
    removeTopic: topics.remove,
  };
}

/** Hook das configuracoes do usuario. */
export function useSettings() {
  const { data, updateSettings, loading, isFetching } = useData();
  return {
    settings: data?.settings ?? null,
    isLoading: loading,
    isFetching,
    updateSettings: (patch: Partial<UserSettings>) => updateSettings(patch),
  };
}
