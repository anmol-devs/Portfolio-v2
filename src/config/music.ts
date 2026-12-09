export const MUSIC_LANGUAGES = ["punjabi", "hindi"] as const;

export type MusicLanguage = (typeof MUSIC_LANGUAGES)[number];

export const MUSIC_LANGUAGE_LABELS: Record<MusicLanguage, string> = {
  punjabi: "Punjabi Songs",
  hindi: "Hindi Songs",
};

export const DEFAULT_MUSIC_TITLE = "Good work needs rhythm.";
export const DEFAULT_MUSIC_INTRO = "Music keeps me in flow; Jaipur time keeps me grounded.";

export const LIKED_MUSIC_STORAGE_KEY = "portfolio:liked-music-tracks";
