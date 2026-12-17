"use client";

import { useActionState, useMemo, useState } from "react";
import { FileMusic, X } from "lucide-react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import { MediaPickerField } from "@/features/admin/content/components/media-picker-field";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminPanel,
  AdminSaveBar,
  AdminSelectField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { AudioPickerField } from "@/features/admin/music/components/audio-picker-field";
import { createMusicTrackAction, updateMusicTrackAction } from "@/server/admin/music/actions";
import { INITIAL_CONTENT_ACTION_STATE } from "@/server/admin/content/types";
import type { MusicLanguageAdminData, MusicMediaOption, MusicTrackAdminData } from "@/server/admin/music/types";
import { filterLyricsForDuration, parseLrc } from "@/lib/lrc";

export function MusicTrackForm({
  track,
  languages,
  coverOptions,
  audioOptions,
  uploadEnabled,
  storagePrefix,
}: {
  track?: MusicTrackAdminData;
  languages: MusicLanguageAdminData[];
  coverOptions: MusicMediaOption[];
  audioOptions: MusicMediaOption[];
  uploadEnabled: boolean;
  storagePrefix: string;
}) {
  const isCreate = !track;
  const [state, action, pending] = useActionState(
    isCreate ? createMusicTrackAction : updateMusicTrackAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const initialLanguage = track?.language && languages.some((language) => language.key === track.language)
    ? track.language
    : languages[0]?.key ?? "";
  const [dirty, setDirty] = useState(false);
  const [language, setLanguage] = useState(initialLanguage);
  const [orderValue, setOrderValue] = useState(String(track ? track.order + 1 : (languages.find((item) => item.key === initialLanguage)?.trackCount ?? 0) + 1));
  const [isPublished, setIsPublished] = useState(track?.isPublished ?? true);
  const [isDefault, setIsDefault] = useState(Boolean(track?.isDefault));
  const [coverMediaId, setCoverMediaId] = useState(track?.coverMediaId && coverOptions.some((option) => option.id === track.coverMediaId) ? track.coverMediaId : "");
  const [audioMediaId, setAudioMediaId] = useState(track?.audioMediaId && audioOptions.some((option) => option.id === track.audioMediaId) ? track.audioMediaId : "");
  const [audioDuration, setAudioDuration] = useState<number | undefined>(track?.durationSeconds);
  const [lyricsRaw, setLyricsRaw] = useState("");
  const [lyricsFileName, setLyricsFileName] = useState(track?.lyricsFileName ?? "");
  const [removeLyrics, setRemoveLyrics] = useState(false);
  const [lyricsReadError, setLyricsReadError] = useState("");
  useUnsavedChanges(dirty);

  const lyricsPreview = useMemo(() => {
    if (!lyricsRaw.trim()) return null;
    const parsed = parseLrc(lyricsRaw);
    const filtered = filterLyricsForDuration(parsed, audioDuration);
    return {
      parsedCount: parsed.length,
      saveCount: filtered.lines.length,
      omitted: filtered.omitted,
      first: parsed[0]?.text,
      last: parsed.at(-1)?.text,
    };
  }, [lyricsRaw, audioDuration]);

  const handleLyricsFile = async (file: File | undefined) => {
    setLyricsReadError("");
    if (!file) return;
    if (file.size > 600_000) {
      setLyricsReadError("The LRC file must be 600 KB or smaller.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".lrc")) {
      setLyricsReadError("Choose a .lrc lyric file.");
      return;
    }
    try {
      const text = await file.text();
      if (!text.trim()) {
        setLyricsReadError("The selected LRC file is empty.");
        return;
      }
      if (parseLrc(text).length === 0) {
        setLyricsReadError("No timed lyric lines were found in this LRC file.");
        return;
      }
      setLyricsRaw(text);
      setLyricsFileName(file.name);
      setRemoveLyrics(false);
      setDirty(true);
    } catch {
      setLyricsReadError("The LRC file could not be read. Try again.");
    }
  };

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {track ? <input type="hidden" name="trackId" value={track.id} /> : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <AdminPanel title="Track identity" description="The title, artist, playlist language and manual order.">
          <div className="space-y-4">
            <AdminTextField id="title" name="title" label="Title" defaultValue={track?.title ?? ""} maxLength={160} />
            <AdminTextField id="artist" name="artist" label="Artist" defaultValue={track?.artist ?? ""} maxLength={240} hint="Join multiple artists with commas." />
            <AdminSelectField
              id="language"
              name="language"
              label="Language playlist"
              value={language}
              onChange={(event) => {
                const next = event.target.value;
                setLanguage(next);
                if (isCreate) {
                  const nextLanguage = languages.find((item) => item.key === next);
                  setOrderValue(String((nextLanguage?.trackCount ?? 0) + 1));
                }
                setDirty(true);
              }}
            >
              {languages.map((item) => (
                <option key={item.key} value={item.key}>{item.label}{item.isVisible ? "" : " (hidden)"}</option>
              ))}
            </AdminSelectField>
            <AdminTextField
              id="order"
              name="order"
              label="Order in playlist"
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              value={orderValue}
              onChange={(event) => { setOrderValue(event.target.value); setDirty(true); }}
              hint="1 appears first in its language playlist. Other tracks shift automatically. Changing language moves the track to the new playlist's chosen position."
            />
          </div>
        </AdminPanel>

        <AdminPanel title="Publishing & default track" description="Unpublished tracks stay hidden from the public player. One published track can be the site's default.">
          <div className="space-y-4">
            <AdminCheckbox
              id="isPublished"
              name="isPublished"
              label="Published"
              hint="Tracks without audio still render with playback cleanly disabled."
              checked={isPublished}
              onChange={(event) => {
                const next = event.target.checked;
                setIsPublished(next);
                if (!next) setIsDefault(false);
                setDirty(true);
              }}
            />
            <AdminCheckbox
              id="isDefault"
              name="isDefault"
              label="Default track on the public player"
              hint={isPublished ? "The public player opens this track and its language first, paused. Selecting it clears the previous default." : "Publish the track before making it the default."}
              checked={isDefault}
              disabled={!isPublished}
              onChange={(event) => { setIsDefault(event.target.checked); setDirty(true); }}
            />
            {track ? (
              <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-canvas p-4 text-xs text-ink-muted">
                <div><dt>Current language key</dt><dd className="mt-1 font-mono text-ink">{track.language}</dd></div>
                <div><dt>Last saved</dt><dd className="mt-1 text-ink">{new Date(track.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</dd></div>
              </dl>
            ) : null}
          </div>
        </AdminPanel>
      </div>

      <AdminPanel title="Artwork & audio" description="Upload or select a cover image and MP3/M4A audio. Duration is read from the uploaded audio file and cannot be edited manually.">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
          <MediaPickerField
            id="coverMediaId"
            name="coverMediaId"
            label="Cover artwork"
            hint="Uses the built-in fallback cover when no image is selected."
            value={coverMediaId}
            onChange={(next) => { setCoverMediaId(next); setDirty(true); }}
            options={coverOptions}
            uploadEnabled={uploadEnabled}
            emptyLabel="Use fallback cover"
          />
          <AudioPickerField
            id="audioMediaId"
            name="audioMediaId"
            label="Audio file"
            hint="MP3 or M4A up to 25 MB. Uploads go directly from the browser to Vercel Blob."
            value={audioMediaId}
            onChange={(next) => { setAudioMediaId(next); if (!next) setAudioDuration(undefined); setDirty(true); }}
            onDurationChange={setAudioDuration}
            options={audioOptions}
            uploadEnabled={uploadEnabled}
            storagePrefix={storagePrefix}
            fallbackDurationSeconds={audioMediaId && audioMediaId === track?.audioMediaId ? track?.durationSeconds : undefined}
          />
        </div>
      </AdminPanel>

      <AdminPanel title="Timed lyrics (.lrc)" description="Upload a standard LRC file. Lines are parsed into timestamps, sorted, and hidden from the player if no lyrics are attached.">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <div className="space-y-4">
            <label htmlFor="lyrics-file" className="block text-sm font-medium text-ink">
              LRC file
              <input
                id="lyrics-file"
                type="file"
                accept=".lrc,text/plain"
                disabled={removeLyrics}
                onChange={(event) => void handleLyricsFile(event.target.files?.[0])}
                className="mt-2 block w-full rounded-xl border border-white/10 bg-canvas px-3 py-2.5 text-xs text-ink-muted file:mr-3 file:rounded-full file:border-0 file:bg-paper file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-paper-ink disabled:opacity-50"
              />
            </label>
            {lyricsReadError ? <p role="alert" className="text-xs text-red-300">{lyricsReadError}</p> : null}
            {track?.hasLyrics ? (
              <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-canvas px-4 py-3 text-sm text-ink">
                <input
                  type="checkbox"
                  name="removeLyrics"
                  checked={removeLyrics}
                  onChange={(event) => { setRemoveLyrics(event.target.checked); if (event.target.checked) { setLyricsRaw(""); setLyricsFileName(""); } setDirty(true); }}
                  className="mt-1 size-4 accent-[var(--focus-highlight)]"
                />
                <span>
                  <span className="block font-medium">Remove current lyrics on save</span>
                  <span className="mt-1 block text-xs text-ink-muted">{track.lyricsLineCount} timed line{track.lyricsLineCount === 1 ? "" : "s"}{track.lyricsFileName ? ` from ${track.lyricsFileName}` : ""} will be detached, and the lyrics button will hide.</span>
                </span>
              </label>
            ) : null}
            {lyricsRaw ? (
              <button type="button" onClick={() => { setLyricsRaw(""); setLyricsFileName(""); setDirty(true); }} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 px-3 text-xs text-ink-muted hover:text-ink">
                <X aria-hidden="true" className="size-3.5" />Clear chosen file
              </button>
            ) : null}
          </div>

          <div className="rounded-2xl border border-white/10 bg-canvas p-4">
            <div className="flex items-center gap-2 text-ink-muted">
              <FileMusic aria-hidden="true" className="size-4" strokeWidth={1.7} />
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em]">Lyric preview</p>
            </div>
            {lyricsPreview ? (
              <>
                <p className="mt-3 font-geist text-lg font-semibold text-ink">{lyricsPreview.saveCount} timed lines ready</p>
                <p className="mt-1 text-xs leading-5 text-ink-muted">
                  {lyricsFileName} · {lyricsPreview.parsedCount} parsed{lyricsPreview.omitted > 0 ? ` · ${lyricsPreview.omitted} beyond audio duration will be omitted` : ""}
                </p>
                {lyricsPreview.first ? <p className="mt-3 line-clamp-2 text-xs leading-5 text-ink-muted">“{lyricsPreview.first}”</p> : null}
                {lyricsPreview.last && lyricsPreview.last !== lyricsPreview.first ? <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-muted">… “{lyricsPreview.last}”</p> : null}
              </>
            ) : removeLyrics ? (
              <p className="mt-3 text-sm text-ink-muted">Current lyrics will be removed when this track is saved.</p>
            ) : track?.hasLyrics ? (
              <>
                <p className="mt-3 font-geist text-lg font-semibold text-ink">{track.lyricsLineCount} lines currently saved</p>
                <p className="mt-1 text-xs leading-5 text-ink-muted">{track.lyricsFileName || "Existing timed lyrics are preserved unless you upload a replacement or remove them."}</p>
              </>
            ) : (
              <p className="mt-3 text-sm leading-6 text-ink-muted">No timed lyrics attached. The public lyrics button stays hidden for this track.</p>
            )}
            {audioDuration ? <p className="mt-3 text-[11px] text-ink-muted">Audio duration: {Math.floor(audioDuration / 60)}:{String(Math.round(audioDuration % 60)).padStart(2, "0")}. Lines beyond duration + 1 second are omitted.</p> : <p className="mt-3 text-[11px] text-ink-muted">Attach audio first for duration-aware lyric filtering.</p>}
          </div>
        </div>
        <textarea name="lyricsRaw" value={lyricsRaw} readOnly hidden />
        <input type="hidden" name="lyricsFileName" value={lyricsFileName} />
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create track" : "Save track"} />
    </form>
  );
}
