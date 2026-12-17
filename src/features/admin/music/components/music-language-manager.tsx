"use client";

import { useActionState, useEffect, useRef } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { AdminActionMessage } from "@/features/admin/content/components/content-ui";
import {
  createMusicLanguageAction,
  moveMusicLanguageAction,
  updateMusicLanguageAction,
} from "@/server/admin/music/actions";
import { INITIAL_CONTENT_ACTION_STATE } from "@/server/admin/content/types";
import type { MusicLanguageAdminData } from "@/server/admin/music/types";

function LanguageEditForm({ language }: { language: MusicLanguageAdminData }) {
  const [state, action, pending] = useActionState(updateMusicLanguageAction, INITIAL_CONTENT_ACTION_STATE);
  return (
    <form action={action} className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
      <input type="hidden" name="languageId" value={language.id} />
      <label className="block text-xs font-medium text-ink-muted">
        Playlist label
        <input
          name="label"
          defaultValue={language.label}
          maxLength={80}
          required
          className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-surface px-3 text-sm text-ink outline-none focus:border-focus/60"
        />
      </label>
      <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-surface px-3 text-xs text-ink-muted">
        <input type="checkbox" name="isVisible" defaultChecked={language.isVisible} className="size-3.5 accent-[var(--focus-highlight)]" />
        Visible publicly
      </label>
      <button type="submit" disabled={pending} className="inline-flex h-10 items-center justify-center rounded-full bg-paper px-4 text-xs font-semibold text-paper-ink disabled:opacity-50">{pending ? "Saving…" : "Save"}</button>
      <div className="sm:col-span-3"><AdminActionMessage status={state.status} message={state.fieldError ?? state.message} /></div>
    </form>
  );
}

function NewLanguageForm() {
  const [state, action, pending] = useActionState(createMusicLanguageAction, INITIAL_CONTENT_ACTION_STATE);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state.status]);
  return (
    <form ref={formRef} action={action} className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-ink-muted">
          Language key
          <input name="key" placeholder="english" maxLength={50} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-canvas px-3 text-sm text-ink outline-none placeholder:text-ink-muted/50 focus:border-focus/60" />
          <span className="mt-1.5 block text-[11px] font-normal text-ink-muted">URL-safe lowercase identifier, for example english or marathi.</span>
        </label>
        <label className="block text-xs font-medium text-ink-muted">
          Playlist label
          <input name="label" placeholder="English Songs" maxLength={80} required className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-canvas px-3 text-sm text-ink outline-none placeholder:text-ink-muted/50 focus:border-focus/60" />
          <span className="mt-1.5 block text-[11px] font-normal text-ink-muted">Shown in the public language menu.</span>
        </label>
      </div>
      <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-canvas px-3 text-xs text-ink-muted">
        <input type="checkbox" name="isVisible" defaultChecked className="size-3.5 accent-[var(--focus-highlight)]" />
        Visible publicly
      </label>
      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-paper px-4 text-xs font-semibold text-paper-ink disabled:opacity-50">
        <Plus aria-hidden="true" className="size-3.5" />{pending ? "Adding…" : "Add language"}
      </button>
    </form>
  );
}

export function MusicLanguageManager({ languages }: { languages: MusicLanguageAdminData[] }) {
  return (
    <div className="space-y-5">
      <section className="rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-geist text-lg font-semibold tracking-[-0.02em] text-ink">Playlist languages</h2>
            <p className="mt-1 max-w-[64ch] text-xs leading-5 text-ink-muted">Order controls the public language menu. Hidden languages keep their tracks but disappear from the public player.</p>
          </div>
          <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{languages.length} languages</span>
        </div>
        <div className="mt-5 space-y-3">
          {languages.map((language, index) => (
            <article key={language.id} className="rounded-[20px] border border-white/[0.08] bg-canvas/45 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[0.6rem] text-ink-muted">{String(language.order + 1).padStart(2, "0")}</span>
                  <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[0.55rem] text-ink-muted">{language.key}</span>
                  <span className="text-xs text-ink-muted">{language.trackCount} track{language.trackCount === 1 ? "" : "s"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <form action={moveMusicLanguageAction}>
                    <input type="hidden" name="languageId" value={language.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button type="submit" disabled={index === 0} aria-label={`Move ${language.label} up`} className="grid size-8 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-25 hover:text-ink"><ArrowUp aria-hidden="true" className="size-3.5" /></button>
                  </form>
                  <form action={moveMusicLanguageAction}>
                    <input type="hidden" name="languageId" value={language.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button type="submit" disabled={index === languages.length - 1} aria-label={`Move ${language.label} down`} className="grid size-8 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-25 hover:text-ink"><ArrowDown aria-hidden="true" className="size-3.5" /></button>
                  </form>
                  {language.trackCount > 0 ? (
                    <span title="Move or delete this language's tracks before deleting it" className="inline-flex min-h-9 items-center text-xs text-ink-muted">Delete</span>
                  ) : (
                    <DoubleApprovalDelete
                      entityType="music-language"
                      entityId={language.id}
                      entityTitle={language.label}
                      description={`Permanently delete the ${language.label} playlist? It has no tracks, so no music records will be removed.`}
                      redirectTo="/admin/music/languages"
                      triggerLabel="Delete"
                    />
                  )}
                </div>
              </div>
              <div className="mt-3 border-t border-white/[0.08] pt-3"><LanguageEditForm language={language} /></div>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
        <h2 className="font-geist text-lg font-semibold tracking-[-0.02em] text-ink">Add another language</h2>
        <p className="mt-1 max-w-[64ch] text-xs leading-5 text-ink-muted">Future languages such as English appear in the language filter and public menu as soon as they have a published track.</p>
        <div className="mt-5"><NewLanguageForm /></div>
      </section>
    </div>
  );
}
