import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, AudioLines, FileMusic, ImageIcon, Music2, Star } from "lucide-react";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { moveMusicTrackAction, setDefaultMusicTrackAction } from "@/server/admin/music/actions";
import type { MusicLanguageAdminData, MusicTrackAdminData } from "@/server/admin/music/types";
import { formatMusicDuration } from "@/lib/music-duration";
import { cn } from "@/lib/cn";

function TrackCover({ track }: { track: MusicTrackAdminData }) {
  if (track.coverUrl) {
    return <span className="relative block size-14 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-canvas"><Image src={track.coverUrl} alt="" fill sizes="64px" className="object-cover" /></span>;
  }
  return <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-white/10 bg-canvas text-ink-muted"><Music2 aria-hidden="true" className="size-5" strokeWidth={1.7} /></span>;
}

function Badge({ ready, children, icon: Icon }: { ready: boolean; children: React.ReactNode; icon?: React.ComponentType<{ className?: string; strokeWidth?: number }> }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[0.55rem] uppercase tracking-[0.08em]", ready ? "border-success/30 text-success" : "border-white/12 text-ink-muted")}>
      {Icon ? <Icon aria-hidden="true" className="size-3" strokeWidth={1.8} /> : null}
      {children}
    </span>
  );
}

export function MusicTracksTable({ tracks, languages, filter }: { tracks: MusicTrackAdminData[]; languages: MusicLanguageAdminData[]; filter: string }) {
  const groups = languages
    .filter((language) => filter === "all" || language.key === filter)
    .map((language) => ({
      language,
      tracks: tracks.filter((track) => track.language === language.key).sort((left, right) => left.order - right.order),
    }))
    .filter((group) => group.tracks.length > 0);

  if (groups.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-white/12 bg-surface p-10 text-center">
        <p className="font-geist text-lg font-semibold text-ink">No tracks in this playlist.</p>
        <p className="mt-2 text-sm text-ink-muted">Create a track or change the language filter.</p>
        <Link href="/admin/music/new" className="mt-5 inline-flex h-10 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">New track</Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map(({ language, tracks: languageTracks }) => (
        <section key={language.key} aria-labelledby={`music-${language.key}-heading`} className="overflow-hidden rounded-[24px] border border-white/[0.08] bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <h2 id={`music-${language.key}-heading`} className="font-geist text-base font-semibold tracking-[-0.02em] text-ink">{language.label}</h2>
              <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.1em] text-ink-muted">{languageTracks.length} tracks</span>
              {!language.isVisible ? <span className="rounded-full border border-accent/30 px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.1em] text-accent">Hidden</span> : null}
            </div>
            <Link href={`/admin/music?language=${encodeURIComponent(language.key)}`} className="text-xs text-ink-muted underline underline-offset-4 hover:text-ink">Filter playlist</Link>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {languageTracks.map((track, index) => (
              <article key={track.id} className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1.4fr)_auto_auto] lg:items-center">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="w-5 shrink-0 font-mono text-[0.6rem] text-ink-muted">{String(index + 1).padStart(2, "0")}</span>
                  <TrackCover track={track} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/music/${track.id}/edit`} className="truncate font-medium text-ink underline-offset-4 hover:underline">{track.title}</Link>
                      {track.isDefault ? <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 text-[0.55rem] font-semibold text-paper-ink"><Star aria-hidden="true" className="size-2.5" fill="currentColor" />Default</span> : null}
                    </div>
                    <p className="mt-1 truncate text-xs text-ink-muted">{track.artist}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge ready={Boolean(track.audioUrl)} icon={AudioLines}>Audio {track.audioUrl ? "ready" : "missing"}</Badge>
                      <Badge ready={track.hasLyrics} icon={FileMusic}>Lyrics {track.hasLyrics ? track.lyricsLineCount : "none"}</Badge>
                      <Badge ready={Boolean(track.coverUrl)} icon={ImageIcon}>Cover {track.coverUrl ? "ready" : "fallback"}</Badge>
                      <Badge ready={track.isPublished}>{track.isPublished ? "Published" : "Unpublished"}</Badge>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  <span className="min-w-14 font-mono text-xs text-ink">{formatMusicDuration(track.durationSeconds) ?? "Not read"}</span>
                  <div className="flex gap-1">
                    <form action={moveMusicTrackAction}>
                      <input type="hidden" name="trackId" value={track.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button type="submit" disabled={index === 0} aria-label={`Move ${track.title} up`} className="grid size-8 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-25 hover:text-ink"><ArrowUp aria-hidden="true" className="size-3.5" /></button>
                    </form>
                    <form action={moveMusicTrackAction}>
                      <input type="hidden" name="trackId" value={track.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button type="submit" disabled={index === languageTracks.length - 1} aria-label={`Move ${track.title} down`} className="grid size-8 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-25 hover:text-ink"><ArrowDown aria-hidden="true" className="size-3.5" /></button>
                    </form>
                  </div>
                  {!track.isDefault ? (
                    <form action={setDefaultMusicTrackAction}>
                      <input type="hidden" name="trackId" value={track.id} />
                      <button type="submit" disabled={!track.isPublished} title={track.isPublished ? "Open this track first on the public player" : "Publish the track before making it default"} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 px-3 text-[11px] text-ink-muted transition-colors hover:border-white/25 hover:text-ink disabled:opacity-35">
                        <Star aria-hidden="true" className="size-3" />Make default
                      </button>
                    </form>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 lg:justify-end">
                  <Link href={`/admin/music/${track.id}/edit`} className="inline-flex min-h-9 items-center text-xs text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link>
                  <DoubleApprovalDelete
                    entityType="music-track"
                    entityId={track.id}
                    entityTitle={track.title}
                    description={`Permanently delete ${track.title} by ${track.artist}? The audio and cover images remain in the Media Library.`}
                    redirectTo={`/admin/music?language=${encodeURIComponent(track.language)}`}
                    triggerLabel="Delete"
                  />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
