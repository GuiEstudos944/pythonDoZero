import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/server/auth";
import { isGithubConfigured } from "@/lib/server/env";
import { checkConnection } from "@/lib/server/github";
import { jsonError } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Testa o token e o repositorio configurados no servidor. */
export async function GET() {
  const user = await getAuthUser();
  if (!user) return jsonError("Não autenticado.", 401);

  if (!isGithubConfigured()) {
    return NextResponse.json({
      configured: false,
      connected: false,
      login: null,
      repo: null,
      repoUrl: null,
      defaultBranch: null,
      isPrivate: null,
      error: "Variáveis GITHUB_TOKEN, GITHUB_OWNER e GITHUB_REPO não configuradas.",
    });
  }

  const connection = await checkConnection();
  return NextResponse.json({ configured: true, ...connection });
}
