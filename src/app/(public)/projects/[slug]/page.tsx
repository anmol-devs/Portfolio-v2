import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { ViewTransition } from "react";
import { PublicContainer } from "@/components/ui/public-container";
import { RichText } from "@/components/ui/rich-text";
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
  return <Image src={image.src} alt={image.alt} fill sizes={sizes} quality={85} className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]" />;
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const detail = await getProjectDetailView(slug);
  if (!detail) notFound();

  const { project, nextProject } = detail;
  const domain = projectDomain(project.liveUrl);
  const gallery = project.caseStudy.images
    .slice(0, 3)
    .map((image, index) => ({
      image,
      caption: project.caseStudy.imageCaptions[index] ?? "",
      captionRich: project.caseStudy.imageCaptionsRich[index] ?? project.caseStudy.imageCaptions[index] ?? "",
    }))
    .filter((item) => item.caption.trim().length > 0);

  return (
    <article data-project-detail className="font-geist pb-20 pt-6 sm:pb-28 sm:pt-8">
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
          <div className="order-2 max-w-[26rem] md:order-1">
            <h1 className="font-geist text-[2.14rem] font-medium leading-[1.12] tracking-[-0.03em] text-balance text-ink">
              {project.title}.{" "}<span className="font-normal text-ink-muted"><RichText value={project.caseStudy.taglineRich} emphasisClassName="text-ink" /></span>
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
            <div className="order-1 relative mx-2 aspect-[4/3] overflow-hidden rounded-[1.1rem] border border-white/15 bg-canvas shadow-[0_20px_50px_-40px_rgba(0,0,0,0.95)] md:order-2 md:mx-0 md:aspect-[8/5]">
              <ProjectCover project={project} sizes="(max-width: 1024px) 100vw, 352px" priority />
              <span aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-white/10" />
            </div>
          </ViewTransition>
        </header>

        {gallery.length > 0 ? (
          <section
            aria-label={`${project.title} interface views`}
            className="mt-16 grid gap-x-3 gap-y-6 px-2 sm:grid-cols-2 sm:gap-y-8 sm:px-0 lg:relative lg:left-1/2 lg:w-[min(82rem,calc(100vw-4rem))] lg:-translate-x-1/2"
          >
            {gallery.map(({ image, caption, captionRich }, index) => (
              <figure
                key={`${index}-${caption.slice(0, 24)}`}
                className={`group min-w-0 ${index === 2 ? "sm:col-span-2 sm:mx-auto sm:w-full sm:max-w-[34rem]" : ""}`}
              >
                <div className={`relative overflow-hidden rounded-xl border border-line/80 bg-surface ${index === 2 ? "aspect-square" : "aspect-[4/3]"}`}>
                  <ProjectGalleryImage
                    image={image}
                    title={project.title}
                    sizes={
                      index === 2
                        ? "(max-width: 639px) calc(100vw - 3rem), 544px"
                        : "(max-width: 639px) calc(100vw - 3rem), (max-width: 839px) calc(50vw - 1.625rem), (max-width: 1023px) 374px, (max-width: 1375px) calc(50vw - 2.375rem), 650px"
                    }
                  />
                  <span aria-hidden="true" className="absolute inset-0 ring-1 ring-inset ring-white/10" />
                </div>
                <figcaption className="mt-2 text-sm leading-6 text-ink-muted sm:mt-3">
                  <RichText value={captionRich} emphasisClassName="font-medium text-ink" />
                </figcaption>
              </figure>
            ))}
          </section>
        ) : null}

        <div data-detail-paragraphs className="mt-14 max-w-[48rem] space-y-6">
          {project.caseStudy.paragraphs.map((paragraph, index) => (
            <p key={`${index}-${paragraph.slice(0, 24)}`} className="text-[1.06rem] leading-[1.66] text-ink-muted">
              <RichText value={project.caseStudy.paragraphsRich[index] ?? paragraph} emphasisClassName="text-ink" />
            </p>
          ))}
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
