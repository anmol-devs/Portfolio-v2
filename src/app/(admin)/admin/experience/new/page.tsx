import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ExperienceForm } from "@/features/admin/content/components/experience-form";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function NewExperiencePage() {
  await requireAdmin();
  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Experience"
        title="New experience."
        description="Add a role, its date range, contribution bullets and technology labels."
        actions={<Link href="/admin/experience" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Back to experience</Link>}
      />
      <div className="mt-10"><ExperienceForm /></div>
    </Container>
  );
}
