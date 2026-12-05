"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useRoadmap } from "@/components/providers/data-hooks";
import { sortPhases } from "@/lib/stats";
import { cn, formatDateBR } from "@/lib/utils";
import type { Topic } from "@/types";
import type { Phase } from "@/types";
import { PhaseDialog, type PhaseFormValues } from "./phase-dialog";
import { TopicDialog, type TopicFormValues } from "./topic-dialog";

/** Cartao de uma fase do roadmap com seus topicos. */
export function PhaseCard({ phase }: { phase: Phase }) {
  const {
    phases: allPhases,
    topics: allTopics,
    updatePhase,
    removePhase,
    addTopic,
    updateTopic,
    removeTopic,
  } = useRoadmap();
  const phases = sortPhases(allPhases);
  const phaseIndex = phases.findIndex((item) => item.id === phase.id);
  const topics = allTopics
    .filter((topic) => topic.phase_id === phase.id)
    .sort((a, b) => a.position - b.position);

  const completed = topics.filter((topic) => topic.completed).length;
  const percent = topics.length > 0 ? Math.round((completed / topics.length) * 100) : 0;

  const [collapsed, setCollapsed] = useState(false);
  const [phaseDialogOpen, setPhaseDialogOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [topicDialog, setTopicDialog] = useState<{ open: boolean; topic: Topic | null }>({
    open: false,
    topic: null,
  });
  const [confirmTopic, setConfirmTopic] = useState<Topic | null>(null);
  const [draftTopic, setDraftTopic] = useState("");

  const toggleTopic = (topic: Topic, checked: boolean) =>
    updateTopic(topic.id, {
      completed: checked,
      completed_at: checked ? new Date().toISOString() : null,
    });

  const movePhase = async (direction: -1 | 1) => {
    const target = phases[phaseIndex + direction];
    if (!target) return;
    await updatePhase(phase.id, { position: target.position });
    await updatePhase(target.id, { position: phase.position });
  };

  const moveTopic = async (topic: Topic, direction: -1 | 1) => {
    const index = topics.findIndex((item) => item.id === topic.id);
    const target = topics[index + direction];
    if (!target) return;
    await updateTopic(topic.id, { position: target.position });
    await updateTopic(target.id, { position: topic.position });
  };

  const savePhase = async (values: PhaseFormValues) => {
    await updatePhase(phase.id, {
      title: values.title,
      description: values.description?.trim() ? values.description : null,
      color: values.color ?? null,
    });
  };

  const saveTopic = async (values: TopicFormValues) => {
    if (topicDialog.topic) {
      await updateTopic(topicDialog.topic.id, {
        title: values.title,
        description: values.description?.trim() ? values.description : null,
      });
      return;
    }
    await addTopic({
      phase_id: phase.id,
      title: values.title,
      description: values.description?.trim() ? values.description : null,
      completed: false,
      completed_at: null,
      position: topics.length,
    });
  };

  const addTopicInline = async () => {
    const title = draftTopic.trim();
    if (!title) return;
    await addTopic({
      phase_id: phase.id,
      title,
      description: null,
      completed: false,
      completed_at: null,
      position: topics.length,
    });
    setDraftTopic("");
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-3 border-b border-border bg-muted/20">
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className="flex min-w-0 flex-1 items-start gap-3 text-left"
            aria-expanded={!collapsed}
          >
            <span
              aria-hidden
              className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-background"
              style={{ backgroundColor: phase.color ?? "#3776AB" }}
            />
            <div className="min-w-0">
              <h3 className="truncate font-semibold leading-tight">{phase.title}</h3>
              {phase.description ? (
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                  {phase.description}
                </p>
              ) : null}
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <Badge variant="outline" className="hidden tabular-nums sm:inline-flex">
              {percent}%
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Acoes da fase ${phase.title}`}>
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setPhaseDialogOpen(true)}>
                  <Pencil className="h-4 w-4" /> Editar fase
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setTopicDialog({ open: true, topic: null })}
                >
                  <Plus className="h-4 w-4" /> Adicionar topico
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={phaseIndex <= 0}
                  onClick={() => movePhase(-1)}
                >
                  <ChevronUp className="h-4 w-4" /> Mover para cima
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={phaseIndex >= phases.length - 1}
                  onClick={() => movePhase(1)}
                >
                  <ChevronDown className="h-4 w-4" /> Mover para baixo
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-4 w-4" /> Excluir fase
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="space-y-1.5">
          <Progress value={percent} aria-label={`Progresso da fase ${phase.title}`} />
          <p className="text-xs text-muted-foreground">
            {completed} de {topics.length} {topics.length === 1 ? "topico" : "topicos"} concluidos
          </p>
        </div>
      </CardHeader>

      {!collapsed ? (
        <CardContent className="space-y-1 pt-4">
          {topics.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Nenhum topico nesta fase ainda.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {topics.map((topic, index) => (
                <li
                  key={topic.id}
                  className="group flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60"
                >
                  <Checkbox
                    checked={topic.completed}
                    onCheckedChange={(checked) => toggleTopic(topic, checked === true)}
                    aria-label={`Marcar "${topic.title}" como concluido`}
                  />
                  <button
                    type="button"
                    onClick={() => setTopicDialog({ open: true, topic })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span
                      className={cn(
                        "block truncate text-sm",
                        topic.completed && "text-muted-foreground line-through",
                      )}
                    >
                      {topic.title}
                    </span>
                  </button>
                  {topic.completed && topic.completed_at ? (
                    <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
                      {formatDateBR(topic.completed_at)}
                    </span>
                  ) : null}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
                        aria-label={`Acoes do topico ${topic.title}`}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setTopicDialog({ open: true, topic })}>
                        <Pencil className="h-4 w-4" /> Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled={index <= 0} onClick={() => moveTopic(topic, -1)}>
                        <ChevronUp className="h-4 w-4" /> Mover para cima
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={index >= topics.length - 1}
                        onClick={() => moveTopic(topic, 1)}
                      >
                        <ChevronDown className="h-4 w-4" /> Mover para baixo
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setConfirmTopic(topic)}
                      >
                        <Trash2 className="h-4 w-4" /> Remover
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center gap-2 pt-2">
            <Input
              value={draftTopic}
              onChange={(event) => setDraftTopic(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void addTopicInline();
                }
              }}
              placeholder="Adicionar topico rapidamente..."
              aria-label="Novo topico"
            />
            <Button
              variant="secondary"
              size="icon"
              onClick={() => void addTopicInline()}
              aria-label="Adicionar topico"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      ) : null}

      <PhaseDialog
        open={phaseDialogOpen}
        onOpenChange={setPhaseDialogOpen}
        phase={phase}
        onSubmit={savePhase}
      />
      <TopicDialog
        open={topicDialog.open}
        onOpenChange={(open) => setTopicDialog({ open, topic: open ? topicDialog.topic : null })}
        topic={topicDialog.topic}
        phaseTitle={phase.title}
        onSubmit={saveTopic}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Excluir a fase "${phase.title}"?`}
        description="Todos os topicos desta fase tambem serao removidos. Esta acao nao pode ser desfeita."
        onConfirm={() => removePhase(phase.id)}
      />
      <ConfirmDialog
        open={confirmTopic !== null}
        onOpenChange={(open) => !open && setConfirmTopic(null)}
        title="Remover topico?"
        description={confirmTopic ? `"${confirmTopic.title}" sera removido do roadmap.` : undefined}
        confirmLabel="Remover"
        onConfirm={() => confirmTopic && removeTopic(confirmTopic.id)}
      />
    </Card>
  );
}
