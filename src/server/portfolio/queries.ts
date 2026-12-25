import "server-only";
import { isValidObjectId, type Types } from "mongoose";
import { cacheLife, cacheTag } from "next/cache";
import { DEFAULT_HERO_ROTATING_ROLES, DEFAULT_HIRE_LABEL } from "@/config/hero";
import { DEFAULT_ABOUT_TITLE, getDefaultHomepageCopy } from "@/config/homepage-copy";
import { connectDB } from "@/server/db/connection";
import { Experience, MediaAsset, MusicTrack, Project, SiteSettings, SocialLink, TechStackItem, Testimonial } from "@/server/db/models";
import { DEFAULT_MUSIC_INTRO, DEFAULT_MUSIC_TITLE } from "@/config/music";
import { buildMusicPlaylists } from "@/features/public-home/music-player-logic";
import { legacyMusicIntroRichText, legacyProjectCaptionRichText, legacyProjectParagraphRichText, normalizeRichText } from "@/lib/rich-text";
import { toRichTextParagraphs, toRichTextSpans } from "@/server/db/models/richText";
import { getMusicLanguages } from "@/server/music/languages";
import type {
  ExperienceView,
  HeroImageView,
  HomePageData,
  MusicPlaylistView,
  MusicLyricLine,
  ProjectView,
  ResumeDocumentView,
  ResumePageData,
  SiteView,
  TechnologyView,
  TestimonialView,
} from "@/features/public-home/types";
import { siteConfig } from "@/config/site";
import { getGitHubActivityView } from "@/server/github/queries";
import { PORTFOLIO_CACHE_TAGS } from "@/server/portfolio/cache-tags";

type MediaRecord = {
  url: string;
  width?: number | null;
  height?: number | null;
  altText?: string | null;
};

function resolveMediaImage(mediaById: Map<string, MediaRecord>, id?: Types.ObjectId | null): HeroImageView | undefined {
  if (!id) return undefined;
  const media = mediaById.get(id.toString());
  if (!media?.url || !media.width || !media.height || !media.altText) return undefined;
  return { src: media.url, width: media.width, height: media.height, alt: media.altText };
}
function formatMonthYear(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

function formatExperiencePeriod(startDate: Date, endDate?: Date | null, isCurrent = false) {
  const start = formatMonthYear(new Date(startDate));
  if (isCurrent) return `${start} – Present`;
  if (!endDate) return start;

  const end = formatMonthYear(new Date(endDate));
  return start === end ? start : `${start} – ${end}`;
}

export async function getSiteView(): Promise<SiteView> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.siteSettings, PORTFOLIO_CACHE_TAGS.socialLinks, PORTFOLIO_CACHE_TAGS.media);

  await connectDB();

  const [settings, socials] = await Promise.all([
    SiteSettings.findOne({ key: "site" }).lean(),
    SocialLink.find({ isActive: true }).sort({ order: 1 }).lean(),
  ]);

  if (!settings) {
    throw new Error("Site settings are not configured");
  }

  const mediaIds = [settings.hero.artworkMediaId, settings.hero.portraitMediaId].filter(
    (id): id is Types.ObjectId => Boolean(id),
  );
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds }, status: "active" })
        .select({ url: 1, width: 1, height: 1, altText: 1 })
        .lean()
    : [];
  const mediaById = new Map(media.map((asset) => [asset._id.toString(), asset]));

  return {
    profile: {
      name: settings.ownerName,
      role: settings.professionalTitle,
      availability: settings.availability.label,
      location: settings.location,
      tagline: settings.hero.tagline,
      focus: settings.hero.focus,
      email: settings.contact.email,
      availabilityNote: settings.contact.availabilityNote,
      responseTimeNote: settings.contact.responseTimeNote,
      resumeUrl: "/resume",
      socials: (() => {
        const platformOrder: Record<string, number> = { LinkedIn: 0, GitHub: 1, X: 2, Other: 3 };
        return [...socials]
          .sort((left, right) => (platformOrder[left.platform] ?? 9) - (platformOrder[right.platform] ?? 9) || left.order - right.order)
          .map((social) => ({ platform: social.platform, label: social.label || social.platform, href: social.url }));
      })(),
    },
    hero: {
      artwork: resolveMediaImage(mediaById, settings.hero.artworkMediaId),
      portrait: resolveMediaImage(mediaById, settings.hero.portraitMediaId),
      rotatingRoles: settings.hero.rotatingRoles?.length
        ? [...settings.hero.rotatingRoles]
        : [...DEFAULT_HERO_ROTATING_ROLES],
      hireLabel: settings.hero.hireLabel || DEFAULT_HIRE_LABEL,
    },
    sectionCopy: {
      aboutTitle: settings.sectionCopy.aboutTitle || DEFAULT_ABOUT_TITLE,
      techStackTitle: settings.sectionCopy.techStackTitle || "Tech Stack",
      projectsTitle: settings.sectionCopy.projectsTitle,
      experienceTitle: settings.sectionCopy.experienceTitle,
      githubTitle: settings.sectionCopy.githubTitle,
      musicTitle: settings.sectionCopy.musicTitle || DEFAULT_MUSIC_TITLE,
      musicIntro: settings.sectionCopy.musicIntro || DEFAULT_MUSIC_INTRO,
      musicIntroRich: normalizeRichText(
        settings.sectionCopy.musicIntroRich?.length
          ? toRichTextSpans(settings.sectionCopy.musicIntroRich)
          : legacyMusicIntroRichText(settings.sectionCopy.musicIntro || DEFAULT_MUSIC_INTRO),
      ),
      contactTitle: settings.sectionCopy.contactTitle,
      contactCta: settings.sectionCopy.contactCta,
      footerNote: settings.sectionCopy.footerNote,
    },
    homepageCopy: (() => {
      const defaults = getDefaultHomepageCopy();
      const aboutParagraphs = toRichTextParagraphs(settings.homepageCopy?.aboutParagraphs);
      const projectParagraphs = toRichTextParagraphs(settings.homepageCopy?.projectParagraphs);
      return {
        aboutParagraphs: aboutParagraphs.length ? aboutParagraphs : defaults.aboutParagraphs,
        projectParagraphs: projectParagraphs.length ? projectParagraphs : defaults.projectParagraphs,
      };
    })(),
    seo: {
      title: settings.seo.title,
      description: settings.seo.description,
      canonicalBaseUrl: settings.seo.canonicalBaseUrl,
    },
  };
}
function formatFileSize(bytes: number) {
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) return `${Math.max(1, Math.round(kilobytes))} KB`;
  return `${(kilobytes / 1024).toFixed(1)} MB`;
}

