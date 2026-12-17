import "server-only";
import { getDownloadUrl } from "@vercel/blob";
import { connectDB } from "@/server/db/connection";
import { MediaAsset } from "@/server/db/models";
import type { MediaAdminData } from "@/server/media/types";
import { getMediaReferenceMap } from "@/server/media/references";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export type MediaAdminPage = {
  items: MediaAdminData[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export async function getMediaForAdmin({
  query = "",
  status = "active",
  page = 1,
  pageSize = 9,
}: {
  query?: string;
  status?: "active" | "trash";
  page?: number;
  pageSize?: number;
} = {}): Promise<MediaAdminPage> {
  await connectDB();
  const search = query.trim().slice(0, 80);
  const filter: Record<string, unknown> = { status };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ fileName: pattern }, { altText: pattern }];
  }

  const safePageSize = Math.min(36, Math.max(1, Math.trunc(pageSize) || 9));
  const total = await MediaAsset.countDocuments(filter);
  const pageCount = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(pageCount, Math.max(1, Math.trunc(page) || 1));
  const media = total === 0
    ? []
    : await MediaAsset.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((safePage - 1) * safePageSize)
        .limit(safePageSize)
        .lean();
  const references = await getMediaReferenceMap(media.map((asset) => asset._id.toString()));
  return {
    items: media.map((asset) => ({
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
    })),
    total,
    page: safePage,
    pageSize: safePageSize,
    pageCount,
  };
}

export async function getMediaCounts() {
  await connectDB();
  const [active, trash] = await Promise.all([
    MediaAsset.countDocuments({ status: "active" }),
    MediaAsset.countDocuments({ status: "trash" }),
  ]);
  return { active, trash };
}
