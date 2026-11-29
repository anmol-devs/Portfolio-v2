import { getResumeView } from "@/server/portfolio/queries";

function safeFileName(fileName: string) {
  return fileName.replace(/[\r\n"]/g, "").trim() || "resume.pdf";
}

export async function GET() {
  const resume = await getResumeView();
  if (!resume) return new Response("Resume not found", { status: 404 });

  const upstream = await fetch(resume.url, { cache: "no-store" });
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
