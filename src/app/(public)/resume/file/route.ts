import type { NextRequest } from "next/server";
import { isVercelBlobUrl } from "@/lib/blob-url";
import { getResumeView } from "@/server/portfolio/queries";

function safeFileName(fileName: string) {
  const cleaned = fileName
    .replace(/[\u0000-\u001f\u007f-\u009f"\\]/g, " ")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || "resume.pdf";
}

function safeRange(value: string | null) {
  if (!value) return undefined;
  const trimmed = value.trim();
  return /^bytes=\d*-\d*$/.test(trimmed) ? trimmed : undefined;
}

export async function GET(request: NextRequest) {
  const resume = await getResumeView();
  if (!resume) return new Response("Resume not found", { status: 404 });
  if (!isVercelBlobUrl(resume.url)) return new Response("Resume unavailable", { status: 502 });

  const range = safeRange(request.headers.get("range"));
  let upstream: Response;
  try {
    upstream = await fetch(resume.url, {
      headers: range ? { Range: range } : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return new Response("Resume unavailable", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) return new Response("Resume unavailable", { status: 502 });

  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${safeFileName(resume.fileName)}"`,
    "Cache-Control": "public, max-age=3600, s-maxage=86400",
    "Accept-Ranges": upstream.headers.get("accept-ranges") ?? "bytes",
  });
  const contentLength = upstream.headers.get("content-length");
  const contentRange = upstream.headers.get("content-range");
  if (contentLength) headers.set("Content-Length", contentLength);
  if (contentRange) headers.set("Content-Range", contentRange);

  return new Response(upstream.body, { status: upstream.status, headers });
}
