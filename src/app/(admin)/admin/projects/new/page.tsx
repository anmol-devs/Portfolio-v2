import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ProjectForm } from "@/features/admin/content/components/project-form";
import { isBlobConfigured } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getProjectCoverOptions } from "@/server/admin/content/queries";

export const instant = false;

export default async function NewProjectPage() {
  await requireAdmin();
  const coverOptions = await getProjectCoverOptions();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Projects"
        title="New project."
        description="Build the listing and case study, upload images inline, and decide when the project appears publicly."
        actions={<Link href="/admin/projects" className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to projects</Link>}
      />
      <div className="mt-6"><ProjectForm coverOptions={coverOptions} uploadEnabled={isBlobConfigured()} /></div>
    </AdminContainer>
  );
}
