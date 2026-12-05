import type { Metadata } from "next";
import { SettingsView } from "./settings-view";

export const metadata: Metadata = {
  title: "Ajustes",
  description: "Preferências, exportação/importação de dados e informações da conta.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
