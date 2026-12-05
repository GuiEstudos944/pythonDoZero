import type { Phase, Topic } from "@/types";
import { uid } from "./utils";

interface SeedPhase {
  title: string;
  description: string;
  color: string;
  topics: string[];
}

/**
 * Roadmap inicial do PyJourney (do zero ate criar sistemas).
 * Usado como seed quando nao existem fases cadastradas.
 */
const SEED: SeedPhase[] = [
  {
    title: "Preparacao",
    description: "Ambiente pronto para comecar a programar.",
    color: "#3776AB",
    topics: [
      "Instalar Python e pip",
      "Configurar VS Code + extensoes",
      "Ambientes virtuais (venv)",
      "Rodar o primeiro script",
      "PEP 8 e estilo de codigo",
    ],
  },
  {
    title: "Fundamentos",
    description: "A base da linguagem que sustenta tudo.",
    color: "#FFD43B",
    topics: [
      "Variaveis e tipos de dados",
      "Operadores e expressoes",
      "Condicionais (if / elif / else)",
      "Lacos de repeticao (for / while)",
      "Listas, tuplas e dicionarios",
      "Funcoes e parametros",
      "Strings e f-strings",
      "Compreensao de listas",
      "Tratamento de excecoes",
      "Modulos e pacotes",
    ],
  },
  {
    title: "Intermediario",
    description: "Escrever codigo limpo, reutilizavel e testado.",
    color: "#22c55e",
    topics: [
      "Programacao Orientada a Objetos (classes, heranca)",
      "Decorators",
      "Geradores e iterators",
      "Lambdas e funcoes de alta ordem",
      "Type hints / tipagem estatica",
      "Context managers (with)",
      "Manipulacao de arquivos",
      "Expressoes regulares",
      "Testes com pytest",
      "Dependencias com Poetry",
    ],
  },
  {
    title: "Ferramentas do dia a dia",
    description: "O ferramental de quem entrega software de verdade.",
    color: "#f97316",
    topics: [
      "Git e GitHub (basico)",
      "Git avancado (branches, merge, rebase)",
      "Docker (containers e imagens)",
      "docker-compose",
      "SQL e bancos relacionais (Postgres)",
      "ORMs (SQLAlchemy)",
      "Variaveis de ambiente e dotenv",
      "Logging",
      "Linters e formatadores (ruff, black, mypy)",
      "CI/CD com GitHub Actions",
    ],
  },
  {
    title: "Criando sistemas",
    description: "Transformar conhecimento em aplicacoes reais.",
    color: "#a855f7",
    topics: [
      "Requisicoes HTTP com requests / httpx",
      "APIs REST com FastAPI",
      "Pydantic e validacao",
      "Autenticacao e JWT",
      "FastAPI + SQLAlchemy + Postgres",
      "Migracoes com Alembic",
      "Web scraping com BeautifulSoup",
      "Automacao de tarefas com scripts",
      "Analise de dados com Pandas",
      "Deploy de APIs",
    ],
  },
  {
    title: "Projetos de portfolio",
    description: "Construir, publicar e mostrar o que voce sabe fazer.",
    color: "#ec4899",
    topics: [
      "CLI de tarefas (to-do)",
      "API REST com FastAPI + Postgres",
      "Dashboard de dados com Pandas",
      "Bot de automacao",
      "Web scraper + banco de dados",
      "Sistema completo (auth + testes + deploy)",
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
