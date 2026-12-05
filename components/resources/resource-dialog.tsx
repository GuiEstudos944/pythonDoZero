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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RESOURCE_STATUS_LABELS, RESOURCE_TYPE_LABELS } from "@/lib/constants";
import type { Resource, ResourceStatus, ResourceType } from "@/types";

const optionalUrl = z
  .string()
  .trim()
  .refine((value) => !value || /^https?:\/\/.+/i.test(value), "Informe uma URL válida (http...).");

const schema = z.object({
  title: z.string().trim().min(1, "Informe o título do recurso."),
  url: optionalUrl,
  type: z.enum(["course", "video", "article", "book"]),
  category: z.string().optional(),
  status: z.enum(["want", "watching", "done"]),
});

export type ResourceFormValues = z.infer<typeof schema>;

interface ResourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resource?: Resource | null;
  onSubmit: (values: ResourceFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar um recurso de estudo. */
export function ResourceDialog({ open, onOpenChange, resource, onSubmit }: ResourceDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ResourceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", url: "", type: "course", category: "", status: "want" },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: resource?.title ?? "",
        url: resource?.url ?? "",
        type: resource?.type ?? "course",
        category: resource?.category ?? "",
        status: resource?.status ?? "want",
      });
    }
  }, [open, resource, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(resource ? "Recurso atualizado." : "Recurso adicionado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{resource ? "Editar recurso" : "Novo recurso"}</DialogTitle>
          <DialogDescription>
            Salve cursos, vídeos, artigos e livros que você quer acompanhar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="resource-title">Título</Label>
            <Input
              id="resource-title"
              placeholder="Ex.: Curso de Python do Curso em Vídeo"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resource-url">Link (opcional)</Label>
            <Input id="resource-url" placeholder="https://..." {...register("url")} />
            {errors.url ? (
              <p className="text-xs text-destructive">{errors.url.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="resource-type">Tipo</Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="resource-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((type) => (
                        <SelectItem key={type} value={type}>
                          {RESOURCE_TYPE_LABELS[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resource-status">Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="resource-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(RESOURCE_STATUS_LABELS) as ResourceStatus[]).map((status) => (
                        <SelectItem key={status} value={status}>
                          {RESOURCE_STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resource-category">Categoria</Label>
              <Input
                id="resource-category"
                placeholder="Ex.: Backend"
                {...register("category")}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {resource ? "Salvar" : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
