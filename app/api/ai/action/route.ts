import { NextResponse } from "next/server";
import type { AiActionId, AiActionResult, AiFlashcard } from "@/lib/ai";
import { createServerSupabase, getAuthUser } from "@/lib/server/auth";
import { decryptSecret } from "@/lib/server/crypto";
import { isEncryptionConfigured } from "@/lib/server/env";
import {
  DEFAULT_GEMINI_MODEL,
  PYTHON_TUTOR_SYSTEM_PROMPT,
  describeGeminiError,
  generateText,
  type GenContent,
} from "@/lib/server/gemini";
import { jsonError } from "@/lib/server/http";
import { getUserSettingsRow } from "@/lib/server/user-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_ACTIONS: AiActionId[] = [
  "explain",
  "summarize",
  "flashcards",
  "exercises",
  "review_code",
  "hint",
  "study_today",
];

interface ActionBody {
  action?: unknown;
  context?: unknown;
}

function buildPrompt(action: AiActionId, label: string, content: string): string {
  const header = label ? `Título/referência: ${label}\n\n` : "";
  const body = content ? `Conteúdo:\n\n${content}` : "";

  switch (action) {
    case "explain":
      return `${header}Explique o conteúdo a seguir de forma didática, passo a passo, com exemplos pequenos em Python. Termine com 2 perguntas para eu fixar.\n\n${body}`;
    case "summarize":
      return `${header}Resuma os pontos principais do conteúdo a seguir em tópicos curtos e aponte o que eu devo memorizar.\n\n${body}`;
    case "flashcards":
      return `${header}Crie de 4 a 6 flashcards (pergunta na frente, resposta no verso) sobre o conteúdo a seguir. Responda APENAS com um JSON array válido no formato [{"front":"...","back":"..."}], sem nenhum texto fora do JSON.\n\n${body}`;
    case "exercises":
      return `${header}Gere 3 exercícios progressivos (fácil, médio e difícil) sobre o conteúdo a seguir. NÃO mostre as soluções de imediato; no final, dê apenas dicas de como resolver.\n\n${body}`;
    case "review_code":
      return `${header}Revise o código a seguir como um revisor experiente de Python. Aponte erros, más práticas e sugestões de melhoria, com exemplos. Seja específico e cite trechos.\n\n${body}`;
    case "hint":
      return `${header}Estou resolvendo o conteúdo/exercício a seguir. Dê uma dica passo a passo para eu avançar sozinho, SEM revelar a resposta final.\n\n${body}`;
    case "study_today":
      return `Com base no meu progresso no roadmap abaixo, sugira o que eu deveria estudar hoje (2 a 3 tópicos), explicando por que e como estudar cada um.\n\n${body}`;
    default:
      return body;
  }
}

function parseFlashcards(text: string): AiFlashcard[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];
  try {
    const parsed = JSON.parse(text.slice(start, end + 1)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        const card = item as { front?: unknown; back?: unknown };
        return {
          front: typeof card.front === "string" ? card.front.trim() : "",
          back: typeof card.back === "string" ? card.back.trim() : "",
        };
      })
      .filter((card) => card.front && card.back);
  } catch {
    return [];
  }
}

/** Executa uma acao rapida do assistente (nao-streaming). */
export async function POST(request: Request) {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  const body = (await request.json().catch(() => null)) as ActionBody | null;
  const action = body?.action as AiActionId | undefined;
  if (!action || !VALID_ACTIONS.includes(action)) return jsonError("Ação inválida.");

  const ctx = (body?.context ?? {}) as { label?: unknown; content?: unknown };
  const label = typeof ctx.label === "string" ? ctx.label : "";
  const content = typeof ctx.content === "string" ? ctx.content : "";
  if (!content.trim() && action !== "study_today") {
    return jsonError("Nada para enviar ao assistente.");
  }

  const row = await getUserSettingsRow(supabase, user.id);
  if (!row?.gemini_api_key_encrypted) {
    return jsonError("Cadastre a chave do Gemini nas Ajustes para usar o assistente.", 400);
  }
  if (!isEncryptionConfigured()) {
    return jsonError("ENCRYPTION_KEY não configurada no servidor.", 500);
  }

  let apiKey: string;
  try {
    apiKey = decryptSecret(row.gemini_api_key_encrypted);
  } catch {
    return jsonError("Não foi possível ler a chave salva. Cadastre novamente.", 500);
  }

  const model = row.gemini_model || DEFAULT_GEMINI_MODEL;
  const prompt = buildPrompt(action, label, content);
  const contents: GenContent[] = [{ role: "user", parts: [{ text: prompt }] }];

  const systemInstruction =
    action === "flashcards"
      ? `${PYTHON_TUTOR_SYSTEM_PROMPT}\n\nNesta tarefa, responda APENAS com um JSON array válido, sem texto fora do JSON.`
      : PYTHON_TUTOR_SYSTEM_PROMPT;

  try {
    const text = await generateText({ apiKey, model, contents, systemInstruction });

    if (action === "flashcards") {
      const cards = parseFlashcards(text);
      if (cards.length > 0) {
        const result: AiActionResult = { type: "flashcards", cards };
        return NextResponse.json(result);
      }
    }

    const result: AiActionResult = { type: "text", text };
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(describeGeminiError(error), 400);
  }
}
