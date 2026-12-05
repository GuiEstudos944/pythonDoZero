import type { Metadata } from "next";
import { DashboardView } from "./dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Visao geral do seu progresso de estudos em Python.",
};

export default function DashboardPage() {
  return <DashboardView />;
}
