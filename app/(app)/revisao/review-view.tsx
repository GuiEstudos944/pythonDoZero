"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Layers, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { FlashcardDialog, type FlashcardFormValues } from "@/components/review/flashcard-dialog";
import { ReviewSession } from "@/components/review/review-session";
import { useData } from "@/components/providers/data-provider";
import { REVIEW_INTERVALS } from "@/lib/constants";
import { dueCards, scheduleReview } from "@/lib/stats";
import { formatDateBR } from "@/lib/utils";
import type { Flashcard } from "@/types";

export function ReviewView() {
  const { data, add, update, remove } = useData();
  const flashcards = data?.flashcards ?? [];

  const [dialog, setDialog] = useState<{ open: boolean; card: Flashcard | null }>({
    open: false,
    card: null,
  });
  const [confirmCard, setConfirmCard] = useState<Flashcard | null>(null);

  const due = useMemo(() => dueCards(flashcards), [flashcards]);
  const decks = useMemo(() => {
    const set = new Set<string>();
    flashcards.forEach((card) => card.deck && set.add(card.deck));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [flashcards]);

  const saveCard = async (values: FlashcardFormValues) => {
    const payload = {
      front: values.front.trim(),
      back: values.back.trim(),
      deck: values.deck?.trim() ? values.deck.trim() : null,
    };
    if (dialog.card) {
      await update("flashcards", dialog.card.id, payload);
    } else {
      await add("flashcards", {
        ...payload,
        interval_index: 0,
        next_review_at: new Date().toISOString(),
        last_reviewed_at: null,
      });
    }
  };

  const handleReview = async (card: Flashcard, correct: boolean) => {
    await update("flashcards", card.id, scheduleReview(card, correct));
  };

  const intervalLabel = (card: Flashcard) =>
    `${REVIEW_INTERVALS[Math.min(card.interval_index, REVIEW_INTERVALS.length - 1)]} dias`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Revisão espaçada"
        description="Flashcards com intervalos de 1, 3, 7 e 14 dias para fixar o conteúdo."
      >
        <Button size="sm" onClick={() => setDialog({ open: true, card: null })}>
          <Plus className="h-4 w-4" /> Novo card
        </Button>
      </PageHeader>

      <Tabs defaultValue="today">
        <TabsList>
          <TabsTrigger value="today">
            Revisar hoje {due.length > 0 ? `(${due.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="all">Todos os cards ({flashcards.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="space-y-4">
          {due.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Nada para revisar hoje"
              description="Você está em dia! Volte quando houver cards pendentes ou crie novos cards."
              action={
                <Button onClick={() => setDialog({ open: true, card: null })}>
                  <Plus className="h-4 w-4" /> Novo card
                </Button>
              }
            />
          ) : (
            <ReviewSession cards={due} onReview={handleReview} />
          )}
        </TabsContent>

        <TabsContent value="all" className="space-y-3">
          {flashcards.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="Nenhum flashcard ainda"
              description="Crie cards de pergunta e resposta para começar a revisar."
              action={
                <Button onClick={() => setDialog({ open: true, card: null })}>
                  <Plus className="h-4 w-4" /> Novo card
                </Button>
              }
            />
          ) : (
            flashcards.map((card) => (
              <Card key={card.id}>
                <CardHeader className="gap-2 pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium">{card.front}</p>
                      <p className="line-clamp-2 text-sm text-muted-foreground">{card.back}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Ações do card ${card.front}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setDialog({ open: true, card })}>
                          <Pencil className="h-4 w-4" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setConfirmCard(card)}
                        >
                          <Trash2 className="h-4 w-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap items-center gap-2 pt-0">
                  {card.deck ? <Badge variant="secondary">{card.deck}</Badge> : null}
                  <Badge variant="outline">Intervalo: {intervalLabel(card)}</Badge>
                  <span className="text-xs text-muted-foreground">
                    Próxima revisão: {formatDateBR(card.next_review_at)}
                  </span>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <FlashcardDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog({ open, card: open ? dialog.card : null })}
        flashcard={dialog.card}
        onSubmit={saveCard}
      />
      <ConfirmDialog
        open={confirmCard !== null}
        onOpenChange={(open) => !open && setConfirmCard(null)}
        title="Excluir card?"
        onConfirm={() => confirmCard && remove("flashcards", confirmCard.id)}
      />

      {decks.length > 1 ? (
        <p className="text-center text-xs text-muted-foreground">
          {decks.length} baralhos: {decks.join(", ")}
        </p>
      ) : null}
    </div>
  );
}
