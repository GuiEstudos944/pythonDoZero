import { NextResponse } from "next/server";
import { createServerSupabase, getAuthUser } from "@/lib/server/auth";
import { decryptSecret, encryptSecret, secretHint } from "@/lib/server/crypto";
import { isEncryptionConfigured } from "@/lib/server/env";
import {
  DEFAULT_GEMINI_MODEL,
  describeGeminiError,
  generateText,
} from "@/lib/server/gemini";
import { jsonError, messageOf } from "@/lib/server/http";
import { getUserSettingsRow } from "@/lib/server/user-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Body {
  apiKey?: unknown;
  model?: unknown;
  testOnly?: unknown;
}

/** Testa uma chave do Gemini com uma chamada minima. */
async function testKey(apiKey: string, model: string): Promise<string | null> {
  try {
    await generateText({
      apiKey,
      model,
      contents: [{ role: "user", parts: [{ text: "Responda apenas com a palavra: ok" }] }],
      systemInstruction: "Você responde de forma muito curta.",
    });
    return null;
  } catch (error) {
    return describeGeminiError(error);
  }
}

/**
 * Salva (criptografada) a chave do Gemini e/ou o modelo,
 * ou apenas testa a conexao (testOnly).
 */
export async function POST(request: Request) {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body) return jsonError("Payload inválido.");

  const typedKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  const typedModel = typeof body.model === "string" ? body.model.trim() : "";
  const testOnly = body.testOnly === true;

  try {
    const row = await getUserSettingsRow(supabase, user.id);
    const savedKey =
      row?.gemini_api_key_encrypted && isEncryptionConfigured()
        ? decryptSecret(row.gemini_api_key_encrypted)
        : "";
    const model = typedModel || row?.gemini_model || DEFAULT_GEMINI_MODEL;

    // Teste de conexao (usa a chave digitada ou a salva).
    if (testOnly) {
      const keyToTest = typedKey || savedKey;
      if (!keyToTest) return jsonError("Nenhuma chave cadastrada para testar.");
      const error = await testKey(keyToTest, model);
      if (error) return jsonError(error, 400);
      return NextResponse.json({ ok: true, message: "Conexão com o Gemini OK.", model });
    }

    // Salvar: se veio uma chave nova, testa antes de guardar.
    if (typedKey) {
      if (!isEncryptionConfigured()) {
        return jsonError("ENCRYPTION_KEY não configurada no servidor.", 500);
      }
      const error = await testKey(typedKey, model);
      if (error) return jsonError(error, 400);
    }

    const patch: Record<string, unknown> = {
      user_id: user.id,
      gemini_model: model,
      updated_at: new Date().toISOString(),
    };
    if (typedKey) patch.gemini_api_key_encrypted = encryptSecret(typedKey);

    const { error: upsertError } = await supabase
      .from("user_settings")
      .upsert(patch, { onConflict: "user_id" });
    if (upsertError) return jsonError(upsertError.message, 500);

    return NextResponse.json({
      ok: true,
      hasKey: Boolean(typedKey) || Boolean(row?.gemini_api_key_encrypted),
      keyLast4: typedKey ? secretHint(typedKey) : null,
      model,
    });
  } catch (error) {
    return jsonError(messageOf(error), 500);
  }
}

/** Remove a chave do Gemini (mantem o modelo). */
export async function DELETE() {
  const user = await getAuthUser();
  const supabase = createServerSupabase();
  if (!user || !supabase) return jsonError("Não autenticado.", 401);

  const { error } = await supabase
    .from("user_settings")
    .update({ gemini_api_key_encrypted: null, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (error) return jsonError(error.message, 500);

  return NextResponse.json({ ok: true });
}
