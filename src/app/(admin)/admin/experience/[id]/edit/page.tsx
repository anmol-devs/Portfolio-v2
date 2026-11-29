import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ConfirmSubmitButton } from "@/features/admin/content/components/confirm-submit-button";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ExperienceForm } from "@/features/admin/content/components/experience-form";
import { requireAdmin } from "@/server/auth/access";
import { deleteExperienceAction } from "@/server/admin/content/actions";
import { getExperienceForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function EditExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const experience = await getExperienceForAdmin(id);
  if (!experience) notFound();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Experience"
        title={experience.role}
        description={`${experience.company} · ${experience.isCurrent ? "Current role" : `${experience.startDate} to ${experience.endDate}`}`}
        actions={<Link href="/admin/experience" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Back to experience</Link>}
      />
      <div className="mt-10"><ExperienceForm experience={experience} /></div>
      <AdminPanel title="Delete experience" description="Permanent deletion removes this entry from the admin and public timeline." className="mt-8 border-red-400/30">
        <form action={deleteExperienceAction}>
          <input type="hidden" name="experienceId" value={experience.id} />
          <ConfirmSubmitButton message={`Delete the ${experience.role} role at ${experience.company}?`}>Delete this experience</ConfirmSubmitButton>
        </form>
      </AdminPanel>
    </Container>
  );
}
