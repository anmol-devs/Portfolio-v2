"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { AdminActionMessage } from "@/features/admin/content/components/content-ui";
import { registerAudioMediaAction } from "@/server/media/actions";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

function safeStem(fileName: string) {
  return fileName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "audio";
}

export function AudioUploadForm({ configured, storagePrefix }: { configured: boolean; storagePrefix: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string>();

  return (
    <div>
      <form
        className="min-w-0 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!configured || uploading) return;
          const file = inputRef.current?.files?.[0];
          if (!file) {
            setStatus("error");
            setMessage("Choose an MP3 or M4A file to upload.");
            return;
          }
          if (file.size > MAX_AUDIO_BYTES) {
            setStatus("error");
            setMessage("Audio files must be 25 MB or smaller.");
            return;
          }
          const extension = file.name.toLowerCase().endsWith(".m4a") ? "m4a" : file.name.toLowerCase().endsWith(".mp3") ? "mp3" : "";
          const browserTypeAllowed = !file.type || ["audio/mpeg", "audio/mp4", "audio/x-m4a"].includes(file.type);
          if (!extension || !browserTypeAllowed) {
            setStatus("error");
            setMessage("Only MP3 and M4A audio files are allowed.");
            return;
          }

          setUploading(true);
          setProgress(0);
          setStatus("idle");
          setMessage(undefined);
          const contentType = extension === "m4a" ? "audio/mp4" : "audio/mpeg";
          const storageKey = `${storagePrefix}/${safeStem(file.name)}-${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}.${extension}`;

          try {
            const blob = await upload(storageKey, file, {
              access: "public",
              handleUploadUrl: "/api/admin/media/blob-upload",
              contentType,
              onUploadProgress: (event) => setProgress(Math.round(event.percentage)),
            });
            const result = await registerAudioMediaAction({
              storageKey: blob.pathname,
              fileName: file.name,
              sizeBytes: file.size,
              mimeType: blob.contentType || contentType,
            });
            if (result.status !== "success") {
              setStatus("error");
              setMessage(result.message);
              return;
            }
            if (inputRef.current) inputRef.current.value = "";
            setStatus("success");
            setMessage(result.message);
            router.refresh();
          } catch (error) {
            setStatus("error");
            setMessage(error instanceof Error ? error.message : "The audio upload could not be completed.");
          } finally {
            setUploading(false);
            setProgress(0);
          }
        }}
      >
        <label htmlFor="audio-file" className="block min-w-0 text-sm font-medium text-ink">
          Audio file
          <input
            ref={inputRef}
            id="audio-file"
            name="file"
            type="file"
            accept="audio/mpeg,audio/mp4,.mp3,.m4a"
            disabled={!configured || uploading}
            required
            className="mt-2 block w-full min-w-0 max-w-full rounded-xl border border-line bg-canvas px-3 py-3 text-sm text-ink-muted file:mr-4 file:rounded-full file:border-0 file:bg-paper file:px-4 file:py-2 file:text-sm file:font-semibold file:text-paper-ink disabled:opacity-50"
          />
        </label>
        {uploading ? (
          <div aria-live="polite" className="space-y-2 text-xs text-ink-muted">
            <div className="flex items-center justify-between gap-3"><span>Uploading directly to Blob</span><span>{progress}%</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-focus transition-[width] duration-150" style={{ width: `${Math.max(2, progress)}%` }} /></div>
          </div>
        ) : null}
        <AdminActionMessage status={status} message={message} />
        <button
          type="submit"
          disabled={!configured || uploading}
          className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink disabled:cursor-wait disabled:opacity-60"
        >
          {uploading ? `Uploading${progress ? ` ${progress}%` : "…"}` : "Upload audio"}
        </button>
      </form>
      <p className="mt-4 text-xs leading-5 text-ink-muted">
        MP3 or M4A, 25 MB maximum. The browser uploads directly to Vercel Blob, then the server verifies the file and reads its duration.
      </p>
      {!configured ? (
        <p className="mt-4 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-xs leading-5 text-ink-muted">
          Add `BLOB_READ_WRITE_TOKEN` to `.env.local` to enable audio uploads.
        </p>
      ) : null}
    </div>
  );
}
