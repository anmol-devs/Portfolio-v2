import type { MusicLanguage } from "@/config/music";

export type MusicTrackSeed = {
  language: MusicLanguage;
  title: string;
  artist: string;
  order: number;
};

export const MUSIC_TRACK_CATALOG: readonly MusicTrackSeed[] = [
  { language: "punjabi", title: "Aphrodite", artist: "Arjan Dhillon", order: 0 },
  { language: "punjabi", title: "Sohniye", artist: "Shubh", order: 1 },
  { language: "punjabi", title: "Together", artist: "Shubh", order: 2 },
  { language: "punjabi", title: "Todi Na", artist: "Amrinder Gill", order: 3 },
  { language: "punjabi", title: "Botlan", artist: "Siippyy Gill", order: 4 },
  { language: "punjabi", title: "Ji Madam", artist: "Gippy Grewal", order: 5 },
  { language: "punjabi", title: "Tasalli", artist: "Amrinder Gill", order: 6 },
  { language: "punjabi", title: "Hijra De Saal", artist: "Gagan Kooner", order: 7 },
  { language: "hindi", title: "Tu Chahiye", artist: "Pritam, Atif Aslam", order: 0 },
  { language: "hindi", title: "Mat Aazma Re", artist: "Pritam, KK", order: 1 },
  { language: "hindi", title: "Maria Maria", artist: "Sonu Nigam, Sajid", order: 2 },
  { language: "hindi", title: "Hamari Adhuri Kahani", artist: "Jeet Ganguli, Arijit Singh", order: 3 },
  { language: "hindi", title: "Guzarish", artist: "Satinder Sartaaj", order: 4 },
  { language: "hindi", title: "Saiyaara", artist: "Tanishk Bagchi", order: 5 },
  { language: "hindi", title: "Tum Ho Toh", artist: "Vishal Mishra, Hansika Pareek", order: 6 },
];
