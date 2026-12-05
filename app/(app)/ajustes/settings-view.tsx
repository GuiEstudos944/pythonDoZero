"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileJson,
  GitCommitHorizontal,
  Github,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shell/page-header";
import { useAuth } from "@/components/providers/auth-provider";
import { useData } from "@/components/providers/data-provider";
import type { IntegrationsState, SyncStatus } from "@/types";
import {
  exportBackupFile,
  exportNotesFile,
  exportRoadmapFile,
  parseBackup,
} from "@/lib/export";
import { cn } from "@/lib/utils";

interface GithubStatus {
  configured: boolean;
  connected: boolean;
  login: string | null;
  repo: string | null;
  repoUrl: string | null;
  defaultBranch: string | null;
  isPrivate: boolean | null;
  error: string | null;
}

interface SyncResponse {
  ok: boolean;
  changed: boolean;
  files: number;
  message: string;
  commitUrl: string | null;
  commitSha: string | null;
}

const SYNC_STATUS_META: Record<
  SyncStatus,
  { label: string; variant: "success" | "secondary" | "destructive" }
> = {
  success: { label: "Sucesso", variant: "success" },
  no_changes: { label: "Sem mudanças", variant: "secondary" },
  error: { label: "Erro", variant: "destructive" },
};

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

