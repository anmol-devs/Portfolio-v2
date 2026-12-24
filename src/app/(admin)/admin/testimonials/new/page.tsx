import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { TestimonialForm } from "@/features/admin/content/components/testimonial-form";
import { isBlobConfigured } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getProjectCoverOptions } from "@/server/admin/content/queries";

export const instant = false;

export default async function NewTestimonialPage() {
  await requireAdmin();
  const avatarOptions = await getProjectCoverOptions();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Testimonials"
        title="New testimonial."
        description="Add an author, optional role and company, rich quote, optional avatar, and visibility."
        actions={
          <Link href="/admin/testimonials" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">
            Back to testimonials
          </Link>
        }
      />
      <div className="mt-6">
        <TestimonialForm avatarOptions={avatarOptions} uploadEnabled={isBlobConfigured()} />
      </div>
    </AdminContainer>
  );
}
