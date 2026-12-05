"use client";

import { useState } from "react";
import { Check, Eye, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Flashcard } from "@/types";

interface ReviewSessionProps {
  cards: Flashcard[];
  onReview: (card: Flashcard, correct: boolean) => Promise<void> | void;
}

/** Sessao de revisao: mostra o card, revela a resposta e agenda o proximo intervalo. */
export function ReviewSession({ cards, onReview }: ReviewSessionProps) {
  const [queue, setQueue] = useState<Flashcard[]>(() => cards);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const total = queue.length;
  const current = queue[index];
  const finished = index >= total;
  const percent = total === 0 ? 0 : Math.round((index / total) * 100);

  const answer = async (correct: boolean) => {
    if (!current || busy) return;
    setBusy(true);
    try {
      await onReview(current, correct);
      if (correct) setCorrectCount((value) => value + 1);
      setRevealed(false);
      setIndex((value) => value + 1);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setQueue(cards);
    setIndex(0);
    setRevealed(false);
    setCorrectCount(0);
  };

  if (finished) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Sparkles className="h-7 w-7" />
          </span>
          <p className="text-lg font-semibold">Revisão concluída!</p>
          <p className="text-sm text-muted-foreground">
            Você revisou {total} {total === 1 ? "card" : "cards"} e acertou {correctCount}.
          </p>
          <Button variant="outline" onClick={restart} className="mt-1">
            <RotateCcw className="h-4 w-4" /> Reiniciar sessão
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Card {index + 1} de {total}
          </span>
          <span>{percent}%</span>
        </div>
        <Progress value={percent} aria-label={`Progresso da revisão: ${percent}%`} />
      </div>

      <Card>
        <CardContent className="space-y-4 p-6">
          {current.deck ? (
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {current.deck}
            </span>
          ) : null}
          <p className="min-h-[80px] text-lg font-medium">{current.front}</p>

          {revealed ? (
            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <p className="whitespace-pre-wrap">{current.back}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card/40 p-4 text-sm italic text-muted-foreground">
              Resposta oculta. Revele quando estiver pronto.
            </div>
          )}

          {revealed ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="flex-1 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => void answer(false)}
                disabled={busy}
              >
                <X className="h-4 w-4" /> Errei — revisar em 1 dia
              </Button>
              <Button
                variant="accent"
                className="flex-1"
                onClick={() => void answer(true)}
                disabled={busy}
              >
                <Check className="h-4 w-4" /> Acertei — avançar intervalo
              </Button>
            </div>
          ) : (
            <Button className="w-full" onClick={() => setRevealed(true)}>
              <Eye className="h-4 w-4" /> Mostrar resposta
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
