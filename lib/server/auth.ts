import { cookies } from "next/headers";
import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "./env";

/**
 * Cliente Supabase ligado aos cookies da requisicao (lado servidor).
 * Usado para validar a sessao do usuario nas rotas de API.
 */
export function createServerSupabase(): SupabaseClient | null {
  const url = supabaseUrl();
  const anon = supabaseAnonKey();
  if (!url || !anon) return null;

  const cookieStore = cookies();

  return createServerClient(url, anon, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Parameters<SetAllCookies>[0]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Chamado de um contexto somente leitura: ignorado.
        }
      },
    },
  });
}

/**
 * Retorna o usuario autenticado a partir da sessao (cookie), ou null.
 * As rotas de API usam isso para exigir autenticacao.
 */
export async function getAuthUser(): Promise<User | null> {
  const supabase = createServerSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
}
