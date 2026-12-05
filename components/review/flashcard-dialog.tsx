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
import type { Flashcard } from "@/types";

const schema = z.object({
  front: z.string().trim().min(1, "Informe a frente do card."),
  back: z.string().trim().min(1, "Informe o verso do card."),
  deck: z.string().optional(),
});

export type FlashcardFormValues = z.infer<typeof schema>;

interface FlashcardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flashcard?: Flashcard | null;
  onSubmit: (values: FlashcardFormValues) => Promise<void> | void;
}

/** Dialogo para criar/editar um flashcard. */
export function FlashcardDialog({
  open,
  onOpenChange,
  flashcard,
  onSubmit,
}: FlashcardDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FlashcardFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { front: "", back: "", deck: "" },
  });

  useEffect(() => {
    if (open) {
      reset({
        front: flashcard?.front ?? "",
        back: flashcard?.back ?? "",
        deck: flashcard?.deck ?? "",
      });
    }
  }, [open, flashcard, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    toast.success(flashcard ? "Card atualizado." : "Card criado.");
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{flashcard ? "Editar card" : "Novo card"}</DialogTitle>
          <DialogDescription>
            Use perguntas curtas na frente e a resposta no verso.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="card-front">Frente (pergunta)</Label>
            <Textarea
              id="card-front"
              rows={2}
              placeholder="Ex.: O que é uma list comprehension?"
              {...register("front")}
            />
            {errors.front ? (
              <p className="text-xs text-destructive">{errors.front.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="card-back">Verso (resposta)</Label>
            <Textarea
              id="card-back"
              rows={4}
              placeholder="Ex.: Uma forma concisa de criar listas: [x*2 for x in range(5)]"
              {...register("back")}
            />
            {errors.back ? (
              <p className="text-xs text-destructive">{errors.back.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="card-deck">Baralho (opcional)</Label>
            <Input id="card-deck" placeholder="Ex.: Fundamentos" {...register("deck")} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {flashcard ? "Salvar" : "Criar card"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
