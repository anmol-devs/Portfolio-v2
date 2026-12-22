import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, Star } from "lucide-react";
import { AdminBadge, type AdminBadgeTone } from "@/features/admin/components/admin-badge";
import { moveProjectAction, setProjectHomepageAction } from "@/server/admin/content/actions";
import type { ProjectAdminData, ProjectAdminStatus } from "@/server/admin/content/types";
import { cn } from "@/lib/cn";

const statusMeta: Record<ProjectAdminStatus, { label: string; tone: AdminBadgeTone }> = {
  published: { label: "Published", tone: "success" },
  draft: { label: "Draft", tone: "warning" },
  archived: { label: "Archived", tone: "neutral" },
};

function ProjectStatusBadge({ status, className }: { status: ProjectAdminStatus; className?: string }) {
  const meta = statusMeta[status];
  return <AdminBadge tone={meta.tone} dot className={className}>{meta.label}</AdminBadge>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(value));
}

function Cover({ project }: { project: ProjectAdminData }) {
  if (project.coverUrl) {
    return (
      <span className="relative block size-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-canvas sm:size-16">
        <Image src={project.coverUrl} alt="" fill sizes="64px" className="object-cover" />
      </span>
    );
  }
  return <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-white/10 bg-canvas font-geist text-lg font-semibold text-ink-muted sm:size-16">{project.title.slice(0, 1)}</span>;
}

function HomepageControl({ project }: { project: ProjectAdminData }) {
  if (project.status !== "published") {
    return <span className="text-[11px] text-ink-muted">Publish to select</span>;
  }
  return (
    <form action={setProjectHomepageAction}>
      <input type="hidden" name="projectId" value={project.id} />
      <input type="hidden" name="selected" value={project.isFeatured ? "false" : "true"} />
      <button
        type="submit"
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors",
          project.isFeatured ? "border-paper/20 bg-paper text-paper-ink hover:opacity-90" : "border-white/12 text-ink-muted hover:border-white/25 hover:text-ink",
        )}
      >
        <Star aria-hidden="true" className="size-3" strokeWidth={1.9} fill={project.isFeatured ? "currentColor" : "none"} />
        {project.isFeatured ? "In homepage" : "Show on homepage"}
      </button>
    </form>
  );
}

export function ProjectsTable({ projects, showOrderControls = true }: { projects: ProjectAdminData[]; showOrderControls?: boolean }) {
  if (projects.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-white/12 bg-surface p-10 text-center">
        <p className="font-geist text-lg font-semibold text-ink">No projects found.</p>
        <p className="mt-2 text-sm text-ink-muted">Create a project or change the current filter.</p>
        <Link href="/admin/projects/new" className="mt-5 inline-flex h-10 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">Create project</Link>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-[24px] border border-white/[0.08] bg-surface lg:block">
        <table className="w-full min-w-[64rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.08] text-[0.68rem] text-ink-muted">
              {showOrderControls ? <th className="px-4 py-3.5 font-medium">Order</th> : null}
              <th className="px-4 py-3.5 font-medium">Project</th>
              <th className="px-4 py-3.5 font-medium">Status</th>
              <th className="px-4 py-3.5 font-medium">Homepage</th>
              <th className="px-4 py-3.5 font-medium">Content</th>
              <th className="px-4 py-3.5 font-medium">Updated</th>
              <th className="px-4 py-3.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project, index) => (
              <tr key={project.id} className="border-b border-white/[0.06] last:border-0">
                {showOrderControls ? (
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5">
                      <span className="w-5 font-mono text-[0.62rem] text-ink-muted">{String(project.order + 1).padStart(2, "0")}</span>
                      <form action={moveProjectAction}>
                        <input type="hidden" name="projectId" value={project.id} />
                        <input type="hidden" name="direction" value="up" />
                        <button type="submit" disabled={index === 0} aria-label={`Move ${project.title} up`} className="grid size-8 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-25 hover:text-ink"><ArrowUp aria-hidden="true" className="size-3.5" /></button>
                      </form>
                      <form action={moveProjectAction}>
                        <input type="hidden" name="projectId" value={project.id} />
                        <input type="hidden" name="direction" value="down" />
                        <button type="submit" disabled={index === projects.length - 1} aria-label={`Move ${project.title} down`} className="grid size-8 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-25 hover:text-ink"><ArrowDown aria-hidden="true" className="size-3.5" /></button>
                      </form>
                    </div>
                  </td>
                ) : null}
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <Cover project={project} />
                    <div className="min-w-0">
                      <Link href={`/admin/projects/${project.id}/edit`} className="font-medium text-ink underline-offset-4 hover:underline">{project.title}</Link>
                      <p className="mt-1 font-mono text-[0.62rem] text-ink-muted">{project.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4"><ProjectStatusBadge status={project.status} /></td>
                <td className="px-4 py-4"><HomepageControl project={project} /></td>
                <td className="px-4 py-4 text-xs text-ink-muted">{project.caseStudyParagraphs.length} paragraphs · {project.technologies.length} tools</td>
                <td className="px-4 py-4 text-xs text-ink-muted">{formatDate(project.updatedAt)}</td>
                <td className="px-4 py-4 text-right"><Link href={`/admin/projects/${project.id}/edit`} className="inline-flex min-h-10 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:hidden">
        {projects.map((project) => (
          <article key={project.id} className="rounded-[22px] border border-white/[0.08] bg-surface p-4">
            <div className="flex items-start gap-3">
              <Cover project={project} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/admin/projects/${project.id}/edit`} className="truncate font-medium text-ink">{project.title}</Link>
                  <ProjectStatusBadge status={project.status} className="shrink-0" />
                </div>
                <p className="mt-1 truncate font-mono text-[0.6rem] text-ink-muted">{project.slug}</p>
                <p className="mt-2 text-xs text-ink-muted">{project.caseStudyParagraphs.length} paragraphs · {project.technologies.length} tools</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
              <HomepageControl project={project} />
              <Link href={`/admin/projects/${project.id}/edit`} className="inline-flex h-8 items-center text-xs text-ink-muted underline underline-offset-4 hover:text-ink">Edit project</Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
