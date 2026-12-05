import type { Phase, Topic } from "@/types";
import { uid } from "./utils";

interface SeedPhase {
  title: string;
  description: string | null;
  color: string;
  topics: string[];
}

/**
 * Roadmap inicial do PyJourney, gerado a partir de `roadmap.md` (raiz do projeto).
 * Cada "## Fase" vira uma fase; cada "- [ ]" vira um topico; os itens dos blocos
 * "Mini-projetos" e das sub-secoes (Caminho A/B, Conceitos transversais) viram
 * topicos da propria fase, com um prefixo que preserva o grupo de origem.
 */
const SEED: SeedPhase[] = [
  {
    title: "Fase 0: Preparação (semana 1)",
    description: null,
    color: "#3776AB",
    topics: [
      'Instalar Python 3.12+ (no Windows, marcar "Add to PATH")',
      "Instalar VS Code",
      "Instalar Git",
      "Criar conta no GitHub e subir o primeiro repositório",
      "Aprender o básico do terminal: `cd`, `ls/dir`, `mkdir`",
      "Executar um arquivo com `python arquivo.py`",
      "Entender ambientes virtuais (`python -m venv .venv`)",
    ],
  },
  {
    title: "Fase 1: Fundamentos (semanas 2 a 6)",
    description: null,
    color: "#FFD43B",
    topics: [
      "Variáveis e tipos (`int`, `float`, `str`, `bool`)",
      "`input` e `print`",
      "Operadores e f-strings",
      "Condicionais (`if / elif / else`)",
      "Laços (`for`, `while`)",
      "Listas, tuplas, dicionários e sets",
      "Funções: parâmetros, retorno, escopo e valores padrão",
      "Tratamento de erros (`try / except`)",
      "Ler código alheio e interpretar erros (tracebacks)",
      "Mini-projeto: Calculadora",
      "Mini-projeto: Jogo de adivinhar número",
      "Mini-projeto: Gerador de senhas",
      "Mini-projeto: Lista de tarefas no terminal",
      "Mini-projeto: Conversor de moedas",
    ],
  },
  {
    title: "Fase 2: Intermediário (semanas 7 a 12)",
    description: null,
    color: "#22c55e",
    topics: [
      "Módulos e pacotes, `pip` e `requirements.txt`",
      "Ler e escrever arquivos: texto, CSV e JSON",
      "Compreensões de lista, `lambda`, `map / filter`, geradores",
      "Programação orientada a objetos: classes, atributos, métodos",
      "Herança e encapsulamento",
      "Biblioteca padrão: `datetime`, `pathlib`, `random`, `re`, `collections`",
      "Boas práticas: PEP 8, docstrings, type hints",
      "Git de verdade: branches, commits claros, pull requests",
      "Mini-projeto: Agenda de contatos salva em JSON",
      "Mini-projeto: Organizador de arquivos da pasta Downloads",
      "Mini-projeto: Sistema de estoque no terminal com classes",
    ],
  },
  {
    title: "Fase 3: Ferramentas do dia a dia (semanas 13 a 18)",
    description: null,
    color: "#f97316",
    topics: [
      "Consumir APIs com `requests` (JSON, autenticação, erros)",
      "SQL básico e SQLite",
      "SQLAlchemy ou Supabase/Postgres",
      "Testes com `pytest`",
      "Debug com o depurador do VS Code e `logging`",
      "Web scraping simples (`BeautifulSoup`)",
      "Automação: scripts agendados, e-mail, planilhas com `openpyxl`",
      "Mini-projeto: App de clima consumindo uma API",
      "Mini-projeto: Scraper de preços",
      "Mini-projeto: Bot de Telegram ou Discord",
      "Mini-projeto: Script que gera relatórios em Excel",
    ],
  },
  {
    title: "Fase 4: Criando sistemas (semanas 19 a 28)",
    description: "Escolha um caminho principal e aprofunde.",
    color: "#a855f7",
    topics: [
      "[Caminho A] FastAPI: rotas e validação com Pydantic",
      "[Caminho A] Documentação automática da API",
      "[Caminho A] Autenticação (JWT)",
      "[Caminho A] CRUD completo",
      "[Caminho A] Relacionamentos no banco e migrações (Alembic)",
      "[Caminho A] Deploy de API (Render, Railway ou Fly.io)",
      "[Caminho B] `pandas` e `numpy`",
      "[Caminho B] Gráficos (`matplotlib`, `plotly`)",
      "[Caminho B] Dashboards com Streamlit",
      "[Caminho B] Pipelines simples de dados",
      "[Transversal] Arquitetura em camadas (rotas, serviços, repositórios)",
      "[Transversal] Variáveis de ambiente",
      "[Transversal] Segurança básica: nunca commitar senhas, hash de senha, validação de entrada",
      "[Transversal] Docker básico",
    ],
  },
  {
    title: "Fase 5: Projetos de portfólio (semanas 29 a 36)",
    description: "Construir 2 ou 3 sistemas completos, com README, testes e deploy.",
    color: "#ec4899",
    topics: [
      "Projeto 1: app de treinos",
      "Projeto 2: encurtador de URL",
      "Projeto 3: app financeiro",
    ],
  },
];

export interface RoadmapSeed {
  phases: Phase[];
  topics: Topic[];
}

/** Gera as fases e topicos iniciais com ids e datas atuais. */
export function buildRoadmapSeed(): RoadmapSeed {
  const now = new Date().toISOString();
  const phases: Phase[] = [];
  const topics: Topic[] = [];

  SEED.forEach((seedPhase, phaseIndex) => {
    const phaseId = uid();
    phases.push({
      id: phaseId,
      title: seedPhase.title,
      description: seedPhase.description,
      position: phaseIndex,
      color: seedPhase.color,
      created_at: now,
    });

    seedPhase.topics.forEach((title, topicIndex) => {
      topics.push({
        id: uid(),
        phase_id: phaseId,
        title,
        description: null,
        completed: false,
        completed_at: null,
        position: topicIndex,
        created_at: now,
      });
    });
  });

  return { phases, topics };
}
