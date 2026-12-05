import type { SupabaseClient } from "@supabase/supabase-js";
import type { CollectionKey, DataSnapshot } from "@/types";
import { DEFAULT_SETTINGS, TABLES, emptyCollections } from "@/lib/data/adapter";

/** Linha de user_settings (inclui colunas das integracoes). */
export interface UserSettingsRow {
  weekly_goal_hours: number | null;
  display_name: string | null;
  github_auto_sync: boolean | null;
  github_last_sync_at: string | null;
  github_last_sync_status: string | null;
  github_last_sync_files: number | null;
  gemini_api_key_encrypted: string | null;
  gemini_model: string | null;
}

/** Le a linha de configuracoes do usuario (ou null). */
export async function getUserSettingsRow(
  client: SupabaseClient,
  userId: string,
): Promise<UserSettingsRow | null> {
  const { data, error } = await client
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`user_settings: ${error.message}`);
  return (data as UserSettingsRow) ?? null;
}

/**
 * Monta um DataSnapshot completo a partir do banco, filtrando por user_id.
 * Usado pelo cron (service role) para reconstruir os dados do dono.
 */
export async function loadUserSnapshot(
  client: SupabaseClient,
  userId: string,
): Promise<DataSnapshot> {
  const snapshot: DataSnapshot = {
    ...emptyCollections(),
    settings: { ...DEFAULT_SETTINGS },
  };

  await Promise.all(
    (Object.keys(TABLES) as CollectionKey[]).map(async (key) => {
      const { data, error } = await client
        .from(TABLES[key])
        .select("*")
        .eq("user_id", userId);
      if (error) throw new Error(`${TABLES[key]}: ${error.message}`);
      (snapshot[key] as unknown) = data ?? [];
    }),
  );

  const settings = await getUserSettingsRow(client, userId);
  if (settings) {
    snapshot.settings = {
      weekly_goal_hours: settings.weekly_goal_hours ?? DEFAULT_SETTINGS.weekly_goal_hours,
      display_name: settings.display_name ?? null,
    };
  }

  return snapshot;
}
