import { NextResponse } from "next/server";

/** Resposta JSON de erro padronizada. */
export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Resposta JSON de sucesso. */
export function jsonOk<T extends Record<string, unknown>>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

/** Extrai uma mensagem legivel de um objeto desconhecido. */
export function messageOf(err: unknown, fallback = "Ocorreu um erro inesperado."): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err) return err;
  return fallback;
}
