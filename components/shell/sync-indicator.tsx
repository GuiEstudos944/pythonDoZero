"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useIsFetching, useIsMutating, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Loader2, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Posicao do indicador na tela. Troque para "top-right" se preferir. */
const POSITION: "bottom-left" | "top-right" = "bottom-left";
/** Tempo de espera antes de exibir (evita piscar em atualizacoes rapidas). */
const SHOW_DELAY = 300;
/** Tempo que "Atualizado" permanece na tela. */
const DONE_TIMEOUT = 1500;

type SyncState = "hidden" | "syncing" | "done" | "error" | "offline";

/** Observa os caches do TanStack Query para saber se ha algum erro pendente. */
function useHasSyncError(): boolean {
  const queryClient = useQueryClient();

  const subscribe = (onChange: () => void) => {
    const unsubQuery = queryClient.getQueryCache().subscribe(onChange);
    const unsubMutation = queryClient.getMutationCache().subscribe(onChange);
    return () => {
      unsubQuery();
      unsubMutation();
    };
  };

  const getSnapshot = () =>
    queryClient.getQueryCache().getAll().some((query) => query.state.status === "error") ||
    queryClient.getMutationCache().getAll().some((mutation) => mutation.state.status === "error");

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/**
 * Pill discreta que avisa o estado de sincronizacao em segundo plano.
 * Nao bloqueia cliques e fica acima do menu inferior no mobile.
 */
export function SyncIndicator() {
  const queryClient = useQueryClient();
  const fetching = useIsFetching();
  const mutating = useIsMutating();
  const busy = fetching + mutating > 0;
  const hasError = useHasSyncError();

  const [online, setOnline] = useState(true);
  const [state, setState] = useState<SyncState>("hidden");

  const showTimer = useRef<number | null>(null);
  const hideTimer = useRef<number | null>(null);
  const wasBusy = useRef(false);
  const hasErrorRef = useRef(false);
  const lastStateRef = useRef<Exclude<SyncState, "hidden">>("syncing");

  useEffect(() => {
    hasErrorRef.current = hasError;
  }, [hasError]);

  useEffect(() => {
    const applyOnline = () => setOnline(true);
    const applyOffline = () => setOnline(false);
    applyOnline();
    window.addEventListener("online", applyOnline);
    window.addEventListener("offline", applyOffline);
    return () => {
      window.removeEventListener("online", applyOnline);
      window.removeEventListener("offline", applyOffline);
    };
  }, []);

  useEffect(() => {
    if (!online) {
      setState("offline");
      return;
    }

    if (busy) {
      wasBusy.current = true;
      if (hideTimer.current) {
        window.clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
      if (showTimer.current) window.clearTimeout(showTimer.current);
      showTimer.current = window.setTimeout(() => setState("syncing"), SHOW_DELAY);
      return () => {
        if (showTimer.current) window.clearTimeout(showTimer.current);
      };
    }

    if (wasBusy.current) {
      wasBusy.current = false;
      if (showTimer.current) window.clearTimeout(showTimer.current);
      if (hasErrorRef.current) {
        setState("error");
      } else {
        setState("done");
        hideTimer.current = window.setTimeout(() => setState("hidden"), DONE_TIMEOUT);
      }
    }
  }, [busy, online]);

  useEffect(() => {
    return () => {
      if (showTimer.current) window.clearTimeout(showTimer.current);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  useEffect(() => {
    if (state !== "hidden") lastStateRef.current = state;
  }, [state]);

  const retry = () => {
    queryClient.getMutationCache().clear();
    void queryClient.resetQueries();
  };

  const contentState: Exclude<SyncState, "hidden"> =
    state === "hidden" ? lastStateRef.current : state;

  const tone: Record<Exclude<SyncState, "hidden">, string> = {
    syncing: "border-border bg-card/95 text-muted-foreground",
    done: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    error: "border-destructive/40 bg-destructive/10 text-destructive",
    offline: "border-border bg-muted text-muted-foreground",
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed z-50 transition-opacity duration-300 motion-reduce:transition-none",
        POSITION === "bottom-left"
          ? "bottom-20 left-4 lg:bottom-4"
          : "right-4 top-4",
        state === "hidden" ? "opacity-0" : "opacity-100",
      )}
    >
      <div
        className={cn(
          "pointer-events-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur",
          tone[contentState],
        )}
      >
        {contentState === "syncing" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
            Sincronizando...
          </>
        ) : null}

        {contentState === "done" ? (
          <>
            <Check className="h-3.5 w-3.5" />
            Atualizado
          </>
        ) : null}

        {contentState === "offline" ? (
          <>
            <WifiOff className="h-3.5 w-3.5" />
            Offline
          </>
        ) : null}

        {contentState === "error" ? (
          <>
            <AlertCircle className="h-3.5 w-3.5" />
            Erro ao sincronizar
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={retry}
              className="ml-1 h-6 gap-1 px-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <RefreshCw className="h-3 w-3" />
              Tentar de novo
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
