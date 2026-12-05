import type { Metadata } from "next";
import { SnippetsView } from "./snippets-view";

export const metadata: Metadata = {
  title: "Snippets",
  description: "Biblioteca de trechos de código reutilizáveis com cópia em um clique.",
};

export default function SnippetsPage() {
  return <SnippetsView />;
}
