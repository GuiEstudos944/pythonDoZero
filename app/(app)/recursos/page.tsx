import type { Metadata } from "next";
import { ResourcesView } from "./resources-view";

export const metadata: Metadata = {
  title: "Recursos",
  description: "Cursos, vídeos, artigos e livros com categoria e status de estudo.",
};

export default function ResourcesPage() {
  return <ResourcesView />;
}
