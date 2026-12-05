import { cn } from "@/lib/utils";

/** Marca do PyJourney (monograma azul/amarelo do Python). */
export function Logo({
  className,
  showText = true,
}: {
  className?: string;
  showText?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-[15px] font-extrabold text-white shadow-sm ring-1 ring-black/5"
      >
        <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.25)]">Py</span>
      </span>
      {showText ? (
        <span className="text-lg font-bold tracking-tight">
          Py<span className="text-primary">Journey</span>
        </span>
      ) : null}
    </div>
  );
}
