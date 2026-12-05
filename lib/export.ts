import type { DataSnapshot, Note, Phase, Topic } from "@/types";
import { groupTopicsByPhase, sortPhases } from "./stats";
import { formatDateBR } from "./utils";

/** Dispara o download de um arquivo de texto no navegador. */
export function downloadFile(filename: string, content: string, mime = "text/plain"): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function slugDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Gera um Markdown com o roadmap completo (fases e topicos). */
export function roadmapToMarkdown(phases: Phase[], topics: Topic[]): string {
  const byPhase = groupTopicsByPhase(topics);
  const lines: string[] = ["# Roadmap PyJourney", ""];

  for (const phase of sortPhases(phases)) {
    lines.push(`## ${phase.title}`);
    if (phase.description) lines.push("", phase.description);
    lines.push("");
    const phaseTopics = byPhase.get(phase.id) ?? [];
    if (phaseTopics.length === 0) {
      lines.push("_Nenhum topico._", "");
      continue;
    }
    for (const topic of phaseTopics) {
      const mark = topic.completed ? "x" : " ";
      const date = topic.completed_at ? ` _(concluido em ${formatDateBR(topic.completed_at)})_` : "";
      lines.push(`- [${mark}] ${topic.title}${date}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

/** Gera um Markdown com as anotacoes (e metadados). */
export function notesToMarkdown(notes: Note[]): string {
  const lines: string[] = ["# Anotacoes PyJourney", ""];
  const ordered = [...notes].sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  for (const note of ordered) {
    lines.push(`## ${note.title}`);
    const meta: string[] = [];
    if (note.category) meta.push(`Categoria: ${note.category}`);
    if (note.tags.length > 0) meta.push(`Tags: ${note.tags.join(", ")}`);
    meta.push(`Atualizada em: ${formatDateBR(note.updated_at)}`);
    lines.push("", `_${meta.join(" · ")}_`, "", note.content || "_Sem conteudo._", "");
  }

  return lines.join("\n");
}

export function exportRoadmapFile(phases: Phase[], topics: Topic[]): void {
  downloadFile(`pyjourney-roadmap-${slugDate()}.md`, roadmapToMarkdown(phases, topics), "text/markdown");
}

export function exportNotesFile(notes: Note[]): void {
  downloadFile(`pyjourney-anotacoes-${slugDate()}.md`, notesToMarkdown(notes), "text/markdown");
}

export function exportBackupFile(snapshot: DataSnapshot): void {
  downloadFile(
    `pyjourney-backup-${slugDate()}.json`,
    JSON.stringify(snapshot, null, 2),
    "application/json",
  );
}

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

/** Faz o parse e a validacao basica de um backup JSON. */
export function parseBackup(text: string): DataSnapshot {
  const parsed = JSON.parse(text) as Partial<DataSnapshot>;
  for (const key of REQUIRED_COLLECTIONS) {
    if (!Array.isArray(parsed[key])) {
      throw new Error(`Backup invalido: colecao "${key}" ausente ou malformada.`);
    }
  }
  if (!parsed.settings || typeof parsed.settings.weekly_goal_hours !== "number") {
    throw new Error("Backup invalido: configuracoes ausentes.");
  }
  return parsed as DataSnapshot;
}
