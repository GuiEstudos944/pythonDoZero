import type { Metadata } from "next";
import { ProjectsView } from "./projects-view";

export const metadata: Metadata = {
  title: "Projetos",
  description: "Cadastro de projetos com status, checklist de tarefas e aprendizados.",
};

export default function ProjectsPage() {
  return <ProjectsView />;
}
