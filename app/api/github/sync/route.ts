import { NextResponse } from "next/server";
import type { DataSnapshot } from "@/types";
import { createServerSupabase, getAuthUser } from "@/lib/server/auth";
import { isGithubConfigured } from "@/lib/server/env";
import { describeGithubError, syncSnapshot } from "@/lib/server/github";
import { jsonError, messageOf } from "@/lib/server/http";
import { recordSyncError, recordSyncSuccess, syncCommitMessage } from "@/lib/server/sync-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const REQUIRED_COLLECTIONS = [
  "phases",
  "topics",
  "notes",
  "snippets",
  "diary",
  "projects",
  "projectTasks",
  "exercises",
  "errors",
  "flashcards",
  "resources",
] as const;

/** Valida (de forma leve) um snapshot vindo do cliente. */
function isSnapshot(value: unknown): value is DataSnapshot {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  const hasCollections = REQUIRED_COLLECTIONS.every((key) => Array.isArray(obj[key]));
  return hasCollections && typeof obj.settings === "object" && obj.settings !== null;
}

/** Sincronizacao manual: faz o commit agora, com o snapshot enviado pelo cliente. */
export async function POST(request: Request) {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  if (!isGithubConfigured()) {
    return jsonError("Integração com o GitHub não configurada no servidor.", 400);
  }

  const body = (await request.json().catch(() => null)) as { snapshot?: unknown } | null;
  if (!body || !isSnapshot(body.snapshot)) {
    return jsonError("Snapshot inválido.");
  }

  try {
    const result = await syncSnapshot(body.snapshot, syncCommitMessage());
    await recordSyncSuccess(supabase, user.id, "manual", result);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = describeGithubError(error) || messageOf(error);
    try {
      await recordSyncError(supabase, user.id, "manual", message);
    } catch {
      // Se o log falhar, ainda devolvemos o erro original.
    }
    return jsonError(message, 502);
  }
}
