import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ProjectsTable } from "@/features/admin/content/components/projects-table";
import { ProjectFilters, type ProjectStatusFilter } from "@/features/admin/projects/components/project-filters";
import { requireAdmin } from "@/server/auth/access";
import { getProjectsForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const query = params.q?.trim().toLowerCase() ?? "";
  const status: ProjectStatusFilter = params.status === "published" || params.status === "draft" || params.status === "archived" ? params.status : "all";
  const allProjects = await getProjectsForAdmin();
  const counts = {
    all: allProjects.length,
    published: allProjects.filter((project) => project.status === "published").length,
    draft: allProjects.filter((project) => project.status === "draft").length,
    archived: allProjects.filter((project) => project.status === "archived").length,
  };
  const homepageCount = allProjects.filter((project) => project.status === "published" && project.isFeatured).length;
  const projects = allProjects.filter((project) => {
    if (status !== "all" && project.status !== status) return false;
    if (!query) return true;
    return [project.title, project.slug, project.summary, project.category].some((value) => value.toLowerCase().includes(query));
  });

  const errorMessage = params.error === "homepage-full"
    ? "The homepage folder already has three projects selected. Remove one before adding another."
    : params.error === "homepage-unpublished"
      ? "Only published projects can appear in the homepage folder."
      : "";

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Content"
        title="Projects."
        description="Create case studies, upload hero and gallery images, edit highlighted copy, and choose up to three published projects for the homepage folder."
        actions={<Link href="/admin/projects/new" className="inline-flex min-h-10 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink transition-opacity hover:opacity-90">New project</Link>}
      />

      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ["Published", counts.published, "public portfolio"],
          ["Drafts", counts.draft, "editable only"],
          ["Archived", counts.archived, "retained history"],
          ["Homepage folder", `${homepageCount}/3`, "selected projects"],
        ].map(([label, value, note], index) => (
          <div key={String(label)} className={index === 3 ? "min-w-0 rounded-[24px] border border-white/10 bg-[#121210] p-4 sm:p-5" : "min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-4 sm:p-5"}>
            <p className="font-mono text-[0.54rem] uppercase leading-4 tracking-[0.12em] text-ink-muted sm:text-[0.58rem] sm:tracking-[0.14em]">{label}</p>
            <p className="mt-3 font-geist text-2xl font-semibold leading-none tracking-[-0.04em] text-ink sm:text-3xl">{value}</p>
            <p className="mt-2 text-[11px] leading-4 text-ink-muted sm:text-xs sm:leading-5">{note}</p>
          </div>
        ))}
      </div>

      {errorMessage ? <p role="alert" className="mt-5 rounded-2xl border border-red-400/30 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{errorMessage}</p> : null}

      <div className="mt-5">
        <ProjectFilters status={status} query={params.q?.trim() ?? ""} counts={counts} />
      </div>
      <div className="mt-5"><ProjectsTable projects={projects} showOrderControls={status === "all" && !query} /></div>
    </AdminContainer>
  );
}
