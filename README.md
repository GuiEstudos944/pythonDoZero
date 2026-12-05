# PyJourney

Plataforma web pessoal para **documentar e acompanhar seus estudos de Python**, do zero até criar sistemas. Funciona como um "segundo cérebro": roadmap em fases, anotações em Markdown, snippets, diário de estudo com Pomodoro, projetos, exercícios, revisão espaçada e muito mais.

Pronta para deploy no **Vercel**.

---

## Funcionalidades

- **Dashboard** — progresso geral do roadmap, streak de dias estudados, calendário de atividade estilo GitHub, gráfico de horas na semana, próximos tópicos, últimas anotações e meta semanal editável.
- **Roadmap** — 6 fases pré-carregadas (Preparação, Fundamentos, Intermediário, Ferramentas do dia a dia, Criando sistemas, Projetos de portfólio) com tópicos em checkbox, progresso por fase e CRUD completo (criar, editar, reordenar, remover).
- **Anotações** — editor Markdown com preview lado a lado, blocos de código com destaque de sintaxe e botão copiar, tags, categoria, vínculo opcional com um tópico do roadmap, busca, filtro por tag e anotações fixadas.
- **Snippets** — biblioteca de trechos de código com título, linguagem, descrição e tags, com cópia em um clique.
- **Diário de estudo** — registro diário (data, tempo, o que estudou, dificuldades, humor) com **cronômetro Pomodoro** que salva o tempo direto no diário.
- **Projetos** — cadastro com status (ideia / em andamento / concluído), descrição, stack, links de GitHub e deploy, **checklist de tarefas** e anotações de aprendizados.
- **Exercícios e erros** — lista de exercícios resolvidos (enunciado, solução, dificuldade, status) e **caderno de erros** (erro, causa, solução).
- **Revisão espaçada** — flashcards (frente/verso) com intervalos de 1, 3, 7 e 14 dias e tela "Revisar hoje".
- **Recursos** — cursos, vídeos, artigos e livros com link, categoria e status (quero ver / vendo / concluído).
- **Assistente de IA (Gemini)** — chat em streaming com um tutor de Python paciente, histórico salvo no Supabase e contexto anexável (anotação, snippet, exercício ou o tópico atual do roadmap). Botões de ação rápida nas telas: nas anotações **Explicar**, **Resumir**, **Gerar flashcards** (salvos direto na revisão espaçada) e **Gerar exercícios**; em snippets e exercícios **Revisar meu código** e **Pedir dica**; no roadmap **O que estudar hoje?**.
- **Integração com GitHub** — commit **manual** ("Fazer commit agora") e **automático diário** (cron do Vercel) do seu conteúdo para um repositório, em Markdown com frontmatter (pastas `notas/`, `snippets/`, `projetos/`, `exercicios/`, `diario/` e `roadmap.md` na raiz), tudo em um único commit e apenas o que mudou.
- **Exportação** — exporte anotações e roadmap em Markdown ou um backup completo em JSON, e **importe** um backup de volta.

Extras: modo escuro/claro, layout mobile-first (sidebar fixa no desktop, menu inferior no mobile), acessibilidade básica, validação de formulários com **zod + react-hook-form** e metadata/ícone configurados.

---

## Stack

