import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ConfirmSubmitButton } from "@/features/admin/content/components/confirm-submit-button";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ProjectForm } from "@/features/admin/content/components/project-form";
import { requireAdmin } from "@/server/auth/access";
import { deleteProjectAction } from "@/server/admin/content/actions";
import { getProjectCoverOptions, getProjectForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [project, coverOptions] = await Promise.all([getProjectForAdmin(id), getProjectCoverOptions()]);
  if (!project) notFound();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Projects"
        title={project.title}
        description={project.status === "published" ? "This project is currently published on the public portfolio." : `This project is currently ${project.status} and is not publicly visible.`}
        actions={<Link href="/admin/projects" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to projects</Link>}
      />
      <div className="mt-10"><ProjectForm project={project} coverOptions={coverOptions} /></div>

      <AdminPanel
        title="Delete project"
        description="Permanent deletion removes the database record. Archive the project instead if you may need its history later."
        className="mt-8 border-red-400/30"
      >
        <form action={deleteProjectAction}>
          <input type="hidden" name="projectId" value={project.id} />
          <ConfirmSubmitButton message={`Delete ${project.title} permanently?`}>Delete this project</ConfirmSubmitButton>
        </form>
      </AdminPanel>
    </Container>
  );
}
