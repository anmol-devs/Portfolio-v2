"use client";

import { upload } from "@vercel/blob/client";
import { Check, Loader2, Music2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { formatMusicDuration } from "@/lib/music-duration";
import { registerAudioMediaAction } from "@/server/media/actions";
import type { MusicMediaOption } from "@/server/admin/music/types";
import { cn } from "@/lib/cn";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

function safeStem(fileName: string) {
  return fileName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "audio";
}

export function AudioPickerField({
  id,
  name,
  label,
  hint,
  value,
  onChange,
  options,
  uploadEnabled,
  storagePrefix,
  fallbackDurationSeconds,
  onDurationChange,
}: {
  id: string;
  name: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly MusicMediaOption[];
  uploadEnabled: boolean;
  storagePrefix: string;
  fallbackDurationSeconds?: number;
  onDurationChange?: (durationSeconds?: number) => void;
}) {
  const [localOptions, setLocalOptions] = useState<MusicMediaOption[]>([...options]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const selected = localOptions.find((option) => option.id === value);
  const duration = selected?.durationSeconds ?? (value ? fallbackDurationSeconds : undefined);

  const uploadAudio = async () => {
    const file = fileRef.current?.files?.[0];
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
    const contentType = extension === "m4a" ? "audio/mp4" : "audio/mpeg";
    const storageKey = `${storagePrefix}/${safeStem(file.name)}-${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}.${extension}`;
    setUploading(true);
    setProgress(0);
    setStatus("idle");
    setMessage("");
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
      if (result.status !== "success" || !result.media) {
        setStatus("error");
        setMessage(result.message || "The audio upload could not be registered.");
        return;
      }
      const option: MusicMediaOption = {
        id: result.media.id,
        url: result.media.url,
        fileName: result.media.fileName || file.name,
        label: `${result.media.fileName || file.name}${result.media.durationSeconds ? ` — ${formatMusicDuration(result.media.durationSeconds)}` : ""}`,
        durationSeconds: result.media.durationSeconds,
        sizeBytes: file.size,
        mimeType: contentType,
      };
      setLocalOptions((current) => [option, ...current.filter((item) => item.id !== option.id)]);
      onChange(option.id);
      onDurationChange?.(option.durationSeconds);
      setStatus("success");
      setMessage(result.media.durationSeconds ? "Audio uploaded and duration read from the file." : "Audio uploaded. Duration could not be read automatically.");
      if (fileRef.current) fileRef.current.value = "";
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "The audio upload could not be completed.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-medium text-ink">{label}</label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          onChange(next);
          onDurationChange?.(localOptions.find((option) => option.id === next)?.durationSeconds);
        }}
        className="mt-2 min-h-12 w-full min-w-0 rounded-xl border border-white/10 bg-canvas px-3.5 text-sm text-ink outline-none transition-colors focus:border-focus/60"
      >
        <option value="">No audio attached</option>
        {localOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
      {hint ? <p className="mt-2 text-xs leading-5 text-ink-muted">{hint}</p> : null}

      <div className="mt-3 rounded-2xl border border-white/10 bg-canvas p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-muted"><Music2 aria-hidden="true" className="size-4" strokeWidth={1.8} /></span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{selected?.fileName || (value ? "Attached audio" : "No audio attached")}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{selected ? "Uploaded audio file" : "Playback stays cleanly disabled until audio is attached."}</p>
            </div>
          </div>
          <span className="shrink-0 font-mono text-xs text-ink">{formatMusicDuration(duration) ?? "—:—"}</span>
        </div>
        <p className="mt-3 font-mono text-[0.56rem] uppercase tracking-[0.12em] text-ink-muted">Duration is read from the selected audio file and is never editable.</p>
      </div>

      <details className="mt-3 rounded-2xl border border-white/10 bg-canvas/60 open:bg-canvas">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink">
          <Upload aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          Upload a new MP3 or M4A
        </summary>
        <div className="space-y-3 border-t border-white/[0.08] p-3.5">
          <label htmlFor={`${id}-file`} className="block text-xs font-medium text-ink-muted">
            Audio file
            <input ref={fileRef} id={`${id}-file`} type="file" accept="audio/mpeg,audio/mp4,.mp3,.m4a" disabled={!uploadEnabled || uploading} className="mt-2 block w-full min-w-0 max-w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-xs text-ink-muted file:mr-3 file:rounded-full file:border-0 file:bg-paper file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-paper-ink disabled:opacity-50" />
          </label>
          {uploading ? (
            <div aria-live="polite" className="space-y-1.5 text-xs text-ink-muted">
              <div className="flex justify-between"><span>Uploading directly to Blob</span><span>{progress}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-focus transition-[width] duration-150" style={{ width: `${Math.max(2, progress)}%` }} /></div>
            </div>
          ) : null}
          {message ? <p role={status === "error" ? "alert" : "status"} className={cn("flex items-center gap-1.5 text-xs", status === "error" ? "text-red-300" : "text-success")}>{status === "success" ? <Check aria-hidden="true" className="size-3.5" /> : null}{message}</p> : null}
          <button type="button" disabled={!uploadEnabled || uploading} onClick={uploadAudio} className="inline-flex h-10 items-center gap-2 rounded-full bg-paper px-4 text-xs font-semibold text-paper-ink transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-50">
            {uploading ? <Loader2 aria-hidden="true" className="size-3.5 animate-spin" /> : <Upload aria-hidden="true" className="size-3.5" />}
            {uploading ? "Uploading…" : "Upload and select audio"}
          </button>
          {!uploadEnabled ? <p className="text-[11px] leading-5 text-ink-muted">Add `BLOB_READ_WRITE_TOKEN` to enable audio uploads.</p> : null}
        </div>
      </details>
    </div>
  );
}
