import { Loader2 } from "lucide-react";
import { Logo } from "./logo";

/** Tela de carregamento em tela cheia. */
export function FullScreenLoader({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <Logo />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {label}
      </div>
    </div>
  );
}
