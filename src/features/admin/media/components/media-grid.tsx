import Image from "next/image";
import { FileText, ImageIcon, Link2, Music2 } from "lucide-react";
import { formatMusicDuration } from "@/lib/music-duration";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { MediaAltForm } from "@/features/admin/media/components/media-alt-form";
import { restoreMediaAction } from "@/server/media/actions";
import type { MediaAdminData } from "@/server/media/types";

function formatBytes(value: number) {
  if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaGrid({ media, returnStatus }: { media: MediaAdminData[]; returnStatus: "active" | "trash" }) {
  if (media.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-white/12 bg-surface p-10 text-center">
        <p className="font-geist text-lg font-semibold text-ink">{returnStatus === "active" ? "No media yet." : "Trash is empty."}</p>
        <p className="mt-2 text-sm text-ink-muted">{returnStatus === "active" ? "Upload an image or document to begin." : "Trashed media will appear here."}</p>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
      {media.map((asset) => {
        const inUse = asset.references.length > 0;
        const duration = formatMusicDuration(asset.durationSeconds);
        return (
          <article key={asset.id} className="flex h-full min-w-0 flex-col rounded-[24px] border border-white/[0.08] bg-surface p-4">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-canvas">
              {asset.kind === "image" ? (
                <Image
                  src={asset.url}
                  alt={asset.altText}
                  width={asset.width ?? 1200}
                  height={asset.height ?? 750}
                  className="h-full w-full object-cover"
                  sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
                />
              ) : asset.kind === "document" ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-ink-muted">
                  <FileText aria-hidden="true" className="size-10" strokeWidth={1.3} />
                  <span className="font-mono text-[0.6rem] uppercase tracking-[0.12em]">PDF document</span>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-ink-muted">
                  <div aria-hidden="true" className="flex h-14 items-end gap-1">
                    {[18, 32, 24, 46, 30, 55, 38, 22, 44, 28, 36, 20, 49, 26, 40, 30].map((height, index) => (
                      <span key={index} className="w-1 rounded-full bg-focus/70" style={{ height: `${height}%` }} />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.12em]"><Music2 aria-hidden="true" className="size-4" /> Audio {duration ? `· ${duration}` : ""}</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">
                {asset.kind === "image" ? <ImageIcon aria-hidden="true" className="size-3" /> : asset.kind === "document" ? <FileText aria-hidden="true" className="size-3" /> : <Music2 aria-hidden="true" className="size-3" />}
                {asset.kind}
              </span>
              {asset.references.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-accent">
                  <Link2 aria-hidden="true" className="size-3" /> In use
                </span>
              ) : null}
            </div>

            <h2 className="mt-3 break-words text-sm font-medium text-ink">{asset.fileName}</h2>
            <p className="mt-1 font-mono text-[0.62rem] text-ink-muted">
              {formatBytes(asset.sizeBytes)}
              {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
              {duration ? ` · ${duration}` : ""}
              {` · ${new Date(asset.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`}
            </p>

            {asset.references.length > 0 ? (
              <ul className="mt-3 space-y-1 text-xs leading-5 text-ink-muted">
                {asset.references.map((reference) => <li key={reference}>{reference}</li>)}
              </ul>
            ) : null}

            {asset.kind === "image" ? <MediaAltForm id={asset.id} altText={asset.altText} required /> : null}

            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <a href={asset.kind === "image" ? asset.url : asset.downloadUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs text-ink-muted underline underline-offset-4 hover:text-ink">
                {asset.kind === "image" ? "Open image" : asset.kind === "document" ? "Download PDF" : "Download audio"}
              </a>
              {asset.status === "active" ? (
                inUse ? (
                  <span className="text-xs text-ink-muted">Remove references before trashing</span>
                ) : (
                  <DoubleApprovalDelete
                    entityType="media"
                    entityId={asset.id}
                    entityTitle={asset.fileName}
                    description={`Move ${asset.fileName} to the Media Library trash? It will remain restorable from the Trash view.`}
                    triggerLabel="Move to trash"
                  />
                )
              ) : (
                <form action={restoreMediaAction}>
                  <input type="hidden" name="mediaId" value={asset.id} />
                  <button type="submit" className="inline-flex min-h-11 items-center text-xs text-success underline underline-offset-4">Restore media</button>
                </form>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
