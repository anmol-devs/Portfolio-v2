import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { TechStackForm } from "@/features/admin/content/components/tech-stack-form";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function NewTechStackPage() {
  await requireAdmin();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Tech Stack"
        title="New technology."
        description="Add a technology label and choose the corresponding brand icon."
        actions={<Link href="/admin/tech-stack" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to tech stack</Link>}
      />
      <div className="mt-10"><TechStackForm /></div>
    </Container>
  );
}
