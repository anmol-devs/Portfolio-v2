"use client";

import Image from "next/image";
import { Check, FileText, ImageIcon, Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type MediaPickerOption = {
  id: string;
  label: string;
  url: string;
};

export function MediaPickerField({
  id,
  name,
  label,
  hint,
  value,
  onChange,
  options,
  kind = "image",
  emptyLabel,
  uploadEnabled,
  required = false,
}: {
  id: string;
  name: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly MediaPickerOption[];
  kind?: "image" | "document";
  emptyLabel?: string;
  uploadEnabled: boolean;
  required?: boolean;
}) {
  const [localOptions, setLocalOptions] = useState<MediaPickerOption[]>([...options]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const [altText, setAltText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const selected = localOptions.find((option) => option.id === value);

  const uploadFile = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setStatus("error");
      setMessage(`Choose a ${kind === "image" ? "JPEG, PNG, WebP or AVIF image" : "PDF document"} first.`);
      return;
    }
    if (kind === "image" && !altText.trim()) {
      setStatus("error");
      setMessage("Add descriptive alt text before uploading an image.");
      return;
    }
    setUploading(true);
    setProgress(12);
    setStatus("idle");
    setMessage("");
    try {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("altText", altText.trim());
      const response = await fetch("/api/admin/media/upload", { method: "POST", body: formData });
      setProgress(72);
      const payload = await response.json().catch(() => ({})) as { error?: string; media?: { id: string; url: string; kind: string } };
      if (!response.ok || !payload.media?.id) {
        setStatus("error");
        setMessage(payload.error ?? "The upload could not be completed.");
        return;
      }
      const option: MediaPickerOption = {
        id: payload.media.id,
        url: payload.media.url,
        label: kind === "image" && altText.trim() ? `${file.name} — ${altText.trim()}` : file.name,
      };
      setLocalOptions((current) => [option, ...current.filter((item) => item.id !== option.id)]);
      onChange(option.id);
      setProgress(100);
      setStatus("success");
      setMessage("Uploaded and selected.");
      setAltText("");
      if (fileRef.current) fileRef.current.value = "";
    } catch {
      setStatus("error");
      setMessage("The upload could not be completed.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 min-h-12 w-full min-w-0 rounded-xl border border-white/10 bg-canvas px-3.5 text-sm text-ink outline-none transition-colors focus:border-focus/60"
      >
        <option value="">{emptyLabel ?? `No ${kind === "image" ? "image" : "PDF"} selected`}</option>
        {localOptions.map((option) => (
          <option key={option.id} value={option.id}>{option.label}</option>
        ))}
      </select>
      {hint ? <p className="mt-2 text-xs leading-5 text-ink-muted">{hint}</p> : null}

      <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-canvas">
        {selected ? (
          kind === "image" ? (
            <div className="relative aspect-[16/10] w-full bg-surface">
              <Image src={selected.url} alt="" fill sizes="(max-width: 768px) 100vw, 420px" className="object-cover" />
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-muted">
                <FileText aria-hidden="true" className="size-5" strokeWidth={1.7} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{selected.label}</p>
                <p className="mt-0.5 text-xs text-ink-muted">PDF document selected</p>
              </div>
            </div>
          )
        ) : (
          <div className="flex min-h-20 items-center gap-3 p-4 text-xs text-ink-muted">
            {kind === "image" ? <ImageIcon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.7} /> : <FileText aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.7} />}
            {emptyLabel ?? `Select an active ${kind === "image" ? "image" : "PDF"} or upload a new one.`}
          </div>
        )}
      </div>

      <details className="mt-3 rounded-2xl border border-white/10 bg-canvas/60 open:bg-canvas">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink">
          <Upload aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
          Upload a new {kind === "image" ? "image" : "PDF"}
        </summary>
        <div className="space-y-3 border-t border-white/[0.08] p-3.5">
          <label htmlFor={`${id}-file`} className="block text-xs font-medium text-ink-muted">
            File
            <input
              ref={fileRef}
              id={`${id}-file`}
              type="file"
              accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/avif" : "application/pdf"}
              disabled={!uploadEnabled || uploading}
              className="mt-2 block w-full min-w-0 max-w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-xs text-ink-muted file:mr-3 file:rounded-full file:border-0 file:bg-paper file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-paper-ink disabled:opacity-50"
            />
          </label>
          {kind === "image" ? (
            <label htmlFor={`${id}-alt`} className="block text-xs font-medium text-ink-muted">
              Alt text
              <input
                id={`${id}-alt`}
                value={altText}
                onChange={(event) => setAltText(event.target.value)}
                maxLength={300}
                disabled={!uploadEnabled || uploading}
                placeholder="Describe the image for screen readers"
                className="mt-2 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-muted/50 disabled:opacity-50"
              />
            </label>
          ) : null}
          {uploading ? (
            <div aria-live="polite" className="space-y-1.5 text-xs text-ink-muted">
              <div className="flex justify-between"><span>Uploading to Blob</span><span>{progress}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-focus transition-[width] duration-150" style={{ width: `${Math.max(4, progress)}%` }} /></div>
            </div>
          ) : null}
          {message ? (
            <p role={status === "error" ? "alert" : "status"} className={cn("flex items-center gap-1.5 text-xs", status === "error" ? "text-red-300" : "text-success")}>
              {status === "success" ? <Check aria-hidden="true" className="size-3.5" /> : null}
              {message}
            </p>
          ) : null}
          <button
            type="button"
            disabled={!uploadEnabled || uploading}
            onClick={uploadFile}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-paper px-4 text-xs font-semibold text-paper-ink transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-50"
          >
            {uploading ? <Loader2 aria-hidden="true" className="size-3.5 animate-spin" /> : <Upload aria-hidden="true" className="size-3.5" />}
            {uploading ? "Uploading…" : "Upload and select"}
          </button>
          {!uploadEnabled ? <p className="text-[11px] leading-5 text-ink-muted">Add `BLOB_READ_WRITE_TOKEN` to enable uploads.</p> : null}
        </div>
      </details>
    </div>
  );
}
