import { FileText, FolderKanban, House, Mail, UserRound, type LucideIcon } from "lucide-react";

export type DockItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  currentPath?: string;
};

export const dockItems: DockItem[] = [
  { label: "Home", href: "/", icon: House, currentPath: "/" },
  { label: "Projects", href: "/#projects", icon: FolderKanban },
  { label: "Resume", href: "/resume", icon: FileText },
  { label: "Contact", href: "/#contact", icon: Mail },
  { label: "About", href: "/about", icon: UserRound, currentPath: "/about" },
];
