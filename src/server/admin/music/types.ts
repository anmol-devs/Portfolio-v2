export type MusicTrackAdminData = {
  id: string;
  title: string;
  artist: string;
  language: string;
  coverMediaId: string;
  audioMediaId: string;
  coverUrl?: string;
  audioUrl?: string;
  coverFileName?: string;
  audioFileName?: string;
  durationSeconds?: number;
  order: number;
  isPublished: boolean;
  isDefault: boolean;
  hasLyrics: boolean;
  lyricsLineCount: number;
  lyricsFileName: string;
  updatedAt: string;
};

export type MusicLanguageAdminData = {
  id: string;
  key: string;
  label: string;
  isVisible: boolean;
  order: number;
  trackCount: number;
  updatedAt: string;
};

export type MusicMediaOption = {
  id: string;
  label: string;
  url: string;
  fileName: string;
  durationSeconds?: number;
  sizeBytes: number;
  mimeType: string;
};

export type MusicLanguageFilter = "all" | string;
