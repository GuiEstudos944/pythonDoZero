-- ==================================================================
-- PyJourney - SEED do Roadmap (a partir de roadmap.md)
-- ------------------------------------------------------------------
-- O que este script faz:
--   - Le o conteudo de roadmap.md (raiz do projeto) embutido abaixo.
--   - Cada "## Fase" vira uma fase.
--   - Cada "- [ ]" vira um topico (checkbox) da fase correspondente.
--   - Os itens dos blocos "Mini-projetos" e das sub-secoes da Fase 4
--     (Caminho A/B e Conceitos transversais) viram topicos da propria
--     fase, com um prefixo que preserva o grupo de origem.
--
-- Como rodar:
--   1. Ajuste a variavel "v_email" abaixo para o e-mail da sua conta
--      (a mesma que voce usa para entrar no PyJourney).
--   2. Abra o Supabase > SQL Editor > New query, cole este arquivo e
--      clique em "Run".
--   3. Se o usuario ja tiver fases cadastradas, o seed e ignorado
--      (idempotente). Para recarregar do zero, apague as fases do
--      usuario antes (os topicos sao removidos em cascata):
--        delete from public.phases where user_id =
--          (select id from auth.users where email = 'seu@email.com');
-- ==================================================================

do $$
declare
  v_email text := 'seu-email@exemplo.com'; -- <<< AJUSTE AQUI
  v_user  uuid;
  v_phase uuid;
  p       record;
begin
  select id into v_user from auth.users where email = v_email;

  if v_user is null then
    raise exception 'Usuario com email "%" nao encontrado. Crie a conta no app primeiro.', v_email;
  end if;

  if exists (select 1 from public.phases where user_id = v_user) then
    raise notice 'Usuario "%" ja possui fases cadastradas. Seed ignorado.', v_email;
    return;
  end if;

  for p in
    select *
    from (values
      (
        0,
        'Fase 0: Preparação (semana 1)'::text,
        null::text,
        '#3776AB'::text,
        array[
          'Instalar Python 3.12+ (no Windows, marcar "Add to PATH")',
          'Instalar VS Code',
          'Instalar Git',
          'Criar conta no GitHub e subir o primeiro repositório',
          'Aprender o básico do terminal: `cd`, `ls/dir`, `mkdir`',
          'Executar um arquivo com `python arquivo.py`',
          'Entender ambientes virtuais (`python -m venv .venv`)'
        ]::text[]
      ),
      (
        1,
        'Fase 1: Fundamentos (semanas 2 a 6)'::text,
        null::text,
        '#FFD43B'::text,
        array[
          'Variáveis e tipos (`int`, `float`, `str`, `bool`)',
          '`input` e `print`',
          'Operadores e f-strings',
          'Condicionais (`if / elif / else`)',
          'Laços (`for`, `while`)',
          'Listas, tuplas, dicionários e sets',
          'Funções: parâmetros, retorno, escopo e valores padrão',
          'Tratamento de erros (`try / except`)',
          'Ler código alheio e interpretar erros (tracebacks)',
          'Mini-projeto: Calculadora',
          'Mini-projeto: Jogo de adivinhar número',
          'Mini-projeto: Gerador de senhas',
          'Mini-projeto: Lista de tarefas no terminal',
          'Mini-projeto: Conversor de moedas'
        ]::text[]
      ),
      (
        2,
        'Fase 2: Intermediário (semanas 7 a 12)'::text,
        null::text,
        '#22c55e'::text,
        array[
          'Módulos e pacotes, `pip` e `requirements.txt`',
          'Ler e escrever arquivos: texto, CSV e JSON',
          'Compreensões de lista, `lambda`, `map / filter`, geradores',
          'Programação orientada a objetos: classes, atributos, métodos',
          'Herança e encapsulamento',
          'Biblioteca padrão: `datetime`, `pathlib`, `random`, `re`, `collections`',
          'Boas práticas: PEP 8, docstrings, type hints',
          'Git de verdade: branches, commits claros, pull requests',
          'Mini-projeto: Agenda de contatos salva em JSON',
          'Mini-projeto: Organizador de arquivos da pasta Downloads',
          'Mini-projeto: Sistema de estoque no terminal com classes'
        ]::text[]
      ),
      (
        3,
        'Fase 3: Ferramentas do dia a dia (semanas 13 a 18)'::text,
        null::text,
        '#f97316'::text,
        array[
          'Consumir APIs com `requests` (JSON, autenticação, erros)',
          'SQL básico e SQLite',
          'SQLAlchemy ou Supabase/Postgres',
          'Testes com `pytest`',
          'Debug com o depurador do VS Code e `logging`',
          'Web scraping simples (`BeautifulSoup`)',
          'Automação: scripts agendados, e-mail, planilhas com `openpyxl`',
          'Mini-projeto: App de clima consumindo uma API',
          'Mini-projeto: Scraper de preços',
          'Mini-projeto: Bot de Telegram ou Discord',
          'Mini-projeto: Script que gera relatórios em Excel'
        ]::text[]
      ),
      (
        4,
        'Fase 4: Criando sistemas (semanas 19 a 28)'::text,
        'Escolha um caminho principal e aprofunde.'::text,
        '#a855f7'::text,
        array[
          '[Caminho A] FastAPI: rotas e validação com Pydantic',
          '[Caminho A] Documentação automática da API',
          '[Caminho A] Autenticação (JWT)',
          '[Caminho A] CRUD completo',
          '[Caminho A] Relacionamentos no banco e migrações (Alembic)',
          '[Caminho A] Deploy de API (Render, Railway ou Fly.io)',
          '[Caminho B] `pandas` e `numpy`',
          '[Caminho B] Gráficos (`matplotlib`, `plotly`)',
          '[Caminho B] Dashboards com Streamlit',
          '[Caminho B] Pipelines simples de dados',
          '[Transversal] Arquitetura em camadas (rotas, serviços, repositórios)',
          '[Transversal] Variáveis de ambiente',
          '[Transversal] Segurança básica: nunca commitar senhas, hash de senha, validação de entrada',
          '[Transversal] Docker básico'
        ]::text[]
      ),
      (
        5,
        'Fase 5: Projetos de portfólio (semanas 29 a 36)'::text,
        'Construir 2 ou 3 sistemas completos, com README, testes e deploy.'::text,
        '#ec4899'::text,
        array[
          'Projeto 1: app de treinos',
          'Projeto 2: encurtador de URL',
          'Projeto 3: app financeiro'
        ]::text[]
      )
    ) as t(pos, title, description, color, topics)
  loop
    insert into public.phases (user_id, title, description, color, position)
    values (v_user, p.title, p.description, p.color, p.pos)
    returning id into v_phase;

    insert into public.topics (user_id, phase_id, title, position, completed)
    select v_user, v_phase, u.topic, u.ord - 1, false
    from unnest(p.topics) with ordinality as u(topic, ord);
  end loop;

  raise notice 'Roadmap carregado para "%".', v_email;
end $$;

-- Fim do seed.
