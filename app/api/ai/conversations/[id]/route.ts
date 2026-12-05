import { NextResponse } from "next/server";
import { createServerSupabase, getAuthUser } from "@/lib/server/auth";
import { jsonError, messageOf } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Retorna uma conversa e suas mensagens (em ordem cronologica). */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  try {
    const { data: conversation, error: convError } = await supabase
      .from("chat_conversations")
      .select("id, title, created_at, updated_at")
      .eq("id", params.id)
      .eq("user_id", user.id)
      .maybeSingle();
    if (convError) return jsonError(convError.message, 500);
    if (!conversation) return jsonError("Conversa não encontrada.", 404);

    const { data: messages, error: msgError } = await supabase
      .from("chat_messages")
      .select("id, conversation_id, role, content, created_at")
      .eq("conversation_id", params.id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (msgError) return jsonError(msgError.message, 500);

    return NextResponse.json({ conversation, messages: messages ?? [] });
  } catch (error) {
    return jsonError(messageOf(error), 500);
  }
}

/** Remove uma conversa e todas as suas mensagens. */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  try {
    const { error } = await supabase
      .from("chat_conversations")
      .delete()
      .eq("id", params.id)
      .eq("user_id", user.id);
    if (error) return jsonError(error.message, 500);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(messageOf(error), 500);
  }
}
