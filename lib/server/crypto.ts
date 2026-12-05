import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { serverEnv } from "./env";

/**
 * Criptografia simetrica (AES-256-GCM) usada para guardar a chave do
 * Gemini no banco. A chave de 32 bytes e derivada de ENCRYPTION_KEY.
 */

const ALGORITHM = "aes-256-gcm";

function derivedKey(): Buffer {
  if (!serverEnv.encryptionKey) {
    throw new Error("ENCRYPTION_KEY nao configurada no servidor.");
  }
  return createHash("sha256").update(serverEnv.encryptionKey).digest();
}

/** Criptografa um texto. Formato: iv.tag.ciphertext (base64). */
export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, derivedKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

/** Descriptografa um texto gerado por encryptSecret. */
export function decryptSecret(payload: string): string {
  const [ivB64, tagB64, dataB64] = payload.split(".");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Valor criptografado invalido.");
  }
  const decipher = createDecipheriv(ALGORITHM, derivedKey(), Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/** Ultimos N caracteres de um segredo (para exibir um "hint" sem revela-lo). */
export function secretHint(secret: string, size = 4): string {
  return secret.slice(-size);
}
