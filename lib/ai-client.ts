import type { AiActionId, AiActionResult, AiContext } from "./ai";

/**
 * Chama a rota de acao rapida do assistente.
 * O segredo (chave do Gemini) fica apenas no servidor.
 */
export async function runAiAction(input: {
  action: AiActionId;
  kind: AiContext["kind"];
  label?: string;
  content?: string;
}): Promise<AiActionResult> {
  const response = await fetch("/api/ai/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: input.action,
      context: {
        kind: input.kind,
        label: input.label ?? "",
        content: input.content ?? "",
      },
    }),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "Falha ao falar com o assistente.");
  }

  return (await response.json()) as AiActionResult;
}
