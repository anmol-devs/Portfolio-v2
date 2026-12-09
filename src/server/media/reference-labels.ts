type MusicReferenceTrack = {
  title: string;
  coverMediaId?: { toString(): string } | null;
  audioMediaId?: { toString(): string } | null;
};

export function collectMusicReferenceLabels(tracks: readonly MusicReferenceTrack[]) {
  const labels = new Map<string, string[]>();
  const add = (id: { toString(): string } | null | undefined, label: string) => {
    if (!id) return;
    const key = id.toString();
    labels.set(key, [...(labels.get(key) ?? []), label]);
  };
  for (const track of tracks) {
    add(track.coverMediaId, `Music cover: ${track.title}`);
    add(track.audioMediaId, `Music audio: ${track.title}`);
  }
  return labels;
}
