import { Schema, type Document as MongooseDocument } from "mongoose";
import { getModel } from "@/server/db/model";
import { isHttpUrl } from "@/server/db/validation";

export type MediaKind = "image" | "document" | "audio";
export type MediaStatus = "active" | "trash";

export interface IMediaAsset extends MongooseDocument {
  kind: MediaKind;
  provider: "vercel-blob";
  storageKey: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  durationSeconds?: number;
  altText?: string;
  checksum?: string;
  status: MediaStatus;
  deletedAt?: Date;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "application/pdf",
  "audio/mpeg",
  "audio/mp4",
];

const mediaAssetSchema = new Schema<IMediaAsset>(
  {
    kind: { type: String, enum: ["image", "document", "audio"], required: true, index: true },
    provider: { type: String, enum: ["vercel-blob"], default: "vercel-blob", required: true },
    storageKey: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true, validate: { validator: isHttpUrl, message: "Media URL must be HTTP(S)" } },
    fileName: { type: String, required: true, trim: true, maxlength: 200 },
    mimeType: { type: String, required: true, enum: allowedMimeTypes },
    sizeBytes: { type: Number, required: true, min: 1 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    durationSeconds: { type: Number, min: 0.1 },
    altText: { type: String, trim: true, maxlength: 300 },
    checksum: { type: String, trim: true, maxlength: 128 },
    status: { type: String, enum: ["active", "trash"], default: "active", index: true },
    deletedAt: { type: Date },
    createdBy: { type: String, trim: true },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

mediaAssetSchema.index({ storageKey: 1 }, { unique: true });
mediaAssetSchema.index({ status: 1, kind: 1, createdAt: -1 });

mediaAssetSchema.pre("validate", function () {
  if (this.kind === "image") {
    if (!this.altText?.trim()) {
      this.invalidate("altText", "Image media requires alt text");
    }
    if (!this.width || !this.height) {
      this.invalidate("width", "Image media requires width and height");
    }
  }
  if (this.status === "trash" && !this.deletedAt) {
    this.deletedAt = new Date();
  }
});

export const MediaAsset = getModel<IMediaAsset>("MediaAsset", mediaAssetSchema);
