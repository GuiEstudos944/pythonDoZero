"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Loader2, Pin, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { MarkdownEditor } from "@/components/shared/markdown-editor";
import { TagInput } from "@/components/shared/tag-input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useData } from "@/components/providers/data-provider";
import { NOTE_CATEGORIES } from "@/lib/constants";
import { groupTopicsByPhase, sortPhases } from "@/lib/stats";
import { formatDateBR } from "@/lib/utils";
import type { Note } from "@/types";
import { useState } from "react";

const schema = z.object({
  title: z.string().trim().min(1, "Informe um título."),
  category: z.string().optional(),
  tags: z.array(z.string()),
  topic_id: z.string().optional(),
  pinned: z.boolean(),
  content: z.string(),
});

export type NoteFormValues = z.infer<typeof schema>;

interface NoteEditorProps {
  note: Note | null;
  onSave: (values: NoteFormValues) => Promise<void> | void;
  onDelete: () => Promise<void> | void;
  onBack: () => void;
}

/** Painel de edição de uma anotação, com editor Markdown e metadados. */
export function NoteEditor({ note, onSave, onDelete, onBack }: NoteEditorProps) {
  const { data } = useData();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const phases = useMemo(() => sortPhases(data?.phases ?? []), [data?.phases]);
  const byPhase = useMemo(
    () => groupTopicsByPhase(data?.topics ?? []),
    [data?.topics],
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NoteFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: note?.title ?? "",
      category: note?.category ?? "",
      tags: note?.tags ?? [],
      topic_id: note?.topic_id ?? "",
      pinned: note?.pinned ?? false,
      content: note?.content ?? "",
    },
  });

  const submit = handleSubmit(async (values) => {
    await onSave(values);
  });

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="lg:hidden"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>
        <p className="hidden text-sm text-muted-foreground lg:block">
          {note ? `Editando · atualizada em ${formatDateBR(note.updated_at)}` : "Nova anotação"}
        </p>
        <Controller
          control={control}
          name="pinned"
          render={({ field }) => (
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm">
              <Pin className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Fixar</span>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="note-title">Título</Label>
          <Input
            id="note-title"
            placeholder="Ex.: Compreendendo listas e dicionários"
            {...register("title")}
          />
          {errors.title ? (
            <p className="text-xs text-destructive">{errors.title.message}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="note-category">Categoria</Label>
            <Input
              id="note-category"
              list="note-category-options"
              placeholder="Ex.: Fundamentos"
              {...register("category")}
            />
            <datalist id="note-category-options">
              {NOTE_CATEGORIES.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note-topic">Tópico do roadmap (opcional)</Label>
            <Controller
              control={control}
              name="topic_id"
              render={({ field }) => (
                <Select
                  value={field.value || "none"}
                  onValueChange={(value) => field.onChange(value === "none" ? "" : value)}
                >
                  <SelectTrigger id="note-topic">
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {phases.map((phase) => {
                      const topics = byPhase.get(phase.id) ?? [];
                      if (topics.length === 0) return null;
                      return (
                        <div key={phase.id}>
                          <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                            {phase.title}
                          </p>
                          {topics.map((topic) => (
                            <SelectItem key={topic.id} value={topic.id}>
                              {topic.title}
                            </SelectItem>
                          ))}
                        </div>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note-tags">Tags</Label>
          <Controller
            control={control}
            name="tags"
            render={({ field }) => (
              <TagInput id="note-tags" value={field.value} onChange={field.onChange} />
            )}
          />
        </div>

        <Controller
          control={control}
          name="content"
          render={({ field }) => (
            <MarkdownEditor
              value={field.value}
              onChange={field.onChange}
              minHeight={360}
              placeholder="# Meu aprendizado&#10;&#10;Escreva em **Markdown** com blocos de código:&#10;&#10;```python&#10;print('olá, PyJourney'&#10;```"
            />
          )}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          {note ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="h-4 w-4" /> Excluir
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onBack}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {note ? "Salvar" : "Criar anotação"}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Excluir anotação?"
        description="Esta ação não pode ser desfeita."
        onConfirm={onDelete}
      />
    </div>
  );
}
