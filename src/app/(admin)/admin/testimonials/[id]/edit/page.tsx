import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { TestimonialForm } from "@/features/admin/content/components/testimonial-form";
import { isBlobConfigured } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getProjectCoverOptions, getTestimonialForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [testimonial, avatarOptions] = await Promise.all([getTestimonialForAdmin(id), getProjectCoverOptions()]);
  if (!testimonial) notFound();

  const meta = [testimonial.authorRole, testimonial.authorCompany].filter(Boolean).join(" · ");

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Testimonials"
        title={testimonial.authorName}
        description={meta || "Edit this testimonial's quote, avatar, visibility and ordering."}
        actions={
          <Link href="/admin/testimonials" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">
            Back to testimonials
          </Link>
        }
      />
      <div className="mt-6">
        <TestimonialForm testimonial={testimonial} avatarOptions={avatarOptions} uploadEnabled={isBlobConfigured()} />
      </div>
      <AdminPanel
        title="Delete testimonial"
        description="Permanent deletion removes this testimonial from the admin and the homepage Kind words wall."
        className="mt-6 border-red-400/20"
      >
        <DoubleApprovalDelete
          entityType="testimonial"
          entityId={testimonial.id}
          entityTitle={testimonial.authorName}
          description={`Permanently delete the testimonial from ${testimonial.authorName}? The homepage refreshes immediately.`}
          redirectTo="/admin/testimonials"
          triggerLabel="Delete this testimonial"
        />
      </AdminPanel>
    </AdminContainer>
  );
}
