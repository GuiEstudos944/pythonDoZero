"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Flame,
  Info,
  Layers,
  Map,
  NotebookPen,
  Pin,
  Target,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/shared/stat-card";
import { ActivityHeatmap } from "@/components/dashboard/activity-heatmap";
import { WeeklyGoalCard } from "@/components/dashboard/weekly-goal-card";
import { UpcomingTopics } from "@/components/dashboard/upcoming-topics";
import { PageHeader } from "@/components/shell/page-header";
import { useAuth } from "@/components/providers/auth-provider";
import {
  useDiary,
  useFlashcards,
  useNotes,
  useRoadmap,
  useSettings,
} from "@/components/providers/data-hooks";
import { computeProgress, buildHeatmap, dueCards, recentNotes, weekMinutes, weekMinutesByDay, totalMinutes } from "@/lib/stats";
import { computeStreak, todayKey } from "@/lib/date";
import { formatDateBR, formatMinutes } from "@/lib/utils";

const WeeklyChart = dynamic(
  () => import("@/components/dashboard/weekly-chart").then((mod) => mod.WeeklyChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[240px] w-full" />,
  },
);

export function DashboardView() {
  const { mode } = useAuth();
  const { phases, topics } = useRoadmap();
  const { items: diary } = useDiary();
  const { items: notes } = useNotes();
  const { items: flashcards } = useFlashcards();
  const { settings } = useSettings();

  const progress = computeProgress(topics);
  const streak = computeStreak(diary.map((entry) => entry.entry_date));
  const weekTotal = weekMinutes(diary);
  const allTime = totalMinutes(diary);
  const goalHours = settings?.weekly_goal_hours ?? 7;
  const heatmap = buildHeatmap(diary, 20);
  const chartData = weekMinutesByDay(diary);
  const pendingCards = dueCards(flashcards).length;
  const latestNotes = recentNotes(notes, 5);
  const pinnedNotes = notes.filter((note) => note.pinned).slice(0, 3);
  const studiedToday = diary.some((entry) => entry.entry_date === todayKey());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Sua jornada em Python, do zero aos sistemas, em um so lugar."
      >
        <Button asChild variant="outline" size="sm">
          <Link href="/diario">
            <CalendarCheck className="h-4 w-4" /> Registrar estudo de hoje
          </Link>
        </Button>
      </PageHeader>

      {mode === "local" ? (
        <div className="flex items-start gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-foreground" />
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">Modo local ativo.</span> Seus dados
            ficam salvos apenas neste navegador. Configure o Supabase para sincronizar e usar
            login por e-mail.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Progresso do roadmap"
          value={`${progress.percent}%`}
          hint={`${progress.completed} de ${progress.total} topicos`}
          icon={TrendingUp}
          tone="primary"
        />
        <StatCard
          label={studiedToday ? "Sequencia atual" : "Sequencia (estude hoje!)"}
          value={`${streak} ${streak === 1 ? "dia" : "dias"}`}
          hint="dias consecutivos estudando"
          icon={Flame}
          tone="accent"
        />
        <StatCard
          label="Nesta semana"
          value={formatMinutes(weekTotal)}
          hint={`Meta: ${goalHours}h`}
          icon={Clock}
          tone="success"
        />
        <StatCard
          label="Revisoes pendentes"
          value={`${pendingCards}`}
          hint="flashcards para revisar hoje"
          icon={Layers}
          tone="muted"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Atividade recente</CardTitle>
            <CardDescription>
              Cada quadrado representa um dia estudado nas ultimas 20 semanas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityHeatmap weeks={heatmap} />
          </CardContent>
        </Card>

        <WeeklyGoalCard />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Horas estudadas nesta semana</CardTitle>
            <CardDescription>Distribuicao por dia (segunda a domingo).</CardDescription>
          </CardHeader>
          <CardContent>
            {weekTotal === 0 ? (
              <div className="flex h-[240px] flex-col items-center justify-center gap-2 text-center">
                <Target className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Nenhum estudo registrado nesta semana ainda.
                </p>
                <Button asChild size="sm" variant="outline">
                  <Link href="/diario">Registrar agora</Link>
                </Button>
              </div>
            ) : (
              <WeeklyChart data={chartData} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base">Proximos topicos</CardTitle>
              <CardDescription>O que vem a seguir no seu roadmap.</CardDescription>
            </div>
            <Map className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <UpcomingTopics limit={5} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base">Anotacoes fixadas</CardTitle>
              <CardDescription>Suas referencias mais importantes.</CardDescription>
            </div>
            <Pin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            {pinnedNotes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Fixe anotacoes importantes para ve-las aqui.
              </p>
            ) : (
              pinnedNotes.map((note) => (
                <Link
                  key={note.id}
                  href="/anotacoes"
                  className="block rounded-lg border border-border bg-card/50 px-3 py-2.5 transition-colors hover:bg-muted"
                >
                  <p className="truncate text-sm font-medium">{note.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {note.category ?? "Sem categoria"} · {formatDateBR(note.updated_at)}
                  </p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base">Ultimas anotacoes</CardTitle>
              <CardDescription>Atualizadas recentemente.</CardDescription>
            </div>
            <NotebookPen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            {latestNotes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Suas anotacoes aparecerao aqui.
              </p>
            ) : (
              latestNotes.map((note) => (
                <Link
                  key={note.id}
                  href="/anotacoes"
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card/50 px-3 py-2.5 transition-colors hover:bg-muted"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{note.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDateBR(note.updated_at)}
                    </p>
                  </div>
                  {note.category ? (
                    <Badge variant="secondary" className="shrink-0">
                      {note.category}
                    </Badge>
                  ) : null}
                </Link>
              ))
            )}
            <div className="pt-1">
              <Button asChild variant="ghost" size="sm" className="w-full text-muted-foreground">
                <Link href="/anotacoes">
                  Ver todas as anotacoes <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Total acumulado: {formatMinutes(allTime)} de estudo registrado em {diary.length}{" "}
        {diary.length === 1 ? "entrada" : "entradas"} de diario.
      </p>
    </div>
  );
}
