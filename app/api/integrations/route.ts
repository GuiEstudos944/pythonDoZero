import { NextResponse } from "next/server";
import type { IntegrationsState, SyncLog, SyncStatus } from "@/types";
import { createServerSupabase, getAuthUser } from "@/lib/server/auth";
import { decryptSecret, secretHint } from "@/lib/server/crypto";
import {
  isEncryptionConfigured,
  isGithubConfigured,
  repoFullName,
  repoHtmlUrl,
} from "@/lib/server/env";
import { DEFAULT_GEMINI_MODEL } from "@/lib/server/gemini";
import { jsonError, messageOf } from "@/lib/server/http";
import { getUserSettingsRow } from "@/lib/server/user-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Estado das integracoes para a pagina de Ajustes. */
export async function GET() {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  try {
    const row = await getUserSettingsRow(supabase, user.id);

    let keyLast4: string | null = null;
    if (row?.gemini_api_key_encrypted && isEncryptionConfigured()) {
      try {
        keyLast4 = secretHint(decryptSecret(row.gemini_api_key_encrypted));
      } catch {
        keyLast4 = null;
      }
    }

    const { data: logs } = await supabase
      .from("sync_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    const state: IntegrationsState = {
      github: {
        configured: isGithubConfigured(),
        repo: repoFullName(),
        repoUrl: repoHtmlUrl(),
        autoSync: Boolean(row?.github_auto_sync),
        lastSyncAt: row?.github_last_sync_at ?? null,
        lastStatus: (row?.github_last_sync_status as SyncStatus) ?? null,
        lastFiles: row?.github_last_sync_files ?? 0,
      },
      ai: {
        hasKey: Boolean(row?.gemini_api_key_encrypted),
        keyLast4,
        model: row?.gemini_model ?? DEFAULT_GEMINI_MODEL,
        defaultModel: DEFAULT_GEMINI_MODEL,
      },
      syncLogs: (logs ?? []) as SyncLog[],
    };

    return NextResponse.json(state);
  } catch (error) {
    return jsonError(messageOf(error), 500);
  }
}

/** Liga/desliga a sincronizacao automatica diaria. */
export async function PATCH(request: Request) {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  const body = (await request.json().catch(() => null)) as { autoSync?: unknown } | null;
  if (!body || typeof body.autoSync !== "boolean") {
    return jsonError("Payload inválido: informe 'autoSync' (boolean).");
  }

  const { error } = await supabase.from("user_settings").upsert(
    {
      user_id: user.id,
      github_auto_sync: body.autoSync,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) return jsonError(error.message, 500);

  return NextResponse.json({ ok: true, autoSync: body.autoSync });
}
