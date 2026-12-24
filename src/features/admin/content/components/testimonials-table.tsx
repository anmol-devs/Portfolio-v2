import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { AdminBadge } from "@/features/admin/components/admin-badge";
import { moveTestimonialAction } from "@/server/admin/content/actions";
import type { TestimonialAdminData } from "@/server/admin/content/types";

function OrderControls({ testimonial, index, total, mobile = false }: { testimonial: TestimonialAdminData; index: number; total: number; mobile?: boolean }) {
  const buttonClass = mobile
    ? "grid size-10 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:text-ink disabled:opacity-30"
    : "grid size-9 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:text-ink disabled:opacity-30";

  return (
    <div className="flex gap-1">
      <form action={moveTestimonialAction}>
        <input type="hidden" name="testimonialId" value={testimonial.id} />
        <input type="hidden" name="direction" value="up" />
        <button type="submit" disabled={index === 0} aria-label={`Move ${testimonial.authorName} up`} className={buttonClass}>
          <ArrowUp aria-hidden="true" className="size-3.5" />
        </button>
      </form>
      <form action={moveTestimonialAction}>
        <input type="hidden" name="testimonialId" value={testimonial.id} />
        <input type="hidden" name="direction" value="down" />
        <button type="submit" disabled={index === total - 1} aria-label={`Move ${testimonial.authorName} down`} className={buttonClass}>
          <ArrowDown aria-hidden="true" className="size-3.5" />
        </button>
      </form>
    </div>
  );
}

function AuthorPreview({ testimonial, mobile = false }: { testimonial: TestimonialAdminData; mobile?: boolean }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {testimonial.avatarUrl ? (
        <span className="relative size-10 shrink-0 overflow-hidden rounded-full border border-white/10 bg-canvas">
          <Image src={testimonial.avatarUrl} alt="" fill sizes="40px" className="object-cover object-center" />
        </span>
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/10 bg-canvas font-geist text-xs font-semibold text-ink-muted">
          {testimonial.authorName.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="min-w-0">
        <Link
          href={`/admin/testimonials/${testimonial.id}/edit`}
          className={`block break-words font-medium text-ink underline-offset-4 hover:underline ${mobile ? "text-sm" : ""}`}
        >
          {testimonial.authorName}
        </Link>
        {testimonial.authorRole || testimonial.authorCompany ? (
          <p className="mt-0.5 break-words text-xs text-ink-muted">
            {[testimonial.authorRole, testimonial.authorCompany].filter(Boolean).join(" · ")}
          </p>
        ) : null}
        <p className={`mt-1 line-clamp-2 break-words text-xs leading-5 ${mobile ? "text-ink-muted" : "max-w-[30rem] text-ink-muted"}`}>
          {testimonial.quote}
        </p>
      </div>
    </div>
  );
}

export function TestimonialsTable({ testimonials }: { testimonials: TestimonialAdminData[] }) {
  if (testimonials.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-white/12 bg-surface p-8 text-center sm:p-10">
        <p className="font-geist text-lg font-semibold text-ink">No testimonials yet.</p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
          Add the first testimonial to build the Kind words wall on the homepage.
        </p>
        <Link href="/admin/testimonials/new" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">
          Create testimonial
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-[24px] border border-white/[0.08] bg-surface lg:block">
        <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.08] text-xs text-ink-muted">
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Author &amp; quote</th>
              <th className="px-4 py-3 font-medium">Visibility</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {testimonials.map((testimonial, index) => (
              <tr key={testimonial.id} className="border-b border-white/[0.06] last:border-0">
                <td className="px-4 py-4 align-top">
                  <div className="flex items-center gap-2">
                    <span className="w-5 font-mono text-xs text-ink-muted">{String(testimonial.order + 1).padStart(2, "0")}</span>
                    <OrderControls testimonial={testimonial} index={index} total={testimonials.length} />
                  </div>
                </td>
                <td className="px-4 py-4 align-top">
                  <AuthorPreview testimonial={testimonial} />
                </td>
                <td className="px-4 py-4 align-top">
                  <AdminBadge tone={testimonial.isVisible ? "success" : "neutral"} dot>
                    {testimonial.isVisible ? "Visible" : "Hidden"}
                  </AdminBadge>
                </td>
                <td className="px-4 py-4 text-right align-top">
                  <Link
                    href={`/admin/testimonials/${testimonial.id}/edit`}
                    className="inline-flex min-h-11 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:hidden">
        {testimonials.map((testimonial, index) => (
          <article key={testimonial.id} className="min-w-0 rounded-[22px] border border-white/[0.08] bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-canvas font-mono text-[0.62rem] text-ink-muted">
                  {String(testimonial.order + 1).padStart(2, "0")}
                </span>
                <AuthorPreview testimonial={testimonial} mobile />
              </div>
              <AdminBadge tone={testimonial.isVisible ? "success" : "neutral"} dot className="shrink-0">
                {testimonial.isVisible ? "Visible" : "Hidden"}
              </AdminBadge>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.08] pt-3">
              <OrderControls testimonial={testimonial} index={index} total={testimonials.length} mobile />
              <Link
                href={`/admin/testimonials/${testimonial.id}/edit`}
                className="inline-flex h-10 items-center px-2 text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
              >
                Edit
              </Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
