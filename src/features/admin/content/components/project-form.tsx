"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import { MediaPickerField } from "@/features/admin/content/components/media-picker-field";
import { RichTextEditor } from "@/features/admin/content/components/rich-text-editor";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminPanel,
  AdminSaveBar,
  AdminSelectField,
  AdminTextAreaField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { createProjectAction, updateProjectAction } from "@/server/admin/content/actions";
import {
  INITIAL_CONTENT_ACTION_STATE,
  type ProjectAdminData,
  type ProjectAdminStatus,
  type ProjectCoverOption,
} from "@/server/admin/content/types";
import type { RichText } from "@/lib/rich-text";

function RepeatableList({
  label,
  name,
  values,
  placeholder,
  onChange,
  minItems = 0,
}: {
  label: string;
  name: string;
  values: string[];
  placeholder: string;
  onChange: (values: string[]) => void;
  minItems?: number;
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
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-canvas px-3 text-sm text-ink outline-none placeholder:text-ink-muted/50 focus:border-focus/60"
              onChange={(event) => {
                const next = [...values];
                next[index] = event.target.value;
                onChange(next);
              }}
            />
            <button
              type="button"
              disabled={values.length <= minItems}
              aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 text-ink-muted transition-colors hover:text-ink disabled:opacity-30"
              onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
            >
              <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.7} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-xs text-ink-muted underline underline-offset-4 hover:text-ink"
        onClick={() => onChange([...values, ""])}
      >
        <Plus aria-hidden="true" className="size-3.5" />Add {label.toLowerCase()}
      </button>
    </div>
  );
}