- [Next.js 14](https://nextjs.org/) (App Router) + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) + componentes no estilo [shadcn/ui](https://ui.shadcn.com/) (Radix UI)
- [Supabase](https://supabase.com/) (Postgres + Auth) — com **modo local (localStorage)** de fallback
- Markdown com `react-markdown` + `remark-gfm` + `rehype-highlight`
- [Recharts](https://recharts.org/) para gráficos
- **Assistente de IA:** [`@google/genai`](https://www.npmjs.com/package/@google/genai) (Gemini) — chamado **apenas no servidor**
- **GitHub:** [`octokit`](https://www.npmjs.com/package/octokit) — commit único via Git Data API
- `next-themes`, `sonner`, `date-fns`, `lucide-react`, `react-hook-form`, `zod`

---

## Como rodar localmente

Requisitos: **Node.js 18.18+** (recomendado 20+) e npm.

```bash
# 1. Instale as dependências
npm install

# 2. (Opcional) Crie o arquivo de variáveis de ambiente
#    Copie o exemplo. Sem essas variáveis o app roda em modo local.
#    No Windows (PowerShell):
Copy-Item .env.example .env.local
#    No macOS/Linux:
# cp .env.example .env.local

# 3. Rode o servidor de desenvolvimento
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

> **Modo local (fallback):** se as variáveis do Supabase ficarem vazias, o app funciona 100% sem backend — os dados ficam salvos no `localStorage` do navegador e não há login. Ótimo para testar. Para sincronizar entre dispositivos e usar login por e-mail, configure o Supabase (abaixo).

Outros comandos:

```bash
npm run build   # build de produção
npm run start   # roda o build de produção
npm run lint    # análise estática
```

---

## Como configurar o Supabase

1. **Crie um projeto** em [supabase.com](https://supabase.com/) (plano gratuito serve).
2. **Rode o schema.** No painel do projeto, abra **SQL Editor → New query**, cole todo o conteúdo de [`supabase/schema.sql`](./supabase/schema.sql) e clique em **Run**.
   Isso cria as tabelas, os índices, as políticas de **Row Level Security** (cada registro pertence ao usuário autenticado) e o trigger que cria as configurações de cada novo usuário.
3. **Ative o login por e-mail.** Em **Authentication → Providers → Email**, deixe o provedor **Email** habilitado.
   - Para uso individual, você pode desligar "Confirm email" em **Authentication → Sign In / Providers** se não quiser confirmar e-mail a cada cadastro.
   - Crie sua conta pela própria tela de login do app (aba "Criar conta").
4. **Pegue as credenciais.** Em **Settings → API**, copie:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. **Preencha o `.env.local`** com esses valores (veja a seção abaixo) e reinicie o `npm run dev`.
6. **Pronto.** Ao abrir o app, faça login e carregue o roadmap inicial (veja abaixo).

> **Seed do roadmap (opcional):** o roadmap inicial (as 6 fases e seus tópicos) é gerado a partir do arquivo [`roadmap.md`](./roadmap.md) na raiz do projeto. Para carregá-lo no banco, abra [`supabase/seed.sql`](./supabase/seed.sql), **ajuste o e-mail** da sua conta na variável `v_email`, cole no **SQL Editor** e clique em **Run**. O script é idempotente: se o usuário já tiver fases, ele é ignorado. Você também pode usar o botão **"Roadmap sugerido"** dentro da página Roadmap do app.

---

## Variáveis de ambiente

Arquivo `.env.local` (copie de [`.env.example`](./.env.example)):

| Variável | Descrição | Obrigatória |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase (Settings → API) | Não* |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública `anon` do Supabase (Settings → API) | Não* |
| `NEXT_PUBLIC_SITE_URL` | URL pública do app (usada em metadata e redirect de auth) | Não |
| `GITHUB_TOKEN` | Token fine-grained do GitHub (Contents: Read and write) | Não** |
| `GITHUB_OWNER` | Dono do repositório de conteúdo (usuário ou org) | Não** |
| `GITHUB_REPO` | Nome do repositório de conteúdo | Não** |
| `CRON_SECRET` | Segredo que protege a rota do cron (`Authorization: Bearer …`) | Não** |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave `service_role` do Supabase (só no servidor, usada pelo cron) | Não** |
| `OWNER_USER_ID` | UUID do seu usuário (o cron roda sem sessão e filtra por ele) | Não** |
| `ENCRYPTION_KEY` | Chave para criptografar a chave do Gemini (AES-256-GCM) | Não** |

\* Se as duas variáveis do Supabase ficarem vazias, o app roda em **modo local** com `localStorage`. Preencha-as para ativar login e persistência na nuvem.

\*\* Necessárias para as integrações (GitHub e Assistente de IA). **Nunca** use o prefixo `NEXT_PUBLIC_` nessas variáveis: todas as rotas que usam token ou chave rodam somente no servidor (`app/api/**`), protegidas pela autenticação do Supabase (ou pelo `CRON_SECRET`, no caso do cron).

### GitHub (passo a passo)

1. **Crie um repositório** para o conteúdo (pode ser privado). Pode ser o mesmo repositório do código, mas o recomendado é um repositório **só de conteúdo**.
2. **Crie um token fine-grained:** GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - **Repository access:** *Only select repositories* → escolha o repositório de conteúdo.
   - **Permissions:** em *Repository permissions*, defina **Contents: Read and write** (é a única permissão necessária).
   - Copie o token (começa com `github_pat_...`) para `GITHUB_TOKEN`.
3. Preencha `GITHUB_OWNER` (seu usuário/org) e `GITHUB_REPO` (nome do repositório).
4. **Gere os segredos** (local e no Vercel): `CRON_SECRET` e `ENCRYPTION_KEY` — algo aleatório e longo, ex.: `openssl rand -hex 32`.
5. **Descubra seu `OWNER_USER_ID`:** no Supabase, vá em **Authentication → Users** e copie o **UUID** da sua conta.
6. **Copie a `SUPABASE_SERVICE_ROLE_KEY`:** Supabase → **Settings → API → service_role**. Ela ignora o RLS; use **apenas no servidor** e nunca a exponha no cliente.

Com tudo configurado, em **Ajustes → GitHub** você pode **Testar conexão** e **Fazer commit agora**. Em **Ajustes → Sincronização automática** ligue o toggle diário.

### Assistente de IA (Gemini)

1. Acesse o [Google AI Studio](https://aistudio.google.com/app/apikey) e **crie uma API key** (começa com `AIza...`).
2. Em **Ajustes → Assistente de IA (Gemini)**, cole a chave no campo (tipo senha), escolha o modelo (o sugerido é `gemini-2.5-flash`) e clique em **Salvar** (a chave é testada antes de ser gravada).
3. A chave é guardada **criptografada** (AES-256-GCM com `ENCRYPTION_KEY`) na tabela `user_settings` e **nunca** é devolvida ao navegador — a interface mostra apenas "chave cadastrada" com os 4 últimos caracteres, além de botão para remover/trocar.
4. Use **Testar conexão** para validar a chave/modelo a qualquer momento.

> Se `ENCRYPTION_KEY` não estiver configurada, salvar a chave retorna erro. Gere uma e reinicie (ou faça redeploy).

---

## Deploy no Vercel (passo a passo)

1. **Suba o código para o GitHub:** crie um repositório e envie o projeto.
2. **Importe no Vercel:** acesse [vercel.com/new](https://vercel.com/new), conecte sua conta do GitHub e selecione o repositório.
3. **Framework:** o Vercel detecta **Next.js** automaticamente. Não é preciso mudar o build (`npm run build`).
4. **Adicione as variáveis de ambiente** (em *Environment Variables*), antes de finalizar:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = a URL final do seu app (ex.: `https://pyjourney.vercel.app`)
   - `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`
   - `CRON_SECRET`, `ENCRYPTION_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`, `OWNER_USER_ID`
5. **Deploy.** Clique em *Deploy*.
6. **Ajuste o Supabase:** em **Authentication → URL Configuration**, defina o **Site URL** com a URL do Vercel e adicione essa URL em **Redirect URLs**. Assim o login e a confirmação por e-mail funcionam no domínio de produção.
7. Sempre que alterar variáveis de ambiente, faça **Redeploy** para que valham em produção.

Pronto — seu PyJourney estará no ar.

---

## Sincronização automática (cron do Vercel)

O arquivo [`vercel.json`](./vercel.json) registra o cron:

```json
{ "crons": [{ "path": "/api/cron/github-sync", "schedule": "0 2 * * *" }] }
```

A rota [`app/api/cron/github-sync`](./app/api/cron/github-sync/route.ts) é um `GET` protegido pelo header `Authorization: Bearer <CRON_SECRET>` (retorna **401** sem ele). Como o cron roda **sem sessão de usuário**, ela usa o cliente do Supabase com `SUPABASE_SERVICE_ROLE_KEY` (somente no servidor) filtrando pelos dados do `OWNER_USER_ID`, e respeita o toggle de sincronização automática (se estiver desligado, não faz nada). Cada execução é registrada na tabela `sync_logs` e aparece no histórico em **Ajustes**.

**Importante sobre o horário:**

- O horário do cron é sempre em **UTC**. `0 2 * * *` significa **02:00 UTC**, o que equivale a **23h no horário de Brasília** (UTC−3).
- O cron do Vercel **pode variar dentro da hora** (não é garantido no minuto exato).
- No **plano gratuito (Hobby)**, os crons são limitados a **1 execução por dia** — por isso usamos um único disparo diário.
- O cron só existe **em produção** (após o deploy no Vercel); em `npm run dev` ele não roda. Para testar manualmente, use **Ajustes → Fazer commit agora** ou chame a rota com o header correto:
  ```bash
  curl -H "Authorization: Bearer $CRON_SECRET" https://SEU-APP.vercel.app/api/cron/github-sync
  ```

---

## Estrutura de pastas

```
.
├── app/
│   ├── (app)/                 # Rotas do app (com shell: sidebar + menu)
│   │   ├── page.tsx           # Dashboard
│   │   ├── roadmap/
│   │   ├── anotacoes/
│   │   ├── snippets/
│   │   ├── diario/
│   │   ├── projetos/
│   │   ├── exercicios/
│   │   ├── revisao/
│   │   ├── recursos/
│   │   ├── assistente/        # Chat com o Assistente de IA (streaming)
│   │   └── ajustes/           # Preferências + integrações (GitHub / IA)
│   ├── api/                   # Rotas de SERVIDOR (segredos só aqui)
│   │   ├── integrations/      # Estado das integrações + chave do Gemini
│   │   ├── github/            # status e sync (commit manual)
│   │   ├── ai/                # chat (streaming), ações e conversas
│   │   └── cron/              # github-sync (cron diário protegido)
│   ├── layout.tsx             # Layout raiz, metadata e tema
│   └── globals.css
├── components/
│   ├── ui/                    # Primitivos (shadcn/ui: button, card, dialog...)
│   ├── shell/                # Sidebar, menu mobile, cabeçalho, login
│   ├── shared/               # Markdown, code block, tag input, stat card...
│   ├── ai/                   # Ações rápidas do assistente
│   ├── dashboard/ roadmap/ notes/ snippets/ diary/
│   ├── projects/ exercises/ review/ resources/
│   └── providers/            # Auth, Data e Tema (React Context)
├── lib/
│   ├── server/               # Código exclusivo de servidor (env, crypto, github, gemini…)
│   ├── data/                 # Adaptadores (LocalAdapter / SupabaseAdapter)
│   ├── supabase/             # Cliente Supabase (browser)
│   ├── ai.ts ai-client.ts    # Tipos e chamadas do assistente (cliente)
│   ├── stats.ts date.ts      # Cálculos de progresso, streak e datas
│   ├── export.ts             # Exportação/importação
│   ├── constants.ts utils.ts
│   └── roadmap-seed.ts       # Seed inicial do roadmap (a partir de roadmap.md)
├── types/                    # Modelos de dados (TypeScript)
├── supabase/
│   ├── schema.sql            # Tabelas + RLS (rode no Supabase)
│   └── seed.sql              # Seed do roadmap a partir de roadmap.md
├── vercel.json               # Cron da sincronização automática
└── roadmap.md                # Fonte do roadmap inicial
```

**Segurança:** todo token/chave fica **apenas** em `lib/server/**` e é usado **apenas** nas rotas `app/api/**`, protegidas pela autenticação do Supabase (o cron usa `CRON_SECRET` + `service_role`). Nenhum segredo usa o prefixo `NEXT_PUBLIC_` — a única exceção são a URL e a chave `anon` do Supabase, que são públicas por design.

**Arquitetura de dados:** o app conversa com uma interface `DataAdapter`. Se o Supabase estiver configurado e houver usuário logado, usa o `SupabaseAdapter` (Postgres + RLS); caso contrário, usa o `LocalAdapter` (localStorage). Isso permite trocar de modo sem alterar a UI.

---

## Licença

Projeto pessoal, de uso individual.
