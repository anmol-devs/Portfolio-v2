import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ExperienceForm } from "@/features/admin/content/components/experience-form";
import { requireAdmin } from "@/server/auth/access";
import { getExperienceForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function EditExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const experience = await getExperienceForAdmin(id);
  if (!experience) notFound();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Experience"
        title={experience.role}
        description={`${experience.company} · ${experience.isCurrent ? "Current role" : `${experience.startDate} to ${experience.endDate}`}`}
        actions={<Link href="/admin/experience" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Back to experience</Link>}
      />
      <div className="mt-6"><ExperienceForm experience={experience} /></div>
      <AdminPanel title="Delete experience" description="Permanent deletion removes this entry from the admin and public timeline." className="mt-6 border-red-400/20">
        <DoubleApprovalDelete
          entityType="experience"
          entityId={experience.id}
          entityTitle={experience.role}
          description={`Permanently delete the ${experience.role} role at ${experience.company}? The public timeline refreshes immediately.`}
          redirectTo="/admin/experience"
          triggerLabel="Delete this experience"
        />
      </AdminPanel>
    </AdminContainer>
  );
}
