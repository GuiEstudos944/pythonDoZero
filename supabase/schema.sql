-- ==================================================================
-- PyJourney - schema do Supabase (Postgres + Auth + Row Level Security)
-- ------------------------------------------------------------------
-- Este arquivo contem TODAS as tabelas que o codigo do app usa.
-- Os nomes de tabelas e colunas batem EXATAMENTE com:
--   - lib/data/adapter.ts         (mapa TABLES)
--   - lib/data/supabase-adapter.ts (queries select/insert/update/delete)
--   - types/index.ts              (modelos de dados)
--
-- Tabelas do app:
--   phases, topics, notes, snippets, diary_entries, projects, project_tasks,
--   exercises, error_logs, flashcards, resources  +  user_settings
--
-- Tabelas das integracoes (GitHub e Assistente de IA):
--   sync_logs, chat_conversations, chat_messages
--
-- Como rodar:
--   1. Supabase > SQL Editor > New query.
--   2. Cole TODO o conteudo deste arquivo e clique em "Run".
--   3. (Opcional) Rode supabase/seed.sql para carregar o roadmap inicial.
-- ==================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------
-- 1) TABELAS
--    user_id referencia auth.users e tem default auth.uid().
--    id uuid com default gen_random_uuid(); created_at timestamptz.
-- ------------------------------------------------------------------

-- Fases do roadmap
create table if not exists public.phases (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null,
  description text,
  position    integer not null default 0,
  color       text,
  created_at  timestamptz not null default now()
);

-- Topicos de cada fase
create table if not exists public.topics (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  phase_id     uuid not null references public.phases (id) on delete cascade,
  title        text not null,
  description  text,
  completed    boolean not null default false,
  completed_at timestamptz,
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);

-- Anotacoes (documentacao em Markdown)
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null,
  content    text not null default '',
  category   text,
  tags       text[] not null default '{}',
  topic_id   uuid references public.topics (id) on delete set null,
  pinned     boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Snippets de codigo
create table if not exists public.snippets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null,
  language    text not null default 'python',
  description text,
  code        text not null default '',
  tags        text[] not null default '{}',
  created_at  timestamptz not null default now()
);

-- Diario de estudo (colecao "diary" no app)
create table if not exists public.diary_entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date   date not null,
  minutes      integer not null default 0,
  studied      text not null default '',
  difficulties text,
  mood         integer not null default 3 check (mood between 1 and 5),
  created_at   timestamptz not null default now()
);

-- Projetos
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null,
  status      text not null default 'idea' check (status in ('idea', 'in_progress', 'done')),
  description text,
  stack       text[] not null default '{}',
  github_url  text,
  deploy_url  text,
  learnings   text,
  created_at  timestamptz not null default now()
);

-- Tarefas de cada projeto (colecao "projectTasks" no app)
create table if not exists public.project_tasks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title      text not null,
  done       boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- Exercicios resolvidos
create table if not exists public.exercises (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null,
  statement  text not null default '',
  solution   text not null default '',
  difficulty text not null default 'easy' check (difficulty in ('easy', 'medium', 'hard')),
  status     text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  created_at timestamptz not null default now()
);

-- Caderno de erros (colecao "errors" no app)
create table if not exists public.error_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null,
  error_message text not null default '',
  cause         text,
  solution      text,
  created_at    timestamptz not null default now()
);

-- Flashcards (revisao espacada)
create table if not exists public.flashcards (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  front            text not null,
  back             text not null,
  deck             text,
  interval_index   integer not null default 0,
  next_review_at   timestamptz not null default now(),
  last_reviewed_at timestamptz,
  created_at       timestamptz not null default now()
);

-- Recursos de estudo
create table if not exists public.resources (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null,
  url        text,
  type       text not null default 'course' check (type in ('course', 'video', 'article', 'book')),
  category   text,
  status     text not null default 'want' check (status in ('want', 'watching', 'done')),
  created_at timestamptz not null default now()
);

-- Configuracoes do usuario (uma linha por usuario; user_id e a chave primaria).
-- Inclui as colunas das integracoes (GitHub e Assistente de IA).
create table if not exists public.user_settings (
  user_id                  uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  weekly_goal_hours        integer not null default 7,
  display_name             text,
  -- GitHub
  github_auto_sync         boolean not null default false,
  github_last_sync_at      timestamptz,
  github_last_sync_status  text,
  github_last_sync_files   integer not null default 0,
  -- Assistente de IA (Gemini) - chave guardada criptografada (AES-256-GCM)
  gemini_api_key_encrypted text,
  gemini_model             text,
  updated_at               timestamptz not null default now()
);

