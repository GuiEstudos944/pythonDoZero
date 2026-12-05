import type { Metadata } from "next";
import { ExercisesView } from "./exercises-view";

export const metadata: Metadata = {
  title: "Exercícios e erros",
  description: "Lista de exercícios resolvidos e caderno de erros com causa e solução.",
};

export default function ExercisesPage() {
  return <ExercisesView />;
}
