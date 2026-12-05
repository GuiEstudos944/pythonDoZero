import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { DataAdapter } from "./adapter";
import { LocalAdapter } from "./local-adapter";
import { SupabaseAdapter } from "./supabase-adapter";

export { isSupabaseConfigured } from "@/lib/supabase/client";
export * from "./adapter";

/**
 * Cria o adaptador de dados adequado.
 * Supabase quando configurado + usuario logado; caso contrario, localStorage.
 */
export function createAdapter(userId: string | null): DataAdapter {
  if (isSupabaseConfigured && userId) {
    return new SupabaseAdapter(userId);
  }
  return new LocalAdapter();
}
