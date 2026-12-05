"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { cn } from "@/lib/utils";
import { CodeBlock } from "./code-block";

interface HastNode {
  type?: string;
  value?: string;
  children?: HastNode[];
  properties?: Record<string, unknown>;
}

/** Extrai o texto bruto de um no do hast (para o botao copiar). */
function extractText(node?: HastNode): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  if (Array.isArray(node.children)) return node.children.map(extractText).join("");
  return "";
}

function languageFrom(node?: HastNode): string {
  const first = node?.children?.[0];
  const className = first?.properties?.className;
  const classes = Array.isArray(className) ? className.join(" ") : String(className ?? "");
  const match = /language-([\w-]+)/.exec(classes);
  return match?.[1] ?? "codigo";
}

const components: Components = {
  pre({ node, children }) {
    const raw = (node as unknown as HastNode) ?? undefined;
    return (
      <CodeBlock code={extractText(raw)} language={languageFrom(raw)} className="my-4">
        {children}
      </CodeBlock>
    );
  },
  a({ children, ...props }) {
    return (
      <a target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    );
  },
};

/** Renderiza Markdown com GFM (tabelas, listas de tarefas) e destaque de codigo. */
export function MarkdownView({
  content,
  className,
  emptyLabel = "Nada por aqui ainda.",
}: {
  content: string;
  className?: string;
  emptyLabel?: string;
}) {
  if (!content?.trim()) {
    return (
      <p className={cn("text-sm italic text-muted-foreground", className)}>{emptyLabel}</p>
    );
  }

  return (
    <div className={cn("markdown-body", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
