/**
 * Leitura centralizada das variaveis de ambiente de SERVIDOR.
 * Nenhuma delas usa o prefixo NEXT_PUBLIC_ (segredos nunca vao ao navegador).
 */

function read(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export const serverEnv = {
  githubToken: read("GITHUB_TOKEN"),
  githubOwner: read("GITHUB_OWNER"),
  githubRepo: read("GITHUB_REPO"),
  cronSecret: read("CRON_SECRET"),
  serviceRoleKey: read("SUPABASE_SERVICE_ROLE_KEY"),
  ownerUserId: read("OWNER_USER_ID"),
  encryptionKey: read("ENCRYPTION_KEY"),
};

/** URL publica do Supabase (pode ser usada no servidor). */
export function supabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
}

export function supabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
}

/** Todas as variaveis do GitHub preenchidas. */
export function isGithubConfigured(): boolean {
  return Boolean(serverEnv.githubToken && serverEnv.githubOwner && serverEnv.githubRepo);
}

/** Chave de criptografia do assistente de IA configurada. */
export function isEncryptionConfigured(): boolean {
  return Boolean(serverEnv.encryptionKey);
}

/** Caminho do repositorio de conteudo ("owner/repo") ou null. */
export function repoFullName(): string | null {
  if (!isGithubConfigured()) return null;
  return `${serverEnv.githubOwner}/${serverEnv.githubRepo}`;
}

/** URL publica do repositorio no GitHub. */
export function repoHtmlUrl(): string | null {
  if (!isGithubConfigured()) return null;
  return `https://github.com/${serverEnv.githubOwner}/${serverEnv.githubRepo}`;
}
