"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Loader2, Plus, Send, Settings, Sparkles, Trash2, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownView } from "@/components/shared/markdown-view";
import { PageHeader } from "@/components/shell/page-header";
import { useData } from "@/components/providers/data-provider";
import type { AiContext, AiContextKind } from "@/lib/ai";
import { computeProgress, groupTopicsByPhase, sortPhases, upcomingTopics } from "@/lib/stats";
import { cn } from "@/lib/utils";
import type { ChatConversation, ChatMessage } from "@/types";

interface ContextOption {
  value: string;
  label: string;
  kind: AiContextKind;
  content: string;
}

/**
 * Chat com o Assistente de IA.
 * O streaming vem de /api/ai/chat; o historico fica salvo no Supabase.
 */
export function AssistantView() {
  const { data } = useData();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [attachments, setAttachments] = useState<AiContext[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  const notes = data?.notes ?? [];
  const snippets = data?.snippets ?? [];
  const exercises = data?.exercises ?? [];
  const phases = data?.phases ?? [];
  const topics = data?.topics ?? [];

  const progress = useMemo(() => computeProgress(topics), [topics]);

  const contextOptions = useMemo<ContextOption[]>(() => {
    const options: ContextOption[] = [];
    for (const note of notes) {
      options.push({
        value: `note-${note.id}`,
        label: `Nota: ${note.title}`,
        kind: "note",
        content: note.content,
      });
    }
    for (const snippet of snippets) {
      options.push({
        value: `snippet-${snippet.id}`,
        label: `Snippet: ${snippet.title}`,
        kind: "snippet",
        content: `\`\`\`${snippet.language}\n${snippet.code}\n\`\`\``,
      });
    }
    for (const exercise of exercises) {
      options.push({
        value: `exercise-${exercise.id}`,
        label: `Exercício: ${exercise.title}`,
        kind: "exercise",
        content: `Enunciado:\n${exercise.statement}\n\nMinha solução:\n${exercise.solution || "(sem solução ainda)"}`,
      });
    }
    const current = upcomingTopics(phases, topics, 1)[0];
    if (current) {
      const byPhase = groupTopicsByPhase(topics);
      const phaseTopics = byPhase.get(current.phase.id) ?? [];
      const done = phaseTopics.filter((topic) => topic.completed).length;
      options.push({
        value: "roadmap-current",
        label: `Roadmap: ${current.topic.title}`,
        kind: "roadmap",
        content: [
          `Fase atual: ${current.phase.title}`,
          `Tópico atual (próximo a estudar): ${current.topic.title}`,
          `Progresso na fase: ${done}/${phaseTopics.length} tópicos concluídos`,
          `Progresso geral: ${progress.completed}/${progress.total} (${progress.percent}%)`,
          `Fases: ${sortPhases(phases).map((phase) => phase.title).join(" · ")}`,
        ].join("\n"),
      });
    }
    return options;
  }, [notes, snippets, exercises, phases, topics, progress]);

  const refreshConversations = useCallback(async () => {
    try {
      const response = await fetch("/api/ai/conversations");
      if (!response.ok) return;
      const payload = (await response.json()) as { conversations?: ChatConversation[] };
      setConversations(payload.conversations ?? []);
    } catch {
      // Silencioso: a lista e secundaria.
    }
  }, []);

  useEffect(() => {
    void refreshConversations();
    void (async () => {
      try {
        const response = await fetch("/api/integrations");
        if (!response.ok) return;
        const payload = (await response.json()) as { ai?: { hasKey?: boolean } };
        setHasKey(Boolean(payload.ai?.hasKey));
      } catch {
        setHasKey(null);
      }
    })();
  }, [refreshConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const openConversation = async (id: string) => {
    setConversationId(id);
    setLoadingConversation(true);
    setError(null);
    try {
      const response = await fetch(`/api/ai/conversations/${id}`);
      if (!response.ok) throw new Error("Não foi possível abrir a conversa.");
      const payload = (await response.json()) as { messages?: ChatMessage[] };
      setMessages(payload.messages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao abrir a conversa.");
    } finally {
      setLoadingConversation(false);
    }
  };

  const startNewConversation = () => {
    setConversationId(null);
    setMessages([]);
    setAttachments([]);
    setError(null);
  };

  const removeConversation = async (id: string) => {
    try {
      await fetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
      if (conversationId === id) startNewConversation();
      await refreshConversations();
    } catch {
      setError("Não foi possível excluir a conversa.");
    }
  };

  const attachContext = (value: string) => {
    const option = contextOptions.find((item) => item.value === value);
    if (!option) return;
    setAttachments((prev) =>
      prev.some((item) => item.label === option.label)
        ? prev
        : [...prev, { kind: option.kind, label: option.label, content: option.content }],
    );
  };

  const send = async () => {
    const message = input.trim();
    if (!message || sending) return;

    setError(null);
    setSending(true);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      conversation_id: conversationId ?? "",
      role: "user",
      content: message,
      created_at: new Date().toISOString(),
    };
    const modelId = `m-${Date.now()}`;
    const modelMsg: ChatMessage = {
      id: modelId,
      conversation_id: conversationId ?? "",
      role: "model",
      content: "",
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg, modelMsg]);
    setInput("");

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId ?? undefined,
          message,
          context: attachments,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? "Falha ao falar com o assistente.");
      }

      const newConversationId = response.headers.get("X-Conversation-Id");
      if (newConversationId && newConversationId !== conversationId) {
        setConversationId(newConversationId);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("Resposta vazia do assistente.");
      const decoder = new TextDecoder();
      let accumulated = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const snapshot = accumulated;
        setMessages((prev) =>
          prev.map((item) => (item.id === modelId ? { ...item, content: snapshot } : item)),
        );
      }

      if (!accumulated.trim()) {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === modelId ? { ...item, content: "_Sem resposta do assistente._" } : item,
          ),
        );
      }

      setAttachments([]);
      await refreshConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao falar com o assistente.");
      setMessages((prev) => prev.filter((item) => item.id !== userMsg.id && item.id !== modelId));
      setInput(message);
    } finally {
      setSending(false);
    }
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assistente"
        description="Seu professor de Python particular. Pergunte, peça dicas e revise seu código."
      >
        <Button variant="outline" size="sm" onClick={startNewConversation}>
          <Plus className="h-4 w-4" /> Nova conversa
        </Button>
      </PageHeader>

      {hasKey === false ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <Sparkles className="h-4 w-4 text-amber-600" />
          <span>Cadastre a chave do Gemini nas Ajustes para começar a conversar.</span>
          <Button asChild variant="outline" size="sm">
            <Link href="/ajustes">
              <Settings className="h-4 w-4" /> Ir para Ajustes
            </Link>
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Conversas
          </p>
          {conversations.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
              Nenhuma conversa ainda.
            </p>
          ) : (
            <div className="space-y-1.5">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={cn(
                    "group flex items-center gap-1 rounded-lg border px-2.5 py-2 text-sm transition-colors",
                    conversationId === conversation.id
                      ? "border-primary/60 bg-primary/5"
                      : "border-border hover:bg-muted/60",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => void openConversation(conversation.id)}
                    className="min-w-0 flex-1 truncate text-left"
                  >
                    {conversation.title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Excluir conversa ${conversation.title}`}
                    onClick={() => void removeConversation(conversation.id)}
                    className="shrink-0 rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>

        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {loadingConversation ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Carregando conversa...
              </p>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-center">
                <Bot className="h-9 w-9 text-muted-foreground" />
                <p className="font-medium">Como posso ajudar nos estudos hoje?</p>
                <p className="max-w-md text-sm text-muted-foreground">
                  Pergunte sobre um conceito, peça uma dica para um exercício ou anexe uma
                  anotação, snippet ou o tópico atual do roadmap.
                </p>
              </div>
            ) : (
              messages.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex gap-3",
                    item.role === "user" ? "justify-end" : "justify-start",
                  )}
                >
                  {item.role === "model" ? (
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
                      <Bot className="h-4 w-4" />
                    </span>
                  ) : null}
                  <div
                    className={cn(
                      "max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm",
                      item.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-muted/40",
                    )}
                  >
                    {item.role === "user" ? (
                      <p className="whitespace-pre-wrap">{item.content}</p>
                    ) : item.content ? (
                      <MarkdownView content={item.content} className="text-sm" />
                    ) : (
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Pensando...
                      </span>
                    )}
                  </div>
                  {item.role === "user" ? (
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                      <User className="h-4 w-4" />
                    </span>
                  ) : null}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          <div className="space-y-3 border-t border-border p-3 sm:p-4">
            {attachments.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {attachments.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs"
                  >
                    {item.label}
                    <button
                      type="button"
                      aria-label={`Remover contexto ${item.label}`}
                      onClick={() =>
                        setAttachments((prev) => prev.filter((entry) => entry.label !== item.label))
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            {error ? (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <Select value="" onValueChange={attachContext}>
                <SelectTrigger className="sm:w-56" aria-label="Anexar contexto">
                  <SelectValue placeholder="Anexar contexto..." />
                </SelectTrigger>
                <SelectContent>
                  {contextOptions.length === 0 ? (
                    <SelectItem value="__none" disabled>
                      Nada para anexar ainda
                    </SelectItem>
                  ) : (
                    contextOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>

              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Escreva sua pergunta... (Enter envia, Shift+Enter quebra linha)"
                rows={2}
                className="min-h-[44px] flex-1 resize-none"
                aria-label="Mensagem"
              />
              <Button onClick={() => void send()} disabled={sending || !input.trim()}>
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Enviar
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
