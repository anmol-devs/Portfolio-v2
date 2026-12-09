import { Schema, type Document, type Types } from "mongoose";
import { MUSIC_LANGUAGES, type MusicLanguage } from "@/config/music";
import { getModel } from "@/server/db/model";
import type { TimedLyricLine } from "@/server/music/lyrics";

export interface IMusicTrack extends Document {
  title: string;
  artist: string;
  language: MusicLanguage;
  coverMediaId?: Types.ObjectId;
  audioMediaId?: Types.ObjectId;
  durationSeconds?: number;
  lyrics?: TimedLyricLine[];
  hasLyrics: boolean;
  order: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const musicTrackSchema = new Schema<IMusicTrack>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    artist: { type: String, required: true, trim: true, maxlength: 240 },
    language: { type: String, enum: MUSIC_LANGUAGES, required: true, index: true },
    coverMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    audioMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    durationSeconds: { type: Number, min: 0.1 },
    lyrics: {
      type: [new Schema({
        timeSeconds: { type: Number, required: true, min: 0 },
        text: { type: String, required: true, trim: true, maxlength: 600 },
      }, { _id: false })],
      default: undefined,
    },
    hasLyrics: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0, min: 0 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

musicTrackSchema.index({ language: 1, title: 1, artist: 1 }, { unique: true });
musicTrackSchema.index({ language: 1, isPublished: 1, order: 1 });

musicTrackSchema.pre("validate", function () {
  this.title = this.title.trim();
  this.artist = this.artist.trim();
  if (this.durationSeconds !== undefined && !(this.durationSeconds > 0)) {
    this.invalidate("durationSeconds", "Track duration must be greater than zero");
  }
});

export const MusicTrack = getModel<IMusicTrack>("MusicTrack", musicTrackSchema);