export async function getResumeView(): Promise<ResumeDocumentView | null> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.siteSettings, PORTFOLIO_CACHE_TAGS.media);

  await connectDB();

  const settings = await SiteSettings.findOne({ key: "site" })
    .select({ "resume.mediaId": 1, "resume.fileName": 1, "resume.lastUpdatedAt": 1 })
    .lean();
  if (!settings?.resume?.mediaId) return null;

  const media = await MediaAsset.findOne({
    _id: settings.resume.mediaId,
    kind: "document",
    mimeType: "application/pdf",
    status: "active",
  })
    .select({ url: 1, fileName: 1, sizeBytes: 1, updatedAt: 1 })
    .lean();
  if (!media?.url) return null;

  const updatedAt = settings.resume.lastUpdatedAt ?? media.updatedAt;

  return {
    url: media.url,
    downloadUrl: "/resume/download",
    fileName: settings.resume.fileName || media.fileName,
    updatedAt: updatedAt
      ? new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }).format(updatedAt)
      : null,
    sizeLabel: formatFileSize(media.sizeBytes),
  };
}

export async function getResumePageData(): Promise<ResumePageData> {
  const [site, resume] = await Promise.all([getSiteView(), getResumeView()]);
  return { site, resume };
}

export async function getTechStackView(): Promise<TechnologyView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.techStack);

  await connectDB();

  const items = await TechStackItem.find({ isVisible: true }).sort({ order: 1, createdAt: 1 }).lean();
  return items.map((item) => ({ id: item._id.toString(), label: item.label, iconKey: item.iconKey }));
}

