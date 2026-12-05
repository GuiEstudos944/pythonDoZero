"use client";

import { useState } from "react";
import { Pencil, Target } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDiary, useSettings } from "@/components/providers/data-hooks";
import { weekMinutes } from "@/lib/stats";
import { formatMinutes } from "@/lib/utils";

/** Meta semanal de horas, editavel, com progresso da semana atual. */
export function WeeklyGoalCard() {
  const { settings, updateSettings } = useSettings();
  const { items: diary } = useDiary();
  const goalHours = settings?.weekly_goal_hours ?? 7;
  const studiedMinutes = weekMinutes(diary);
  const goalMinutes = goalHours * 60;
  const percent = goalMinutes > 0 ? Math.min(100, Math.round((studiedMinutes / goalMinutes) * 100)) : 0;

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(String(goalHours));

  const handleSave = async () => {
    const parsed = Number(draft);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 168) {
      toast.error("Informe um valor de horas entre 1 e 168.");
      return;
    }
    await updateSettings({ weekly_goal_hours: Math.round(parsed * 10) / 10 });
    toast.success("Meta semanal atualizada.");
    setOpen(false);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-4 w-4 text-primary" />
            Meta da semana
          </CardTitle>
          <CardDescription>
            {formatMinutes(studiedMinutes)} de {goalHours}h
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Editar meta semanal"
          onClick={() => {
            setDraft(String(goalHours));
            setOpen(true);
          }}
        >
          <Pencil className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        <Progress value={percent} aria-label={`Progresso da meta: ${percent}%`} />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{percent}% concluido</span>
          <span>
            {percent >= 100 ? "Meta batida! 🎉" : `Faltam ${formatMinutes(Math.max(0, goalMinutes - studiedMinutes))}`}
          </span>
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Meta semanal</DialogTitle>
            <DialogDescription>Quantas horas voce pretende estudar por semana?</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="weekly-goal">Horas por semana</Label>
            <Input
              id="weekly-goal"
              type="number"
              min={1}
              max={168}
              step={0.5}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
