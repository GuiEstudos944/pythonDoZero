"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  code: string;
  language?: string;
  children?: ReactNode;
  className?: string;
  /** Quando true, o bloco nao tem o fundo escuro (usado fora do markdown). */
  plain?: boolean;
}

/** Bloco de codigo com rotulo de linguagem e botao copiar. */
export function CodeBlock({ code, language, children, className, plain }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Navegadores sem permissao de clipboard: ignora silenciosamente.
    }
  };

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border border-border",
        plain ? "bg-muted/40" : "bg-[#0d1117]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-1.5">
        <span className="text-[11px] font-medium uppercase tracking-wide text-white/50">
          {language ?? "codigo"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Copiar codigo"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[0.85rem] leading-relaxed">
        {children ?? (
          <code className={cn("hljs", language ? `language-${language}` : undefined)}>
            {code}
          </code>
        )}
      </pre>
    </div>
  );
}
