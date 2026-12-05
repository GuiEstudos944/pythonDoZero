"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TagInput } from "@/components/shared/tag-input";
import { PROJECT_STATUS_LABELS } from "@/lib/constants";
import type { Project, ProjectStatus } from "@/types";

const optionalUrl = z
  .string()
  .trim()
  .refine((value) => !value || /^https?:\/\/.+/i.test(value), "Informe uma URL válida (http...).");

const schema = z.object({
  name: z.string().trim().min(1, "Informe o nome do projeto."),
  status: z.enum(["idea", "in_progress", "done"]),
  description: z.string().optional(),
  stack: z.array(z.string()),
  github_url: optionalUrl,
  deploy_url: optionalUrl,
  learnings: z.string().optional(),
});

export type ProjectFormValues = z.infer<typeof schema>;

interface ProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project | null;
  onSubmit: (values: ProjectFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar um projeto. */
export function ProjectDialog({ open, onOpenChange, project, onSubmit }: ProjectDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      status: "idea",
      description: "",
      stack: [],
      github_url: "",
      deploy_url: "",
      learnings: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: project?.name ?? "",
        status: project?.status ?? "idea",
        description: project?.description ?? "",
        stack: project?.stack ?? [],
        github_url: project?.github_url ?? "",
        deploy_url: project?.deploy_url ?? "",
        learnings: project?.learnings ?? "",
      });
    }
  }, [open, project, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(project ? "Projeto atualizado." : "Projeto criado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project ? "Editar projeto" : "Novo projeto"}</DialogTitle>
          <DialogDescription>
            Registre seus projetos e acompanhe as tarefas de cada um.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <div className="space-y-1.5">
              <Label htmlFor="project-name">Nome</Label>
              <Input id="project-name" placeholder="Ex.: API de tarefas" {...register("name")} />
              {errors.name ? (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-status">Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="project-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[]).map((status) => (
                        <SelectItem key={status} value={status}>
                          {PROJECT_STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-description">Descrição</Label>
            <Textarea
              id="project-description"
              rows={3}
              placeholder="O que este projeto faz? Qual o objetivo?"
              {...register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-stack">Stack</Label>
            <Controller
              control={control}
              name="stack"
              render={({ field }) => (
                <TagInput
                  id="project-stack"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Ex.: FastAPI, Postgres, Docker (Enter para adicionar)"
                />
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="project-github">GitHub (URL)</Label>
              <Input
                id="project-github"
                placeholder="https://github.com/..."
                {...register("github_url")}
              />
              {errors.github_url ? (
                <p className="text-xs text-destructive">{errors.github_url.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-deploy">Deploy (URL)</Label>
              <Input
                id="project-deploy"
                placeholder="https://..."
                {...register("deploy_url")}
              />
              {errors.deploy_url ? (
                <p className="text-xs text-destructive">{errors.deploy_url.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-learnings">Aprendizados do projeto</Label>
            <Textarea
              id="project-learnings"
              rows={3}
              placeholder="O que você aprendeu ao construir este projeto?"
              {...register("learnings")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {project ? "Salvar" : "Criar projeto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
