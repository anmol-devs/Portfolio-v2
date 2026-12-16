export const DEFAULT_MUSIC_TITLE = "Good work needs rhythm.";
export const DEFAULT_MUSIC_INTRO = "Music keeps me in flow. Time reminds me of the goal.";
export const LEGACY_MUSIC_LANGUAGE_ORDER = ["punjabi", "hindi"] as const;

export const LIKED_MUSIC_STORAGE_KEY = "portfolio:liked-music-tracks";

export function formatMusicLanguageLabel(key: string) {
  const cleaned = key.trim().replace(/[-_]+/g, " ").replace(/\s+/g, " ");
  if (!cleaned) return "Playlist";
  const titled = cleaned.replace(/\b[a-z]/g, (character) => character.toUpperCase());
  return /songs?$/i.test(titled) ? titled : `${titled} Songs`;
}
