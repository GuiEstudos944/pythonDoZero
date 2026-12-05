import type { Metadata } from "next";
import { RoadmapView } from "./roadmap-view";

export const metadata: Metadata = {
  title: "Roadmap",
  description: "Trilha de estudos de Python em fases, com progresso por topico.",
};

export default function RoadmapPage() {
  return <RoadmapView />;
}