export function ProjectForm({
  project,
  coverOptions,
  uploadEnabled,
}: {
  project?: ProjectAdminData;
  coverOptions: ProjectCoverOption[];
  uploadEnabled: boolean;
}) {
  const isCreate = !project;
  const [state, action, pending] = useActionState(
    isCreate ? createProjectAction : updateProjectAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<ProjectAdminStatus>(project?.status ?? "draft");
  const [launchStatus, setLaunchStatus] = useState<"live" | "building">(project?.launchStatus ?? "live");
  const [isFeatured, setIsFeatured] = useState(project?.status === "published" ? project.isFeatured : false);
  const [features, setFeatures] = useState(project?.features.length ? project.features : [""]);
  const [technologies, setTechnologies] = useState(project?.technologies.length ? project.technologies : ["", "", ""]);
  const [coverMediaId, setCoverMediaId] = useState(project?.coverMediaId ?? "");
  const [galleryMediaIds, setGalleryMediaIds] = useState<string[]>([
    project?.caseStudyGalleryMediaIds[0] ?? "",
    project?.caseStudyGalleryMediaIds[1] ?? "",
    project?.caseStudyGalleryMediaIds[2] ?? "",
  ]);
  const initialParagraphs = project?.caseStudyParagraphsRich ?? [];
  const [paragraphs, setParagraphs] = useState<RichText[]>([
    initialParagraphs[0] ?? [],
    initialParagraphs[1] ?? [],
    initialParagraphs[2] ?? [],
    initialParagraphs[3] ?? [],
  ]);
  const [fourthParagraph, setFourthParagraph] = useState(initialParagraphs.length >= 4);
  const initialCaptions = project?.caseStudyImageCaptionsRich ?? [];
  const [captions, setCaptions] = useState<RichText[]>([
    initialCaptions[0] ?? [],
    initialCaptions[1] ?? [],
    initialCaptions[2] ?? [],
  ]);
  const [thirdGalleryImage, setThirdGalleryImage] = useState(Boolean(project?.caseStudyGalleryMediaIds[2] || initialCaptions[2]?.length));
  useUnsavedChanges(dirty);

  const updateParagraph = (index: number, value: RichText) => {
    setParagraphs((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
    setDirty(true);
  };

  const updateCaption = (index: number, value: RichText) => {
    setCaptions((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
    setDirty(true);
  };

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {project ? <input type="hidden" name="projectId" value={project.id} /> : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <AdminPanel title="Listing metadata" description="The title, URL slug, category and concise summary used on the projects index and homepage folder.">
          <div className="space-y-4">
            <AdminTextField id="title" name="title" label="Project title" defaultValue={project?.title ?? ""} maxLength={120} />
            <AdminTextField id="slug" name="slug" label="URL slug" defaultValue={project?.slug ?? ""} maxLength={100} hint="Lowercase letters, numbers and hyphens. Leave blank to derive from the title." />
            <AdminTextField id="category" name="category" label="Category" defaultValue={project?.category ?? ""} maxLength={80} hint="Shown on the project index, for example Full-stack app." />
            <AdminTextAreaField id="summary" name="summary" label="Summary" defaultValue={project?.summary ?? ""} maxLength={600} rows={4} hint="Used in metadata and as a fallback narrative." />
            <AdminTextField id="githubUrl" name="githubUrl" label="GitHub / source URL" type="url" defaultValue={project?.githubUrl ?? ""} hint="Optional HTTP(S) link." />
          </div>
        </AdminPanel>

        <AdminPanel title="Publishing & homepage folder" description="Only published projects can be selected for the homepage folder. Choose up to three projects across the admin.">
          <div className="space-y-4">
            <AdminSelectField
              id="status"
              name="status"
              label="Status"
              value={status}
              options={[
                { value: "draft", label: "Draft" },
                { value: "published", label: "Published" },
                { value: "archived", label: "Archived" },
              ]}
              onChange={(next) => {
                const nextStatus = next as ProjectAdminStatus;
                setStatus(nextStatus);
                if (nextStatus !== "published") setIsFeatured(false);
                setDirty(true);
              }}
            />
            <AdminSelectField
              id="launchStatus"
              name="launchStatus"
              label="Public launch status"
              value={launchStatus}
              options={[
                { value: "live", label: "Live" },
                { value: "building", label: "Building" },
              ]}
              onChange={(next) => {
                setLaunchStatus(next as "live" | "building");
                setDirty(true);
              }}
            />
            <AdminCheckbox
              id="isFeatured"
              name="isFeatured"
              label="Show on homepage folder"
              hint={status === "published" ? "Maximum three published projects can be selected." : "Publish this project before selecting it for the homepage folder."}
              checked={isFeatured}
              disabled={status !== "published"}
              onChange={(event) => { setIsFeatured(event.target.checked); setDirty(true); }}
            />
            {project ? (
              <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-canvas p-4 text-xs text-ink-muted">
                <div><dt>Order</dt><dd className="mt-1 font-mono text-ink">{project.order + 1}</dd></div>
                <div><dt>Last saved</dt><dd className="mt-1 text-ink">{new Date(project.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</dd></div>
              </dl>
            ) : null}
            <AdminPanel title="Feature labels" description="Short proof points shown alongside the project. One to eight." className="bg-canvas/50">
              <RepeatableList label="Features" name="features" values={features} placeholder="AI recommendations" minItems={1} onChange={(next) => { setFeatures(next); setDirty(true); }} />
            </AdminPanel>
          </div>
        </AdminPanel>
      </div>

      <AdminPanel title="Detail hero" description="The project detail hero uses the project title, highlighted tagline, live website link, and hero image.">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="space-y-4">
            <RichTextEditor
              id="case-study-tagline-rich"
              name="caseStudyTaglineRich"
              label="Hero tagline & highlights"
              defaultValue={project?.caseStudyTaglineRich ?? []}
              maxLength={90}
              hint="Shown after the title on the project detail hero. Highlight or dashed-underline words to emphasize them."
              onChange={() => setDirty(true)}
            />
            <AdminTextField id="liveUrl" name="liveUrl" label="Live website URL" type="url" defaultValue={project?.liveUrl ?? ""} hint="Shown under the hero heading as the website domain link." />
          </div>
          <MediaPickerField
            id="coverMediaId"
            name="coverMediaId"
            label="Hero / cover image"
            hint="Used as the detail hero image, homepage folder sheet artwork, and projects index preview."
            value={coverMediaId}
            onChange={(next) => { setCoverMediaId(next); setDirty(true); }}
            options={coverOptions}
            uploadEnabled={uploadEnabled}
            emptyLabel="No cover selected"
          />
        </div>
      </AdminPanel>

      <AdminPanel title="Case-study images" description="Two required gallery images and an optional third portrait or poster image, each with its own highlighted caption.">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
          {[0, 1].map((index) => (
            <div key={index} className="space-y-4 rounded-[20px] border border-white/[0.08] bg-canvas/45 p-4">
              <MediaPickerField
                id={`caseStudyGalleryMediaId${index + 1}`}
                name="caseStudyGalleryMediaIds"
                label={`Gallery image ${index + 1}`}
                value={galleryMediaIds[index] ?? ""}
                onChange={(next) => {
                  setGalleryMediaIds((current) => {
                    const updated = [...current];
                    updated[index] = next;
                    return updated;
                  });
                  setDirty(true);
                }}
                options={coverOptions}
                uploadEnabled={uploadEnabled}
                emptyLabel="Select a gallery image"
              />
              <RichTextEditor
                id={`case-study-caption-${index + 1}`}
                name="caseStudyImageCaptionsRich"
                label={`Caption ${index + 1}`}
                defaultValue={captions[index] ?? []}
                maxLength={120}
                hint="Shown below its image. Highlight words to emphasize them."
                onChange={(value) => updateCaption(index, value)}
              />
            </div>
          ))}
        </div>
        {thirdGalleryImage ? (
          <div className="mt-5 max-w-2xl space-y-4 rounded-[20px] border border-white/[0.08] bg-canvas/45 p-4">
            <MediaPickerField
              id="caseStudyGalleryMediaId3"
              name="caseStudyGalleryMediaIds"
              label="Gallery image 3 (optional poster)"
              value={galleryMediaIds[2] ?? ""}
              onChange={(next) => {
                setGalleryMediaIds((current) => {
                  const updated = [...current];
                  updated[2] = next;
                  return updated;
                });
                setDirty(true);
              }}
              options={coverOptions}
              uploadEnabled={uploadEnabled}
              emptyLabel="Select a poster or portrait image"
            />
            <RichTextEditor
              id="case-study-caption-3"
              name="caseStudyImageCaptionsRich"
              label="Caption 3 (optional)"
              defaultValue={captions[2] ?? []}
              maxLength={120}
              hint="Shown below the centered third image. Highlight words to emphasize them."
              onChange={(value) => updateCaption(2, value)}
            />
            <button
              type="button"
              className="inline-flex min-h-10 items-center text-xs text-red-200 underline underline-offset-4"
              onClick={() => {
                setThirdGalleryImage(false);
                setGalleryMediaIds((current) => {
                  const updated = [...current];
                  updated[2] = "";
                  return updated;
                });
                setCaptions((current) => {
                  const updated = [...current];
                  updated[2] = [];
                  return updated;
                });
                setDirty(true);
              }}
            >
              Remove optional third image
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-xs text-ink-muted transition-colors hover:text-ink"
            onClick={() => { setThirdGalleryImage(true); setDirty(true); }}
          >
            <Plus aria-hidden="true" className="size-3.5" />
            Add optional third image or poster
          </button>
        )}
      </AdminPanel>

      <AdminPanel title="Case-study narrative" description="Three or four paragraphs for published projects. Select words to highlight them with the brighter ink or dashed underline.">
        <div className="space-y-4">
          {[0, 1, 2].map((index) => (
            <div key={index} className="rounded-[20px] border border-white/[0.08] bg-canvas/45 p-3.5">
              <RichTextEditor
                id={`case-study-paragraph-${index + 1}`}
                name="caseStudyParagraphsRich"
                label={`Paragraph ${index + 1}`}
                defaultValue={paragraphs[index] ?? []}
                maxLength={900}
                onChange={(value) => updateParagraph(index, value)}
              />
            </div>
          ))}
          {fourthParagraph ? (
            <div className="rounded-[20px] border border-white/[0.08] bg-canvas/45 p-3.5">
              <RichTextEditor
                id="case-study-paragraph-4"
                name="caseStudyParagraphsRich"
                label="Paragraph 4 (optional)"
                defaultValue={paragraphs[3] ?? []}
                maxLength={900}
                onChange={(value) => updateParagraph(3, value)}
              />
              <button
                type="button"
                className="mt-3 inline-flex min-h-10 items-center text-xs text-red-200 underline underline-offset-4"
                onClick={() => { setFourthParagraph(false); setDirty(true); }}
              >
                Remove optional fourth paragraph
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-xs text-ink-muted transition-colors hover:text-ink"
              onClick={() => { setFourthParagraph(true); setDirty(true); }}
            >
              <Plus aria-hidden="true" className="size-3.5" />
              Add optional fourth paragraph
            </button>
          )}
        </div>
      </AdminPanel>

      <AdminPanel title="Tools & technologies" description="Three or four tools or languages for published projects. These appear below the case-study narrative.">
        <RepeatableList
          label="Tools / languages"
          name="technologies"
          values={technologies}
          placeholder="React"
          minItems={0}
          onChange={(next) => { setTechnologies(next); setDirty(true); }}
        />
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create project" : "Save project"} />
    </form>
  );
}
