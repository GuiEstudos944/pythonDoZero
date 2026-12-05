import type {
  Difficulty,
  ExerciseStatus,
  ProjectStatus,
  ResourceStatus,
  ResourceType,
} from "@/types";

/** Intervalos de repeticao espacada (em dias). */
export const REVIEW_INTERVALS = [1, 3, 7, 14] as const;

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  idea: "Ideia",
  in_progress: "Em andamento",
  done: "Concluido",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Facil",
  medium: "Medio",
  hard: "Dificil",
};

export const EXERCISE_STATUS_LABELS: Record<ExerciseStatus, string> = {
  todo: "A fazer",
  doing: "Resolvendo",
  done: "Resolvido",
};

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  course: "Curso",
  video: "Video",
  article: "Artigo",
  book: "Livro",
};

export const RESOURCE_STATUS_LABELS: Record<ResourceStatus, string> = {
  want: "Quero ver",
  watching: "Vendo",
  done: "Concluido",
};

export const MOOD_LABELS: Record<number, { emoji: string; label: string }> = {
  1: { emoji: "😖", label: "Pessimo" },
  2: { emoji: "🙁", label: "Ruim" },
  3: { emoji: "😐", label: "Neutro" },
  4: { emoji: "🙂", label: "Bom" },
  5: { emoji: "🤩", label: "Otimo" },
};

/** Linguagens disponiveis nos snippets. */
export const SNIPPET_LANGUAGES = [
  "python",
  "sql",
  "bash",
  "json",
  "yaml",
  "javascript",
  "typescript",
  "html",
  "css",
  "markdown",
  "text",
] as const;

/** Sugestoes de categorias para as anotacoes. */
export const NOTE_CATEGORIES = [
  "Fundamentos",
  "Orientacao a Objetos",
  "Bibliotecas",
  "Web / APIs",
  "Banco de Dados",
  "Testes",
  "DevOps",
  "Boas praticas",
  "Snippets mentais",
] as const;

/** Cores sugeridas para as fases do roadmap. */
export const PHASE_COLORS = [
  "#3776AB",
  "#FFD43B",
  "#22c55e",
  "#f97316",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
  "#ef4444",
] as const;
