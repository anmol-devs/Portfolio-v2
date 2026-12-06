"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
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

function RepeatableList({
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
              className="min-h-11 rounded-xl border border-line px-3 text-ink-muted transition-colors hover:text-ink"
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

export function ProjectForm({ project, coverOptions }: { project?: ProjectAdminData; coverOptions: ProjectCoverOption[] }) {
  const isCreate = !project;
  const [state, action, pending] = useActionState(
    isCreate ? createProjectAction : updateProjectAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const [dirty, setDirty] = useState(false);
  const [features, setFeatures] = useState(project?.features.length ? project.features : [""]);
  const [technologies, setTechnologies] = useState(project?.technologies.length ? project.technologies : [""]);
  const [coverMediaId, setCoverMediaId] = useState(project?.coverMediaId ?? "");
  const [galleryMediaIds, setGalleryMediaIds] = useState<string[]>([
    project?.caseStudyGalleryMediaIds[0] ?? "",
    project?.caseStudyGalleryMediaIds[1] ?? "",
  ]);
  useUnsavedChanges(dirty);
  const selectedCover = coverOptions.find((option) => option.id === coverMediaId);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {project ? <input type="hidden" name="projectId" value={project.id} /> : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminPanel title="Project basics" description="The title, URL slug and concise public summary.">
          <div className="space-y-4">
            <AdminTextField id="title" name="title" label="Title" defaultValue={project?.title ?? ""} maxLength={120} required />
            <AdminTextField id="slug" name="slug" label="URL slug" defaultValue={project?.slug ?? ""} maxLength={100} hint="Lowercase letters, numbers and hyphens. Leave blank to derive it from the title." />
            <AdminTextField id="category" name="category" label="Category" defaultValue={project?.category ?? ""} maxLength={80} hint="Shown under the project title, for example Full-stack app." required />
            <AdminTextAreaField id="summary" name="summary" label="Summary" defaultValue={project?.summary ?? ""} maxLength={600} rows={5} required />
          </div>
        </AdminPanel>

        <AdminPanel title="Publishing" description="Drafts and archived projects stay out of the public portfolio.">
          <div className="space-y-4">
            <AdminSelectField id="status" name="status" label="Status" defaultValue={project?.status ?? "draft"}>
              {(["draft", "published", "archived"] satisfies ProjectAdminStatus[]).map((status) => (
                <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>
              ))}
            </AdminSelectField>
            <AdminSelectField id="launchStatus" name="launchStatus" label="Public status" defaultValue={project?.launchStatus ?? "live"}>
              <option value="live">Live</option>
              <option value="building">Building</option>
            </AdminSelectField>
            <AdminCheckbox id="isFeatured" name="isFeatured" label="Featured project" hint="Keeps this project marked as featured in the database." defaultChecked={project?.isFeatured ?? true} />
            {project ? (
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                <div><dt>Order</dt><dd className="mt-1 font-mono text-ink">{project.order}</dd></div>
                <div><dt>Last saved</dt><dd className="mt-1 text-ink">{new Date(project.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</dd></div>
              </dl>
            ) : null}
          </div>
        </AdminPanel>
      </div>

      <AdminPanel title="Case study" description="The short tagline and three or four paragraphs shown on the project detail page.">
        <div className="space-y-4">
          <AdminTextField
            id="caseStudyTagline"
            name="caseStudyTagline"
            label="Tagline"
            defaultValue={project?.caseStudyTagline ?? ""}
            maxLength={90}
            hint="Four or five words work best. Example: Never leaves your Mac."
          />
          <AdminTextAreaField
            id="caseStudyParagraphs"
            name="caseStudyParagraphs"
            label="Case-study paragraphs"
            defaultValue={project?.caseStudyParagraphs.join("\n\n") ?? ""}
            maxLength={3600}
            rows={12}
            hint="Separate paragraphs with one blank line. Published projects need three or four paragraphs."
          />
          <AdminTextAreaField
            id="caseStudyImageCaptions"
            name="caseStudyImageCaptions"
            label="Image captions"
            defaultValue={project?.caseStudyImageCaptions.join("\n") ?? ""}
            maxLength={260}
            rows={3}
            hint="One 5-6 word caption per line. Published projects need two captions."
          />
        </div>
      </AdminPanel>

      <AdminPanel title="Cover image" description="Select an active image from the media library. A cover is required before publishing.">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
          <div className="space-y-3">
            <AdminSelectField
              id="coverMediaId"
              name="coverMediaId"
              label="Project cover"
              value={coverMediaId}
              onChange={(event) => {
                setCoverMediaId(event.target.value);
                setDirty(true);
              }}
            >
              <option value="">No cover selected</option>
              {project?.coverMediaId && !coverOptions.some((option) => option.id === project.coverMediaId) ? (
                <option value={project.coverMediaId}>Current cover (unavailable)</option>
              ) : null}
              {coverOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </AdminSelectField>
            {coverOptions.length === 0 ? (
              <p className="text-xs leading-5 text-ink-muted">Upload an image in the <a href="/admin/media" className="underline underline-offset-4 hover:text-ink">media library</a> first.</p>
            ) : null}
          </div>
          {selectedCover ? (
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-line bg-canvas">
              <Image src={selectedCover.url} alt="" fill sizes="288px" className="object-cover" />
            </div>
          ) : (
            <div className="grid aspect-[16/10] place-items-center rounded-xl border border-dashed border-line bg-canvas px-4 text-center text-xs text-ink-muted">
              Select a cover to preview it.
            </div>
          )}
        </div>
      </AdminPanel>

      <AdminPanel title="Case-study images" description="Choose the two interface images shown below the project hero.">
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((index) => (
            <AdminSelectField
              key={index}
              id={`caseStudyGalleryMediaId${index + 1}`}
              name="caseStudyGalleryMediaIds"
              label={`Gallery image ${index + 1}`}
              value={galleryMediaIds[index] ?? ""}
              onChange={(event) => {
                setGalleryMediaIds((current) => {
                  const next = [...current];
                  next[index] = event.target.value;
                  return next;
                });
                setDirty(true);
              }}
            >
              <option value="">Select an image</option>
              {coverOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </AdminSelectField>
          ))}
        </div>
      </AdminPanel>

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminPanel title="Feature labels" description="Short proof points shown alongside the project. One to eight.">
          <RepeatableList label="Features" name="features" values={features} placeholder="AI recommendations" onChange={(next) => { setFeatures(next); setDirty(true); }} />
        </AdminPanel>
        <AdminPanel title="Technology labels" description="Specific tools and platforms used in the project.">
          <RepeatableList label="Technologies" name="technologies" values={technologies} placeholder="React" onChange={(next) => { setTechnologies(next); setDirty(true); }} />
        </AdminPanel>
      </div>

      <AdminPanel title="Links" description="Optional live and source links. Only HTTP(S) URLs are accepted.">
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminTextField id="liveUrl" name="liveUrl" label="Live URL" type="url" defaultValue={project?.liveUrl ?? ""} hint="Example: https://product.example.com" />
          <AdminTextField id="githubUrl" name="githubUrl" label="GitHub URL" type="url" defaultValue={project?.githubUrl ?? ""} hint="Example: https://github.com/user/repo" />
        </div>
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create project" : "Save project"} />
    </form>
  );
}
