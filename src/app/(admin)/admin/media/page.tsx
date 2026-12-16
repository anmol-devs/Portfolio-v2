import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MediaGrid } from "@/features/admin/media/components/media-grid";
import { MediaUploadForm } from "@/features/admin/media/components/media-upload-form";
import { AudioUploadForm } from "@/features/admin/media/components/audio-upload-form";
import { requireAdmin } from "@/server/auth/access";
import { isBlobConfigured } from "@/lib/env.server";
import { getMediaCounts, getMediaForAdmin } from "@/server/media/queries";
import { getAudioUploadPrefix } from "@/server/media/audio";

export const instant = false;

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = params.status === "trash" ? "trash" : "active";
  const query = params.q?.trim() ?? "";
  const [media, counts] = await Promise.all([getMediaForAdmin({ query, status }), getMediaCounts()]);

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

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,0.72fr)_minmax(20rem,0.38fr)]">
        <div className="space-y-5">
          <section className="rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
            <h2 className="font-geist text-lg font-semibold text-ink">Image and PDF upload</h2>
            <p className="mt-1 text-xs leading-5 text-ink-muted">JPEG, PNG, WebP, AVIF or PDF. Files are limited to 4 MB for reliable server uploads.</p>
            <div className="mt-5"><MediaUploadForm configured={isBlobConfigured()} /></div>
          </section>
          <section className="rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
            <h2 className="font-geist text-lg font-semibold text-ink">Audio upload</h2>
            <p className="mt-1 text-xs leading-5 text-ink-muted">MP3 or M4A up to 25 MB. Large files bypass the server request limit with a direct browser-to-Blob upload.</p>
            <div className="mt-5"><AudioUploadForm configured={isBlobConfigured()} storagePrefix={getAudioUploadPrefix()} /></div>
          </section>
        </div>
        <section className="rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
          <h2 className="font-geist text-lg font-semibold text-ink">Library</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-canvas p-4"><dt className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">Active</dt><dd className="mt-2 font-geist text-3xl font-semibold tracking-[-0.04em] text-ink">{counts.active}</dd></div>
            <div className="rounded-xl border border-white/10 bg-canvas p-4"><dt className="font-mono text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">Trash</dt><dd className="mt-2 font-geist text-3xl font-semibold tracking-[-0.04em] text-ink">{counts.trash}</dd></div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-ink-muted">Referenced media is protected from trash. Restoring is always available from the trash view.</p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <Link href="/admin/media" className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${status === "active" ? "border-ink text-ink" : "border-line text-ink-muted"}`}>Active</Link>
          <Link href="/admin/media?status=trash" className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${status === "trash" ? "border-ink text-ink" : "border-line text-ink-muted"}`}>Trash</Link>
        </div>
        <form action="/admin/media" className="flex items-end gap-2">
          <input type="hidden" name="status" value={status} />
          <label htmlFor="media-search" className="sr-only">Search media</label>
          <input id="media-search" name="q" defaultValue={query} placeholder="Search filename or alt text" className="min-h-11 w-52 rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none" />
          <button type="submit" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Search</button>
        </form>
      </div>
      <div className="mt-5"><MediaGrid media={media} returnStatus={status} /></div>
    </AdminContainer>
  );
}
