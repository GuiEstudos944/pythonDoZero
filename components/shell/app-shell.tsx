"use client";

import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PageSkeleton } from "@/components/shared/page-skeleton";
import { useAuth } from "@/components/providers/auth-provider";
import { useData } from "@/components/providers/data-provider";
import { LoginScreen } from "./login-screen";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { SyncIndicator } from "./sync-indicator";

/** Casca principal: sidebar, navegacao mobile e area de conteudo. */
export function AppShell({ children }: { children: ReactNode }) {
  const { mode, loading: authLoading, user } = useAuth();
  const { isFirstLoad, error, clearError } = useData();

  useEffect(() => {
    if (error) {
      toast.error("Algo deu errado", { description: error });
      clearError();
    }
  }, [error, clearError]);

  // A estrutura aparece imediatamente; so caímos no login se a sessao
  // realmente nao existir (apos a verificacao terminar).
  if (mode === "supabase" && !authLoading && !user) {
    return <LoginScreen />;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen">
        <Sidebar />
        <MobileNav />
        <div className="lg:pl-64">
          <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-10">
            {isFirstLoad ? <PageSkeleton /> : children}
          </main>
        </div>
        <SyncIndicator />
      </div>
    </TooltipProvider>
  );
}
