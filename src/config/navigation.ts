export type DockGlyph = "home" | "projects" | "resume" | "contact";

export type DockEffect = "glow" | "spin" | "drop" | "pop";

export type DockItem = {
  label: string;
  href: string;
  glyph: DockGlyph;
  effect: DockEffect;
  currentPath?: string;
  sectionHash?: string;
};

export const dockItems: DockItem[] = [
  { label: "Home", href: "/", glyph: "home", effect: "glow", currentPath: "/" },
  { label: "Projects", href: "/projects", glyph: "projects", effect: "spin", currentPath: "/projects" },
  { label: "Resume", href: "/resume", glyph: "resume", effect: "drop", currentPath: "/resume" },
  { label: "Contact", href: "/#contact", glyph: "contact", effect: "pop", sectionHash: "#contact" },
];
