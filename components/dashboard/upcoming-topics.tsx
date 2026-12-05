"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useData } from "@/components/providers/data-provider";
import { upcomingTopics } from "@/lib/stats";
import { cn } from "@/lib/utils";

/** Proximos topicos do roadmap ainda nao concluidos. */
export function UpcomingTopics({ limit = 5 }: { limit?: number }) {
  const { data, update } = useData();
  const items = upcomingTopics(data?.phases ?? [], data?.topics ?? [], limit);

  const toggle = (topicId: string, completed: boolean) =>
    update("topics", topicId, {
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    });

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <CheckCircle2 className="h-8 w-8 text-emerald-500" />
        <p className="text-sm font-medium">Roadmap 100% concluido!</p>
        <p className="text-xs text-muted-foreground">
          Hora de partir para novos projetos de portfolio.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map(({ topic, phase }) => (
        <li
          key={topic.id}
          className="flex items-center gap-3 rounded-lg border border-border bg-card/50 px-3 py-2.5"
        >
          <Checkbox
            checked={topic.completed}
            onCheckedChange={(checked) => toggle(topic.id, checked === true)}
            aria-label={`Marcar "${topic.title}" como concluido`}
          />
          <div className="min-w-0 flex-1">
            <p className={cn("truncate text-sm font-medium", topic.completed && "line-through opacity-60")}>
              {topic.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">{phase.title}</p>
          </div>
          <Badge
            variant="outline"
            className="hidden shrink-0 sm:inline-flex"
            style={phase.color ? { borderColor: `${phase.color}66`, color: phase.color } : undefined}
          >
            {phase.title}
          </Badge>
        </li>
      ))}
      <li className="pt-1">
        <Button asChild variant="ghost" size="sm" className="w-full justify-center text-muted-foreground">
          <Link href="/roadmap">
            Ver roadmap completo <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </li>
    </ul>
  );
}
