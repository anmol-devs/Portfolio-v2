import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MediaGrid } from "@/features/admin/media/components/media-grid";
import { MediaUploadForm } from "@/features/admin/media/components/media-upload-form";
import { AudioUploadForm } from "@/features/admin/media/components/audio-upload-form";
import { requireAdmin } from "@/server/auth/access";
import { isBlobConfigured } from "@/lib/env.server";
import { getMediaCounts, getMediaForAdmin } from "@/server/media/queries";
import { getAudioUploadPrefix } from "@/server/media/audio";
import { cn } from "@/lib/cn";

export const instant = false;

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = params.status === "trash" ? "trash" : "active";
  const query = params.q?.trim() ?? "";
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const [mediaPage, counts] = await Promise.all([
    getMediaForAdmin({ query, status, page: Number.isFinite(requestedPage) ? requestedPage : 1 }),
    getMediaCounts(),
  ]);
  const { items: media, total, page, pageCount, pageSize } = mediaPage;
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(total, page * pageSize);
  const pageHref = (targetPage: number) => {
    const next = new URLSearchParams();
    if (status === "trash") next.set("status", "trash");
    if (query) next.set("q", query);
    if (targetPage > 1) next.set("page", String(targetPage));
    const queryString = next.toString();
    return queryString ? `/admin/media?${queryString}` : "/admin/media";
  };
  const pageLinks: Array<number | "ellipsis"> = pageCount <= 7
    ? Array.from({ length: pageCount }, (_, index) => index + 1)
    : Array.from(new Set([
        1,
        ...(page > 4 ? ["ellipsis" as const] : []),
        ...Array.from({ length: 3 }, (_, index) => page - 1 + index).filter((item) => item > 1 && item < pageCount),
        ...(page < pageCount - 3 ? ["ellipsis" as const] : []),
        pageCount,
      ]));

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Content management"
        title="Media library."
        description="Upload validated images, PDFs and audio, manage alt text and references, and move unused assets through reversible trash."
      />

      {params.error === "in-use" ? (
        <p role="alert" className="mt-6 rounded-xl border border-red-400/40 px-4 py-3 text-sm text-red-200">
          This media asset is still referenced. Remove its references before moving it to trash.
        </p>
      ) : null}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(14rem,0.42fr)]">
        <section className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
          <h2 className="font-geist text-lg font-semibold text-ink">Image and PDF upload</h2>
          <p className="mt-1 text-xs leading-5 text-ink-muted">JPEG, PNG, WebP, AVIF or PDF. Files are limited to 4 MB for reliable server uploads.</p>
          <div className="mt-5"><MediaUploadForm configured={isBlobConfigured()} /></div>
        </section>
        <section className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
          <h2 className="font-geist text-lg font-semibold text-ink">Audio upload</h2>
          <p className="mt-1 text-xs leading-5 text-ink-muted">MP3 or M4A up to 25 MB. Large files bypass the server request limit with a direct browser-to-Blob upload.</p>
          <div className="mt-5"><AudioUploadForm configured={isBlobConfigured()} storagePrefix={getAudioUploadPrefix()} /></div>
        </section>
        <section className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6 lg:col-span-2 xl:col-span-1">
          <h2 className="font-geist text-lg font-semibold text-ink">Library</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-canvas p-4"><dt className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">Active</dt><dd className="mt-2 font-geist text-3xl font-semibold tracking-[-0.04em] text-ink">{counts.active}</dd></div>
            <div className="rounded-xl border border-white/10 bg-canvas p-4"><dt className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">Trash</dt><dd className="mt-2 font-geist text-3xl font-semibold tracking-[-0.04em] text-ink">{counts.trash}</dd></div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-ink-muted">Referenced media is protected from trash. Restoring is always available from the trash view.</p>
        </section>
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Link href="/admin/media" className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors ${status === "active" ? "border-ink bg-surface text-ink" : "border-line text-ink-muted hover:text-ink"}`}>Active</Link>
          <Link href="/admin/media?status=trash" className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors ${status === "trash" ? "border-ink bg-surface text-ink" : "border-line text-ink-muted hover:text-ink"}`}>Trash</Link>
        </div>
        <form action="/admin/media" className="flex w-full min-w-0 items-end gap-2 sm:w-auto">
          <input type="hidden" name="status" value={status} />
          <label htmlFor="media-search" className="sr-only">Search media</label>
          <input id="media-search" name="q" defaultValue={query} placeholder="Search filename or alt text" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none placeholder:text-ink-muted/60 sm:w-52 sm:flex-none" />
          <button type="submit" className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">Search</button>
        </form>
      </div>
      <div className="mt-5"><MediaGrid media={media} returnStatus={status} /></div>
      {total > 0 ? (
        <nav aria-label="Media library pages" className="mt-6 flex flex-col gap-3 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-muted">Showing {firstItem}–{lastItem} of {total} {status === "trash" ? "trashed" : "active"} assets</p>
          {pageCount > 1 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {page <= 1 ? (
                <button type="button" disabled aria-label="Previous page" className="grid size-10 place-items-center rounded-full border border-white/10 text-ink-muted opacity-35">
                  <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
                </button>
              ) : (
                <Link
                  href={pageHref(page - 1)}
                  aria-label="Previous page"
                  className="grid size-10 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:border-white/25 hover:text-ink"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
                </Link>
              )}
              {pageLinks.map((item, index) => item === "ellipsis" ? (
                <span key={`ellipsis-${index}`} aria-hidden="true" className="grid size-8 place-items-center text-xs text-ink-muted">…</span>
              ) : (
                <Link
                  key={item}
                  href={pageHref(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  className={cn(
                    "grid size-10 place-items-center rounded-full border font-mono text-xs transition-colors",
                    item === page ? "border-paper bg-paper text-paper-ink" : "border-white/10 text-ink-muted hover:border-white/25 hover:text-ink",
                  )}
                >
                  {item}
                </Link>
              ))}
              {page >= pageCount ? (
                <button type="button" disabled aria-label="Next page" className="grid size-10 place-items-center rounded-full border border-white/10 text-ink-muted opacity-35">
                  <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
                </button>
              ) : (
                <Link
                  href={pageHref(page + 1)}
                  aria-label="Next page"
                  className="grid size-10 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:border-white/25 hover:text-ink"
                >
                  <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
                </Link>
              )}
            </div>
          ) : null}
        </nav>
      ) : null}
    </AdminContainer>
  );
}
