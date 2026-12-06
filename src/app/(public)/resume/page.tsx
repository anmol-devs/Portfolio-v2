import type { Metadata } from "next";
import { Download, ExternalLink, FileText } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { getResumePageData } from "@/server/portfolio/queries";

export const metadata: Metadata = {
  title: "Resume",
  description: "View and download Anmol Singh's full-stack developer resume.",
};

export default async function ResumePage() {
  const { site, resume } = await getResumePageData();

  return (
    <section aria-labelledby="resume-heading" className="pb-24 pt-4 sm:pt-6">
      <PublicContainer>
        <p className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-ink-muted">Resume</p>
        <div className="mt-4 border-b border-line/80 pb-6">
          <h1 id="resume-heading" className="font-display text-[2.8rem] italic leading-[0.94] tracking-[-0.045em] sm:text-[4.4rem]">
            Resume
          </h1>
          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-[44ch] text-base leading-7 text-ink-muted">
              View and download my professional resume.
            </p>
            {resume ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="/resume/file"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm text-ink transition-colors hover:border-ink-muted"
                >
                  <ExternalLink aria-hidden="true" className="size-4" strokeWidth={1.7} />
                  Open PDF
                </a>
                <a
                  href={resume.downloadUrl}
                  download={resume.fileName}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-paper px-4 text-sm font-medium text-paper-ink transition-opacity hover:opacity-90"
                >
                  <Download aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  Download
                </a>
              </div>
            ) : null}
          </div>
        </div>

        {resume ? (
          <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-canvas text-ink-muted">
                  <FileText aria-hidden="true" className="size-4" strokeWidth={1.7} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink" title={resume.fileName}>{resume.fileName}</p>
                  <p className="mt-0.5 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">
                    PDF · {resume.sizeLabel}{resume.updatedAt ? ` · Updated ${resume.updatedAt}` : ""}
                  </p>
                </div>
              </div>
              <a
                href={resume.downloadUrl}
                download={resume.fileName}
                className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-ink sm:hidden"
              >
                <Download aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                Download PDF
              </a>
            </div>
            <iframe
              src="/resume/file#view=FitH"
              title={`${site.profile.name} resume PDF`}
              className="block h-[68svh] min-h-[min(480px,70svh)] w-full border-0 bg-white sm:h-[76svh] sm:min-h-[min(640px,72svh)]"
            />
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-line bg-surface p-8 text-center">
            <FileText aria-hidden="true" className="mx-auto size-6 text-ink-muted" strokeWidth={1.6} />
            <p className="mt-4 text-sm font-medium text-ink">Resume not configured</p>
            <p className="mt-1 text-sm text-ink-muted">Add the current PDF from the admin media library.</p>
          </div>
        )}

        {resume ? (
          <p className="mt-4 text-xs leading-5 text-ink-muted">
            If the inline preview is unavailable on your device, use <span className="text-ink">Open PDF</span> or <span className="text-ink">Download</span>.
          </p>
        ) : null}
      </PublicContainer>
    </section>
  );
}
