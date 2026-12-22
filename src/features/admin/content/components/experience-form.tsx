"use client";

import { useActionState, useState } from "react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminDateField,
  AdminPanel,
  AdminSaveBar,
  AdminTextAreaField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { createExperienceAction, updateExperienceAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type ExperienceAdminData } from "@/server/admin/content/types";

function RepeatableExperienceList({
  label,
  name,
  values,
  placeholder,
  onChange,
}: {
  label: string;
  name: string;
  values: string[];
  placeholder: string;
  onChange: (values: string[]) => void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-ink">{label}</p>
      <div className="mt-2 space-y-2">
        {values.map((value, index) => (
          <div key={index} className="flex gap-2">
            <input
              name={name}
              value={value}
              placeholder={placeholder}
              aria-label={`${label} ${index + 1}`}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none placeholder:text-ink-muted/60"
              onChange={(event) => {
                const next = [...values];
                next[index] = event.target.value;
                onChange(next);
              }}
            />
            <button
              type="button"
              aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:text-ink"
              onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="mt-2 inline-flex min-h-11 items-center text-xs text-ink-muted underline underline-offset-4 hover:text-ink"
        onClick={() => onChange([...values, ""])}
      >
        Add {label.toLowerCase()}
      </button>
    </div>
  );
}

export function ExperienceForm({ experience }: { experience?: ExperienceAdminData }) {
  const isCreate = !experience;
  const [state, action, pending] = useActionState(
    isCreate ? createExperienceAction : updateExperienceAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const [dirty, setDirty] = useState(false);
  const [isCurrent, setIsCurrent] = useState(experience?.isCurrent ?? false);
  const [startDate, setStartDate] = useState(experience?.startDate ?? "");
  const [endDate, setEndDate] = useState(experience?.endDate ?? "");
  const [contributions, setContributions] = useState(experience?.contributions.length ? experience.contributions : [""]);
  const [technologies, setTechnologies] = useState(experience?.technologies.length ? experience.technologies : [""]);
  useUnsavedChanges(dirty);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {experience ? <input type="hidden" name="experienceId" value={experience.id} /> : null}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <AdminPanel title="Role" description="The company, role and date range shown in the public experience timeline.">
          <div className="space-y-4">
            <AdminTextField id="company" name="company" label="Company" defaultValue={experience?.company ?? ""} maxLength={120} required />
            <AdminTextField id="role" name="role" label="Role" defaultValue={experience?.role ?? ""} maxLength={120} required />
            <AdminTextField id="location" name="location" label="Location" defaultValue={experience?.location ?? ""} maxLength={120} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminDateField
                id="startDate"
                name="startDate"
                label="Start date"
                value={startDate}
                onChange={(value) => {
                  setStartDate(value);
                  setDirty(true);
                }}
                required
              />
              <AdminDateField
                id="endDate"
                name="endDate"
                label="End date"
                value={endDate}
                onChange={(value) => {
                  setEndDate(value);
                  setDirty(true);
                }}
                placeholder="Select end date"
                disabled={isCurrent}
              />
            </div>
            <AdminCheckbox
              id="isCurrent"
              name="isCurrent"
              label="Current role"
              hint="Clears the end date and shows “Present” publicly."
              defaultChecked={isCurrent}
              onChange={(event) => {
                const checked = event.target.checked;
                setIsCurrent(checked);
                if (checked) setEndDate("");
                setDirty(true);
              }}
            />
          </div>
        </AdminPanel>
        <AdminPanel title="Publishing" description="Control public visibility. Hidden entries remain in the admin.">
          <div className="space-y-4">
            <AdminCheckbox id="isVisible" name="isVisible" label="Visible on public portfolio" defaultChecked={experience?.isVisible ?? true} />
            <AdminTextAreaField id="description" name="description" label="Public overview" defaultValue={experience?.description ?? ""} maxLength={240} rows={4} hint="A concise overview shown beneath the role and company." required />
            {experience ? (
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                <div><dt>Order</dt><dd className="mt-1 font-mono text-ink">{experience.order}</dd></div>
                <div><dt>Last saved</dt><dd className="mt-1 text-ink">{new Date(experience.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</dd></div>
              </dl>
            ) : null}
          </div>
        </AdminPanel>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <AdminPanel title="Contributions" description="One to five concise responsibility statements.">
          <RepeatableExperienceList label="Contributions" name="contributions" values={contributions} placeholder="Built Redis-backed APIs to reduce database load." onChange={(next) => { setContributions(next); setDirty(true); }} />
        </AdminPanel>
        <AdminPanel title="Technologies" description="Specific technologies used in this role.">
          <RepeatableExperienceList label="Technologies" name="technologies" values={technologies} placeholder="React" onChange={(next) => { setTechnologies(next); setDirty(true); }} />
        </AdminPanel>
      </div>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create experience" : "Save experience"} />
    </form>
  );
}
