/**
 * Tipos compartilhados das acoes do Assistente de IA.
 * (Este modulo NAO contem segredos e pode ser importado no cliente.)
 */

export type AiActionId =
  | "explain"
  | "summarize"
  | "flashcards"
  | "exercises"
  | "review_code"
  | "hint"
  | "study_today";

export type AiContextKind = "note" | "snippet" | "exercise" | "roadmap";

export interface AiContext {
  kind: AiContextKind;
  label: string;
  content: string;
}

export interface AiFlashcard {
  front: string;
  back: string;
}

export type AiActionResult =
  | { type: "text"; text: string }
  | { type: "flashcards"; cards: AiFlashcard[] };

/** Rotulos amigaveis das acoes (usados nos botoes). */
export const AI_ACTION_LABELS: Record<AiActionId, string> = {
  explain: "Explicar",
  summarize: "Resumir",
  flashcards: "Gerar flashcards",
  exercises: "Gerar exercícios",
  review_code: "Revisar meu código",
  hint: "Pedir dica",
  study_today: "O que estudar hoje?",
};
