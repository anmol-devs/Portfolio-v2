"use client";

import { useActionState, useState } from "react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminPanel,
  AdminSaveBar,
  AdminTextAreaField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { updateSettingsAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type SettingsAdminData } from "@/server/admin/content/types";

export function SettingsForm({ settings }: { settings: SettingsAdminData }) {
  const [state, action, pending] = useActionState(updateSettingsAction, INITIAL_CONTENT_ACTION_STATE);
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      <div className="grid gap-5 lg:grid-cols-2">
        <AdminPanel title="Identity" description="The core identity shown across the public portfolio.">
          <div className="space-y-4">
            <AdminTextField id="ownerName" name="ownerName" label="Owner name" defaultValue={settings.ownerName} maxLength={120} required />
            <AdminTextField id="professionalTitle" name="professionalTitle" label="Professional title" defaultValue={settings.professionalTitle} maxLength={120} required />
            <AdminTextField id="location" name="location" label="Location" defaultValue={settings.location} maxLength={120} required />
            <AdminTextField id="availabilityLabel" name="availabilityLabel" label="Availability label" defaultValue={settings.availabilityLabel} maxLength={80} required />
            <AdminCheckbox id="isAvailable" name="isAvailable" label="Show as available" hint="Controls the public availability state." defaultChecked={settings.isAvailable} />
          </div>
        </AdminPanel>

        <AdminPanel title="Hero copy" description="Keep the introduction concise and specific.">
          <div className="space-y-4">
            <AdminTextAreaField id="heroTagline" name="heroTagline" label="Hero tagline" defaultValue={settings.heroTagline} maxLength={320} rows={5} required />
            <AdminTextAreaField id="heroFocus" name="heroFocus" label="Current focus" defaultValue={settings.heroFocus} maxLength={180} rows={3} required />
            <AdminTextAreaField
              id="heroRotatingRoles"
              name="heroRotatingRoles"
              label="Rotating roles"
              defaultValue={settings.heroRotatingRoles.join("\n")}
              hint="One role per line. These rotate after the static professional title."
              maxLength={240}
              rows={4}
              required
            />
            <AdminTextField
              id="hireLabel"
              name="hireLabel"
              label="Hire link label"
              defaultValue={settings.hireLabel}
              hint="Shown beside the hero artwork and links to the public email."
              maxLength={24}
              required
            />
          </div>
        </AdminPanel>

        <AdminPanel title="Contact" description="Public contact details and response expectations.">
          <div className="space-y-4">
            <AdminTextField id="contactEmail" name="contactEmail" label="Public email" type="email" defaultValue={settings.contactEmail} required />
            <AdminTextField id="contactPhone" name="contactPhone" label="Phone" defaultValue={settings.contactPhone} maxLength={40} hint="Optional. Leave blank to hide it." />
            <AdminTextAreaField id="availabilityNote" name="availabilityNote" label="Availability note" defaultValue={settings.availabilityNote} maxLength={240} rows={3} required />
            <AdminTextField id="responseTimeNote" name="responseTimeNote" label="Response-time note" defaultValue={settings.responseTimeNote} maxLength={160} required />
          </div>
        </AdminPanel>

        <AdminPanel title="Search metadata" description="Used by metadata and social previews.">
          <div className="space-y-4">
            <AdminTextField id="seoTitle" name="seoTitle" label="SEO title" defaultValue={settings.seoTitle} maxLength={70} required />
            <AdminTextAreaField id="seoDescription" name="seoDescription" label="SEO description" defaultValue={settings.seoDescription} maxLength={170} rows={4} required />
            <AdminTextField id="canonicalBaseUrl" name="canonicalBaseUrl" label="Canonical base URL" type="url" defaultValue={settings.canonicalBaseUrl} required />
          </div>
        </AdminPanel>
      </div>

      <AdminPanel title="Section copy" description="Short labels used to frame the public sections.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AdminTextField id="techStackTitle" name="techStackTitle" label="Tech Stack title" defaultValue={settings.techStackTitle} maxLength={60} required />
          <AdminTextField id="projectsTitle" name="projectsTitle" label="Projects title" defaultValue={settings.projectsTitle} maxLength={60} required />
          <AdminTextField id="experienceTitle" name="experienceTitle" label="Experience title" defaultValue={settings.experienceTitle} maxLength={60} required />
          <AdminTextField id="githubTitle" name="githubTitle" label="GitHub title" defaultValue={settings.githubTitle} maxLength={60} required />
          <AdminTextField id="musicTitle" name="musicTitle" label="Music title" defaultValue={settings.musicTitle} maxLength={80} required />
          <AdminTextField id="musicIntro" name="musicIntro" label="Music intro" defaultValue={settings.musicIntro} maxLength={180} required />
          <AdminTextField id="contactTitle" name="contactTitle" label="Contact title" defaultValue={settings.contactTitle} maxLength={60} required />
          <AdminTextField id="contactCta" name="contactCta" label="Contact CTA" defaultValue={settings.contactCta} maxLength={80} required />
          <AdminTextField id="footerNote" name="footerNote" label="Footer note" defaultValue={settings.footerNote} maxLength={120} required />
        </div>
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} />
    </form>
  );
}
