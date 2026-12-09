export function formatMusicDuration(seconds?: number | null) {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds) || seconds < 0) return null;
  const rounded = Math.floor(seconds);
  const minutes = Math.floor(rounded / 60);
  const remainingSeconds = String(rounded % 60).padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

export function formatMusicTimeLabel(seconds?: number | null) {
  return formatMusicDuration(seconds) ?? "—:—";
}
