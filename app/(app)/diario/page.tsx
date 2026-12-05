import type { Metadata } from "next";
import { DiaryView } from "./diary-view";

export const metadata: Metadata = {
  title: "Diário de estudo",
  description: "Registro diário de estudos com humor, dificuldades e cronômetro Pomodoro.",
};

export default function DiaryPage() {
  return <DiaryView />;
}
