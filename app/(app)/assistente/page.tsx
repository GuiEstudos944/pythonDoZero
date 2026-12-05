import type { Metadata } from "next";
import { AssistantView } from "./assistant-view";

export const metadata: Metadata = {
  title: "Assistente",
  description: "Chat com o tutor de Python: perguntas, dicas, revisão de código e contexto dos estudos.",
};

export default function AssistantPage() {
  return <AssistantView />;
}
