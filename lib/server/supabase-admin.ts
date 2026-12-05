import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv, supabaseUrl } from "./env";

/**
 * Cliente Supabase com a SERVICE ROLE KEY. IGNORA o RLS.
 * Uso exclusivo no servidor (ex.: cron sem sessao de usuario).
 * Nunca deve ser exposto ao navegador.
 */
let adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  const url = supabaseUrl();
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL nao configurada.");
  if (!serverEnv.serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY nao configurada.");
  }
  if (!adminClient) {
    adminClient = createClient(url, serverEnv.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}
