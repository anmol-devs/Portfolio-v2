import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ProjectForm } from "@/features/admin/content/components/project-form";
import { isBlobConfigured } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getProjectCoverOptions, getProjectForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [project, coverOptions] = await Promise.all([getProjectForAdmin(id), getProjectCoverOptions()]);
  if (!project) notFound();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Projects"
        title={project.title}
        description={project.status === "published" ? "This project is currently published on the public portfolio." : `This project is currently ${project.status} and is not publicly visible.`}
        actions={<Link href="/admin/projects" className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to projects</Link>}
      />
      <div className="mt-6"><ProjectForm project={project} coverOptions={coverOptions} uploadEnabled={isBlobConfigured()} /></div>

      <AdminPanel
        title="Delete project"
        description="Permanent deletion removes the project record and its references. Archive it instead if its history may still be useful."
        className="mt-6 border-red-400/20"
      >
        <DoubleApprovalDelete
          entityType="project"
          entityId={project.id}
          entityTitle={project.title}
          description={`Permanently delete ${project.title}? Its cover and gallery media remain in the Media Library unless trashed separately.`}
          redirectTo="/admin/projects"
          triggerLabel="Delete this project"
        />
      </AdminPanel>
    </AdminContainer>
  );
}
