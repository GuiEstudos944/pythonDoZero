import type { SupabaseClient } from "@supabase/supabase-js";
import type { SyncTrigger } from "@/types";
import type { SyncResult } from "./github";

/**
 * Registra o resultado de uma sincronizacao:
 *  - insere uma linha em sync_logs;
 *  - atualiza os campos de "ultimo sync" em user_settings.
 */

export async function recordSyncSuccess(
  client: SupabaseClient,
  userId: string,
  trigger: SyncTrigger,
  result: SyncResult,
): Promise<void> {
  const status = result.changed ? "success" : "no_changes";
  const now = new Date().toISOString();

  const { error: logError } = await client.from("sync_logs").insert({
    user_id: userId,
    status,
    trigger,
    files: result.files,
    message: result.message,
  });
  if (logError) throw new Error(`sync_logs: ${logError.message}`);

  const { error } = await client.from("user_settings").upsert(
    {
      user_id: userId,
      github_last_sync_at: now,
      github_last_sync_status: status,
      github_last_sync_files: result.files,
      updated_at: now,
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(`user_settings: ${error.message}`);
}

export async function recordSyncError(
  client: SupabaseClient,
  userId: string,
  trigger: SyncTrigger,
  message: string,
): Promise<void> {
  const now = new Date().toISOString();

  const { error: logError } = await client.from("sync_logs").insert({
    user_id: userId,
    status: "error",
    trigger,
    files: 0,
    error: message,
  });
  if (logError) throw new Error(`sync_logs: ${logError.message}`);

  const { error } = await client.from("user_settings").upsert(
    {
      user_id: userId,
      github_last_sync_at: now,
      github_last_sync_status: "error",
      github_last_sync_files: 0,
      updated_at: now,
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(`user_settings: ${error.message}`);
}

/** Mensagem padrao do commit: "sync: AAAA-MM-DD HH:mm". */
export function syncCommitMessage(date: Date = new Date()): string {
  const iso = date.toISOString();
  return `sync: ${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
}
