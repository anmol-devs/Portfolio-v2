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

export async function GET() {
  const resume = await getResumeView();
  if (!resume) return new Response("Resume not found", { status: 404 });
  if (!isVercelBlobUrl(resume.url)) return new Response("Resume unavailable", { status: 502 });

  let upstream: Response;
  try {
    upstream = await fetch(resume.url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  } catch {
    return new Response("Resume unavailable", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) return new Response("Resume unavailable", { status: 502 });

  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${safeFileName(resume.fileName)}"`,
    "Cache-Control": "public, max-age=3600, s-maxage=86400",
  });
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);

  return new Response(upstream.body, { status: 200, headers });
}
