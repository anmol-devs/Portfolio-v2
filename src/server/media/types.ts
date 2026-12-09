export type MediaAdminData = {
  id: string;
  kind: "image" | "document" | "audio";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  durationSeconds?: number;
  altText: string;
  status: "active" | "trash";
  url: string;
  downloadUrl: string;
  createdAt: string;
  references: string[];
};
