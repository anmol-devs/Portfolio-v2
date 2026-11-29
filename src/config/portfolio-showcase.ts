import type { TechnologyIconKey } from "@/config/technology-icons";
import type { ProjectLaunchStatus } from "@/server/db/models/Project";

export const DEFAULT_TECH_STACK: ReadonlyArray<{ label: string; iconKey: TechnologyIconKey }> = [
  { label: "React", iconKey: "react" },
  { label: "Next.js", iconKey: "nextjs" },
  { label: "Tailwind CSS", iconKey: "tailwind" },
  { label: "TypeScript", iconKey: "typescript" },
  { label: "JavaScript", iconKey: "javascript" },
  { label: "Node.js", iconKey: "nodejs" },
  { label: "MongoDB", iconKey: "mongodb" },
  { label: "Redis", iconKey: "redis" },
];

export const PROJECT_SHOWCASE_DEFAULTS: Record<
  string,
  { category: string; launchStatus: ProjectLaunchStatus; technologies?: readonly string[] }
> = {
  crodonian: {
    category: "Company website",
    launchStatus: "live",
    technologies: ["React", "Node.js", "MongoDB"],
  },
  staywise: { category: "Full-stack app", launchStatus: "live" },
  intervor: { category: "AI platform", launchStatus: "live" },
};

export type ProjectShowcaseRecord = {
  slug: string;
  category?: string;
  launchStatus?: ProjectLaunchStatus;
  technologies: readonly string[];
};

export function planProjectShowcaseUpdates(projects: readonly ProjectShowcaseRecord[]) {
  return projects.flatMap((project) => {
    const defaults = PROJECT_SHOWCASE_DEFAULTS[project.slug];
    if (!defaults) return [];
    const updates: { category?: string; launchStatus?: ProjectLaunchStatus; technologies?: string[] } = {};
    if (!project.category || project.category === "Project") updates.category = defaults.category;
    if (!project.launchStatus) updates.launchStatus = defaults.launchStatus;
    if (defaults.technologies && project.technologies.length === 0) updates.technologies = [...defaults.technologies];
    return Object.keys(updates).length > 0 ? [{ slug: project.slug, updates }] : [];
  });
}

export function planMissingTechStack(existingLabels: readonly string[]) {
  const normalized = new Set(existingLabels.map((label) => label.trim().toLowerCase()));
  return DEFAULT_TECH_STACK
    .map((item, order) => ({ ...item, order, isVisible: true }))
    .filter((item) => !normalized.has(item.label.toLowerCase()));
}
