import { PublicContainer } from "@/components/ui/public-container";
import { RichText } from "@/components/ui/rich-text";
import { LiveWatchFace } from "@/features/public-home/components/live-watch-face";
import { MusicPlayerCard } from "@/features/public-home/components/music-player-card";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { MusicPlaylistView } from "@/features/public-home/types";
import { legacyMusicIntroRichText, type RichText as RichTextValue } from "@/lib/rich-text";

function MusicIntro({ intro }: { intro: string | RichTextValue }) {
  const rich = typeof intro === "string" ? legacyMusicIntroRichText(intro) : intro;
  return (
    <div className="editorial-prose">
      <p className="mt-2 max-w-[42rem] text-sm leading-6 sm:text-base">
        <RichText value={rich} />
      </p>
    </div>
  );
}

export function MusicWatchSection({
  title,
  intro,
  playlists,
}: {
  title: string;
  intro: string | RichTextValue;
  playlists: readonly MusicPlaylistView[];
}) {
  return (
    <section aria-labelledby="music-heading" id="music" className="scroll-mt-6 pb-8 pt-6 sm:pb-10 sm:pt-8">
      <PublicContainer>
        <SectionHeading id="music-heading" title={title} />
        <MusicIntro intro={intro} />

        <div className="mt-8 grid gap-7 sm:mt-9 lg:grid-cols-[minmax(0,27rem)_280px] lg:items-center lg:justify-between">
          <div className="mx-auto w-[90%] max-w-[19.35rem] sm:w-full sm:max-w-[27rem] lg:max-w-none">
            <MusicPlayerCard playlists={playlists} />
          </div>
          <div className="justify-self-center lg:justify-self-end">
            <LiveWatchFace />
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