/** Secoes de integracoes (GitHub, sincronizacao e assistente de IA). */
function IntegrationsSection() {
  const { data } = useData();
  const [state, setState] = useState<IntegrationsState | null>(null);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState<GithubStatus | null>(null);
  const [testing, setTesting] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [togglingSync, setTogglingSync] = useState(false);

  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [removingKey, setRemovingKey] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/integrations");
      if (!response.ok) throw new Error("Não foi possível carregar as integrações.");
      const payload = (await response.json()) as IntegrationsState;
      setState(payload);
      setModel((prev) => prev || payload.ai.model);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao carregar as integrações.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const testConnection = async () => {
    setTesting(true);
    try {
      const response = await fetch("/api/github/status");
      const payload = (await response.json()) as GithubStatus;
      setStatus(payload);
      if (payload.connected) toast.success(`Conectado a ${payload.repo}.`);
      else toast.error(payload.error ?? "Não foi possível conectar ao repositório.");
    } catch {
      toast.error("Falha de rede ao testar a conexão com o GitHub.");
    } finally {
      setTesting(false);
    }
  };

  const commitNow = async () => {
    if (!data) return;
    setCommitting(true);
    try {
      const response = await fetch("/api/github/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snapshot: data }),
      });
      const payload = (await response.json().catch(() => null)) as
        | SyncResponse
        | { error?: string }
        | null;
      if (!response.ok) {
        throw new Error((payload as { error?: string })?.error ?? "Falha ao sincronizar.");
      }
      const result = payload as SyncResponse;
      if (result.changed) {
        toast.success(`Commit feito: ${result.files} arquivo(s) alterado(s).`);
      } else {
        toast.info(result.message || "Nenhuma mudança para commitar.");
      }
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao sincronizar.");
      await refresh();
    } finally {
      setCommitting(false);
    }
  };

  const toggleAutoSync = async (next: boolean) => {
    setTogglingSync(true);
    try {
      const response = await fetch("/api/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoSync: next }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? "Falha ao salvar a preferência.");
      }
      setState((prev) =>
        prev ? { ...prev, github: { ...prev.github, autoSync: next } } : prev,
      );
      toast.success(
        next
          ? "Sincronização automática diária ativada."
          : "Sincronização automática diária desativada.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao salvar a preferência.");
    } finally {
      setTogglingSync(false);
    }
  };

  const saveAi = async () => {
    setSavingKey(true);
    try {
      const response = await fetch("/api/integrations/ai-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: apiKey.trim() || undefined,
          model: model.trim() || undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Falha ao salvar as configurações.");
      toast.success("Configurações do assistente salvas.");
      setApiKey("");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao salvar as configurações.");
    } finally {
      setSavingKey(false);
    }
  };

  const testAi = async () => {
    setTestingKey(true);
    try {
      const response = await fetch("/api/integrations/ai-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testOnly: true,
          apiKey: apiKey.trim() || undefined,
          model: model.trim() || undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { message?: string; error?: string }
        | null;
      if (!response.ok) throw new Error(payload?.error ?? "Falha no teste da chave.");
      toast.success(payload?.message ?? "Conexão com o Gemini OK.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha no teste da chave.");
    } finally {
      setTestingKey(false);
    }
  };

  const removeAi = async () => {
    setRemovingKey(true);
    try {
      const response = await fetch("/api/integrations/ai-key", { method: "DELETE" });
      if (!response.ok) throw new Error("Falha ao remover a chave.");
      toast.success("Chave do Gemini removida.");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao remover a chave.");
    } finally {
      setRemovingKey(false);
    }
  };

  const github = state?.github;
  const ai = state?.ai;
  const syncLogs = state?.syncLogs ?? [];

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Github className="h-4 w-4" /> GitHub
          </CardTitle>
          <CardDescription>
            Envie suas notas, snippets, projetos e o roadmap para um repositório de conteúdo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando integrações...
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={github?.configured ? "success" : "secondary"} className="gap-1.5">
                  {github?.configured ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <XCircle className="h-3 w-3" />
                  )}
                  {github?.configured ? "Servidor configurado" : "Não configurado no servidor"}
                </Badge>
                {github?.repoUrl ? (
                  <a
                    href={github.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    {github.repo} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>

              {status ? (
                <p
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
                    status.connected
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "bg-destructive/10 text-destructive",
                  )}
                >
                  {status.connected ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  {status.connected
                    ? `Conectado como ${status.login} · branch padrão: ${status.defaultBranch ?? "—"}`
                    : status.error ?? "Não foi possível conectar."}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={testConnection} disabled={testing}>
                  {testing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Testar conexão
                </Button>
                <Button
                  size="sm"
                  onClick={commitNow}
                  disabled={committing || !data || !github?.configured}
                >
                  {committing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <GitCommitHorizontal className="h-4 w-4" />
                  )}
                  Fazer commit agora
                </Button>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">Último commit:</span>
                  <span className="text-muted-foreground">{formatDateTime(github?.lastSyncAt ?? null)}</span>
                  {github?.lastStatus ? (
                    <Badge variant={SYNC_STATUS_META[github.lastStatus].variant}>
                      {SYNC_STATUS_META[github.lastStatus].label}
                    </Badge>
                  ) : null}
                  <span className="text-muted-foreground">
                    {github?.lastStatus === "success"
                      ? `${github.lastFiles} arquivo(s) alterado(s)`
                      : ""}
                  </span>
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sincronização automática</CardTitle>
          <CardDescription>
            Um commit por dia ao fim do dia, executado por um cron do Vercel.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center justify-between gap-4">
            <span className="text-sm">
              Sincronização automática diária
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Roda em UTC (por volta das 23h de Brasília) e pode variar dentro da hora.
              </span>
            </span>
            <Switch
              checked={Boolean(github?.autoSync)}
              disabled={loading || togglingSync}
              onCheckedChange={(checked) => void toggleAutoSync(checked)}
              aria-label="Sincronização automática diária"
            />
          </label>

          <div>
            <p className="mb-2 text-sm font-medium">Histórico (últimos 10)</p>
            {syncLogs.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                Nenhuma sincronização registrada ainda.
              </p>
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                {syncLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm"
                  >
                    <Badge variant={SYNC_STATUS_META[log.status].variant}>
                      {SYNC_STATUS_META[log.status].label}
                    </Badge>
                    <span className="text-muted-foreground">
                      {log.trigger === "cron" ? "Automático" : "Manual"}
                    </span>
                    <span className="text-muted-foreground">
                      {log.files} arquivo(s)
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatDateTime(log.created_at)}
                    </span>
                    {log.error ? (
                      <span className="w-full text-xs text-destructive">{log.error}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-4 w-4" /> Assistente de IA (Gemini)
          </CardTitle>
          <CardDescription>
            A chave é salva criptografada no servidor e nunca é enviada ao navegador.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {ai?.hasKey ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
              <KeyRound className="h-4 w-4 text-primary" />
              <span>
                Chave cadastrada · <span className="font-mono">••••{ai.keyLast4 ?? ""}</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={removeAi}
                disabled={removingKey}
              >
                {removingKey ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Remover
              </Button>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ai-key">
                {ai?.hasKey ? "Trocar chave do Gemini" : "Chave da API do Gemini"}
              </Label>
              <Input
                id="ai-key"
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder={ai?.hasKey ? "Deixe vazio para manter a atual" : "AIza..."}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ai-model">Modelo</Label>
              <Input
                id="ai-model"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder={ai?.defaultModel ?? "gemini-2.5-flash"}
              />
              <p className="text-xs text-muted-foreground">
                Sugerido: <span className="font-mono">{ai?.defaultModel ?? "gemini-2.5-flash"}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={saveAi} disabled={savingKey}>
              {savingKey ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={testAi}
              disabled={testingKey || (!apiKey.trim() && !ai?.hasKey)}
            >
              {testingKey ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Testar conexão
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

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
        description="Preferências, integrações, exportação de dados e informações da conta."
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

      <IntegrationsSection />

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
