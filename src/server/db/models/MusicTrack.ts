import { Schema, type Document, type Types } from "mongoose";
import { getModel } from "@/server/db/model";
import type { TimedLyricLine } from "@/server/music/lyrics";

export interface IMusicTrack extends Document {
  title: string;
  artist: string;
  language: string;
  coverMediaId?: Types.ObjectId;
  audioMediaId?: Types.ObjectId;
  durationSeconds?: number;
  isDefault: boolean;
  lyricsFileName?: string;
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
  language: {
    type: String,
    required: true,
    index: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Language key must be URL-safe"],
  },
    coverMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    audioMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    durationSeconds: { type: Number, min: 0.1 },
  isDefault: { type: Boolean, default: false },
  lyricsFileName: { type: String, trim: true, maxlength: 180 },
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
musicTrackSchema.index({ isDefault: 1 }, { unique: true, partialFilterExpression: { isDefault: true } });

musicTrackSchema.pre("validate", function () {
  this.title = this.title.trim();
  this.artist = this.artist.trim();
  if (this.durationSeconds !== undefined && !(this.durationSeconds > 0)) {
    this.invalidate("durationSeconds", "Track duration must be greater than zero");
  }
});

export const MusicTrack = getModel<IMusicTrack>("MusicTrack", musicTrackSchema);
