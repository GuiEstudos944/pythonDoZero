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
import { SNIPPET_LANGUAGES } from "@/lib/constants";
import type { Snippet } from "@/types";

const schema = z.object({
  title: z.string().trim().min(1, "Informe um título."),
  language: z.string().trim().min(1, "Escolha uma linguagem."),
  description: z.string().max(300, "Máximo de 300 caracteres.").optional(),
  tags: z.array(z.string()),
  code: z.string().trim().min(1, "Cole o código do snippet."),
});

export type SnippetFormValues = z.infer<typeof schema>;

interface SnippetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  snippet?: Snippet | null;
  onSubmit: (values: SnippetFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar um snippet de codigo. */
export function SnippetDialog({ open, onOpenChange, snippet, onSubmit }: SnippetDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SnippetFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", language: "python", description: "", tags: [], code: "" },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: snippet?.title ?? "",
        language: snippet?.language ?? "python",
        description: snippet?.description ?? "",
        tags: snippet?.tags ?? [],
        code: snippet?.code ?? "",
      });
    }
  }, [open, snippet, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(snippet ? "Snippet atualizado." : "Snippet criado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{snippet ? "Editar snippet" : "Novo snippet"}</DialogTitle>
          <DialogDescription>
            Guarde trechos de código reutilizáveis e copie com um clique.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <div className="space-y-1.5">
              <Label htmlFor="snippet-title">Título</Label>
              <Input id="snippet-title" placeholder="Ex.: Ler arquivo JSON" {...register("title")} />
              {errors.title ? (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="snippet-language">Linguagem</Label>
              <Controller
                control={control}
                name="language"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="snippet-language">
                      <SelectValue placeholder="Escolha" />
                    </SelectTrigger>
                    <SelectContent>
                      {SNIPPET_LANGUAGES.map((language) => (
                        <SelectItem key={language} value={language}>
                          {language}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="snippet-description">Descrição (opcional)</Label>
            <Input
              id="snippet-description"
              placeholder="Para que serve este trecho?"
              {...register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="snippet-tags">Tags</Label>
            <Controller
              control={control}
              name="tags"
              render={({ field }) => (
                <TagInput id="snippet-tags" value={field.value} onChange={field.onChange} />
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="snippet-code">Código</Label>
            <Textarea
              id="snippet-code"
              rows={10}
              spellCheck={false}
              placeholder="Cole aqui o seu código..."
              className="font-mono text-[0.85rem] leading-relaxed"
              {...register("code")}
            />
            {errors.code ? (
              <p className="text-xs text-destructive">{errors.code.message}</p>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {snippet ? "Salvar" : "Criar snippet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
