"use client";

import { Database, HardDrive, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** Rodape da sidebar/menu mobile: modo de dados, usuario e sair. */
export function AccountFooter() {
  const { mode, user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    toast.success("Sessao encerrada.");
  };

  return (
    <div className="space-y-3">
      <Badge variant={mode === "supabase" ? "success" : "secondary"} className="gap-1.5">
        {mode === "supabase" ? (
          <Database className="h-3 w-3" />
        ) : (
          <HardDrive className="h-3 w-3" />
        )}
        {mode === "supabase" ? "Supabase" : "Modo local"}
      </Badge>

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">
            {user?.email ?? "Visitante local"}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {mode === "supabase"
              ? "Dados sincronizados na nuvem"
              : "Dados salvos neste navegador"}
          </p>
        </div>
        {mode === "supabase" ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleSignOut}
            aria-label="Sair da conta"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
