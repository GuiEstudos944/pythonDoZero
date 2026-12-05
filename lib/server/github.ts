import { createHash } from "node:crypto";
import { Octokit } from "octokit";
import type { DataSnapshot } from "@/types";
import { repoFullName, serverEnv } from "./env";
import { buildContentFiles } from "./snapshot-export";

/* ----------------------------- Tipos ------------------------------ */

export interface GithubConnection {
  connected: boolean;
  login: string | null;
  repo: string | null;
  repoUrl: string | null;
  defaultBranch: string | null;
  isPrivate: boolean | null;
  error: string | null;
}

export interface SyncResult {
  changed: boolean;
  files: number;
  filePaths: string[];
  commitSha: string | null;
  commitUrl: string | null;
  message: string;
}

/* --------------------------- Utilitarios -------------------------- */

function getOctokit(): Octokit {
  return new Octokit({ auth: serverEnv.githubToken, request: { timeout: 20_000 } });
}

function splitRepo(): { owner: string; repo: string } {
  return { owner: serverEnv.githubOwner, repo: serverEnv.githubRepo };
}

/** Calcula o hash de blob do git (sha1 de "blob <len>\0<conteudo>"). */
function gitBlobSha(content: string): string {
  const buffer = Buffer.from(content, "utf8");
  const header = Buffer.from(`blob ${buffer.length}\0`, "utf8");
  return createHash("sha1").update(Buffer.concat([header, buffer])).digest("hex");
}

/** Nova tentativa simples (rede, 5xx, conflito de sha). */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let index = 0; index < attempts; index += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number }).status;
      const retriable = !status || status >= 500 || status === 409 || status === 429;
      if (!retriable || index === attempts - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500 * (index + 1)));
    }
  }
  throw lastError;
}

/** Traduz erros do Octokit em mensagens amigaveis. */
export function describeGithubError(error: unknown): string {
  const status = (error as { status?: number }).status;
  const raw = error instanceof Error ? error.message : String(error);
  if (status === 401) return "Token do GitHub invalido ou expirado.";
  if (status === 403) return "Sem permissao. Verifique se o token tem 'Contents: Read and write'.";
  if (status === 404) return "Repositorio nao encontrado. Confira GITHUB_OWNER e GITHUB_REPO.";
  if (status === 409 || status === 422) return "Conflito ao gravar. Tente novamente em instantes.";
  if (status === 429) return "Limite de requisicoes do GitHub atingido. Tente mais tarde.";
  if (!status) return "Falha de rede ao falar com o GitHub.";
  return `Erro do GitHub: ${raw}`;
}

/* --------------------------- Operacoes ---------------------------- */

/** Testa o token e o acesso ao repositorio configurado. */
export async function checkConnection(): Promise<GithubConnection> {
  const empty: GithubConnection = {
    connected: false,
    login: null,
    repo: null,
    repoUrl: null,
    defaultBranch: null,
    isPrivate: null,
    error: null,
  };

  if (!repoFullName()) {
    return {
      ...empty,
      error: "GITHUB_TOKEN, GITHUB_OWNER e GITHUB_REPO precisam estar configurados no servidor.",
    };
  }

  try {
    const octokit = getOctokit();
    const { owner, repo } = splitRepo();
    const auth = await octokit.rest.users.getAuthenticated();
    const { data } = await octokit.rest.repos.get({ owner, repo });
    return {
      connected: true,
      login: auth.data.login,
      repo: data.full_name,
      repoUrl: data.html_url,
      defaultBranch: data.default_branch,
      isPrivate: data.private,
      error: null,
    };
  } catch (error) {
    return { ...empty, error: describeGithubError(error) };
  }
}

/**
 * Sincroniza o snapshot em um UNICO commit, gravando apenas o que mudou.
 * Usa a API de contents/conteudo para ler o sha existente e a API de Git Data
 * (blob/tree/commit) para montar um commit unico.
 */
export async function syncSnapshot(
  snapshot: DataSnapshot,
  message: string,
): Promise<SyncResult> {
  if (!repoFullName()) {
    throw new Error("Integracao com o GitHub nao configurada no servidor.");
  }

  const octokit = getOctokit();
  const { owner, repo } = splitRepo();
  const files = buildContentFiles(snapshot);

  return withRetry(async () => {
    const { data: repoData } = await octokit.rest.repos.get({ owner, repo });
    const branch = repoData.default_branch;

    const { data: refData } = await octokit.rest.git.getRef({
      owner,
      repo,
      ref: `heads/${branch}`,
    });
    const baseCommitSha = refData.object.sha;

    const { data: baseCommit } = await octokit.rest.git.getCommit({
      owner,
      repo,
      commit_sha: baseCommitSha,
    });
    const baseTreeSha = baseCommit.tree.sha;

    const { data: treeData } = await octokit.rest.git.getTree({
      owner,
      repo,
      tree_sha: baseTreeSha,
      recursive: "1",
    });

    const existing = new Map<string, string>();
    if (!treeData.truncated) {
      for (const node of treeData.tree) {
        if (node.type === "blob" && node.path && node.sha) existing.set(node.path, node.sha);
      }
    } else {
      // Repositorio grande: le o sha de cada arquivo individualmente.
      await Promise.all(
        files.map(async (file) => {
          try {
            const { data } = await octokit.rest.repos.getContent({
              owner,
              repo,
              path: file.path,
              ref: branch,
            });
            if (!Array.isArray(data) && "sha" in data && data.sha) {
              existing.set(file.path, data.sha);
            }
          } catch {
            // Arquivo novo: sera criado.
          }
        }),
      );
    }

    const changed = files.filter((file) => existing.get(file.path) !== gitBlobSha(file.content));

    if (changed.length === 0) {
      return {
        changed: false,
        files: 0,
        filePaths: [],
        commitSha: null,
        commitUrl: null,
        message: "Nenhuma mudanca desde a ultima sincronizacao.",
      };
    }

    const blobs = await Promise.all(
      changed.map(async (file) => {
        const { data } = await octokit.rest.git.createBlob({
          owner,
          repo,
          content: file.content,
          encoding: "utf-8",
        });
        return { path: file.path, mode: "100644" as const, type: "blob" as const, sha: data.sha };
      }),
    );

    const { data: newTree } = await octokit.rest.git.createTree({
      owner,
      repo,
      base_tree: baseTreeSha,
      tree: blobs,
    });

    const { data: commit } = await octokit.rest.git.createCommit({
      owner,
      repo,
      message,
      tree: newTree.sha,
      parents: [baseCommitSha],
    });

    await octokit.rest.git.updateRef({
      owner,
      repo,
      ref: `heads/${branch}`,
      sha: commit.sha,
      force: false,
    });

    return {
      changed: true,
      files: changed.length,
      filePaths: changed.map((file) => file.path),
      commitSha: commit.sha,
      commitUrl: commit.html_url ?? null,
      message,
    };
  });
}
