"use client";

import { useMemo, useState } from "react";
import { FolderKanban, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectDialog, type ProjectFormValues } from "@/components/projects/project-dialog";
import { useData } from "@/components/providers/data-provider";
import { PROJECT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Project, ProjectStatus } from "@/types";

type Filter = "all" | ProjectStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "idea", label: PROJECT_STATUS_LABELS.idea },
  { value: "in_progress", label: PROJECT_STATUS_LABELS.in_progress },
  { value: "done", label: PROJECT_STATUS_LABELS.done },
];

export function ProjectsView() {
  const { data, add, update } = useData();
  const projects = data?.projects ?? [];

  const [filter, setFilter] = useState<Filter>("all");
  const [dialog, setDialog] = useState<{ open: boolean; project: Project | null }>({
    open: false,
    project: null,
  });

  const filtered = useMemo(
    () => (filter === "all" ? projects : projects.filter((project) => project.status === filter)),
    [projects, filter],
  );

  const handleSubmit = async (values: ProjectFormValues) => {
    const payload = {
      name: values.name.trim(),
      status: values.status,
      description: values.description?.trim() ? values.description.trim() : null,
      stack: values.stack,
      github_url: values.github_url?.trim() ? values.github_url.trim() : null,
      deploy_url: values.deploy_url?.trim() ? values.deploy_url.trim() : null,
      learnings: values.learnings?.trim() ? values.learnings.trim() : null,
    };
    if (dialog.project) {
      await update("projects", dialog.project.id, payload);
    } else {
      await add("projects", payload);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projetos"
        description="Do primeiro script ao sistema completo. Acompanhe o status e as tarefas de cada projeto."
      >
        <Button size="sm" onClick={() => setDialog({ open: true, project: null })}>
          <Plus className="h-4 w-4" /> Novo projeto
        </Button>
      </PageHeader>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Nenhum projeto ainda"
          description="Cadastre seus projetos para acompanhar o progresso e registrar aprendizados."
          action={
            <Button onClick={() => setDialog({ open: true, project: null })}>
              <Plus className="h-4 w-4" /> Novo projeto
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                  filter === item.value
                    ? "border-primary bg-primary/12 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
              Nenhum projeto com este status.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onEdit={(item) => setDialog({ open: true, project: item })}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ProjectDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog({ open, project: open ? dialog.project : null })}
        project={dialog.project}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
