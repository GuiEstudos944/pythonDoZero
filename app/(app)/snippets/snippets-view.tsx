"use client";

import { useMemo, useState } from "react";
import { Code2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { SnippetDialog, type SnippetFormValues } from "@/components/snippets/snippet-dialog";
import { useData } from "@/components/providers/data-provider";
import { cn } from "@/lib/utils";
import type { Snippet } from "@/types";

export function SnippetsView() {
  const { data, add, update, remove } = useData();
  const snippets = data?.snippets ?? [];

  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("all");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ open: boolean; snippet: Snippet | null }>({
    open: false,
    snippet: null,
  });

  const languages = useMemo(() => {
    const set = new Set<string>();
    snippets.forEach((snippet) => set.add(snippet.language));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [snippets]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    snippets.forEach((snippet) => snippet.tags.forEach((tag) => set.add(tag)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [snippets]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return snippets.filter((snippet) => {
      if (language !== "all" && snippet.language !== language) return false;
      if (activeTag && !snippet.tags.includes(activeTag)) return false;
      if (!term) return true;
      return (
        snippet.title.toLowerCase().includes(term) ||
        (snippet.description ?? "").toLowerCase().includes(term) ||
        snippet.code.toLowerCase().includes(term) ||
        snippet.tags.some((tag) => tag.toLowerCase().includes(term))
      );
    });
  }, [snippets, query, language, activeTag]);

  const handleSubmit = async (values: SnippetFormValues) => {
    const payload = {
      title: values.title.trim(),
      language: values.language,
      description: values.description?.trim() ? values.description.trim() : null,
      tags: values.tags,
      code: values.code,
    };
    if (dialog.snippet) {
      await update("snippets", dialog.snippet.id, payload);
    } else {
      await add("snippets", payload);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Snippets"
        description="Sua biblioteca de trechos de código reutilizáveis, organizados por linguagem e tags."
      >
        <Button size="sm" onClick={() => setDialog({ open: true, snippet: null })}>
          <Plus className="h-4 w-4" /> Novo snippet
        </Button>
      </PageHeader>

      {snippets.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="Nenhum snippet ainda"
          description="Guarde os trechos de código que você mais usa para reaproveitar depois."
          action={
            <Button onClick={() => setDialog({ open: true, snippet: null })}>
              <Plus className="h-4 w-4" /> Novo snippet
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por título, código ou tag..."
                className="pl-9"
                aria-label="Buscar snippets"
              />
            </div>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="sm:w-48" aria-label="Filtrar por linguagem">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as linguagens</SelectItem>
                {languages.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
                    "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                    activeTag === tag
                      ? "border-primary bg-primary/12 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {tag}
                </button>
              ))}
            </div>
          ) : null}

          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
              Nenhum snippet encontrado com esses filtros.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filtered.map((snippet) => (
                <SnippetCard
                  key={snippet.id}
                  snippet={snippet}
                  onEdit={(item) => setDialog({ open: true, snippet: item })}
                  onDelete={(item) => remove("snippets", item.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <SnippetDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog({ open, snippet: open ? dialog.snippet : null })}
        snippet={dialog.snippet}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
