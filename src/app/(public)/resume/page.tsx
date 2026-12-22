import type { Metadata } from "next";
import { Download, ExternalLink, FileText } from "lucide-react";
import { preload } from "react-dom";
import { PublicContainer } from "@/components/ui/public-container";
import { ResumePdfViewer } from "@/features/resume/components/resume-pdf-viewer";
import { getResumePageData } from "@/server/portfolio/queries";

export const metadata: Metadata = {
  title: "Resume",
  description: "View and download Anmol Singh's full-stack developer resume.",
};

export default async function ResumePage() {
  const { site, resume } = await getResumePageData();
  if (resume) {
    preload("/resume/file", {
      as: "fetch",
      crossOrigin: "anonymous",
      fetchPriority: "high",
      type: "application/pdf",
    });
  }

  return (
    <section aria-labelledby="resume-heading" className="pb-24 pt-24 sm:pt-32">
      <PublicContainer>
        <div className="border-b border-line/80 pb-6">
          <h1 id="resume-heading" className="font-geist text-[2.8rem] leading-[0.94] tracking-[-0.045em] sm:text-[4.4rem]">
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
          <ResumePdfViewer
            fileName={resume.fileName}
            meta={`PDF · ${resume.sizeLabel}${resume.updatedAt ? ` · Updated ${resume.updatedAt}` : ""}`}
            src="/resume/file"
            openUrl="/resume/file"
            downloadUrl={resume.downloadUrl}
            title={`${site.profile.name} resume PDF`}
          />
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
