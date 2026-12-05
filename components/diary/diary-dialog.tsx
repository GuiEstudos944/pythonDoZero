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
import { MOOD_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { todayKey } from "@/lib/date";
import type { DiaryEntry } from "@/types";

const schema = z.object({
  entry_date: z.string().trim().min(1, "Informe a data."),
  minutes: z.coerce.number().int("Use minutos inteiros.").min(1, "Informe ao menos 1 minuto.").max(1440, "Máximo de 1440 minutos por dia."),
  studied: z.string().trim().min(1, "Conte o que você estudou."),
  difficulties: z.string().optional(),
  mood: z.coerce.number().int().min(1).max(5),
});

export type DiaryFormValues = z.infer<typeof schema>;

interface DiaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry?: DiaryEntry | null;
  onSubmit: (values: DiaryFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar um registro do diario de estudo. */
export function DiaryDialog({ open, onOpenChange, entry, onSubmit }: DiaryDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DiaryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      entry_date: todayKey(),
      minutes: 60,
      studied: "",
      difficulties: "",
      mood: 3,
    },
  });

  const mood = watch("mood");

  useEffect(() => {
    if (open) {
      reset({
        entry_date: entry?.entry_date ?? todayKey(),
        minutes: entry?.minutes ?? 60,
        studied: entry?.studied ?? "",
        difficulties: entry?.difficulties ?? "",
        mood: entry?.mood ?? 3,
      });
    }
  }, [open, entry, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(entry ? "Registro atualizado." : "Estudo registrado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{entry ? "Editar registro" : "Registrar estudo"}</DialogTitle>
          <DialogDescription>
            Anote o que estudou hoje e como foi a sessão.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="diary-date">Data</Label>
              <Input id="diary-date" type="date" {...register("entry_date")} />
              {errors.entry_date ? (
                <p className="text-xs text-destructive">{errors.entry_date.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="diary-minutes">Tempo estudado (min)</Label>
              <Input id="diary-minutes" type="number" min={1} {...register("minutes")} />
              {errors.minutes ? (
                <p className="text-xs text-destructive">{errors.minutes.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="diary-studied">O que estudei</Label>
            <Textarea
              id="diary-studied"
              rows={3}
              placeholder="Ex.: Funções, parâmetros e retorno. Exercícios de fizzbuzz."
              {...register("studied")}
            />
            {errors.studied ? (
              <p className="text-xs text-destructive">{errors.studied.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="diary-difficulties">Dificuldades (opcional)</Label>
            <Textarea
              id="diary-difficulties"
              rows={2}
              placeholder="O que travou? O que ficou confuso?"
              {...register("difficulties")}
            />
          </div>

          <div className="space-y-2">
            <Label>Como foi o humor?</Label>
            <Controller
              control={control}
              name="mood"
              render={() => (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(MOOD_LABELS).map(([value, item]) => {
                    const numeric = Number(value);
                    const active = mood === numeric;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setValue("mood", numeric)}
                        aria-pressed={active}
                        title={item.label}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-lg border px-3 py-2 text-xs transition-colors",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:bg-muted",
                        )}
                      >
                        <span className="text-lg">{item.emoji}</span>
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {entry ? "Salvar" : "Registrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