async function loadProjectsView(filter: Record<string, unknown>, limit?: number): Promise<ProjectView[]> {
  await connectDB();
  let query = Project.find(filter).sort({ order: 1, publishedAt: -1 });
  if (limit) query = query.limit(limit);
  const projects = await query.lean();
  const coverIds = projects
    .map((project) => project.coverMediaId)
    .filter((id): id is Types.ObjectId => Boolean(id));
  const galleryIds = projects.flatMap((project) => project.caseStudy?.galleryMediaIds ?? []);
  const mediaIds = [...coverIds, ...galleryIds];
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds }, status: "active" })
        .select({ url: 1, width: 1, height: 1, altText: 1 })
        .lean()
    : [];
  const mediaById = new Map(media.map((asset) => [asset._id.toString(), asset]));

  return projects.map((project) => {
    const cover = resolveMediaImage(mediaById, project.coverMediaId);
    const images = (project.caseStudy?.galleryMediaIds ?? [])
      .map((id) => resolveMediaImage(mediaById, id))
      .filter((image): image is HeroImageView => Boolean(image))
      .slice(0, 3);

    const tagline = project.caseStudy?.tagline?.trim() || project.category || "Project";
    const paragraphs = project.caseStudy?.paragraphs?.map((paragraph) => paragraph.trim()).filter(Boolean).length
      ? project.caseStudy.paragraphs.map((paragraph) => paragraph.trim()).filter(Boolean)
      : [project.summary];
    const imageCaptions = project.caseStudy?.imageCaptions?.map((caption) => caption.trim()).filter(Boolean).slice(0, 3).length
      ? project.caseStudy.imageCaptions.map((caption) => caption.trim()).filter(Boolean).slice(0, 3)
      : project.features.slice(0, 3);
    const storedTaglineRich = toRichTextSpans(project.caseStudy?.taglineRich);
    const storedParagraphsRich = toRichTextParagraphs(project.caseStudy?.paragraphsRich);
    const storedCaptionsRich = toRichTextParagraphs(project.caseStudy?.imageCaptionsRich);
    return {
      id: project.slug,
      title: project.title,
      description: project.summary,
      category: project.category || "Project",
      caseStudy: {
        tagline,
        taglineRich: storedTaglineRich.length ? storedTaglineRich : normalizeRichText(tagline),
        paragraphs,
        paragraphsRich: storedParagraphsRich.length
          ? storedParagraphsRich.map((paragraph) => normalizeRichText(paragraph))
          : paragraphs.map((paragraph) => legacyProjectParagraphRichText(paragraph)),
        imageCaptions,
        imageCaptionsRich: storedCaptionsRich.length
          ? storedCaptionsRich.map((caption) => normalizeRichText(caption))
          : imageCaptions.map((caption) => legacyProjectCaptionRichText(caption)),
        images: images.length ? images : cover ? [cover, cover] : [],
      },
      features: project.features,
      technologies: project.technologies,
      liveUrl: project.liveUrl || undefined,
      githubUrl: project.githubUrl || undefined,
      status: project.launchStatus === "building" ? "Building" : "Live",
      cover,
    };
  });
}

export async function getFeaturedProjectsView(): Promise<ProjectView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.projects, PORTFOLIO_CACHE_TAGS.media);
  return loadProjectsView({ status: "published", isFeatured: true }, 3);
}

export async function getAllProjectsView(): Promise<ProjectView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.projects, PORTFOLIO_CACHE_TAGS.media);
  return loadProjectsView({ status: "published" });
}

export async function getProjectDetailView(slug: string) {
  const projects = await getAllProjectsView();
  const index = projects.findIndex((project) => project.id === slug);
  if (index < 0) return null;

  return {
    project: projects[index],
    previousProject: projects.length > 1 ? projects[(index - 1 + projects.length) % projects.length] : null,
    nextProject: projects.length > 1 ? projects[(index + 1) % projects.length] : null,
  };
}

export async function getExperiencesView(): Promise<ExperienceView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.experience);

  await connectDB();

  const experiences = await Experience.find({ isVisible: true }).sort({ order: 1, startDate: -1 }).lean();

  return experiences.map((experience) => ({
    company: experience.company,
    role: experience.role,
    period: formatExperiencePeriod(experience.startDate, experience.endDate, experience.isCurrent),
    location: experience.location,
    description: experience.description,
    contributions: experience.contributions,
    technologies: experience.technologies,
  }));
}

