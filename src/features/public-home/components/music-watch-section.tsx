import { PublicContainer } from "@/components/ui/public-container";
import { LiveWatchFace } from "@/features/public-home/components/live-watch-face";
import { MusicPlayerCard } from "@/features/public-home/components/music-player-card";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { MusicPlaylistView } from "@/features/public-home/types";

function MusicIntro({ intro }: { intro: string }) {
  const trimmed = intro.trim();
  const sentenceMatch = trimmed.match(/^(.+?[.!?])(?:\s+|$)([\s\S]*)$/);
  const firstSentence = sentenceMatch?.[1] ?? trimmed;
  const rest = sentenceMatch?.[2]?.trim() ?? "";
  const lastWordMatch = rest.match(/^(.*?)([\p{L}\p{N}’'-]+)([.!?]?)$/u);

  return (
    <div className="editorial-prose">
      <p className="mt-2 max-w-[42rem] text-sm leading-6 sm:text-base">
        <span className="prose-emphasis">{firstSentence}</span>
        {rest ? (
          <>
            {" "}
            {lastWordMatch ? (
              <>
                {lastWordMatch[1]}
                <span className="prose-emphasis underline decoration-white/35 decoration-dashed decoration-1 underline-offset-4">{lastWordMatch[2]}</span>
                {lastWordMatch[3]}
              </>
            ) : rest}
          </>
        ) : null}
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
  intro: string;
  playlists: readonly MusicPlaylistView[];
}) {
  return (
    <section aria-labelledby="music-heading" id="music" className="scroll-mt-6 pb-8 pt-6 sm:pb-10 sm:pt-8">
      <PublicContainer>
        <SectionHeading id="music-heading" title={title} />
        <MusicIntro intro={intro} />

        <div className="mt-8 grid gap-7 sm:mt-9 lg:grid-cols-[minmax(0,27rem)_280px] lg:items-center lg:justify-between">
          <MusicPlayerCard playlists={playlists} />
          <div className="justify-self-center lg:justify-self-end">
            <LiveWatchFace />
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
