import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MusicLanguageFilter } from "@/features/admin/music/components/music-language-filter";
import { MusicTracksTable } from "@/features/admin/music/components/music-tracks-table";
import { requireAdmin } from "@/server/auth/access";
import { getMusicLanguagesForAdmin, getMusicTracksForAdmin } from "@/server/admin/music/queries";

export const instant = false;

export default async function AdminMusicPage({ searchParams }: { searchParams: Promise<{ language?: string; error?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const [tracks, languages] = await Promise.all([getMusicTracksForAdmin(), getMusicLanguagesForAdmin()]);
  const filter = params.language && languages.some((language) => language.key === params.language) ? params.language : "all";
  const filtered = filter === "all" ? tracks : tracks.filter((track) => track.language === filter);
  const audioReady = tracks.filter((track) => Boolean(track.audioUrl)).length;
  const lyricsReady = tracks.filter((track) => track.hasLyrics).length;
  const defaultTrack = tracks.find((track) => track.isDefault);
  const errorMessage = params.error === "default-unpublished" ? "Publish a track before making it the default." : "";

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Music"
        title="Music."
        description="Manage playlist languages, default playback, track order, covers, licensed audio, and synchronized LRC lyrics. Durations are read from uploaded audio."
        actions={
          <>
            <Link href="/admin/music/languages" className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">Manage languages</Link>
            <Link href="/admin/music/new" className="inline-flex min-h-10 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink transition-opacity hover:opacity-90">New track</Link>
          </>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ["Total tracks", tracks.length, `${languages.length} languages`],
          ["Audio ready", audioReady, `${tracks.length - audioReady} awaiting audio`],
          ["Lyrics ready", lyricsReady, "timed LRC attached"],
          ["Default track", defaultTrack?.title ?? "First published", defaultTrack ? `${defaultTrack.artist} · ${defaultTrack.language}` : "fallback order"],
        ].map(([label, value, note], index) => (
          <div key={String(label)} className={index === 3 ? "min-w-0 rounded-[24px] border border-white/10 bg-[#101010] p-4 sm:p-5" : "min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-4 sm:p-5"}>
            <p className="font-mono text-[0.54rem] uppercase leading-4 tracking-[0.12em] text-ink-muted sm:text-[0.58rem] sm:tracking-[0.14em]">{label}</p>
            <p className={`mt-3 font-geist font-semibold leading-none tracking-[-0.04em] text-ink ${index === 3 ? "truncate text-xl sm:text-2xl" : "text-2xl sm:text-3xl"}`} title={typeof value === "string" ? value : undefined}>{value}</p>
            <p className="mt-2 truncate text-[11px] leading-4 text-ink-muted sm:text-xs sm:leading-5">{note}</p>
          </div>
        ))}
      </div>

      {errorMessage ? <p role="alert" className="mt-5 rounded-2xl border border-red-400/30 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{errorMessage}</p> : null}

      <div className="mt-5"><MusicLanguageFilter languages={languages} filter={filter} /></div>
      <div className="mt-5"><MusicTracksTable tracks={filtered} languages={languages} filter={filter} /></div>
    </AdminContainer>
  );
}
