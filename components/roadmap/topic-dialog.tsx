"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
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
import type { Topic } from "@/types";

const schema = z.object({
  title: z.string().trim().min(1, "Informe um titulo."),
  description: z.string().trim().max(300, "Maximo de 300 caracteres.").optional(),
});

export type TopicFormValues = z.infer<typeof schema>;

interface TopicDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  topic?: Topic | null;
  phaseTitle?: string;
  onSubmit: (values: TopicFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar um topico do roadmap. */
export function TopicDialog({
  open,
  onOpenChange,
  topic,
  phaseTitle,
  onSubmit,
}: TopicDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TopicFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", description: "" },
  });

  useEffect(() => {
    if (open) {
      reset({ title: topic?.title ?? "", description: topic?.description ?? "" });
    }
  }, [open, topic, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(topic ? "Topico atualizado." : "Topico adicionado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{topic ? "Editar topico" : "Novo topico"}</DialogTitle>
          <DialogDescription>
            {phaseTitle ? `Fase: ${phaseTitle}` : "Adicione um assunto para estudar."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="topic-title">Titulo</Label>
            <Input
              id="topic-title"
              placeholder="Ex.: Funcoes e parametros"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="topic-description">Descricao (opcional)</Label>
            <Textarea
              id="topic-description"
              rows={2}
              placeholder="O que estudar ou praticar neste topico?"
              {...register("description")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {topic ? "Salvar" : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
