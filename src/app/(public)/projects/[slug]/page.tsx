import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { ViewTransition } from "react";
import { PublicContainer } from "@/components/ui/public-container";
import type { MediaImageView, ProjectView } from "@/features/public-home/types";
import { getProjectDetailView } from "@/server/portfolio/queries";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getProjectDetailView(slug);
  if (!detail) return { title: "Project not found" };

  return {
    title: detail.project.title,
    description: detail.project.description,
  };
}

function projectDomain(value?: string) {
  if (!value) return null;
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function splitLead(paragraph: string) {
  const match = paragraph.match(/^(.+?[.!?])\s+(.+)$/);
  return match ? { lead: match[1], rest: match[2] } : { lead: paragraph, rest: "" };
}

function ProjectCover({
  project,
  sizes,
  priority = false,
}: {
  project: ProjectView;
  sizes: string;
  priority?: boolean;
}) {
  if (!project.cover) {
    return (
      <span className="grid size-full place-items-center bg-surface font-geist text-sm uppercase tracking-[0.18em] text-ink-muted">
        {project.title}
      </span>
    );
  }

  return (
    <Image
      src={project.cover.src}
      alt={project.cover.alt}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    />
  );
}

function ProjectGalleryImage({ image, title, sizes }: { image?: MediaImageView; title: string; sizes: string }) {
  if (!image) {
    return <span className="grid size-full place-items-center bg-surface text-sm text-ink-muted">{title}</span>;
  }
  return <Image src={image.src} alt={image.alt} fill sizes={sizes} className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]" />;
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const detail = await getProjectDetailView(slug);
  if (!detail) notFound();

  const { project, nextProject } = detail;
  const domain = projectDomain(project.liveUrl);

  return (
    <article data-project-detail className="font-geist pb-20 pt-8 sm:pb-28 sm:pt-12">
      <PublicContainer className="max-w-[50rem]">
        <Link
          href="/projects"
          transitionTypes={["nav-back"]}
          className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
          Projects
        </Link>

        <header className="mt-10 grid items-center gap-8 md:mt-14 md:grid-cols-[minmax(0,1fr)_20rem] md:gap-12">
          <div className="max-w-[26rem]">
            <h1 className="font-geist text-[2.14rem] font-medium leading-[1.12] tracking-[-0.03em] text-balance text-ink">
              {project.title}. <span className="font-normal text-ink-muted">{project.caseStudy.tagline}</span>
            </h1>
            {project.liveUrl && domain ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex items-center gap-2 text-[0.84rem] font-normal text-ink-muted transition-colors hover:text-ink"
              >
                {domain}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </a>
            ) : null}
          </div>

          <ViewTransition name={`project-${project.id}`} share="project-morph" default="none">
            <div className="@container overflow-hidden rounded-[1.1rem] border border-white/15 bg-surface shadow-[0_20px_50px_-40px_rgba(0,0,0,0.95)]">
              <div className="relative aspect-[8/5] overflow-hidden bg-canvas">
                <ProjectCover project={project} sizes="(max-width: 1024px) 100vw, 352px" priority />
                <span aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-white/10" />
              </div>
              <div className="flex min-h-[4.9rem] flex-col justify-center gap-1.5 border-t border-white/10 px-5 py-3.5">
                <p className="truncate text-[1.08rem] font-medium leading-none tracking-[-0.025em] text-ink">{project.title}</p>
                <p className="truncate text-[0.72rem] leading-none text-ink-muted">{project.caseStudy.tagline}</p>
              </div>
            </div>
          </ViewTransition>
        </header>

        <section
          aria-label={`${project.title} interface views`}
          className="mt-16 grid gap-x-3 gap-y-8 sm:grid-cols-2 lg:relative lg:left-1/2 lg:w-[min(82rem,calc(100vw-4rem))] lg:-translate-x-1/2"
        >
          {project.caseStudy.imageCaptions.slice(0, 2).map((caption, index) => (
            <figure key={caption} className="group min-w-0">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line/80 bg-surface">
                <ProjectGalleryImage
                  image={project.caseStudy.images[index]}
                  title={project.title}
                  sizes="(max-width: 640px) 100vw, 480px"
                />
                <span aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-white/10" />
              </div>
              <figcaption className="mt-3 text-sm leading-6">
                <span className="font-medium text-ink">{caption.split(/\s+/).slice(0, 2).join(" ")}</span>{" "}
                <span className="text-ink-muted">{caption.split(/\s+/).slice(2).join(" ")}</span>
              </figcaption>
            </figure>
          ))}
        </section>

        <div data-detail-paragraphs className="mt-14 max-w-[34rem] space-y-6">
          {project.caseStudy.paragraphs.map((paragraph) => {
            const { lead, rest } = splitLead(paragraph);
            return (
              <p key={paragraph} className="text-[1.06rem] leading-[1.66] text-ink-muted">
                <span className="text-ink">{lead}</span>{rest ? ` ${rest}` : ""}
              </p>
            );
          })}
        </div>

        <p data-detail-tools className="mt-10 text-sm leading-7 text-ink-muted">
          {project.technologies.join(" · ")}
        </p>

        {nextProject ? (
          <nav aria-label="Next project" className="mt-20 flex items-center justify-between gap-6 border-t border-white/10 pt-5">
            <span className="text-sm text-ink-muted">Next</span>
            <Link
              href={`/projects/${nextProject.id}`}
              transitionTypes={["nav-forward"]}
              className="group inline-flex items-center gap-3 text-sm font-medium text-ink"
            >
              {nextProject.title}
              <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </nav>
        ) : null}
      </PublicContainer>
    </article>
  );
}
