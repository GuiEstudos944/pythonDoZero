"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Coffee, Pause, Play, RotateCcw, Save, Timer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Phase = "focus" | "break";

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

interface PomodoroTimerProps {
  /** Recebe os minutos de foco concluidos para salvar no diario. */
  onSaveMinutes: (minutes: number) => Promise<void> | void;
}

/** Cronometro Pomodoro que acumula o tempo de foco para salvar no diario. */
export function PomodoroTimer({ onSaveMinutes }: PomodoroTimerProps) {
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [phase, setPhase] = useState<Phase>("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [cycles, setCycles] = useState(0);
  const [pendingSeconds, setPendingSeconds] = useState(0);
  const [saving, setSaving] = useState(false);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((value) => value - 1);
      if (phaseRef.current === "focus") setPendingSeconds((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const handlePhaseChange = useCallback(
    (next: Phase) => {
      setPhase(next);
      setSecondsLeft((next === "focus" ? focusMinutes : breakMinutes) * 60);
    },
    [focusMinutes, breakMinutes],
  );

  useEffect(() => {
    if (secondsLeft > 0) return;
    setRunning(false);
    if (phaseRef.current === "focus") {
      setCycles((value) => value + 1);
      toast.success("Sessão de foco concluída! Hora de uma pausa.");
      handlePhaseChange("break");
    } else {
      toast.info("Pausa encerrada. Vamos focar de novo?");
      handlePhaseChange("focus");
    }
  }, [secondsLeft, handlePhaseChange]);

  const reset = () => {
    setRunning(false);
    setSecondsLeft((phase === "focus" ? focusMinutes : breakMinutes) * 60);
  };

  useEffect(() => {
    if (!running) setSecondsLeft((phase === "focus" ? focusMinutes : breakMinutes) * 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMinutes, breakMinutes]);

  const saveToDiary = async () => {
    const minutes = Math.round(pendingSeconds / 60);
    if (minutes <= 0) {
      toast.info("Conclua pelo menos 1 minuto de foco para salvar.");
      return;
    }
    setSaving(true);
    try {
      await onSaveMinutes(minutes);
      setPendingSeconds((value) => value - minutes * 60);
      toast.success(`${minutes} min adicionados ao diário de hoje.`);
    } finally {
      setSaving(false);
    }
  };

  const pendingMinutes = Math.floor(pendingSeconds / 60);
  const isFocus = phase === "focus";

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">Cronômetro Pomodoro</CardTitle>
          <CardDescription>Foque 25 minutos e salve o tempo no diário.</CardDescription>
        </div>
        <Timer className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col items-center gap-1 rounded-xl bg-muted/40 py-6">
          <span
            className={cn(
              "text-xs font-semibold uppercase tracking-widest",
              isFocus ? "text-primary" : "text-emerald-600 dark:text-emerald-400",
            )}
          >
            {isFocus ? "Foco" : "Pausa"}
          </span>
          <span className="font-mono text-5xl font-bold tabular-nums" aria-live="polite">
            {formatClock(Math.max(0, secondsLeft))}
          </span>
          <span className="text-xs text-muted-foreground">
            {cycles} {cycles === 1 ? "ciclo concluído" : "ciclos concluídos"}
          </span>
        </div>

        <div className="flex items-center justify-center gap-2">
          <Button onClick={() => setRunning((value) => !value)}>
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {running ? "Pausar" : "Iniciar"}
          </Button>
          <Button variant="outline" onClick={reset}>
            <RotateCcw className="h-4 w-4" /> Zerar
          </Button>
          <Button
            variant="ghost"
            onClick={() => handlePhaseChange(isFocus ? "break" : "focus")}
          >
            <Coffee className="h-4 w-4" /> Trocar
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="focus-minutes">Foco (min)</Label>
            <Input
              id="focus-minutes"
              type="number"
              min={1}
              max={120}
              value={focusMinutes}
              onChange={(event) => setFocusMinutes(Math.max(1, Number(event.target.value) || 1))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="break-minutes">Pausa (min)</Label>
            <Input
              id="break-minutes"
              type="number"
              min={1}
              max={60}
              value={breakMinutes}
              onChange={(event) => setBreakMinutes(Math.max(1, Number(event.target.value) || 1))}
            />
          </div>
        </div>

        <Button
          variant="accent"
          className="w-full"
          onClick={saveToDiary}
          disabled={saving || pendingMinutes <= 0}
        >
          <Save className="h-4 w-4" />
          {pendingMinutes > 0
            ? `Salvar ${pendingMinutes} min no diário`
            : "Salvar tempo no diário"}
        </Button>
      </CardContent>
    </Card>
  );
}
