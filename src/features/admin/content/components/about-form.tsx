"use client";

import { useActionState, useState } from "react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import {
  AdminActionMessage,
  AdminPanel,
  AdminSaveBar,
  AdminTextAreaField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { updateAboutAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type AboutAdminData } from "@/server/admin/content/types";

export function AboutForm({ about }: { about: AboutAdminData }) {
  const [state, action, pending] = useActionState(updateAboutAction, INITIAL_CONTENT_ACTION_STATE);
  const [dirty, setDirty] = useState(false);
  const [paragraphs, setParagraphs] = useState(about.paragraphs);
  const [principles, setPrinciples] = useState(about.principles);
  useUnsavedChanges(dirty);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      <AdminPanel title="Profile story" description="Three to five short paragraphs. These appear on the dedicated About route.">
        <div className="space-y-4">
          <AdminTextField id="headline" name="headline" label="Headline" defaultValue={about.headline} maxLength={120} required />
          <AdminTextAreaField id="introduction" name="introduction" label="Introduction" defaultValue={about.introduction} maxLength={500} rows={4} required />
          <div className="space-y-4">
            {paragraphs.map((paragraph, index) => (
              <div key={index} className="rounded-xl border border-line/60 p-3">
                <AdminTextAreaField
                  id={`paragraph-${index}`}
                  name="paragraphs"
                  label={`Paragraph ${index + 1}`}
                  defaultValue={paragraph}
                  maxLength={900}
                  rows={4}
                  required
                />
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={paragraphs.length <= 3}
                    className="inline-flex min-h-11 items-center text-xs text-ink-muted underline underline-offset-4 disabled:opacity-40"
                    onClick={() => {
                      setParagraphs((current) => current.filter((_, itemIndex) => itemIndex !== index));
                      setDirty(true);
                    }}
                  >
                    Remove paragraph
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              disabled={paragraphs.length >= 5}
              className="rounded-full border border-line px-4 py-2 text-sm text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
              onClick={() => {
                setParagraphs((current) => [...current, ""]);
                setDirty(true);
              }}
            >
              Add paragraph
            </button>
          </div>
        </div>
      </AdminPanel>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminPanel title="Education" description="The compact education block on the About route.">
          <div className="space-y-4">
            <AdminTextField id="educationDegree" name="educationDegree" label="Degree" defaultValue={about.educationDegree} maxLength={160} required />
            <AdminTextField id="educationInstitution" name="educationInstitution" label="Institution" defaultValue={about.educationInstitution} maxLength={160} required />
            <AdminTextField id="educationDetail" name="educationDetail" label="Detail" defaultValue={about.educationDetail} maxLength={80} required />
            <AdminTextField id="educationPeriod" name="educationPeriod" label="Period" defaultValue={about.educationPeriod} maxLength={80} required />
          </div>
        </AdminPanel>
        <AdminPanel title="Current focus" description="A direct statement of what you are building now.">
          <AdminTextAreaField id="currentFocus" name="currentFocus" label="Current focus" defaultValue={about.currentFocus} maxLength={300} rows={5} required />
        </AdminPanel>
      </div>

      <AdminPanel title="Working principles" description="One to five concise principles with a short explanation.">
        <div className="space-y-4">
          {principles.map((principle, index) => (
            <div key={index} className="grid gap-3 rounded-xl border border-line/60 p-3 sm:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
              <AdminTextField id={`principle-title-${index}`} name="principleTitle" label={`Principle ${index + 1} title`} defaultValue={principle.title} maxLength={100} required />
              <AdminTextAreaField id={`principle-description-${index}`} name="principleDescription" label="Description" defaultValue={principle.description} maxLength={240} rows={3} required />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="button"
                  disabled={principles.length <= 1}
                  className="inline-flex min-h-11 items-center text-xs text-ink-muted underline underline-offset-4 disabled:opacity-40"
                  onClick={() => {
                    setPrinciples((current) => current.filter((_, itemIndex) => itemIndex !== index));
                    setDirty(true);
                  }}
                >
                  Remove principle
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            disabled={principles.length >= 5}
              className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
            onClick={() => {
              setPrinciples((current) => [...current, { title: "", description: "" }]);
              setDirty(true);
            }}
          >
            Add principle
          </button>
        </div>
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} />
    </form>
  );
}
