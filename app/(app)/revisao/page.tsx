import type { Metadata } from "next";
import { ReviewView } from "./review-view";

export const metadata: Metadata = {
  title: "Revisão espaçada",
  description: "Flashcards com repetição espaçada (1, 3, 7 e 14 dias).",
};

export default function ReviewPage() {
  return <ReviewView />;
}
