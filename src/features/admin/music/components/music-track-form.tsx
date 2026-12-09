"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminPanel,
  AdminSaveBar,
  AdminSelectField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { createMusicTrackAction, updateMusicTrackAction } from "@/server/admin/music/actions";
import type { MusicLanguage } from "@/config/music";
import { MUSIC_LANGUAGES, MUSIC_LANGUAGE_LABELS } from "@/config/music";
import { INITIAL_CONTENT_ACTION_STATE } from "@/server/admin/content/types";
import type { MusicMediaOption, MusicTrackAdminData } from "@/server/admin/music/types";
import { formatMusicDuration } from "@/lib/music-duration";

export function MusicTrackForm({
  track,
  coverOptions,
  audioOptions,
  defaultOrder,
}: {
  track?: MusicTrackAdminData;
  coverOptions: MusicMediaOption[];
  audioOptions: MusicMediaOption[];
  defaultOrder?: number;
}) {
  const isCreate = !track;
  const [state, action, pending] = useActionState(
    isCreate ? createMusicTrackAction : updateMusicTrackAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const [dirty, setDirty] = useState(false);
  const [language, setLanguage] = useState<MusicLanguage>(track?.language ?? "punjabi");
  const [coverMediaId, setCoverMediaId] = useState(track?.coverMediaId ?? "");
  const [audioMediaId, setAudioMediaId] = useState(track?.audioMediaId ?? "");
  useUnsavedChanges(dirty);
  const selectedCover = coverOptions.find((option) => option.id === coverMediaId);
  const selectedAudio = audioOptions.find((option) => option.id === audioMediaId);
  const displayedDuration = formatMusicDuration(selectedAudio?.durationSeconds ?? track?.durationSeconds);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {track ? <input type="hidden" name="trackId" value={track.id} /> : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminPanel title="Track" description="The supplied title, artist and language for this playlist entry.">
          <div className="space-y-4">
            <AdminTextField id="title" name="title" label="Title" defaultValue={track?.title ?? ""} maxLength={160} required />
            <AdminTextField id="artist" name="artist" label="Artist" defaultValue={track?.artist ?? ""} maxLength={240} required hint="Join multiple artists with commas." />
            <AdminSelectField
              id="language"
              name="language"
              label="Language"
              value={language}
              onChange={(event) => {
                setLanguage(event.target.value as MusicLanguage);
                setDirty(true);
              }}
            >
              {MUSIC_LANGUAGES.map((value) => (
                <option key={value} value={value}>{MUSIC_LANGUAGE_LABELS[value]}</option>
              ))}
            </AdminSelectField>
            <AdminTextField
              id="order"
              name="order"
              label="Order"
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              defaultValue={track ? track.order + 1 : defaultOrder ?? 1}
              hint="1 appears first in its language playlist. Other tracks shift automatically."
              required
            />
          </div>
        </AdminPanel>

        <AdminPanel title="Publishing" description="Unpublished tracks remain in the database but never reach the public playlist.">
          <div className="space-y-4">
            <AdminCheckbox
              id="isPublished"
              name="isPublished"
              label="Published"
              hint="Tracks without attached audio still render publicly with playback disabled."
              defaultChecked={track?.isPublished ?? true}
            />
            {track ? (
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                <div><dt>Current language</dt><dd className="mt-1 capitalize text-ink">{track.language}</dd></div>
                <div><dt>Last saved</dt><dd className="mt-1 text-ink">{new Date(track.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</dd></div>
              </dl>
            ) : null}
          </div>
        </AdminPanel>
      </div>

      <AdminPanel title="Artwork and audio" description="Select active images and audio from the Media Library. Duration is calculated from the audio file.">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <AdminSelectField
              id="coverMediaId"
              name="coverMediaId"
              label="Cover artwork"
              value={coverMediaId}
              onChange={(event) => {
                setCoverMediaId(event.target.value);
                setDirty(true);
              }}
            >
              <option value="">Use the built-in fallback cover</option>
              {track?.coverMediaId && !coverOptions.some((option) => option.id === track.coverMediaId) ? (
                <option value={track.coverMediaId}>Current cover (unavailable)</option>
              ) : null}
              {coverOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </AdminSelectField>
            {selectedCover ? (
              <div className="relative aspect-square w-full max-w-[15rem] overflow-hidden rounded-2xl border border-line bg-canvas">
                <Image src={selectedCover.url} alt="" fill sizes="240px" className="object-cover" />
              </div>
            ) : (
              <div className="grid aspect-square w-full max-w-[15rem] place-items-center rounded-2xl border border-dashed border-line bg-canvas px-5 text-center text-xs leading-5 text-ink-muted">
                No licensed cover selected. The app will use its restrained fallback artwork.
              </div>
            )}
            {coverOptions.length === 0 ? (
              <p className="text-xs leading-5 text-ink-muted">Upload a licensed image in the <a href="/admin/media" className="underline underline-offset-4 hover:text-ink">media library</a> first.</p>
            ) : null}
          </div>

          <div className="space-y-4">
            <AdminSelectField
              id="audioMediaId"
              name="audioMediaId"
              label="Audio file"
              value={audioMediaId}
              onChange={(event) => {
                setAudioMediaId(event.target.value);
                setDirty(true);
              }}
            >
              <option value="">No audio attached</option>
              {track?.audioMediaId && !audioOptions.some((option) => option.id === track.audioMediaId) ? (
                <option value={track.audioMediaId}>Current audio (unavailable)</option>
              ) : null}
              {audioOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}{option.durationSeconds ? ` — ${formatMusicDuration(option.durationSeconds)}` : ""}
                </option>
              ))}
            </AdminSelectField>

            <div className="rounded-2xl border border-line bg-canvas p-4">
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">Calculated duration</p>
              <p className="mt-2 font-display text-3xl text-ink">{displayedDuration ?? "—:—"}</p>
              <p className="mt-2 text-xs leading-5 text-ink-muted">{selectedAudio ? "Read from the selected audio file." : "Select an uploaded MP3 or M4A to calculate duration."}</p>
            </div>

            {!selectedAudio && (track?.audioMediaId || !isCreate) ? (
              <p className="flex items-start gap-2 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-xs leading-5 text-ink-muted">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                No active audio is attached. The public player will show this track with playback cleanly disabled.
              </p>
            ) : null}
            {audioOptions.length === 0 ? (
              <p className="text-xs leading-5 text-ink-muted">Upload licensed MP3 or M4A files in the <a href="/admin/media" className="underline underline-offset-4 hover:text-ink">media library</a> before attaching playback.</p>
            ) : null}
          </div>
        </div>
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create track" : "Save track"} />
    </form>
  );
}
