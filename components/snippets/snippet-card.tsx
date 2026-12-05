"use client";

import { useState } from "react";
import { Code2, MoreVertical, Pencil, Trash2 } from "lucide-react";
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
import { CodeBlock } from "@/components/shared/code-block";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AiQuickActions } from "@/components/ai/ai-quick-actions";
import type { Snippet } from "@/types";

interface SnippetCardProps {
  snippet: Snippet;
  onEdit: (snippet: Snippet) => void;
  onDelete: (snippet: Snippet) => void;
}

/** Cartao de um snippet de codigo com botao copiar e acoes. */
export function SnippetCard({ snippet, onEdit, onDelete }: SnippetCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
              <Code2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-semibold leading-tight">{snippet.title}</h3>
              {snippet.description ? (
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                  {snippet.description}
                </p>
              ) : null}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Ações do snippet ${snippet.title}`}>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(snippet)}>
                <Pencil className="h-4 w-4" /> Editar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-4 w-4" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {snippet.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {snippet.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-[0.7rem]">
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pt-0">
        <CodeBlock code={snippet.code} language={snippet.language} />
        <AiQuickActions
          actions={["review_code", "hint"]}
          kind="snippet"
          label={snippet.title}
          content={`\`\`\`${snippet.language}\n${snippet.code}\n\`\`\``}
        />
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Excluir snippet?"
        description={`"${snippet.title}" será removido da sua biblioteca.`}
        onConfirm={() => onDelete(snippet)}
      />
    </Card>
  );
}
