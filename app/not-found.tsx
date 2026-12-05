import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/12 text-primary">
        <Compass className="h-7 w-7" />
      </span>
      <h1 className="text-3xl font-bold tracking-tight">Pagina nao encontrada</h1>
      <p className="text-sm text-muted-foreground">
        O caminho que voce tentou acessar nao existe ou foi movido.
      </p>
      <Button asChild>
        <Link href="/">Voltar para o Dashboard</Link>
      </Button>
    </div>
  );
}
