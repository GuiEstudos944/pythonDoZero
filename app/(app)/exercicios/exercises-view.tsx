"use client";

import { useMemo, useState } from "react";
import { Bug, ListChecks, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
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
import { CodeBlock } from "@/components/shared/code-block";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { AiQuickActions } from "@/components/ai/ai-quick-actions";
import { PageHeader } from "@/components/shell/page-header";
import {
  ExerciseDialog,
  type ExerciseFormValues,
} from "@/components/exercises/exercise-dialog";
import { ErrorDialog, type ErrorFormValues } from "@/components/exercises/error-dialog";
import { useErrorLogs, useExercises } from "@/components/providers/data-hooks";
import {
  DIFFICULTY_LABELS,
  EXERCISE_STATUS_LABELS,
} from "@/lib/constants";
import type { Difficulty, ErrorLog, Exercise, ExerciseStatus } from "@/types";

const DIFFICULTY_VARIANT: Record<Difficulty, "success" | "warning" | "destructive"> = {
  easy: "success",
  medium: "warning",
  hard: "destructive",
};

const STATUS_VARIANT: Record<ExerciseStatus, "secondary" | "warning" | "success"> = {
  todo: "secondary",
  doing: "warning",
  done: "success",
};

export function ExercisesView() {
  const {
    items: exercises,
    add: addExercise,
    update: updateExercise,
    remove: removeExercise,
  } = useExercises();
  const {
    items: errors,
    add: addError,
    update: updateError,
    remove: removeError,
  } = useErrorLogs();

  const [exerciseDialog, setExerciseDialog] = useState<{ open: boolean; item: Exercise | null }>({
    open: false,
    item: null,
  });
  const [errorDialog, setErrorDialog] = useState<{ open: boolean; item: ErrorLog | null }>({
    open: false,
    item: null,
  });
  const [confirmExercise, setConfirmExercise] = useState<Exercise | null>(null);
  const [confirmError, setConfirmError] = useState<ErrorLog | null>(null);

  const sortedExercises = useMemo(
    () => [...exercises].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [exercises],
  );
  const sortedErrors = useMemo(
    () => [...errors].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [errors],
  );

  const solved = exercises.filter((item) => item.status === "done").length;

  const saveExercise = async (values: ExerciseFormValues) => {
    const payload = {
      title: values.title.trim(),
      statement: values.statement.trim(),
      solution: values.solution ?? "",
      difficulty: values.difficulty,
      status: values.status,
    };
    if (exerciseDialog.item) {
      await updateExercise(exerciseDialog.item.id, payload);
    } else {
      await addExercise(payload);
    }
  };

  const saveError = async (values: ErrorFormValues) => {
    const payload = {
      title: values.title.trim(),
      error_message: values.error_message.trim(),
      cause: values.cause ?? "",
      solution: values.solution ?? "",
    };
    if (errorDialog.item) {
      await updateError(errorDialog.item.id, payload);
    } else {
      await addError(payload);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exercícios e erros"
        description="Pratique, registre suas soluções e mantenha um caderno de erros."
      />

      <Tabs defaultValue="exercises">
        <TabsList>
          <TabsTrigger value="exercises">
            Exercícios {exercises.length > 0 ? `(${solved}/${exercises.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="errors">Caderno de erros</TabsTrigger>
        </TabsList>

        <TabsContent value="exercises" className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => setExerciseDialog({ open: true, item: null })}
            >
              <Plus className="h-4 w-4" /> Novo exercício
            </Button>
          </div>

          {sortedExercises.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="Nenhum exercício ainda"
              description="Adicione os exercícios que você resolveu para revisar depois."
              action={
                <Button onClick={() => setExerciseDialog({ open: true, item: null })}>
                  <Plus className="h-4 w-4" /> Novo exercício
                </Button>
              }
            />
          ) : (
            sortedExercises.map((exercise) => (
              <Card key={exercise.id}>
                <CardHeader className="gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-tight">{exercise.title}</h3>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={DIFFICULTY_VARIANT[exercise.difficulty]}>
                        {DIFFICULTY_LABELS[exercise.difficulty]}
                      </Badge>
                      <Badge variant={STATUS_VARIANT[exercise.status]}>
                        {EXERCISE_STATUS_LABELS[exercise.status]}
                      </Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Ações do exercício ${exercise.title}`}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => setExerciseDialog({ open: true, item: exercise })}
                          >
                            <Pencil className="h-4 w-4" /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setConfirmExercise(exercise)}
                          >
                            <Trash2 className="h-4 w-4" /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {exercise.statement}
                  </p>
                  <AiQuickActions
                    className="pt-1"
                    actions={["review_code", "hint"]}
                    kind="exercise"
                    label={exercise.title}
                    content={`Enunciado:\n${exercise.statement}\n\nMinha solução:\n${exercise.solution || "(ainda não resolvi)"}`}
                  />
                </CardHeader>
                {exercise.solution ? (
                  <CardContent className="pt-0">
                    <CodeBlock code={exercise.solution} language="python" />
                  </CardContent>
                ) : null}
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="errors" className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setErrorDialog({ open: true, item: null })}>
              <Plus className="h-4 w-4" /> Novo erro
            </Button>
          </div>

          {sortedErrors.length === 0 ? (
            <EmptyState
              icon={Bug}
              title="Caderno de erros vazio"
              description="Anote os erros que encontrar, a causa e a solução para não repetir."
              action={
                <Button onClick={() => setErrorDialog({ open: true, item: null })}>
                  <Plus className="h-4 w-4" /> Novo erro
                </Button>
              }
            />
          ) : (
            sortedErrors.map((item) => (
              <Card key={item.id}>
                <CardHeader className="gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-tight">{item.title}</h3>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Ações do erro ${item.title}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setErrorDialog({ open: true, item })}>
                          <Pencil className="h-4 w-4" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setConfirmError(item)}
                        >
                          <Trash2 className="h-4 w-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <CodeBlock code={item.error_message} language="text" />
                  {item.cause ? (
                    <div className="rounded-lg bg-muted/50 px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Causa
                      </p>
                      <p className="whitespace-pre-wrap text-sm">{item.cause}</p>
                    </div>
                  ) : null}
                  {item.solution ? (
                    <div className="rounded-lg bg-emerald-500/10 px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        Como resolvi
                      </p>
                      <p className="whitespace-pre-wrap text-sm">{item.solution}</p>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <ExerciseDialog
        open={exerciseDialog.open}
        onOpenChange={(open) =>
          setExerciseDialog({ open, item: open ? exerciseDialog.item : null })
        }
        exercise={exerciseDialog.item}
        onSubmit={saveExercise}
      />
      <ErrorDialog
        open={errorDialog.open}
        onOpenChange={(open) => setErrorDialog({ open, item: open ? errorDialog.item : null })}
        errorLog={errorDialog.item}
        onSubmit={saveError}
      />
      <ConfirmDialog
        open={confirmExercise !== null}
        onOpenChange={(open) => !open && setConfirmExercise(null)}
        title="Excluir exercício?"
        onConfirm={() => confirmExercise && removeExercise(confirmExercise.id)}
      />
      <ConfirmDialog
        open={confirmError !== null}
        onOpenChange={(open) => !open && setConfirmError(null)}
        title="Excluir erro?"
        onConfirm={() => confirmError && removeError(confirmError.id)}
      />
    </div>
  );
}