-- Garante as novas colunas em bancos ja existentes (idempotente).
alter table public.user_settings
  add column if not exists github_auto_sync         boolean not null default false,
  add column if not exists github_last_sync_at      timestamptz,
  add column if not exists github_last_sync_status  text,
  add column if not exists github_last_sync_files   integer not null default 0,
  add column if not exists gemini_api_key_encrypted text,
  add column if not exists gemini_model             text;

-- Historico de sincronizacoes com o GitHub
create table if not exists public.sync_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  status     text not null default 'success' check (status in ('success', 'no_changes', 'error')),
  trigger    text not null default 'manual' check (trigger in ('manual', 'cron')),
  files      integer not null default 0,
  message    text,
  error      text,
  created_at timestamptz not null default now()
);

-- Conversas do assistente de IA
create table if not exists public.chat_conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default 'Nova conversa',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Mensagens do assistente de IA
create table if not exists public.chat_messages (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  role            text not null check (role in ('user', 'model')),
  content         text not null default '',
  created_at      timestamptz not null default now()
);

-- ------------------------------------------------------------------
-- 2) INDICES
-- ------------------------------------------------------------------
create index if not exists phases_user_idx           on public.phases (user_id);
create index if not exists topics_user_idx           on public.topics (user_id);
create index if not exists topics_phase_idx          on public.topics (phase_id);
create index if not exists notes_user_idx            on public.notes (user_id);
create index if not exists snippets_user_idx         on public.snippets (user_id);
create index if not exists diary_user_idx            on public.diary_entries (user_id);
create index if not exists projects_user_idx         on public.projects (user_id);
create index if not exists project_tasks_user_idx    on public.project_tasks (user_id);
create index if not exists project_tasks_project_idx on public.project_tasks (project_id);
create index if not exists exercises_user_idx        on public.exercises (user_id);
create index if not exists error_logs_user_idx       on public.error_logs (user_id);
create index if not exists flashcards_user_idx       on public.flashcards (user_id);
create index if not exists resources_user_idx        on public.resources (user_id);
create index if not exists sync_logs_user_idx        on public.sync_logs (user_id);
create index if not exists chat_conversations_user_idx on public.chat_conversations (user_id);
create index if not exists chat_messages_user_idx    on public.chat_messages (user_id);
create index if not exists chat_messages_conversation_idx on public.chat_messages (conversation_id);

-- ------------------------------------------------------------------
-- 3) ROW LEVEL SECURITY
--    Uma policy por operacao (select, insert, update, delete) por tabela,
--    restrita a user_id = auth.uid().
-- ------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'phases', 'topics', 'notes', 'snippets', 'diary_entries', 'projects',
    'project_tasks', 'exercises', 'error_logs', 'flashcards', 'resources',
    'user_settings', 'sync_logs', 'chat_conversations', 'chat_messages'
  ]
  loop
    execute format('alter table public.%I enable row level security;', tbl);

    execute format('drop policy if exists %I on public.%I;', tbl || '_select', tbl);
    execute format(
      'create policy %I on public.%I for select using (user_id = auth.uid());',
      tbl || '_select', tbl
    );

    execute format('drop policy if exists %I on public.%I;', tbl || '_insert', tbl);
    execute format(
      'create policy %I on public.%I for insert with check (user_id = auth.uid());',
      tbl || '_insert', tbl
    );

    execute format('drop policy if exists %I on public.%I;', tbl || '_update', tbl);
    execute format(
      'create policy %I on public.%I for update using (user_id = auth.uid()) with check (user_id = auth.uid());',
      tbl || '_update', tbl
    );

    execute format('drop policy if exists %I on public.%I;', tbl || '_delete', tbl);
    execute format(
      'create policy %I on public.%I for delete using (user_id = auth.uid());',
      tbl || '_delete', tbl
    );
  end loop;
end $$;

-- ------------------------------------------------------------------
-- 4) CRIAR user_settings automaticamente para cada novo usuario
-- ------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_settings (user_id, weekly_goal_hours)
  values (new.id, 7)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Recarrega o cache de schema do PostgREST (Supabase API).
notify pgrst, 'reload schema';

-- Fim do schema.
