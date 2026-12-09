import Link from "next/link";
import { AudioLines, ImageIcon, Music2 } from "lucide-react";
import { MUSIC_LANGUAGES, MUSIC_LANGUAGE_LABELS } from "@/config/music";
import { ConfirmSubmitButton } from "@/features/admin/content/components/confirm-submit-button";
import { deleteMusicTrackAction, moveMusicTrackAction } from "@/server/admin/music/actions";
import type { MusicLanguageFilter, MusicTrackAdminData } from "@/server/admin/music/types";
import { formatMusicDuration } from "@/lib/music-duration";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(value));
}

function languageGroups(tracks: MusicTrackAdminData[], filter: MusicLanguageFilter) {
  return MUSIC_LANGUAGES
    .filter((language) => filter === "all" || language === filter)
    .map((language) => ({
      language,
      tracks: tracks.filter((track) => track.language === language),
    }));
}

export function MusicTracksTable({ tracks, filter }: { tracks: MusicTrackAdminData[]; filter: MusicLanguageFilter }) {
  if (tracks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
        <p className="text-lg font-medium text-ink">No tracks in this playlist.</p>
        <p className="mt-2 text-sm text-ink-muted">Create a track or run the music seed to restore the supplied catalogue.</p>
        <Link href="/admin/music/new" className="mt-5 inline-flex rounded-full bg-paper px-5 py-2.5 text-sm font-semibold text-paper-ink">
          Create track
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {languageGroups(tracks, filter).map(({ language, tracks: languageTracks }) => (
        <section key={language} aria-labelledby={`music-${language}-heading`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id={`music-${language}-heading`} className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Music2 aria-hidden="true" className="size-4 text-ink-muted" />
              {MUSIC_LANGUAGE_LABELS[language]}
            </h2>
            <span className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">{languageTracks.length} tracks</span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line/70 bg-surface">
            <table className="w-full min-w-[62rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-ink-muted">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Track</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Media</th>
                  <th className="px-4 py-3 font-medium">Publication</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {languageTracks.map((track, index) => (
                  <tr key={track.id} className="border-b border-line/40 last:border-0">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <span className="w-5 font-mono text-xs text-ink-muted">{String(index + 1).padStart(2, "0")}</span>
                        <div className="flex gap-1">
                          <form action={moveMusicTrackAction}>
                            <input type="hidden" name="trackId" value={track.id} />
                            <input type="hidden" name="direction" value="up" />
                            <button type="submit" disabled={index === 0} aria-label={`Move ${track.title} up`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↑</button>
                          </form>
                          <form action={moveMusicTrackAction}>
                            <input type="hidden" name="trackId" value={track.id} />
                            <input type="hidden" name="direction" value="down" />
                            <button type="submit" disabled={index === languageTracks.length - 1} aria-label={`Move ${track.title} down`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↓</button>
                          </form>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <Link href={`/admin/music/${track.id}/edit`} className="font-medium text-ink underline-offset-4 hover:underline">{track.title}</Link>
                      <p className="mt-1 text-xs text-ink-muted">{track.artist}</p>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-ink-muted">{formatMusicDuration(track.durationSeconds) ?? "Not read"}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 font-mono text-[0.55rem] uppercase tracking-[0.08em] ${track.coverUrl ? "border-success/40 text-success" : "border-line text-ink-muted"}`}>
                          <ImageIcon aria-hidden="true" className="size-3" /> Cover {track.coverUrl ? "ready" : "fallback"}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 font-mono text-[0.55rem] uppercase tracking-[0.08em] ${track.audioUrl ? "border-success/40 text-success" : "border-accent/40 text-accent"}`}>
                          <AudioLines aria-hidden="true" className="size-3" /> Audio {track.audioUrl ? "ready" : "missing"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`rounded-full border px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] ${track.isPublished ? "border-success/40 text-success" : "border-line text-ink-muted"}`}>
                        {track.isPublished ? "published" : "unpublished"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-ink-muted">{formatDate(track.updatedAt)}</td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-4">
                        <Link href={`/admin/music/${track.id}/edit`} className="inline-flex min-h-11 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link>
                        <form action={deleteMusicTrackAction}>
                          <input type="hidden" name="trackId" value={track.id} />
                          <ConfirmSubmitButton message={`Delete ${track.title} by ${track.artist}? Media remains in the library.`}>Delete</ConfirmSubmitButton>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
