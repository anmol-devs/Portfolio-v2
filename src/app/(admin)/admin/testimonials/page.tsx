import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { TestimonialsTable } from "@/features/admin/content/components/testimonials-table";
import { requireAdmin } from "@/server/auth/access";
import { getTestimonialsForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminTestimonialsPage() {
  await requireAdmin();
  const testimonials = await getTestimonialsForAdmin();
  const visible = testimonials.filter((testimonial) => testimonial.isVisible).length;

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Content management"
        title="Testimonials."
        description="Manage the quotes, author details, avatars, visibility and order shown on the homepage Kind words wall."
        actions={
          <Link href="/admin/testimonials/new" className="inline-flex min-h-10 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">
            New testimonial
          </Link>
        }
      />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:max-w-sm">
        {[["Visible", visible], ["Hidden", testimonials.length - visible]].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-4 sm:p-5">
            <p className="font-mono text-[0.54rem] uppercase tracking-[0.12em] text-ink-muted sm:text-[0.58rem]">{label}</p>
            <p className="mt-3 font-geist text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-3xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5">
        <TestimonialsTable testimonials={testimonials} />
      </div>
    </AdminContainer>
  );
}
