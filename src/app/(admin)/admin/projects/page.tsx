import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ProjectsTable } from "@/features/admin/content/components/projects-table";
import { getProjectsForAdmin } from "@/server/admin/content/queries";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function AdminProjectsPage() {
  await requireAdmin();
  const projects = await getProjectsForAdmin();
  const counts = {
    published: projects.filter((project) => project.status === "published").length,
    draft: projects.filter((project) => project.status === "draft").length,
    archived: projects.filter((project) => project.status === "archived").length,
  };

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Content management"
        title="Projects."
        description="Create, edit, order, publish and archive the projects shown on the public home page."
        actions={<Link href="/admin/projects/new" className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink transition-colors hover:bg-paper/90">New project</Link>}
      />
      <div className="mt-8 grid grid-cols-3 gap-3 sm:max-w-xl">
        {[['Published', counts.published], ['Drafts', counts.draft], ['Archived', counts.archived]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line/70 bg-surface p-4">
            <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{label}</p>
            <p className="mt-2 font-display text-3xl text-ink">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-8"><ProjectsTable projects={projects} /></div>
    </Container>
  );
}
