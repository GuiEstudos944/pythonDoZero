import {
  BookOpen,
  Bot,
  CalendarDays,
  Code2,
  FolderKanban,
  LayoutDashboard,
  Layers,
  ListChecks,
  Map,
  NotebookPen,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Estudos",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/roadmap", label: "Roadmap", icon: Map },
      { href: "/anotacoes", label: "Anotacoes", icon: NotebookPen },
      { href: "/snippets", label: "Snippets", icon: Code2 },
      { href: "/diario", label: "Diario", icon: CalendarDays },
    ],
  },
  {
    label: "Pratica",
    items: [
      { href: "/projetos", label: "Projetos", icon: FolderKanban },
      { href: "/exercicios", label: "Exercicios e erros", icon: ListChecks },
      { href: "/revisao", label: "Revisao", icon: Layers },
      { href: "/recursos", label: "Recursos", icon: BookOpen },
    ],
  },
  {
    label: "Sistema",
    items: [
      { href: "/assistente", label: "Assistente", icon: Bot },
      { href: "/ajustes", label: "Ajustes", icon: Settings },
    ],
  },
];

/** Itens exibidos na barra inferior no mobile. */
export const MOBILE_PRIMARY: NavItem[] = [
  { href: "/", label: "Início", icon: LayoutDashboard },
  { href: "/roadmap", label: "Roadmap", icon: Map },
  { href: "/anotacoes", label: "Notas", icon: NotebookPen },
  { href: "/revisao", label: "Revisar", icon: Layers },
];

/** Item que abre o menu completo no mobile. */
export const MOBILE_MORE: NavItem = {
  href: "/ajustes",
  label: "Mais",
  icon: Settings,
};

/** Todos os itens em lista unica (usado no menu mobile e na busca). */
export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);
