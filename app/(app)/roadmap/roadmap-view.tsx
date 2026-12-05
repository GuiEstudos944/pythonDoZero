"use client";

import { useState } from "react";
import { Map as MapIcon, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { PhaseCard } from "@/components/roadmap/phase-card";
import { PhaseDialog, type PhaseFormValues } from "@/components/roadmap/phase-dialog";
import { AiQuickActions } from "@/components/ai/ai-quick-actions";
import { useData } from "@/components/providers/data-provider";
import { computeProgress, sortPhases } from "@/lib/stats";
import { roadmapToMarkdown } from "@/lib/export";
import { buildRoadmapSeed } from "@/lib/roadmap-seed";

export function RoadmapView() {
  const { data, add } = useData();
  const phases = sortPhases(data?.phases ?? []);
  const topics = data?.topics ?? [];
  const progress = computeProgress(topics);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [loadingSeed, setLoadingSeed] = useState(false);

  const createPhase = async (values: PhaseFormValues) => {
    await add("phases", {
      title: values.title,
      description: values.description?.trim() ? values.description : null,
      color: values.color ?? null,
      position: phases.length,
    });
  };

  const loadSuggestedRoadmap = async () => {
    setLoadingSeed(true);
    try {
      const seed = buildRoadmapSeed();
      const offset = phases.length;
      const idMap = new Map<string, string>();

      for (let index = 0; index < seed.phases.length; index += 1) {
        const seedPhase = seed.phases[index];
        const created = await add("phases", {
          title: seedPhase.title,
          description: seedPhase.description,
          color: seedPhase.color,
          position: offset + index,
        });
        idMap.set(seedPhase.id, created.id);
      }

      for (const seedTopic of seed.topics) {
        const phaseId = idMap.get(seedTopic.phase_id);
        if (!phaseId) continue;
        await add("topics", {
          phase_id: phaseId,
          title: seedTopic.title,
          description: null,
          completed: false,
          completed_at: null,
          position: seedTopic.position,
        });
      }

      toast.success("Roadmap sugerido adicionado!");
    } finally {
      setLoadingSeed(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roadmap"
        description="Do zero ate criar sistemas. Marque cada topico conforme avanca."
      >
        <Button variant="outline" size="sm" onClick={loadSuggestedRoadmap} disabled={loadingSeed}>
          <Sparkles className="h-4 w-4" /> Roadmap sugerido
        </Button>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" /> Nova fase
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Progresso geral
              </p>
              <p className="text-3xl font-bold tabular-nums">{progress.percent}%</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {progress.completed} de {progress.total} topicos concluidos
            </p>
          </div>
          <Progress value={progress.percent} aria-label={`Progresso geral: ${progress.percent}%`} />
          <AiQuickActions
            className="pt-1"
            actions={["study_today"]}
            kind="roadmap"
            label="Meu roadmap"
            content={roadmapToMarkdown(phases, topics)}
          />
        </CardContent>
      </Card>

      {phases.length === 0 ? (
        <EmptyState
          icon={MapIcon}
          title="Seu roadmap esta vazio"
          description="Crie a primeira fase ou carregue o roadmap sugerido com as 6 etapas do zero aos sistemas."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4" /> Nova fase
              </Button>
              <Button variant="outline" onClick={loadSuggestedRoadmap} disabled={loadingSeed}>
                <Sparkles className="h-4 w-4" /> Carregar roadmap sugerido
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          {phases.map((phase) => (
            <PhaseCard key={phase.id} phase={phase} />
          ))}
        </div>
      )}

      <PhaseDialog open={dialogOpen} onOpenChange={setDialogOpen} onSubmit={createPhase} />
    </div>
  );
}
