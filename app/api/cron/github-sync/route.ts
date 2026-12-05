import { NextResponse } from "next/server";
import { serverEnv, isGithubConfigured } from "@/lib/server/env";
import { describeGithubError, syncSnapshot } from "@/lib/server/github";
import { jsonError, messageOf } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import { getUserSettingsRow, loadUserSnapshot } from "@/lib/server/user-data";
import { recordSyncError, recordSyncSuccess, syncCommitMessage } from "@/lib/server/sync-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Commit automatico diario do repositorio de conteudo.
 * Roda sem sessao de usuario: usa a SERVICE ROLE KEY e OWNER_USER_ID.
 * Protegido por "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  if (!serverEnv.cronSecret || authHeader !== `Bearer ${serverEnv.cronSecret}`) {
    return jsonError("Não autorizado.", 401);
  }

  if (!isGithubConfigured()) {
    return jsonError("Integração com o GitHub não configurada no servidor.", 500);
  }
  if (!serverEnv.ownerUserId) {
    return jsonError("OWNER_USER_ID não configurado no servidor.", 500);
  }

  const ownerId = serverEnv.ownerUserId;

  let admin;
  try {
    admin = getSupabaseAdmin();
  } catch (error) {
    return jsonError(messageOf(error), 500);
  }

  try {
    const settings = await getUserSettingsRow(admin, ownerId);
    if (!settings?.github_auto_sync) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: "Sincronização automática desligada.",
      });
    }

    const snapshot = await loadUserSnapshot(admin, ownerId);
    const result = await syncSnapshot(snapshot, syncCommitMessage());
    await recordSyncSuccess(admin, ownerId, "cron", result);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = describeGithubError(error) || messageOf(error);
    try {
      await recordSyncError(admin, ownerId, "cron", message);
    } catch {
      // Ignora falha ao registrar o log.
    }
    return jsonError(message, 502);
  }
}
