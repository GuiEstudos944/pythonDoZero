import { NextResponse } from "next/server";
import { createServerSupabase, getAuthUser } from "@/lib/server/auth";
import { jsonError, messageOf } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lista as conversas do usuario (mais recentes primeiro). */
export async function GET() {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  try {
    const { data, error } = await supabase
      .from("chat_conversations")
      .select("id, title, created_at, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) return jsonError(error.message, 500);

    return NextResponse.json({ conversations: data ?? [] });
  } catch (error) {
    return jsonError(messageOf(error), 500);
  }
}
