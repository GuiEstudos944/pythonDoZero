"use client";

import { useState } from "react";
import {
  Check,
  ExternalLink,
  Github,
  Lightbulb,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useProjects, useProjectTasks } from "@/components/providers/data-hooks";
import { PROJECT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Project, ProjectStatus } from "@/types";

const STATUS_VARIANT: Record<ProjectStatus, "secondary" | "warning" | "success"> = {
  idea: "secondary",
  in_progress: "warning",
  done: "success",
};

interface ProjectCardProps {
  project: Project;
  onEdit: (project: Project) => void;
}

/** Cartao de um projeto com checklist de tarefas e aprendizados. */
export function ProjectCard({ project, onEdit }: ProjectCardProps) {
  const { items: projectTasks, add, update, remove } = useProjectTasks();
  const { remove: removeProject } = useProjects();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const tasks = projectTasks
    .filter((task) => task.project_id === project.id)
    .sort((a, b) => a.position - b.position);

  const done = tasks.filter((task) => task.done).length;
  const percent = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;

  const addTask = async () => {
    const title = draft.trim();
    if (!title) return;
    await add({
      project_id: project.id,
      title,
      done: false,
      position: tasks.length,
    });
    setDraft("");
  };

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <h3 className="truncate text-base font-semibold leading-tight">{project.name}</h3>
            <Badge variant={STATUS_VARIANT[project.status]}>
              {PROJECT_STATUS_LABELS[project.status]}
            </Badge>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Ações do projeto ${project.name}`}>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(project)}>
                <Pencil className="h-4 w-4" /> Editar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-4 w-4" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {project.description ? (
          <p className="text-sm text-muted-foreground">{project.description}</p>
        ) : null}

        {project.stack.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {project.stack.map((item) => (
              <Badge key={item} variant="outline" className="text-[0.7rem]">
                {item}
              </Badge>
            ))}
          </div>
        ) : null}

        {project.github_url || project.deploy_url ? (
          <div className="flex flex-wrap gap-2">
            {project.github_url ? (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <Github className="h-3.5 w-3.5" /> GitHub
              </a>
            ) : null}
            {project.deploy_url ? (
              <a
                href={project.deploy_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Deploy
              </a>
            ) : null}
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pt-0">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Tarefas</span>
            <span className="tabular-nums">
              {done}/{tasks.length}
            </span>
          </div>
          <Progress value={percent} aria-label={`Progresso do projeto ${project.name}`} />
        </div>

        <ul className="space-y-0.5">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-muted/60"
            >
              <Checkbox
                checked={task.done}
                onCheckedChange={(checked) => update(task.id, { done: checked === true })}
                aria-label={`Marcar "${task.title}" como concluída`}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  task.done && "text-muted-foreground line-through",
                )}
              >
                {task.title}
              </span>
              <button
                type="button"
                onClick={() => remove(task.id)}
                aria-label={`Remover tarefa ${task.title}`}
                className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-foreground/10 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void addTask();
              }
            }}
            placeholder="Adicionar tarefa..."
            aria-label="Nova tarefa"
            className="h-9"
          />
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={() => void addTask()}
            aria-label="Adicionar tarefa"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {project.learnings ? (
          <div className="flex items-start gap-2 rounded-lg bg-accent/10 px-3 py-2">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-foreground" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-accent-foreground">Aprendizados</p>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                {project.learnings}
              </p>
            </div>
          </div>
        ) : null}

        {project.status === "done" ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" /> Projeto concluído
          </p>
        ) : null}
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Excluir projeto?"
        description={`"${project.name}" e suas tarefas serão removidos. Esta ação não pode ser desfeita.`}
        onConfirm={() => removeProject(project.id)}
      />
    </Card>
  );
}
