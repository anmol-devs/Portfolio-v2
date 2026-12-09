import "server-only";
import { getDownloadUrl } from "@vercel/blob";
import { connectDB } from "@/server/db/connection";
import { MediaAsset } from "@/server/db/models";
import type { MediaAdminData } from "@/server/media/types";
import { getMediaReferenceMap } from "@/server/media/references";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getMediaForAdmin({ query = "", status = "active" }: { query?: string; status?: "active" | "trash" }): Promise<MediaAdminData[]> {
  await connectDB();
  const search = query.trim().slice(0, 80);
  const filter: Record<string, unknown> = { status };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ fileName: pattern }, { altText: pattern }];
  }

  const media = await MediaAsset.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  const references = await getMediaReferenceMap(media.map((asset) => asset._id.toString()));
  return media.map((asset) => ({
    id: asset._id.toString(),
    kind: asset.kind,
    fileName: asset.fileName,
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    width: asset.width,
    height: asset.height,
    durationSeconds: asset.durationSeconds,
    altText: asset.altText ?? "",
    status: asset.status,
    url: asset.url,
    downloadUrl: getDownloadUrl(asset.url),
    createdAt: new Date(asset.createdAt).toISOString(),
    references: references.get(asset._id.toString()) ?? [],
  }));
}

export async function getMediaCounts() {
  await connectDB();
  const [active, trash] = await Promise.all([
    MediaAsset.countDocuments({ status: "active" }),
    MediaAsset.countDocuments({ status: "trash" }),
  ]);
  return { active, trash };
}