export async function getTestimonialsView(): Promise<TestimonialView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.testimonials, PORTFOLIO_CACHE_TAGS.media);

  await connectDB();

  const testimonials = await Testimonial.find({ isVisible: true })
    .sort({ order: 1, createdAt: 1 })
    .lean();
  const avatarIds = testimonials
    .map((testimonial) => testimonial.avatarMediaId)
    .filter((id): id is Types.ObjectId => Boolean(id));
  const media = avatarIds.length
    ? await MediaAsset.find({ _id: { $in: avatarIds }, status: "active", kind: "image" })
        .select({ url: 1, width: 1, height: 1, altText: 1 })
        .lean()
    : [];
  const mediaById = new Map(media.map((asset) => [asset._id.toString(), asset]));

  return testimonials.map((testimonial) => ({
    id: testimonial._id.toString(),
    authorName: testimonial.authorName,
    authorRole: testimonial.authorRole?.trim() || undefined,
    authorCompany: testimonial.authorCompany?.trim() || undefined,
    quoteRich: normalizeRichText(toRichTextSpans(testimonial.quoteRich)),
    avatar: resolveMediaImage(mediaById, testimonial.avatarMediaId),
  }));
}

export async function getMusicPlaylistsView(): Promise<MusicPlaylistView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.music, PORTFOLIO_CACHE_TAGS.media);

  await connectDB();

  const tracks = await MusicTrack.find({ isPublished: true })
    .select({ title: 1, artist: 1, language: 1, durationSeconds: 1, coverMediaId: 1, audioMediaId: 1, order: 1, hasLyrics: 1, isDefault: 1 })
    .sort({ order: 1, createdAt: 1 })
    .lean();
  const mediaIds = tracks.flatMap((track) => [track.coverMediaId, track.audioMediaId]).filter(
    (id): id is Types.ObjectId => Boolean(id),
  );
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds }, status: "active" })
        .select({ url: 1, width: 1, height: 1, altText: 1, kind: 1, mimeType: 1, durationSeconds: 1 })
        .lean()
    : [];
  const mediaById = new Map(media.map((asset) => [asset._id.toString(), asset]));
  const languages = await getMusicLanguages();

  return buildMusicPlaylists(tracks.map((track) => {
        const coverAsset = track.coverMediaId ? mediaById.get(track.coverMediaId.toString()) : undefined;
        const audioAsset = track.audioMediaId ? mediaById.get(track.audioMediaId.toString()) : undefined;
        const cover = resolveMediaImage(mediaById, track.coverMediaId);
        const audio = audioAsset?.kind === "audio" && audioAsset.url ? audioAsset : undefined;

        return {
          id: track._id.toString(),
          title: track.title,
          artist: track.artist,
          language: track.language,
          durationSeconds: track.durationSeconds ?? audio?.durationSeconds ?? undefined,
          cover: coverAsset?.kind === "image" ? cover : undefined,
          audioUrl: audio?.url,
          audioMimeType: audio?.mimeType,
          hasLyrics: Boolean(track.hasLyrics),
          isDefault: Boolean(track.isDefault),
          order: track.order,
        };
      }), languages.map((language) => ({
        key: language.key,
        label: language.label,
        order: language.order,
        isVisible: language.isVisible,
      })));
}

async function getCachedMusicLyricsView(id: string): Promise<MusicLyricLine[] | null> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.music);

  await connectDB();
  const track = await MusicTrack.findOne({ _id: id, isPublished: true })
    .select({ lyrics: 1, hasLyrics: 1 })
    .lean();
  if (!track?.hasLyrics || !track.lyrics?.length) return null;
  return track.lyrics
    .map((line) => ({ timeSeconds: line.timeSeconds, text: line.text }))
    .sort((left, right) => left.timeSeconds - right.timeSeconds);
}

export async function getMusicLyricsView(id: string): Promise<MusicLyricLine[] | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const exists = await MusicTrack.exists({ _id: id, isPublished: true, hasLyrics: true });
  if (!exists) return null;
  return getCachedMusicLyricsView(id);
}

export async function getHomePageData(): Promise<HomePageData> {
  const [site, projects, experiences, music, testimonials] = await Promise.all([
    getSiteView(),
    getFeaturedProjectsView(),
    getExperiencesView(),
    getMusicPlaylistsView(),
    getTestimonialsView(),
  ]);

  const githubUsername =
    site.profile.socials
      .find((social) => social.platform === "GitHub")
      ?.href.match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]+)/i)?.[1] ?? siteConfig.githubUsername;
  const githubActivity = await getGitHubActivityView(githubUsername);

  return {
    site,
    projects,
    experiences,
    githubActivity,
    music,
    testimonials,
  };
}
