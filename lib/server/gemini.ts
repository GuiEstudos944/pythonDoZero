import { GoogleGenAI } from "@google/genai";

/** Modelo sugerido por padrao (pode ser trocado nas Ajustes). */
export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

/** Persona do assistente: professor de Python paciente. */
export const PYTHON_TUTOR_SYSTEM_PROMPT = [
  "Você é o Tutor do PyJourney, um professor de Python paciente e didático.",
  "Regras:",
  "- Responda sempre em português do Brasil.",
  "- Explique passo a passo, do simples ao complexo.",
  "- Use exemplos de código pequenos, comentados e fáceis de rodar.",
  "- Faça perguntas curtas no final para fixar o aprendizado.",
  "- Quando o usuário estiver resolvendo um exercício, NÃO entregue a solução pronta: dê dicas e guie o raciocínio.",
  "- Seja encorajador, mas direto. Sem enrolação.",
  "- Formate as respostas em Markdown, usando blocos de código com a linguagem (ex.: ```python).",
].join("\n");

export interface GenContent {
  role: "user" | "model";
  parts: Array<{ text: string }>;
}

function client(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey });
}

/** Gera uma resposta completa (não-streaming). */
export async function generateText(params: {
  apiKey: string;
  model: string;
  contents: GenContent[];
  systemInstruction?: string;
}): Promise<string> {
  const ai = client(params.apiKey);
  const response = await ai.models.generateContent({
    model: params.model,
    contents: params.contents,
    config: { systemInstruction: params.systemInstruction ?? PYTHON_TUTOR_SYSTEM_PROMPT },
  });
  return response.text ?? "";
}

/** Inicia uma resposta em streaming. */
export async function createTextStream(params: {
  apiKey: string;
  model: string;
  contents: GenContent[];
  systemInstruction?: string;
}) {
  const ai = client(params.apiKey);
  return ai.models.generateContentStream({
    model: params.model,
    contents: params.contents,
    config: { systemInstruction: params.systemInstruction ?? PYTHON_TUTOR_SYSTEM_PROMPT },
  });
}

/** Traduz erros do Gemini em mensagens claras. */
export function describeGeminiError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (
    lower.includes("api key") ||
    lower.includes("api_key") ||
    lower.includes("unauthenticated") ||
    lower.includes("permission_denied") ||
    lower.includes("invalid")
  ) {
    return "Chave da API do Gemini inválida ou sem permissão.";
  }
  if (
    lower.includes("quota") ||
    lower.includes("rate") ||
    lower.includes("429") ||
    lower.includes("resource_exhausted")
  ) {
    return "Limite de uso do Gemini atingido. Tente novamente mais tarde.";
  }
  if (lower.includes("not found") || lower.includes("404")) {
    return "Modelo não encontrado. Verifique o nome do modelo nas Ajustes.";
  }
  if (lower.includes("fetch") || lower.includes("network") || lower.includes("timeout")) {
    return "Falha de rede ao falar com o Gemini. Verifique sua conexão.";
  }
  return `Erro do Gemini: ${raw}`;
}
