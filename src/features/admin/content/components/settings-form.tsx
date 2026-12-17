"use client";

import { useActionState, useState } from "react";
import { SegmentedTabs } from "@/features/admin/components/admin-controls";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import { MediaPickerField, type MediaPickerOption } from "@/features/admin/content/components/media-picker-field";
import { RichTextEditor } from "@/features/admin/content/components/rich-text-editor";
import { SocialLinksManager } from "@/features/admin/content/components/social-links-manager";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminPanel,
  AdminSaveBar,
  AdminTextAreaField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { updateSettingsAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type SettingsAdminData, type SocialLinkAdminData } from "@/server/admin/content/types";
import { cn } from "@/lib/cn";

const TABS = ["profile", "links", "copy", "media", "seo"] as const;
type SettingsTab = (typeof TABS)[number];

function resolveSettingsTab(value?: string): SettingsTab {
  if (value === "social") return "links";
  return TABS.includes(value as SettingsTab) ? (value as SettingsTab) : "profile";
}

export function SettingsForm({
  settings,
  socialLinks,
  imageOptions,
  resumeOptions,
  uploadEnabled,
  initialTab = "profile",
}: {
  settings: SettingsAdminData;
  socialLinks: SocialLinkAdminData[];
  imageOptions: MediaPickerOption[];
  resumeOptions: MediaPickerOption[];
  uploadEnabled: boolean;
  initialTab?: string;
}) {
  const [state, action, pending] = useActionState(updateSettingsAction, INITIAL_CONTENT_ACTION_STATE);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<SettingsTab>(() => resolveSettingsTab(initialTab));
  const [artworkMediaId, setArtworkMediaId] = useState(settings.heroArtworkMediaId);
  const [portraitMediaId, setPortraitMediaId] = useState(settings.heroPortraitMediaId);
  const [resumeMediaId, setResumeMediaId] = useState(settings.resumeMediaId);
  useUnsavedChanges(dirty && tab !== "links");

  const changeTab = (next: SettingsTab) => {
    setTab(next);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/admin/settings?tab=${next}`);
    }
  };

  return (
    <div className="space-y-5">
      <SegmentedTabs
        ariaLabel="Settings sections"
        value={tab}
        onChange={changeTab}
        options={[
          { value: "profile", label: "Profile & Contact" },
          { value: "links", label: "Social & URLs" },
          { value: "copy", label: "Homepage Copy" },
          { value: "media", label: "Resume & Media" },
          { value: "seo", label: "SEO" },
        ]}
      />

      <div className={cn(tab !== "links" && "hidden")}>
        <SocialLinksManager links={socialLinks} />
      </div>

      <form
        action={action}
        className={cn("space-y-5", tab === "links" && "hidden")}
        onChange={() => setDirty(true)}
        onSubmit={() => setDirty(false)}
      >
        <div role="tabpanel" aria-label="Profile and contact" hidden={tab !== "profile"} className="space-y-5">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
            <AdminPanel title="Identity" description="The core identity shown across the public portfolio.">
              <div className="space-y-4">
                <AdminTextField id="ownerName" name="ownerName" label="Owner name" defaultValue={settings.ownerName} maxLength={120} />
                <AdminTextField id="professionalTitle" name="professionalTitle" label="Professional title" defaultValue={settings.professionalTitle} maxLength={120} />
                <AdminTextField id="location" name="location" label="Location" defaultValue={settings.location} maxLength={120} />
                <AdminTextField id="availabilityLabel" name="availabilityLabel" label="Availability label" defaultValue={settings.availabilityLabel} maxLength={80} />
                <AdminCheckbox id="isAvailable" name="isAvailable" label="Show as available" hint="Controls the public availability state." defaultChecked={settings.isAvailable} />
              </div>
            </AdminPanel>

            <AdminPanel title="Hero copy" description="Keep the introduction concise and specific.">
              <div className="space-y-4">
                <AdminTextAreaField id="heroTagline" name="heroTagline" label="Hero tagline" defaultValue={settings.heroTagline} maxLength={320} rows={5} />
                <AdminTextAreaField id="heroRotatingRoles" name="heroRotatingRoles" label="Rotating roles" defaultValue={settings.heroRotatingRoles.join("\n")} hint="One role per line. These rotate after the static professional title." maxLength={240} rows={4} />
                <AdminTextField id="hireLabel" name="hireLabel" label="Hire link label" defaultValue={settings.hireLabel} hint="Shown beside the hero artwork and links to the public email." maxLength={24} />
              </div>
            </AdminPanel>
          </div>

          <AdminPanel title="Contact details" description="Public Gmail/contact address, response notes, and notification fallback.">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
              <AdminTextField id="contactEmail" name="contactEmail" label="Gmail / public contact email" type="email" defaultValue={settings.contactEmail} hint="Used for public email links and notifications when CONTACT_NOTIFICATION_EMAIL is not configured." />
              <AdminTextField id="contactPhone" name="contactPhone" label="Phone" defaultValue={settings.contactPhone} maxLength={40} hint="Optional. Leave blank to hide it." />
              <AdminTextAreaField id="availabilityNote" name="availabilityNote" label="Availability note" defaultValue={settings.availabilityNote} maxLength={240} rows={3} />
              <AdminTextField id="responseTimeNote" name="responseTimeNote" label="Response-time note" defaultValue={settings.responseTimeNote} maxLength={160} />
            </div>
          </AdminPanel>
        </div>

        <div role="tabpanel" aria-label="Homepage copy" hidden={tab !== "copy"} className="space-y-5">
          <AdminPanel title="Homepage prose" description="Exactly two paragraphs for the homepage About and Projects sections. Select text in the editor, then use Highlight or Dashed underline. Existing default copy renders identically.">
            <div className="space-y-5">
              <AdminTextField id="aboutTitle" name="aboutTitle" label="Homepage About heading" defaultValue={settings.aboutTitle} maxLength={60} hint="Defaults to About." />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
                <RichTextEditor id="homepage-about-1" name="homepageAboutParagraphs" label="About paragraph 1" defaultValue={settings.homepageAboutParagraphs[0] ?? []} maxLength={900} hint="Shown as the first homepage About paragraph." onChange={() => setDirty(true)} />
                <RichTextEditor id="homepage-about-2" name="homepageAboutParagraphs" label="About paragraph 2" defaultValue={settings.homepageAboutParagraphs[1] ?? []} maxLength={900} hint="Shown as the second homepage About paragraph." onChange={() => setDirty(true)} />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
                <RichTextEditor id="homepage-project-1" name="homepageProjectParagraphs" label="Projects paragraph 1" defaultValue={settings.homepageProjectParagraphs[0] ?? []} maxLength={900} hint="Left side of the project folder when details are open." onChange={() => setDirty(true)} />
                <RichTextEditor id="homepage-project-2" name="homepageProjectParagraphs" label="Projects paragraph 2" defaultValue={settings.homepageProjectParagraphs[1] ?? []} maxLength={900} hint="Placed below the project folder when details are open." onChange={() => setDirty(true)} />
              </div>
            </div>
          </AdminPanel>

          <AdminPanel title="Section headings and music intro" description="Short labels that frame the public sections, plus the highlighted music intro.">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AdminTextField id="projectsTitle" name="projectsTitle" label="Projects title" defaultValue={settings.projectsTitle} maxLength={60} />
              <AdminTextField id="experienceTitle" name="experienceTitle" label="Experience title" defaultValue={settings.experienceTitle} maxLength={60} />
              <AdminTextField id="githubTitle" name="githubTitle" label="GitHub title" defaultValue={settings.githubTitle} maxLength={60} />
              <AdminTextField id="musicTitle" name="musicTitle" label="Music title" defaultValue={settings.musicTitle} maxLength={80} />
            </div>
            <div className="mt-4">
              <RichTextEditor id="music-intro-rich" name="musicIntroRich" label="Music intro" defaultValue={settings.musicIntroRich} maxLength={180} hint="The first sentence and final word are highlighted by default; change any selection here." onChange={() => setDirty(true)} />
            </div>
          </AdminPanel>
        </div>

        <div role="tabpanel" aria-label="Resume and media" hidden={tab !== "media"} className="space-y-5">
          <AdminPanel title="Resume" description="Upload or select the current PDF. Saving updates the public /resume page and download filename without deleting older library assets.">
            <MediaPickerField
              id="resumeMediaId"
              name="resumeMediaId"
              label="Current resume PDF"
              hint={settings.resumeFileName ? `Current file: ${settings.resumeFileName}` : "No resume attached yet."}
              value={resumeMediaId}
              onChange={(next) => { setResumeMediaId(next); setDirty(true); }}
              options={resumeOptions}
              kind="document"
              emptyLabel="No resume selected"
              uploadEnabled={uploadEnabled}
            />
          </AdminPanel>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
            <AdminPanel title="Hero artwork" description="Wide artwork shown at the top of the homepage hero.">
              <MediaPickerField id="heroArtworkMediaId" name="heroArtworkMediaId" label="Hero artwork image" value={artworkMediaId} onChange={(next) => { setArtworkMediaId(next); setDirty(true); }} options={imageOptions} uploadEnabled={uploadEnabled} emptyLabel="No hero artwork selected" />
            </AdminPanel>
            <AdminPanel title="Hero portrait" description="Portrait shown in the hero, contact booking card, and profile avatar.">
              <MediaPickerField id="heroPortraitMediaId" name="heroPortraitMediaId" label="Hero portrait image" value={portraitMediaId} onChange={(next) => { setPortraitMediaId(next); setDirty(true); }} options={imageOptions} uploadEnabled={uploadEnabled} emptyLabel="No hero portrait selected" />
            </AdminPanel>
          </div>
        </div>

        <div role="tabpanel" aria-label="SEO" hidden={tab !== "seo"} className="space-y-5">
          <AdminPanel title="Search metadata" description="Used by metadata and social previews.">
            <div className="space-y-4">
              <AdminTextField id="seoTitle" name="seoTitle" label="SEO title" defaultValue={settings.seoTitle} maxLength={70} />
              <AdminTextAreaField id="seoDescription" name="seoDescription" label="SEO description" defaultValue={settings.seoDescription} maxLength={170} rows={4} />
              <AdminTextField id="canonicalBaseUrl" name="canonicalBaseUrl" label="Canonical base URL" type="url" defaultValue={settings.canonicalBaseUrl} />
            </div>
          </AdminPanel>
        </div>

        <input type="hidden" name="heroFocus" value={settings.heroFocus} />
        <input type="hidden" name="techStackTitle" value={settings.techStackTitle} />
        <input type="hidden" name="musicIntro" value={settings.musicIntro} />
        <input type="hidden" name="contactTitle" value={settings.contactTitle} />
        <input type="hidden" name="contactCta" value={settings.contactCta} />
        <input type="hidden" name="footerNote" value={settings.footerNote} />

        <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
        <AdminSaveBar pending={pending} />
      </form>
    </div>
  );
}
