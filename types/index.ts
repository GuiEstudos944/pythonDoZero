// ------------------------------------------------------------------
// Modelos de dados do PyJourney
// Todas as entidades possuem "id" e pertencem a um usuario (RLS no Supabase).
// ------------------------------------------------------------------

export interface BaseEntity {
  id: string;
  created_at: string;
}

/* ----------------------------- Roadmap ---------------------------- */

export interface Phase extends BaseEntity {
  title: string;
  description: string | null;
  position: number;
  color: string | null;
}

export interface Topic extends BaseEntity {
  phase_id: string;
  title: string;
  description: string | null;
  completed: boolean;
  completed_at: string | null;
  position: number;
}

/* ---------------------------- Anotacoes --------------------------- */

export interface Note extends BaseEntity {
  title: string;
  content: string;
  category: string | null;
  tags: string[];
  topic_id: string | null;
  pinned: boolean;
  updated_at: string;
}

/* ---------------------------- Snippets ---------------------------- */

export interface Snippet extends BaseEntity {
  title: string;
  language: string;
  description: string | null;
  code: string;
  tags: string[];
}

/* ------------------------- Diario de estudo ----------------------- */

export interface DiaryEntry extends BaseEntity {
  entry_date: string; // YYYY-MM-DD
  minutes: number;
  studied: string;
  difficulties: string | null;
  mood: number; // 1..5
}

/* ---------------------------- Projetos ---------------------------- */

export type ProjectStatus = "idea" | "in_progress" | "done";

export interface Project extends BaseEntity {
  name: string;
  status: ProjectStatus;
  description: string | null;
  stack: string[];
  github_url: string | null;
  deploy_url: string | null;
  learnings: string | null;
}

export interface ProjectTask extends BaseEntity {
  project_id: string;
  title: string;
  done: boolean;
  position: number;
}

/* ------------------------ Exercicios e erros ---------------------- */

export type Difficulty = "easy" | "medium" | "hard";
export type ExerciseStatus = "todo" | "doing" | "done";

export interface Exercise extends BaseEntity {
  title: string;
  statement: string;
  solution: string;
  difficulty: Difficulty;
  status: ExerciseStatus;
}

export interface ErrorLog extends BaseEntity {
  title: string;
  error_message: string;
  cause: string;
  solution: string;
}

/* ---------------------- Revisao espacada -------------------------- */

export interface Flashcard extends BaseEntity {
  front: string;
  back: string;
  deck: string | null;
  interval_index: number; // indice em REVIEW_INTERVALS (1, 3, 7, 14 dias)
  next_review_at: string; // ISO
  last_reviewed_at: string | null;
}

/* ---------------------------- Recursos ---------------------------- */

export type ResourceType = "course" | "video" | "article" | "book";
export type ResourceStatus = "want" | "watching" | "done";

export interface Resource extends BaseEntity {
  title: string;
  url: string | null;
  type: ResourceType;
  category: string | null;
  status: ResourceStatus;
}

/* ------------------------- Configuracoes -------------------------- */

export interface UserSettings {
  weekly_goal_hours: number;
  display_name: string | null;
}

/* --------------------- Integracoes (servidor) --------------------- */

/** Status de uma sincronizacao com o GitHub (tabela sync_logs). */
export type SyncStatus = "success" | "no_changes" | "error";
export type SyncTrigger = "manual" | "cron";

export interface SyncLog extends BaseEntity {
  status: SyncStatus;
  trigger: SyncTrigger;
  files: number;
  message: string | null;
  error: string | null;
}

/* ------------------------ Assistente de IA ------------------------ */

export interface ChatConversation extends BaseEntity {
  title: string;
  updated_at: string;
}

export type ChatRole = "user" | "model";

export interface ChatMessage extends BaseEntity {
  conversation_id: string;
  role: ChatRole;
  content: string;
}

/** Estado das integracoes exibido nas Ajustes (nunca inclui a chave). */
export interface IntegrationsState {
  github: {
    configured: boolean;
    repo: string | null;
    repoUrl: string | null;
    autoSync: boolean;
    lastSyncAt: string | null;
    lastStatus: SyncStatus | null;
    lastFiles: number;
  };
  ai: {
    hasKey: boolean;
    keyLast4: string | null;
    model: string;
    defaultModel: string;
  };
  syncLogs: SyncLog[];
}

/* --------------------- Agregacoes / colecoes ---------------------- */

export interface DataSnapshot {
  phases: Phase[];
  topics: Topic[];
  notes: Note[];
  snippets: Snippet[];
  diary: DiaryEntry[];
  projects: Project[];
  projectTasks: ProjectTask[];
  exercises: Exercise[];
  errors: ErrorLog[];
  flashcards: Flashcard[];
  resources: Resource[];
  settings: UserSettings;
}

export type CollectionKey =
  | "phases"
  | "topics"
  | "notes"
  | "snippets"
  | "diary"
  | "projects"
  | "projectTasks"
  | "exercises"
  | "errors"
  | "flashcards"
  | "resources";

export interface CollectionMap {
  phases: Phase;
  topics: Topic;
  notes: Note;
  snippets: Snippet;
  diary: DiaryEntry;
  projects: Project;
  projectTasks: ProjectTask;
  exercises: Exercise;
  errors: ErrorLog;
  flashcards: Flashcard;
  resources: Resource;
}

export type EntityOf<K extends CollectionKey> = CollectionMap[K];
