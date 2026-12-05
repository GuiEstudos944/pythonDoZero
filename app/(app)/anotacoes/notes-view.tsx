"use client";

import { useMemo, useState } from "react";
import { NotebookPen, Pin, Plus, Search, Tag } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { NoteEditor, type NoteFormValues } from "@/components/notes/note-editor";
import { AiQuickActions } from "@/components/ai/ai-quick-actions";
import { useData } from "@/components/providers/data-provider";
import type { AiFlashcard } from "@/lib/ai";
import { cn, excerpt, formatDateBR } from "@/lib/utils";
import type { Note } from "@/types";

function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updated_at.localeCompare(a.updated_at);
  });
}

export function NotesView() {
  const { data, add, update, remove } = useData();
  const notes = data?.notes ?? [];

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((note) => note.tags.forEach((tag) => set.add(tag)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const result = notes.filter((note) => {
      const matchesTag = !activeTag || note.tags.includes(activeTag);
      if (!matchesTag) return false;
      if (!term) return true;
      return (
        note.title.toLowerCase().includes(term) ||
        note.content.toLowerCase().includes(term) ||
        (note.category ?? "").toLowerCase().includes(term) ||
        note.tags.some((tag) => tag.toLowerCase().includes(term))
      );
    });
    return sortNotes(result);
  }, [notes, query, activeTag]);

  const selectedNote = notes.find((note) => note.id === selectedId) ?? null;
  const showEditor = creating || Boolean(selectedNote);

  const openNew = () => {
    setCreating(true);
    setSelectedId(null);
  };

  const closeEditor = () => {
    setCreating(false);
    setSelectedId(null);
  };

  const handleSave = async (values: NoteFormValues) => {
    const payload = {
      title: values.title.trim(),
      content: values.content,
      category: values.category?.trim() ? values.category.trim() : null,
      tags: values.tags,
      topic_id: values.topic_id?.trim() ? values.topic_id : null,
      pinned: values.pinned,
      updated_at: new Date().toISOString(),
    };

    if (selectedNote) {
      await update("notes", selectedNote.id, payload);
      toast.success("Anotação atualizada.");
    } else {
      const created = await add("notes", payload);
      setCreating(false);
      setSelectedId(created.id);
      toast.success("Anotação criada.");
    }
  };

  const handleDelete = async () => {
    if (!selectedNote) return;
    await remove("notes", selectedNote.id);
    closeEditor();
    toast.success("Anotação excluída.");
  };

  const togglePin = (note: Note) => {
    void update("notes", note.id, { pinned: !note.pinned });
  };

  const saveFlashcards = async (cards: AiFlashcard[]) => {
    for (const card of cards) {
      await add("flashcards", {
        front: card.front,
        back: card.back,
        deck: selectedNote?.title ?? "Assistente",
        interval_index: 0,
        next_review_at: new Date().toISOString(),
        last_reviewed_at: null,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Anotações"
        description="Documente seus aprendizados em Markdown e conecte ao seu roadmap."
      >
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" /> Nova anotação
        </Button>
      </PageHeader>

      {notes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="Nenhuma anotação ainda"
          description="Crie sua primeira anotação em Markdown para começar a documentar sua jornada."
          action={
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" /> Nova anotação
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className={cn("space-y-3", showEditor && "hidden lg:block")}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por texto..."
                className="pl-9"
                aria-label="Buscar anotações"
              />
            </div>

            {allTags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTag(null)}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                    !activeTag
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  Todas
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                      activeTag === tag
                        ? "border-primary bg-primary/12 text-primary"
                        : "border-border text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <Tag className="h-3 w-3" />
                    {tag}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="space-y-2">
              {filtered.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  Nenhuma anotação encontrada.
                </p>
              ) : (
                filtered.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setCreating(false);
                      setSelectedId(note.id);
                    }}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left transition-colors",
                      selectedNote?.id === note.id
                        ? "border-primary/60 bg-primary/5"
                        : "border-border bg-card hover:bg-muted/60",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-1 font-medium">{note.title}</p>
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={note.pinned ? "Desafixar" : "Fixar"}
                        onClick={(event) => {
                          event.stopPropagation();
                          togglePin(note);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            event.stopPropagation();
                            togglePin(note);
                          }
                        }}
                        className={cn(
                          "shrink-0 rounded-md p-1 transition-colors hover:bg-foreground/10",
                          note.pinned ? "text-primary" : "text-muted-foreground",
                        )}
                      >
                        <Pin className={cn("h-3.5 w-3.5", note.pinned && "fill-current")} />
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {excerpt(note.content, 120) || "Sem conteúdo"}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {note.category ? (
                        <Badge variant="secondary" className="text-[0.7rem]">
                          {note.category}
                        </Badge>
                      ) : null}
                      {note.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[0.7rem]">
                          {tag}
                        </Badge>
                      ))}
                      <span className="ml-auto text-[0.7rem] text-muted-foreground">
                        {formatDateBR(note.updated_at)}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className={cn(!showEditor && "hidden lg:block")}>
            {showEditor ? (
              <div className="space-y-4">
                {selectedNote ? (
                  <AiQuickActions
                    actions={["explain", "summarize", "flashcards", "exercises"]}
                    kind="note"
                    label={selectedNote.title}
                    content={`# ${selectedNote.title}\n\n${selectedNote.content}`}
                    onSaveFlashcards={saveFlashcards}
                  />
                ) : null}
                <NoteEditor
                  key={selectedNote?.id ?? "new"}
                  note={selectedNote}
                  onSave={handleSave}
                  onDelete={handleDelete}
                  onBack={closeEditor}
                />
              </div>
            ) : (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/40 p-8 text-center">
                <NotebookPen className="h-8 w-8 text-muted-foreground" />
                <p className="font-medium">Selecione uma anotação</p>
                <p className="max-w-xs text-sm text-muted-foreground">
                  Escolha uma anotação na lista ou crie uma nova para começar a escrever.
                </p>
                <Button size="sm" variant="outline" onClick={openNew} className="mt-2">
                  <Plus className="h-4 w-4" /> Nova anotação
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {notes.length > 0 && !showEditor ? (
        <div className="flex justify-center lg:hidden">
          <Button variant="outline" size="sm" onClick={openNew}>
            <Plus className="h-4 w-4" /> Nova anotação
          </Button>
        </div>
      ) : null}

      <span className="sr-only" aria-live="polite">
        {filtered.length} anotações exibidas
      </span>
    </div>
  );
}
