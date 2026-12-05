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
import { PHASE_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Phase } from "@/types";

const schema = z.object({
  title: z.string().trim().min(1, "Informe um titulo."),
  description: z.string().trim().max(200, "Maximo de 200 caracteres.").optional(),
  color: z.string().optional(),
});

export type PhaseFormValues = z.infer<typeof schema>;

interface PhaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phase?: Phase | null;
  onSubmit: (values: PhaseFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar uma fase do roadmap. */
export function PhaseDialog({ open, onOpenChange, phase, onSubmit }: PhaseDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PhaseFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", description: "", color: PHASE_COLORS[0] },
  });

  const color = watch("color");

  useEffect(() => {
    if (open) {
      reset({
        title: phase?.title ?? "",
        description: phase?.description ?? "",
        color: phase?.color ?? PHASE_COLORS[0],
      });
    }
  }, [open, phase, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(phase ? "Fase atualizada." : "Fase criada.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{phase ? "Editar fase" : "Nova fase"}</DialogTitle>
          <DialogDescription>
            Organize seus estudos em etapas. Ex.: Preparacao, Fundamentos, Intermediario.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="phase-title">Titulo</Label>
            <Input id="phase-title" placeholder="Ex.: Fundamentos" {...register("title")} />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phase-description">Descricao (opcional)</Label>
            <Textarea
              id="phase-description"
              rows={2}
              placeholder="O que voce quer dominar nesta fase?"
              {...register("description")}
            />
          </div>

          <div className="space-y-2">
            <Label>Cor</Label>
            <div className="flex flex-wrap gap-2">
              {PHASE_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setValue("color", option)}
                  aria-label={`Cor ${option}`}
                  aria-pressed={color === option}
                  className={cn(
                    "h-7 w-7 rounded-full ring-2 ring-offset-2 ring-offset-background transition-transform",
                    color === option ? "ring-foreground scale-110" : "ring-transparent",
                  )}
                  style={{ backgroundColor: option }}
                />
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {phase ? "Salvar" : "Criar fase"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
