import type { Metadata } from "next";
import { NotesView } from "./notes-view";

export const metadata: Metadata = {
  title: "Anotações",
  description: "Documentação pessoal em Markdown, com tags, categorias e vínculo ao roadmap.",
};

export default function NotesPage() {
  return <NotesView />;
}
