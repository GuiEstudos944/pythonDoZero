-- ==================================================================
-- PyJourney - schema do Supabase (Postgres + Auth + Row Level Security)
-- ------------------------------------------------------------------
-- Como rodar:
--   1. Abra o painel do Supabase > SQL Editor > New query.
--   2. Cole TODO o conteudo deste arquivo e clique em "Run".
--   3. (Opcional) Para pre-carregar as 6 fases do roadmap, rode depois o
--      arquivo supabase/seed.sql (ajuste o e-mail no topo dele).
--      Voce tambem pode usar o botao "Roadmap sugerido" dentro do app.
-- ==================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------
-- 1) TABELAS
-- ------------------------------------------------------------------

-- Fases do roadmap
create table if not exists public.phases (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null,
  description text,
  position    integer not null default 0,
  color       text,
  created_at  timestamptz not null default now()
);

-- Topicos de cada fase
create table if not exists public.topics (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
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
  user_id    uuid not null references auth.users (id) on delete cascade,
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
  user_id     uuid not null references auth.users (id) on delete cascade,
  title       text not null,
  language    text not null default 'python',
  description text,
  code        text not null default '',
  tags        text[] not null default '{}',
  created_at  timestamptz not null default now()
);

-- Diario de estudo
create table if not exists public.diary_entries (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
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
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  status      text not null default 'idea' check (status in ('idea', 'in_progress', 'done')),
  description text,
  stack       text[] not null default '{}',
  github_url  text,
  deploy_url  text,
  learnings   text,
  created_at  timestamptz not null default now()
);

-- Tarefas de cada projeto
create table if not exists public.project_tasks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title      text not null,
  done       boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- Exercicios resolvidos
create table if not exists public.exercises (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  title      text not null,
  statement  text not null default '',
  solution   text not null default '',
  difficulty text not null default 'easy' check (difficulty in ('easy', 'medium', 'hard')),
  status     text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  created_at timestamptz not null default now()
);

-- Caderno de erros
create table if not exists public.error_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  title         text not null,
  error_message text not null default '',
  cause         text,
  solution      text,
  created_at    timestamptz not null default now()
);

-- Flashcards (revisao espacada)
create table if not exists public.flashcards (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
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
  user_id    uuid not null references auth.users (id) on delete cascade,
  title      text not null,
  url        text,
  type       text not null default 'course' check (type in ('course', 'video', 'article', 'book')),
  category   text,
  status     text not null default 'want' check (status in ('want', 'watching', 'done')),
  created_at timestamptz not null default now()
);

-- Configuracoes do usuario
create table if not exists public.user_settings (
  user_id           uuid primary key references auth.users (id) on delete cascade,
  weekly_goal_hours integer not null default 7,
  display_name      text,
  updated_at        timestamptz not null default now()
);

-- ------------------------------------------------------------------
-- 2) INDICES
-- ------------------------------------------------------------------
create index if not exists phases_user_idx          on public.phases (user_id);
create index if not exists topics_user_idx          on public.topics (user_id);
create index if not exists topics_phase_idx         on public.topics (phase_id);
create index if not exists notes_user_idx           on public.notes (user_id);
create index if not exists snippets_user_idx        on public.snippets (user_id);
create index if not exists diary_user_idx           on public.diary_entries (user_id);
create index if not exists projects_user_idx        on public.projects (user_id);
create index if not exists project_tasks_user_idx   on public.project_tasks (user_id);
create index if not exists project_tasks_project_idx on public.project_tasks (project_id);
create index if not exists exercises_user_idx       on public.exercises (user_id);
create index if not exists error_logs_user_idx      on public.error_logs (user_id);
create index if not exists flashcards_user_idx      on public.flashcards (user_id);
create index if not exists resources_user_idx       on public.resources (user_id);

-- ------------------------------------------------------------------
-- 3) ROW LEVEL SECURITY (cada registro pertence ao seu usuario)
-- ------------------------------------------------------------------
alter table public.phases         enable row level security;
alter table public.topics         enable row level security;
alter table public.notes          enable row level security;
alter table public.snippets       enable row level security;
alter table public.diary_entries  enable row level security;
alter table public.projects       enable row level security;
alter table public.project_tasks  enable row level security;
alter table public.exercises      enable row level security;
alter table public.error_logs     enable row level security;
alter table public.flashcards     enable row level security;
alter table public.resources      enable row level security;
alter table public.user_settings  enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'phases', 'topics', 'notes', 'snippets', 'diary_entries', 'projects',
    'project_tasks', 'exercises', 'error_logs', 'flashcards', 'resources'
  ]
  loop
    execute format('drop policy if exists %I on public.%I;', tbl || '_owner', tbl);
    execute format(
      'create policy %I on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      tbl || '_owner', tbl
    );
  end loop;
end $$;

drop policy if exists user_settings_owner on public.user_settings;
create policy user_settings_owner on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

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

-- ------------------------------------------------------------------
-- 5) SEED DO ROADMAP
--    O seed nao fica mais aqui: para carregar o roadmap inicial
--    (a partir de roadmap.md), rode o arquivo supabase/seed.sql.
--    Ele e idempotente e direcionado por e-mail de usuario.
-- ------------------------------------------------------------------

-- Fim do schema.
