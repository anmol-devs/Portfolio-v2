import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json(
    {
      error: "Resume is not configured yet.",
      detail: "The current resume will be served from Vercel Blob after the media and settings phases.",
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
