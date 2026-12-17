"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import { RichTextEditor } from "@/features/admin/content/components/rich-text-editor";
import {
  AdminActionMessage,
  AdminPanel,
  AdminSaveBar,
  AdminTextAreaField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { updateAboutAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type AboutAdminData } from "@/server/admin/content/types";
import type { RichText } from "@/lib/rich-text";

type ParagraphItem = { key: string; value: RichText };
type PrincipleItem = { key: string; title: string; description: string };

export function AboutForm({ about }: { about: AboutAdminData }) {
  const [state, action, pending] = useActionState(updateAboutAction, INITIAL_CONTENT_ACTION_STATE);
  const [dirty, setDirty] = useState(false);
  const [paragraphs, setParagraphs] = useState<ParagraphItem[]>(() =>
    about.paragraphsRich.map((value, index) => ({ key: `about-${index}`, value })),
  );
  const [principles, setPrinciples] = useState<PrincipleItem[]>(() =>
    about.principles.map((principle, index) => ({ key: `principle-${index}`, ...principle })),
  );
  useUnsavedChanges(dirty);

  const updateParagraph = (key: string, value: RichText) => {
    setParagraphs((current) => current.map((item) => item.key === key ? { ...item, value } : item));
    setDirty(true);
  };

  const updatePrinciple = (key: string, patch: Partial<Pick<PrincipleItem, "title" | "description">>) => {
    setPrinciples((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
    setDirty(true);
  };

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      <AdminPanel title="Profile story" description="Three to five short paragraphs for the dedicated About route. Select text in an editor, then apply Highlight or Dashed underline.">
        <div className="space-y-4">
          <AdminTextField id="headline" name="headline" label="Headline" defaultValue={about.headline} maxLength={120} />
          <AdminTextAreaField id="introduction" name="introduction" label="Introduction" defaultValue={about.introduction} maxLength={500} rows={4} />
          <div className="space-y-4">
            {paragraphs.map((item, index) => (
              <div key={item.key} className="rounded-[20px] border border-white/[0.08] bg-canvas/45 p-3.5">
                <RichTextEditor
                  id={`about-paragraph-${index + 1}`}
                  name="paragraphsRich"
                  label={`Paragraph ${index + 1}`}
                  defaultValue={item.value}
                  maxLength={900}
                  onChange={(value) => updateParagraph(item.key, value)}
                />
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={paragraphs.length <= 3}
                    className="inline-flex min-h-10 items-center gap-1.5 text-xs text-red-200 underline underline-offset-4 disabled:opacity-35"
                    onClick={() => {
                      setParagraphs((current) => current.filter((entry) => entry.key !== item.key));
                      setDirty(true);
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />Remove paragraph
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              disabled={paragraphs.length >= 5}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/10 px-4 text-xs text-ink-muted transition-colors hover:text-ink disabled:opacity-35"
              onClick={() => {
                setParagraphs((current) => [...current, { key: `about-${crypto.randomUUID()}`, value: [] }]);
                setDirty(true);
              }}
            >
              <Plus aria-hidden="true" className="size-3.5" />Add paragraph
            </button>
          </div>
        </div>
      </AdminPanel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <AdminPanel title="Education" description="The compact education block on the About route.">
          <div className="space-y-4">
            <AdminTextField id="educationDegree" name="educationDegree" label="Degree" defaultValue={about.educationDegree} maxLength={160} />
            <AdminTextField id="educationInstitution" name="educationInstitution" label="Institution" defaultValue={about.educationInstitution} maxLength={160} />
            <AdminTextField id="educationDetail" name="educationDetail" label="Detail" defaultValue={about.educationDetail} maxLength={80} />
            <AdminTextField id="educationPeriod" name="educationPeriod" label="Period" defaultValue={about.educationPeriod} maxLength={80} />
          </div>
        </AdminPanel>
        <AdminPanel title="Current focus" description="A direct statement of what you are building now.">
          <AdminTextAreaField id="currentFocus" name="currentFocus" label="Current focus" defaultValue={about.currentFocus} maxLength={300} rows={5} />
        </AdminPanel>
      </div>

      <AdminPanel title="Working principles" description="One to five concise principles with a short explanation.">
        <div className="space-y-4">
          {principles.map((principle, index) => (
            <div key={principle.key} className="grid gap-3 rounded-[20px] border border-white/[0.08] bg-canvas/45 p-3.5 sm:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
              <AdminTextField
                id={`principle-title-${index}`}
                name="principleTitle"
                label={`Principle ${index + 1} title`}
                value={principle.title}
                onChange={(event) => updatePrinciple(principle.key, { title: event.target.value })}
                maxLength={100}
              />
              <AdminTextAreaField
                id={`principle-description-${index}`}
                name="principleDescription"
                label="Description"
                value={principle.description}
                onChange={(event) => updatePrinciple(principle.key, { description: event.target.value })}
                maxLength={240}
                rows={3}
              />
              <div className="flex justify-end sm:col-span-2">
                <button
                  type="button"
                  disabled={principles.length <= 1}
                  className="inline-flex min-h-10 items-center gap-1.5 text-xs text-red-200 underline underline-offset-4 disabled:opacity-35"
                  onClick={() => {
                    setPrinciples((current) => current.filter((entry) => entry.key !== principle.key));
                    setDirty(true);
                  }}
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />Remove principle
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            disabled={principles.length >= 5}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/10 px-4 text-xs text-ink-muted transition-colors hover:text-ink disabled:opacity-35"
            onClick={() => {
              setPrinciples((current) => [...current, { key: `principle-${crypto.randomUUID()}`, title: "", description: "" }]);
              setDirty(true);
            }}
          >
            <Plus aria-hidden="true" className="size-3.5" />Add principle
          </button>
        </div>
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} />
    </form>
  );
}
