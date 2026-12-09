import { AudioLines } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { LiveWatchFace } from "@/features/public-home/components/live-watch-face";
import { MusicPlayerCard } from "@/features/public-home/components/music-player-card";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { MusicPlaylistView } from "@/features/public-home/types";

export function MusicWatchSection({
  title,
  intro,
  playlists,
}: {
  title: string;
  intro: string;
  playlists: readonly MusicPlaylistView[];
}) {
  return (
    <section aria-labelledby="music-heading" id="music" className="scroll-mt-6 pb-16 pt-10 sm:pb-24 sm:pt-12">
      <PublicContainer>
        <SectionHeading id="music-heading" icon={AudioLines} title={title} />
        <p className="mt-2 max-w-[42rem] text-sm leading-6 text-ink-muted sm:text-base">{intro}</p>

        <div className="mt-8 grid gap-7 sm:mt-9 lg:grid-cols-[minmax(0,25rem)_280px] lg:items-center lg:justify-between">
          <MusicPlayerCard playlists={playlists} />
          <div className="justify-self-center lg:justify-self-end">
            <LiveWatchFace />
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
