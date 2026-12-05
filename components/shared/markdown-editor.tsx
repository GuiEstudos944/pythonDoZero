"use client";

import { useState, type ChangeEvent, type KeyboardEvent } from "react";
import { Eye, PenLine, Columns2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownView } from "./markdown-view";

type Mode = "write" | "split" | "preview";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  label?: string;
}

const MODES: { id: Mode; label: string; icon: typeof PenLine }[] = [
  { id: "write", label: "Escrever", icon: PenLine },
  { id: "split", label: "Lado a lado", icon: Columns2 },
  { id: "preview", label: "Visualizar", icon: Eye },
];

/** Editor Markdown com alternancia entre escrever, dividir e visualizar. */
export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Escreva em Markdown...",
  minHeight = 420,
  label = "Conteudo",
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<Mode>("split");

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Tab") {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const showWrite = mode === "write" || mode === "split";
  const showPreview = mode === "preview" || mode === "split";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <div
          role="tablist"
          aria-label="Modo do editor"
          className="inline-flex items-center gap-1 rounded-lg bg-muted p-1"
        >
          {MODES.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={cn(
          "grid gap-3",
          mode === "split" && "md:grid-cols-2",
        )}
      >
        {showWrite ? (
          <Textarea
            value={value}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            spellCheck={false}
            style={{ minHeight }}
            className="resize-y font-mono text-[0.85rem] leading-relaxed"
            aria-label="Editor Markdown"
          />
        ) : null}

        {showPreview ? (
          <div
            className="overflow-auto rounded-lg border border-border bg-card p-4"
            style={{ minHeight }}
          >
            <MarkdownView content={value} emptyLabel="A visualizacao aparece aqui conforme voce escreve." />
          </div>
        ) : null}
      </div>
    </div>
  );
}
