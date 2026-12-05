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
- **Exportação** — exporte anotações e roadmap em Markdown ou um backup completo em JSON, e **importe** um backup de volta.

Extras: modo escuro/claro, layout mobile-first (sidebar fixa no desktop, menu inferior no mobile), acessibilidade básica, validação de formulários com **zod + react-hook-form** e metadata/ícone configurados.

---

## Stack

- [Next.js 14](https://nextjs.org/) (App Router) + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) + componentes no estilo [shadcn/ui](https://ui.shadcn.com/) (Radix UI)
- [Supabase](https://supabase.com/) (Postgres + Auth) — com **modo local (localStorage)** de fallback
- Markdown com `react-markdown` + `remark-gfm` + `rehype-highlight`
- [Recharts](https://recharts.org/) para gráficos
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

\* Se as duas variáveis do Supabase ficarem vazias, o app roda em **modo local** com `localStorage`. Preencha-as para ativar login e persistência na nuvem.

---

## Deploy no Vercel (passo a passo)

1. **Suba o código para o GitHub:** crie um repositório e envie o projeto.
2. **Importe no Vercel:** acesse [vercel.com/new](https://vercel.com/new), conecte sua conta do GitHub e selecione o repositório.
3. **Framework:** o Vercel detecta **Next.js** automaticamente. Não é preciso mudar o build (`npm run build`).
4. **Adicione as variáveis de ambiente** (em *Environment Variables*), antes de finalizar:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = a URL final do seu app (ex.: `https://pyjourney.vercel.app`)
5. **Deploy.** Clique em *Deploy*.
6. **Ajuste o Supabase:** em **Authentication → URL Configuration**, defina o **Site URL** com a URL do Vercel e adicione essa URL em **Redirect URLs**. Assim o login e a confirmação por e-mail funcionam no domínio de produção.
7. Sempre que alterar variáveis de ambiente, faça **Redeploy** para que valham em produção.

Pronto — seu PyJourney estará no ar.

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
│   │   └── ajustes/
│   ├── layout.tsx             # Layout raiz, metadata e tema
│   └── globals.css
├── components/
│   ├── ui/                    # Primitivos (shadcn/ui: button, card, dialog...)
│   ├── shell/                # Sidebar, menu mobile, cabeçalho, login
│   ├── shared/               # Markdown, code block, tag input, stat card...
│   ├── dashboard/ roadmap/ notes/ snippets/ diary/
│   ├── projects/ exercises/ review/ resources/
│   └── providers/            # Auth, Data e Tema (React Context)
├── lib/
│   ├── data/                 # Adaptadores (LocalAdapter / SupabaseAdapter)
│   ├── supabase/             # Cliente Supabase (browser)
│   ├── stats.ts date.ts      # Cálculos de progresso, streak e datas
│   ├── export.ts             # Exportação/importação
│   ├── constants.ts utils.ts
│   └── roadmap-seed.ts       # Seed inicial do roadmap (a partir de roadmap.md)
├── types/                    # Modelos de dados (TypeScript)
├── supabase/
│   ├── schema.sql            # Tabelas + RLS (rode no Supabase)
│   └── seed.sql              # Seed do roadmap a partir de roadmap.md
└── roadmap.md                # Fonte do roadmap inicial
```

**Arquitetura de dados:** o app conversa com uma interface `DataAdapter`. Se o Supabase estiver configurado e houver usuário logado, usa o `SupabaseAdapter` (Postgres + RLS); caso contrário, usa o `LocalAdapter` (localStorage). Isso permite trocar de modo sem alterar a UI.

---

## Licença

Projeto pessoal, de uso individual.
