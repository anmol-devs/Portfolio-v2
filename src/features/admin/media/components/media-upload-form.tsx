"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminActionMessage } from "@/features/admin/content/components/content-ui";

export function MediaUploadForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string>();

  return (
    <div>
      <form
        ref={formRef}
        className="min-w-0 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!configured || uploading) return;
          setUploading(true);
          setStatus("idle");
          setMessage(undefined);
          try {
            const response = await fetch("/api/admin/media/upload", {
              method: "POST",
              body: new FormData(event.currentTarget),
            });
            const payload = await response.json() as { error?: string };
            if (!response.ok) {
              setStatus("error");
              setMessage(payload.error ?? "The upload could not be completed.");
              return;
            }
            formRef.current?.reset();
            setStatus("success");
            setMessage("Media uploaded and indexed.");
            router.refresh();
          } catch {
            setStatus("error");
            setMessage("The upload could not be completed.");
          } finally {
            setUploading(false);
          }
        }}
      >
        <label htmlFor="media-file" className="block min-w-0 text-sm font-medium text-ink">
          File
          <input
            id="media-file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,application/pdf"
            disabled={!configured || uploading}
            required
            className="mt-2 block w-full min-w-0 max-w-full rounded-xl border border-line bg-canvas px-3 py-3 text-sm text-ink-muted file:mr-4 file:rounded-full file:border-0 file:bg-paper file:px-4 file:py-2 file:text-sm file:font-semibold file:text-paper-ink disabled:opacity-50"
          />
        </label>
        <label htmlFor="media-alt-text" className="block min-w-0 text-sm font-medium text-ink">
          Alt text
          <textarea
            id="media-alt-text"
            name="altText"
            rows={3}
            maxLength={300}
            disabled={!configured || uploading}
            placeholder="Describe the image for screen-reader users. Required for images."
            className="mt-2 w-full min-w-0 resize-y rounded-xl border border-line bg-canvas px-3 py-3 text-sm leading-6 text-ink outline-none placeholder:text-ink-muted/60 disabled:opacity-50"
          />
        </label>
        <AdminActionMessage status={status} message={message} />
        <button
          type="submit"
          disabled={!configured || uploading}
          className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink disabled:cursor-wait disabled:opacity-60"
        >
          {uploading ? "Uploading…" : "Upload media"}
        </button>
      </form>
      {!configured ? (
        <p className="mt-4 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-xs leading-5 text-ink-muted">
          Add `BLOB_READ_WRITE_TOKEN` to `.env.local` to enable uploads. Validation and reference tracking are already active.
        </p>
      ) : null}
    </div>
  );
}
