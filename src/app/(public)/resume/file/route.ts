import type { NextRequest } from "next/server";
import { getResumeView } from "@/server/portfolio/queries";

function safeFileName(fileName: string) {
  return fileName.replace(/[\r\n"]/g, "").trim() || "resume.pdf";
}

export async function GET(request: NextRequest) {
  const resume = await getResumeView();
  if (!resume) return new Response("Resume not found", { status: 404 });

  const range = request.headers.get("range");
  const upstream = await fetch(resume.url, {
    headers: range ? { Range: range } : undefined,
    cache: "no-store",
  });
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
