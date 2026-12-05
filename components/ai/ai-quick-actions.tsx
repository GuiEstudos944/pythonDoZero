"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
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
import { MarkdownView } from "@/components/shared/markdown-view";
import { runAiAction } from "@/lib/ai-client";
import {
  AI_ACTION_LABELS,
  type AiActionId,
  type AiContext,
  type AiFlashcard,
} from "@/lib/ai";
import { cn } from "@/lib/utils";

interface AiQuickActionsProps {
  /** Acoes exibidas como botoes. */
  actions: AiActionId[];
  kind: AiContext["kind"];
  label?: string;
  content: string;
  /** Quando informado, permite salvar os flashcards gerados (ex.: revisao espacada). */
  onSaveFlashcards?: (cards: AiFlashcard[]) => Promise<void>;
  className?: string;
}

/**
 * Botoes de acao rapida do assistente.
 * Abre um dialogo com o resultado (markdown ou flashcards) e trata erros.
 */
export function AiQuickActions({
  actions,
  kind,
  label,
  content,
  onSaveFlashcards,
  className,
}: AiQuickActionsProps) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<AiActionId | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [cards, setCards] = useState<AiFlashcard[] | null>(null);
  const [saving, setSaving] = useState(false);

  const run = async (next: AiActionId) => {
    setOpen(true);
    setAction(next);
    setLoading(true);
    setError(null);
    setText(null);
    setCards(null);
    try {
      const result = await runAiAction({ action: next, kind, label, content });
      if (result.type === "flashcards") {
        setCards(result.cards);
        if (result.cards.length === 0) {
          setError("Não foi possível gerar flashcards. Tente novamente.");
        }
      } else {
        setText(result.text);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao falar com o assistente.");
    } finally {
      setLoading(false);
    }
  };

  const saveCards = async () => {
    if (!cards || !onSaveFlashcards) return;
    setSaving(true);
    try {
      await onSaveFlashcards(cards);
      toast.success(
        cards.length === 1
          ? "Flashcard salvo na revisão."
          : `${cards.length} flashcards salvos na revisão.`,
      );
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar os flashcards.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={cn("flex flex-wrap gap-2", className)}>
        {actions.map((item) => (
          <Button
            key={item}
            type="button"
            variant="outline"
            size="sm"
            disabled={!content.trim() && item !== "study_today"}
            onClick={() => void run(item)}
          >
            <Sparkles className="h-4 w-4" /> {AI_ACTION_LABELS[item]}
          </Button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              {action ? AI_ACTION_LABELS[action] : "Assistente"}
            </DialogTitle>
            {label ? (
              <DialogDescription className="line-clamp-1">{label}</DialogDescription>
            ) : null}
          </DialogHeader>

          <div className="max-h-[60vh] overflow-y-auto pr-1">
            {loading ? (
              <p className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Pensando...
              </p>
            ) : error ? (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : cards ? (
              <div className="space-y-2">
                {cards.map((card, index) => (
                  <div key={index} className="rounded-lg border border-border bg-card p-3">
                    <p className="text-sm font-medium">{card.front}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{card.back}</p>
                  </div>
                ))}
              </div>
            ) : (
              <MarkdownView content={text ?? ""} />
            )}
          </div>

          <DialogFooter>
            {cards && onSaveFlashcards ? (
              <Button onClick={saveCards} disabled={saving || loading}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Salvar na revisão
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setOpen(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
