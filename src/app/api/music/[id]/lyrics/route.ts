import { getMusicLyricsView } from "@/server/portfolio/queries";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lines = await getMusicLyricsView(id);
  if (!lines) {
    return Response.json({ error: "Lyrics not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(
    { lines },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
