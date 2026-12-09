import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MusicTracksTable } from "@/features/admin/music/components/music-tracks-table";
import { getMusicTracksForAdmin } from "@/server/admin/music/queries";
import type { MusicLanguageFilter } from "@/server/admin/music/types";
import { MUSIC_LANGUAGES, MUSIC_LANGUAGE_LABELS } from "@/config/music";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function AdminMusicPage({
  searchParams,
}: {
  searchParams: Promise<{ language?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const filter: MusicLanguageFilter = MUSIC_LANGUAGES.find((language) => language === params.language) ?? "all";
  const tracks = await getMusicTracksForAdmin();
  const filtered = filter === "all" ? tracks : tracks.filter((track) => track.language === filter);
  const counts = MUSIC_LANGUAGES.map((language) => ({
    language,
    count: tracks.filter((track) => track.language === language).length,
  }));
  const missingAudio = tracks.filter((track) => !track.audioUrl).length;

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Content management"
        title="Music."
        description="Manage the supplied Punjabi and Hindi playlists, attach licensed audio and artwork, and order tracks without changing their names or artists."
        actions={<Link href="/admin/music/new" className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink transition-colors hover:bg-paper/90">New track</Link>}
      />

      <div className="mt-8 grid gap-3 sm:max-w-2xl sm:grid-cols-3">
        {counts.map(({ language, count }) => (
          <div key={language} className="rounded-2xl border border-line/70 bg-surface p-4">
            <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{MUSIC_LANGUAGE_LABELS[language]}</p>
            <p className="mt-2 font-display text-3xl text-ink">{count}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-accent/30 bg-accent/5 p-4">
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">Awaiting audio</p>
          <p className="mt-2 font-display text-3xl text-ink">{missingAudio}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/music" className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${filter === "all" ? "border-ink text-ink" : "border-line text-ink-muted"}`}>All</Link>
          {MUSIC_LANGUAGES.map((language) => (
            <Link key={language} href={`/admin/music?language=${language}`} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${filter === language ? "border-ink text-ink" : "border-line text-ink-muted"}`}>
              {MUSIC_LANGUAGE_LABELS[language]}
            </Link>
          ))}
        </div>
        {missingAudio > 0 ? (
          <p className="text-xs leading-5 text-ink-muted">Playback stays disabled until licensed files are attached.</p>
        ) : null}
      </div>

      <div className="mt-5"><MusicTracksTable tracks={filtered} filter={filter} /></div>
    </Container>
  );
}
