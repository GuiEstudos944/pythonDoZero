import type { DataSnapshot } from "@/types";
import { roadmapToMarkdown } from "@/lib/export";

/**
 * Converte o snapshot do usuario em arquivos Markdown com frontmatter YAML.
 * Usado tanto pelo commit manual quanto pelo cron.
 * Nao depende de segredos: e uma funcao pura.
 */

export interface ContentFile {
  path: string;
  content: string;
}

/** Transforma um titulo em slug (sem acentos, minusculo, com hifens). */
function slugify(input: string): string {
  const slug = input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "sem-titulo";
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

/** Monta um bloco de frontmatter YAML. */
function frontmatter(fields: Record<string, string | string[] | null | undefined>): string {
  const lines = ["---"];
  for (const [key, value] of Object.entries(fields)) {
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) {
      lines.push(`${key}: [${value.map((item) => yamlString(item)).join(", ")}]`);
    } else {
      lines.push(`${key}: ${yamlString(value)}`);
    }
  }
  lines.push("---");
  return lines.join("\n");
}

function uniquePath(base: string, used: Set<string>): string {
  let path = `${base}.md`;
  let counter = 2;
  while (used.has(path)) {
    path = `${base}-${counter}.md`;
    counter += 1;
  }
  used.add(path);
  return path;
}

/** Converte o snapshot inteiro em uma lista de arquivos (path -> conteudo). */
export function buildContentFiles(snapshot: DataSnapshot): ContentFile[] {
  const files: ContentFile[] = [];
  const used = new Set<string>();

  for (const note of snapshot.notes) {
    const path = uniquePath(`notas/${slugify(note.title)}`, used);
    const fm = frontmatter({
      id: note.id,
      title: note.title,
      tags: note.tags,
      date: note.updated_at,
      category: note.category,
    });
    files.push({
      path,
      content: `${fm}\n\n# ${note.title}\n\n${note.content || "_Sem conteudo._"}\n`,
    });
  }

  for (const snippet of snapshot.snippets) {
    const path = uniquePath(`snippets/${slugify(snippet.title)}`, used);
    const fm = frontmatter({
      id: snippet.id,
      title: snippet.title,
      tags: snippet.tags,
      date: snippet.created_at,
      language: snippet.language,
    });
    const description = snippet.description ? `${snippet.description}\n\n` : "";
    files.push({
      path,
      content: `${fm}\n\n# ${snippet.title}\n\n${description}\`\`\`${snippet.language}\n${snippet.code}\n\`\`\`\n`,
    });
  }

  for (const project of snapshot.projects) {
    const path = uniquePath(`projetos/${slugify(project.name)}`, used);
    const fm = frontmatter({
      id: project.id,
      title: project.name,
      tags: project.stack,
      date: project.created_at,
      status: project.status,
      github: project.github_url,
      deploy: project.deploy_url,
    });
    const parts = [`# ${project.name}`, ""];
    if (project.description) parts.push(project.description, "");
    if (project.learnings) parts.push("## Aprendizados", "", project.learnings, "");
    files.push({ path, content: `${fm}\n\n${parts.join("\n")}` });
  }

  for (const exercise of snapshot.exercises) {
    const path = uniquePath(`exercicios/${slugify(exercise.title)}`, used);
    const fm = frontmatter({
      id: exercise.id,
      title: exercise.title,
      tags: [exercise.difficulty, exercise.status],
      date: exercise.created_at,
    });
    const solution = exercise.solution
      ? `\n## Solucao\n\n\`\`\`python\n${exercise.solution}\n\`\`\`\n`
      : "";
    files.push({
      path,
      content: `${fm}\n\n# ${exercise.title}\n\n${exercise.statement}\n${solution}`,
    });
  }

  for (const entry of snapshot.diary) {
    const path = uniquePath(`diario/${entry.entry_date}`, used);
    const fm = frontmatter({
      id: entry.id,
      title: entry.entry_date,
      tags: [],
      date: entry.entry_date,
    });
    const lines = [`# ${entry.entry_date}`, "", `- Tempo estudado: ${entry.minutes} min`, `- Humor: ${entry.mood}/5`, ""];
    if (entry.studied) lines.push("## O que estudei", "", entry.studied, "");
    if (entry.difficulties) lines.push("## Dificuldades", "", entry.difficulties, "");
    files.push({ path, content: `${fm}\n\n${lines.join("\n")}` });
  }

  // Roadmap na raiz, refletindo o estado atual (checkboxes marcados).
  files.push({
    path: "roadmap.md",
    content: `${roadmapToMarkdown(snapshot.phases, snapshot.topics)}\n`,
  });

  return files;
}
