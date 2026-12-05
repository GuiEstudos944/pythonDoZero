import { createServerSupabase, getAuthUser } from "@/lib/server/auth";
import { decryptSecret } from "@/lib/server/crypto";
import { isEncryptionConfigured } from "@/lib/server/env";
import {
  DEFAULT_GEMINI_MODEL,
  PYTHON_TUTOR_SYSTEM_PROMPT,
  createTextStream,
  describeGeminiError,
  type GenContent,
} from "@/lib/server/gemini";
import { jsonError } from "@/lib/server/http";
import { getUserSettingsRow } from "@/lib/server/user-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface ChatBody {
  conversationId?: unknown;
  message?: unknown;
  context?: unknown;
}

interface ContextItem {
  label?: unknown;
  content?: unknown;
}

function buildContextBlock(context: unknown): string {
  if (!Array.isArray(context) || context.length === 0) return "";
  const parts: string[] = [];
  for (const raw of context as ContextItem[]) {
    const label = typeof raw?.label === "string" ? raw.label : "Contexto";
    const content = typeof raw?.content === "string" ? raw.content : "";
    if (content.trim()) parts.push(`### ${label}\n${content}`);
  }
  if (parts.length === 0) return "";
  return `\n\nContexto anexado pelo usuário (use como referência):\n\n${parts.join("\n\n")}`;
}

/**
 * Chat com o Gemini em streaming.
 * O histórico e salvo no Supabase; a resposta e enviada como texto puro.
 */
export async function POST(request: Request) {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  const body = (await request.json().catch(() => null)) as ChatBody | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message) return jsonError("Mensagem vazia.");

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

  // Resolve ou cria a conversa.
  let conversationId = typeof body?.conversationId === "string" ? body.conversationId : "";
  if (conversationId) {
    const { data } = await supabase
      .from("chat_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!data) return jsonError("Conversa não encontrada.", 404);
  } else {
    const { data, error } = await supabase
      .from("chat_conversations")
      .insert({ user_id: user.id, title: message.slice(0, 60) })
      .select("id")
      .single();
    if (error || !data) return jsonError(error?.message ?? "Falha ao criar conversa.", 500);
    conversationId = String(data.id);
  }

  const { error: insertError } = await supabase.from("chat_messages").insert({
    user_id: user.id,
    conversation_id: conversationId,
    role: "user",
    content: message,
  });
  if (insertError) return jsonError(insertError.message, 500);

  const { data: history } = await supabase
    .from("chat_messages")
    .select("role, content, created_at")
    .eq("conversation_id", conversationId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(40);

  const contents: GenContent[] = (history ?? []).map((item) => ({
    role: item.role === "model" ? "model" : "user",
    parts: [{ text: String(item.content ?? "") }],
  }));

  const systemInstruction = PYTHON_TUTOR_SYSTEM_PROMPT + buildContextBlock(body?.context);

  const encoder = new TextEncoder();
  let full = "";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const generator = await createTextStream({ apiKey, model, contents, systemInstruction });
        for await (const chunk of generator) {
          const text = chunk.text ?? "";
          if (text) {
            full += text;
            controller.enqueue(encoder.encode(text));
          }
        }
      } catch (error) {
        const fallback = `\n\n_${describeGeminiError(error)}_`;
        full += fallback;
        controller.enqueue(encoder.encode(fallback));
      } finally {
        controller.close();
        try {
          if (full.trim()) {
            await supabase.from("chat_messages").insert({
              user_id: user.id,
              conversation_id: conversationId,
              role: "model",
              content: full,
            });
            await supabase
              .from("chat_conversations")
              .update({ updated_at: new Date().toISOString() })
              .eq("id", conversationId);
          }
        } catch {
          // Falha ao salvar nao deve quebrar a resposta ja enviada.
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Conversation-Id": conversationId,
    },
  });
}
