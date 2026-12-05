"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Clock, Flame, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { PageHeader } from "@/components/shell/page-header";
import { DiaryDialog, type DiaryFormValues } from "@/components/diary/diary-dialog";
import { PomodoroTimer } from "@/components/diary/pomodoro-timer";
import { useData } from "@/components/providers/data-provider";
import { MOOD_LABELS } from "@/lib/constants";
import { computeStreak, todayKey } from "@/lib/date";
import { totalMinutes, weekMinutes } from "@/lib/stats";
import { formatDateBR, formatMinutes } from "@/lib/utils";
import type { DiaryEntry } from "@/types";

export function DiaryView() {
  const { data, add, update, remove } = useData();
  const diary = data?.diary ?? [];

  const [dialog, setDialog] = useState<{ open: boolean; entry: DiaryEntry | null }>({
    open: false,
    entry: null,
  });
  const [confirmEntry, setConfirmEntry] = useState<DiaryEntry | null>(null);

  const sorted = useMemo(
    () => [...diary].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at)),
    [diary],
  );

  const streak = computeStreak(diary.map((entry) => entry.entry_date));
  const week = weekMinutes(diary);
  const total = totalMinutes(diary);

  const handleSubmit = async (values: DiaryFormValues) => {
    const payload = {
      entry_date: values.entry_date,
      minutes: values.minutes,
      studied: values.studied.trim(),
      difficulties: values.difficulties?.trim() ? values.difficulties.trim() : null,
      mood: values.mood,
    };
    if (dialog.entry) {
      await update("diary", dialog.entry.id, payload);
    } else {
      await add("diary", payload);
    }
  };

  const savePomodoroMinutes = async (minutes: number) => {
    const today = todayKey();
    const existing = diary.find((entry) => entry.entry_date === today);
    if (existing) {
      await update("diary", existing.id, { minutes: existing.minutes + minutes });
    } else {
      await add("diary", {
        entry_date: today,
        minutes,
        studied: "Sessão Pomodoro",
        difficulties: null,
        mood: 4,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Diário de estudo"
        description="Registre suas sessões, o humor e as dificuldades do dia."
      >
        <Button size="sm" onClick={() => setDialog({ open: true, entry: null })}>
          <Plus className="h-4 w-4" /> Registrar estudo
        </Button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Nesta semana"
          value={formatMinutes(week)}
          hint="minutos estudados"
          icon={Clock}
          tone="primary"
        />
        <StatCard
          label="Sequência"
          value={`${streak} ${streak === 1 ? "dia" : "dias"}`}
          hint="dias consecutivos"
          icon={Flame}
          tone="accent"
        />
        <StatCard
          label="Total acumulado"
          value={formatMinutes(total)}
          hint={`${diary.length} ${diary.length === 1 ? "registro" : "registros"}`}
          icon={CalendarDays}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          {sorted.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Nenhum registro ainda"
              description="Registre sua primeira sessão de estudo ou use o Pomodoro ao lado para começar."
              action={
                <Button onClick={() => setDialog({ open: true, entry: null })}>
                  <Plus className="h-4 w-4" /> Registrar estudo
                </Button>
              }
            />
          ) : (
            sorted.map((entry) => {
              const mood = MOOD_LABELS[entry.mood];
              return (
                <Card key={entry.id}>
                  <CardContent className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-lg">
                          {mood?.emoji ?? "🙂"}
                        </span>
                        <div>
                          <p className="font-medium">{formatDateBR(entry.entry_date)}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatMinutes(entry.minutes)} · humor: {mood?.label ?? "—"}
                          </p>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Ações do registro de ${formatDateBR(entry.entry_date)}`}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDialog({ open: true, entry })}>
                            <Pencil className="h-4 w-4" /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setConfirmEntry(entry)}
                          >
                            <Trash2 className="h-4 w-4" /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="text-sm">{entry.studied}</p>
                    {entry.difficulties ? (
                      <div className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2">
                        <Badge variant="warning" className="mt-0.5 shrink-0">
                          Dificuldades
                        </Badge>
                        <p className="text-sm text-muted-foreground">{entry.difficulties}</p>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <div className="lg:sticky lg:top-4 lg:self-start">
          <PomodoroTimer onSaveMinutes={savePomodoroMinutes} />
        </div>
      </div>

      <DiaryDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog({ open, entry: open ? dialog.entry : null })}
        entry={dialog.entry}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={confirmEntry !== null}
        onOpenChange={(open) => !open && setConfirmEntry(null)}
        title="Excluir registro?"
        description={
          confirmEntry
            ? `O registro de ${formatDateBR(confirmEntry.entry_date)} será removido.`
            : undefined
        }
        onConfirm={() => confirmEntry && remove("diary", confirmEntry.id)}
      />
    </div>
  );
}
