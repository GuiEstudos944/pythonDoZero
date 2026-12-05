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
import { DIFFICULTY_LABELS, EXERCISE_STATUS_LABELS } from "@/lib/constants";
import type { Difficulty, Exercise, ExerciseStatus } from "@/types";

const schema = z.object({
  title: z.string().trim().min(1, "Informe um título."),
  statement: z.string().trim().min(1, "Descreva o enunciado."),
  solution: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  status: z.enum(["todo", "doing", "done"]),
});

export type ExerciseFormValues = z.infer<typeof schema>;

interface ExerciseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercise?: Exercise | null;
  onSubmit: (values: ExerciseFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar um exercicio resolvido. */
export function ExerciseDialog({ open, onOpenChange, exercise, onSubmit }: ExerciseDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExerciseFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", statement: "", solution: "", difficulty: "easy", status: "todo" },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: exercise?.title ?? "",
        statement: exercise?.statement ?? "",
        solution: exercise?.solution ?? "",
        difficulty: exercise?.difficulty ?? "easy",
        status: exercise?.status ?? "todo",
      });
    }
  }, [open, exercise, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(exercise ? "Exercício atualizado." : "Exercício adicionado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{exercise ? "Editar exercício" : "Novo exercício"}</DialogTitle>
          <DialogDescription>
            Guarde os exercícios que você resolveu e a sua solução.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="exercise-title">Título</Label>
            <Input
              id="exercise-title"
              placeholder="Ex.: Inverter uma string"
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="exercise-difficulty">Dificuldade</Label>
              <Controller
                control={control}
                name="difficulty"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="exercise-difficulty">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((difficulty) => (
                        <SelectItem key={difficulty} value={difficulty}>
                          {DIFFICULTY_LABELS[difficulty]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exercise-status">Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="exercise-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(EXERCISE_STATUS_LABELS) as ExerciseStatus[]).map((status) => (
                        <SelectItem key={status} value={status}>
                          {EXERCISE_STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exercise-statement">Enunciado</Label>
            <Textarea
              id="exercise-statement"
              rows={4}
              placeholder="Qual era o problema?"
              {...register("statement")}
            />
            {errors.statement ? (
              <p className="text-xs text-destructive">{errors.statement.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exercise-solution">Minha solução</Label>
            <Textarea
              id="exercise-solution"
              rows={8}
              spellCheck={false}
              placeholder="Cole o código da sua solução..."
              className="font-mono text-[0.85rem] leading-relaxed"
              {...register("solution")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {exercise ? "Salvar" : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
