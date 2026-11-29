import Link from "next/link";
import { moveProjectAction } from "@/server/admin/content/actions";
import type { ProjectAdminData, ProjectAdminStatus } from "@/server/admin/content/types";

const statusClass: Record<ProjectAdminStatus, string> = {
  published: "border-success/40 text-success",
  draft: "border-accent/40 text-accent",
  archived: "border-line text-ink-muted",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(value));
}

export function ProjectsTable({ projects }: { projects: ProjectAdminData[] }) {
  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
        <p className="text-lg font-medium text-ink">No projects yet.</p>
        <p className="mt-2 text-sm text-ink-muted">Create the first project to begin building the public proof section.</p>
        <Link href="/admin/projects/new" className="mt-5 inline-flex rounded-full bg-paper px-5 py-2.5 text-sm font-semibold text-paper-ink">
          Create project
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line/70 bg-surface">
      <table className="w-full min-w-[58rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-ink-muted">
            <th className="px-4 py-3 font-medium">Order</th>
            <th className="px-4 py-3 font-medium">Project</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Proof</th>
            <th className="px-4 py-3 font-medium">Updated</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project, index) => (
            <tr key={project.id} className="border-b border-line/40 last:border-0">
              <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                  <span className="w-5 font-mono text-xs text-ink-muted">{String(project.order + 1).padStart(2, "0")}</span>
                  <div className="flex gap-1">
                    <form action={moveProjectAction}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button type="submit" disabled={index === 0} aria-label={`Move ${project.title} up`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↑</button>
                    </form>
                    <form action={moveProjectAction}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button type="submit" disabled={index === projects.length - 1} aria-label={`Move ${project.title} down`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↓</button>
                    </form>
                  </div>
                </div>
              </td>
              <td className="px-4 py-4">
                <Link href={`/admin/projects/${project.id}/edit`} className="font-medium text-ink underline-offset-4 hover:underline">{project.title}</Link>
                <p className="mt-1 font-mono text-[0.65rem] text-ink-muted">{project.slug}</p>
              </td>
              <td className="px-4 py-4">
                <span className={`rounded-full border px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] ${statusClass[project.status]}`}>
                  {project.status}
                </span>
                {project.isFeatured ? <span className="ml-2 font-mono text-[0.58rem] uppercase tracking-[0.08em] text-ink-muted">featured</span> : null}
              </td>
              <td className="px-4 py-4 text-xs text-ink-muted">{project.features.length} features · {project.technologies.length} technologies</td>
              <td className="px-4 py-4 text-xs text-ink-muted">{formatDate(project.updatedAt)}</td>
              <td className="px-4 py-4 text-right">
                <Link href={`/admin/projects/${project.id}/edit`} className="inline-flex min-h-11 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
