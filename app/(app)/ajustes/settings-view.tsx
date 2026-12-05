"use client";

import { useEffect, useRef, useState } from "react";
import {
  Database,
  Download,
  FileJson,
  HardDrive,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Upload,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shell/page-header";
import { useAuth } from "@/components/providers/auth-provider";
import { useData } from "@/components/providers/data-provider";
import {
  exportBackupFile,
  exportNotesFile,
  exportRoadmapFile,
  parseBackup,
} from "@/lib/export";

export function SettingsView() {
  const { mode, user, signOut } = useAuth();
  const { data, updateSettings, importSnapshot, resetData } = useData();
  const { theme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [goal, setGoal] = useState("7");
  const [name, setName] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (data) {
      setGoal(String(data.settings.weekly_goal_hours));
      setName(data.settings.display_name ?? "");
    }
  }, [data]);

  const savePreferences = async () => {
    const hours = Number(goal);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 100) {
      toast.error("Informe uma meta entre 1 e 100 horas.");
      return;
    }
    await updateSettings({ weekly_goal_hours: hours, display_name: name.trim() || null });
    toast.success("Preferências salvas.");
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const snapshot = parseBackup(text);
      await importSnapshot(snapshot);
      toast.success("Backup importado com sucesso.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível importar o backup.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const themeOptions = [
    { value: "light", label: "Claro", icon: Sun },
    { value: "dark", label: "Escuro", icon: Moon },
    { value: "system", label: "Sistema", icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ajustes"
        description="Preferências, exportação de dados e informações da conta."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Aparência</CardTitle>
          <CardDescription>Escolha o tema da interface.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const active = mounted && theme === option.value;
              return (
                <Button
                  key={option.value}
                  type="button"
                  variant={active ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTheme(option.value)}
                >
                  <Icon className="h-4 w-4" /> {option.label}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Meta e perfil</CardTitle>
          <CardDescription>Defina sua meta semanal de estudo e seu nome de exibição.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="settings-goal">Meta semanal (horas)</Label>
              <Input
                id="settings-goal"
                type="number"
                min={1}
                max={100}
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settings-name">Nome de exibição</Label>
              <Input
                id="settings-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Seu nome"
              />
            </div>
          </div>
          <Button size="sm" onClick={savePreferences}>
            <Save className="h-4 w-4" /> Salvar preferências
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Exportar dados</CardTitle>
          <CardDescription>Baixe suas anotações, o roadmap ou um backup completo.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!data}
            onClick={() => data && exportRoadmapFile(data.phases, data.topics)}
          >
            <Download className="h-4 w-4" /> Roadmap (Markdown)
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!data}
            onClick={() => data && exportNotesFile(data.notes)}
          >
            <Download className="h-4 w-4" /> Anotações (Markdown)
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!data}
            onClick={() => data && exportBackupFile(data)}
          >
            <FileJson className="h-4 w-4" /> Backup completo (JSON)
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Importar backup</CardTitle>
          <CardDescription>
            Restaure seus dados a partir de um arquivo JSON exportado anteriormente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            id="backup-input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleImport(file);
            }}
          />
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Selecionar arquivo JSON
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Atenção: a importação substitui todos os dados atuais.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Conta</CardTitle>
          <CardDescription>Como seus dados estão sendo armazenados.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Badge variant={mode === "supabase" ? "success" : "secondary"} className="gap-1.5">
            {mode === "supabase" ? (
              <Database className="h-3 w-3" />
            ) : (
              <HardDrive className="h-3 w-3" />
            )}
            {mode === "supabase" ? "Supabase (nuvem)" : "Modo local (navegador)"}
          </Badge>
          <p className="text-sm text-muted-foreground">
            {mode === "supabase"
              ? `Conectado como ${user?.email ?? "usuário"}.`
              : "Auth não configurado. Seus dados ficam salvos apenas neste navegador. Configure o Supabase para ativar login e sincronização."}
          </p>
          {mode === "supabase" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await signOut();
                toast.success("Sessão encerrada.");
              }}
            >
              <LogOut className="h-4 w-4" /> Sair da conta
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-base text-destructive">Zona de risco</CardTitle>
          <CardDescription>
            Apaga todos os dados e restaura o roadmap inicial. Não pode ser desfeito.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            size="sm"
            className="gap-2"
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw className="h-4 w-4" /> Apagar todos os dados
          </Button>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Apagar todos os dados?"
        description="Todo o seu progresso, anotações, projetos e registros serão removidos. Esta ação não pode ser desfeita."
        confirmLabel="Apagar tudo"
        onConfirm={async () => {
          await resetData();
          toast.success("Dados apagados.");
        }}
      />
    </div>
  );
}
