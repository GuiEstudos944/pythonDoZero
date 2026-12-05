"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  ExternalLink,
  FileText,
  GraduationCap,
  MoreVertical,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { ResourceDialog, type ResourceFormValues } from "@/components/resources/resource-dialog";
import { useData } from "@/components/providers/data-provider";
import { RESOURCE_STATUS_LABELS, RESOURCE_TYPE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Resource, ResourceStatus, ResourceType } from "@/types";

const TYPE_ICON: Record<ResourceType, typeof BookOpen> = {
  course: GraduationCap,
  video: PlayCircle,
  article: FileText,
  book: BookOpen,
};

const STATUS_VARIANT: Record<ResourceStatus, "secondary" | "warning" | "success"> = {
  want: "secondary",
  watching: "warning",
  done: "success",
};

type Filter = "all" | ResourceStatus;

export function ResourcesView() {
  const { data, add, update, remove } = useData();
  const resources = data?.resources ?? [];

  const [filter, setFilter] = useState<Filter>("all");
  const [dialog, setDialog] = useState<{ open: boolean; resource: Resource | null }>({
    open: false,
    resource: null,
  });
  const [confirmResource, setConfirmResource] = useState<Resource | null>(null);

  const counts = useMemo(() => {
    return {
      all: resources.length,
      want: resources.filter((item) => item.status === "want").length,
      watching: resources.filter((item) => item.status === "watching").length,
      done: resources.filter((item) => item.status === "done").length,
    };
  }, [resources]);

  const filtered = useMemo(
    () => (filter === "all" ? resources : resources.filter((item) => item.status === filter)),
    [resources, filter],
  );

  const saveResource = async (values: ResourceFormValues) => {
    const payload = {
      title: values.title.trim(),
      url: values.url?.trim() ? values.url.trim() : null,
      type: values.type,
      category: values.category?.trim() ? values.category.trim() : null,
      status: values.status,
    };
    if (dialog.resource) {
      await update("resources", dialog.resource.id, payload);
    } else {
      await add("resources", payload);
    }
  };

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "Todos", count: counts.all },
    { value: "want", label: RESOURCE_STATUS_LABELS.want, count: counts.want },
    { value: "watching", label: RESOURCE_STATUS_LABELS.watching, count: counts.watching },
    { value: "done", label: RESOURCE_STATUS_LABELS.done, count: counts.done },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recursos"
        description="Cursos, vídeos, artigos e livros para acompanhar seus estudos."
      >
        <Button size="sm" onClick={() => setDialog({ open: true, resource: null })}>
          <Plus className="h-4 w-4" /> Novo recurso
        </Button>
      </PageHeader>

      {resources.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nenhum recurso ainda"
          description="Salve os materiais que você quer estudar e marque o progresso."
          action={
            <Button onClick={() => setDialog({ open: true, resource: null })}>
              <Plus className="h-4 w-4" /> Novo recurso
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm font-medium transition-colors",
                  filter === item.value
                    ? "border-primary bg-primary/12 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {item.label} ({item.count})
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
              Nenhum recurso com este status.
            </p>
          ) : (
            <div className="space-y-2">
              {filtered.map((resource) => {
                const Icon = TYPE_ICON[resource.type];
                return (
                  <Card key={resource.id}>
                    <CardContent className="flex items-center gap-3 p-4">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-medium">{resource.title}</p>
                          <Badge variant="outline" className="text-[0.7rem]">
                            {RESOURCE_TYPE_LABELS[resource.type]}
                          </Badge>
                          {resource.category ? (
                            <Badge variant="secondary" className="text-[0.7rem]">
                              {resource.category}
                            </Badge>
                          ) : null}
                        </div>
                        {resource.url ? (
                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            Abrir recurso <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                      <Badge variant={STATUS_VARIANT[resource.status]} className="shrink-0">
                        {RESOURCE_STATUS_LABELS[resource.status]}
                      </Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Ações do recurso ${resource.title}`}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDialog({ open: true, resource })}>
                            <Pencil className="h-4 w-4" /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setConfirmResource(resource)}
                          >
                            <Trash2 className="h-4 w-4" /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <ResourceDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog({ open, resource: open ? dialog.resource : null })}
        resource={dialog.resource}
        onSubmit={saveResource}
      />
      <ConfirmDialog
        open={confirmResource !== null}
        onOpenChange={(open) => !open && setConfirmResource(null)}
        title="Excluir recurso?"
        onConfirm={() => confirmResource && remove("resources", confirmResource.id)}
      />
    </div>
  );
}
