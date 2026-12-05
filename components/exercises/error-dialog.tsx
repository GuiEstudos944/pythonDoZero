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
import type { ErrorLog } from "@/types";

const schema = z.object({
  title: z.string().trim().min(1, "Informe um título."),
  error_message: z.string().trim().min(1, "Cole a mensagem de erro."),
  cause: z.string().optional(),
  solution: z.string().optional(),
});

export type ErrorFormValues = z.infer<typeof schema>;

interface ErrorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  errorLog?: ErrorLog | null;
  onSubmit: (values: ErrorFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar uma entrada do caderno de erros. */
export function ErrorDialog({ open, onOpenChange, errorLog, onSubmit }: ErrorDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ErrorFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", error_message: "", cause: "", solution: "" },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: errorLog?.title ?? "",
        error_message: errorLog?.error_message ?? "",
        cause: errorLog?.cause ?? "",
        solution: errorLog?.solution ?? "",
      });
    }
  }, [open, errorLog, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(errorLog ? "Erro atualizado." : "Erro registrado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{errorLog ? "Editar erro" : "Novo erro"}</DialogTitle>
          <DialogDescription>
            Registre o erro, a causa e como você resolveu — seu caderno de erros.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="error-title">Título</Label>
            <Input
              id="error-title"
              placeholder="Ex.: TypeError: unsupported operand type"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="error-message">Mensagem de erro</Label>
            <Textarea
              id="error-message"
              rows={4}
              spellCheck={false}
              placeholder="Cole a mensagem/stacktrace do erro..."
              className="font-mono text-[0.85rem] leading-relaxed"
              {...register("error_message")}
            />
            {errors.error_message ? (
              <p className="text-xs text-destructive">{errors.error_message.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="error-cause">Causa</Label>
            <Textarea
              id="error-cause"
              rows={3}
              placeholder="Por que esse erro aconteceu?"
              {...register("cause")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="error-solution">Como resolvi</Label>
            <Textarea
              id="error-solution"
              rows={3}
              placeholder="Qual foi a solução ou o aprendizado?"
              {...register("solution")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {errorLog ? "Salvar" : "Registrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
