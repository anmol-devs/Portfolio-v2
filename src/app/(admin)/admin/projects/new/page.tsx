import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ProjectForm } from "@/features/admin/content/components/project-form";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function NewProjectPage() {
  await requireAdmin();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Projects"
        title="New project."
        description="Create the project record first. Media references, cover selection and final assets are handled in the media phase."
        actions={<Link href="/admin/projects" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to projects</Link>}
      />
      <div className="mt-10"><ProjectForm /></div>
    </Container>
  );
}
