import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { isVercelBlobUrl } from "@/lib/blob-url";
import {
  buildMediaStorageKey,
  inspectMediaFile,
  MediaValidationError,
  readResponseBufferLimited,
  sanitizeFileName,
} from "@/server/media/validation";
import { inspectAudioFile } from "@/server/media/audio-file";

describe("media validation", () => {
  it("accepts a real PNG and derives trusted metadata", async () => {
    const png = await sharp({
      create: { width: 3, height: 2, channels: 4, background: { r: 255, g: 120, b: 40, alpha: 1 } },
    }).png().toBuffer();

    const result = await inspectMediaFile({ buffer: png, fileName: "Hero Image.png" });
    expect(result).toMatchObject({
      kind: "image",
      mimeType: "image/png",
      width: 3,
      height: 2,
      extension: "png",
    });
    expect(result.checksum).toHaveLength(64);
  });

  it("rejects disguised HTML and unsupported image formats", async () => {
    const disguised = Buffer.from("<html><script>alert(1)</script></html>");
    await expect(inspectMediaFile({ buffer: disguised, fileName: "hero.png" })).rejects.toBeInstanceOf(MediaValidationError);
  });

  it("strips unsafe path characters from filenames", () => {
    expect(sanitizeFileName("../../Hero Photo<script>.png")).toBe("Hero-Photo-script-.png");
  });

  it("builds a date and environment scoped storage key without user path segments", () => {
    const key = buildMediaStorageKey({
      databaseName: "portfolio_dev",
      kind: "image",
      fileName: "Hero Photo.png",
      extension: "png",
      now: new Date("2026-11-29T00:00:00Z"),
      id: "abc123",
    });
    expect(key).toBe("portfolio_dev/images/2026/11/hero-photo-abc123.png");
  });

  it("allows only trusted HTTPS Vercel Blob delivery URLs", () => {
    expect(isVercelBlobUrl("https://store123.public.blob.vercel-storage.com/portfolio_dev/resume.pdf")).toBe(true);
    expect(isVercelBlobUrl("http://store123.public.blob.vercel-storage.com/portfolio_dev/resume.pdf")).toBe(false);
    expect(isVercelBlobUrl("https://public.blob.vercel-storage.com/resume.pdf")).toBe(false);
    expect(isVercelBlobUrl("https://store123.public.blob.vercel-storage.com.evil.example/resume.pdf")).toBe(false);
    expect(isVercelBlobUrl("not a url")).toBe(false);
  });

  it("bounds streamed response reads before buffering", async () => {
    await expect(readResponseBufferLimited(new Response("abcd"), 3)).resolves.toBeNull();
    await expect(readResponseBufferLimited(new Response(new Uint8Array([1, 2, 3])), 3)).resolves.toEqual(Buffer.from([1, 2, 3]));
  });

  it("places audio in its own storage folder", () => {
    const key = buildMediaStorageKey({
      databaseName: "portfolio_dev",
      kind: "audio",
      fileName: "Aphrodite.mp3",
      extension: "mp3",
      now: new Date("2026-12-09T00:00:00Z"),
      id: "abc123",
    });
    expect(key).toBe("portfolio_dev/audio/2026/12/aphrodite-abc123.mp3");
  });

  it("accepts MP3 and M4A audio headers and normalizes M4A to audio/mp4", async () => {
    const m4a = Buffer.from([
      0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20, 0x00, 0x00, 0x00, 0x00,
      0x4d, 0x34, 0x41, 0x20, 0x69, 0x73, 0x6f, 0x6d, 0x6d, 0x70, 0x34, 0x32, 0x00, 0x00, 0x00, 0x00,
    ]);
    const mp3 = Buffer.from([
      0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xff, 0xfb, 0x90, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    ]);

    await expect(inspectAudioFile({ buffer: m4a, fileName: "Track.m4a" })).resolves.toMatchObject({
      mimeType: "audio/mp4",
      extension: "m4a",
      fileName: "Track.m4a",
    });
    await expect(inspectAudioFile({ buffer: mp3, fileName: "Track.mp3" })).resolves.toMatchObject({
      mimeType: "audio/mpeg",
      extension: "mp3",
    });
    await expect(inspectAudioFile({ buffer: Buffer.from("<html>not audio</html>"), fileName: "Fake.mp3" }))
      .rejects.toBeInstanceOf(MediaValidationError);
  });
});
