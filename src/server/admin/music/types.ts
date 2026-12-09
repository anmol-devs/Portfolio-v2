import type { MusicLanguage } from "@/config/music";

export type MusicTrackAdminData = {
  id: string;
  title: string;
  artist: string;
  language: MusicLanguage;
  coverMediaId: string;
  audioMediaId: string;
  coverUrl?: string;
  audioUrl?: string;
  coverFileName?: string;
  audioFileName?: string;
  durationSeconds?: number;
  order: number;
  isPublished: boolean;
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

export type MusicLanguageFilter = "all" | MusicLanguage;
