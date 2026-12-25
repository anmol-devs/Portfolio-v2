import { describe, expect, it } from "vitest";
import { normalizeRichText, richTextToPlain } from "@/lib/rich-text";
import {
  cleanStringList,
  experienceContentSchema,
  homepageAboutContentSchema,
  homepageSelectionIssue,
  normalizeOrderUpdates,
  parseDateInput,
  planOrderMove,
  projectContentSchema,
  settingsContentSchema,
  socialLinkContentSchema,
  slugify,
  techStackContentSchema,
  testimonialContentSchema,
} from "@/server/admin/content/schemas";

describe("admin content schemas", () => {
  it("normalizes slugs and cleans repeated list fields", () => {
    expect(slugify("  My New Project  ")).toBe("my-new-project");
    expect(cleanStringList([" React ", "", "  ", "Node.js", "React"])).toEqual(["React", "Node.js"]);
  });

  it("validates settings and rejects unsafe canonical URLs", () => {
    const valid = {
      ownerName: "Anmol Singh",
      professionalTitle: "Full Stack Developer",
      location: "Jaipur, India",
      availabilityLabel: "Open to work",
      isAvailable: true,
      heroTagline: "A concise hero tagline.",
      heroFocus: "Currently building useful products.",
      heroRotatingRoles: ["UX Designer", "AI Developer", "Founder"],
      hireLabel: "HIRE ME",
      contactEmail: "person@example.com",
      contactPhone: "",
      availabilityNote: "Available for internships.",
      responseTimeNote: "Usually replies within a day.",
      seoTitle: "Anmol Singh | Full Stack Developer",
      seoDescription: "Portfolio of Anmol Singh, a full-stack developer building database-backed products.",
      canonicalBaseUrl: "https://example.com",
      techStackTitle: "Tech Stack",
      projectsTitle: "Projects",
      experienceTitle: "Experience",
      githubTitle: "GitHub Activity",
      musicTitle: "Good work needs rhythm.",
      musicIntro: "Music keeps me in flow. Time reminds me of the goal.",
      contactTitle: "Contact",
      contactCta: "Let's talk",
      footerNote: "Designed & built with intent",
      musicIntroRich: normalizeRichText("Music keeps me in flow. Time reminds me of the goal."),
      homepageProjectParagraphs: [
        normalizeRichText("I build products around a real problem and carry them through to something useful."),
        normalizeRichText("The system stays understandable, the interface stays clear, and the details hold up over time."),
      ],
      heroArtworkMediaId: "",
      heroPortraitMediaId: "",
      resumeMediaId: "",
    };
    expect(settingsContentSchema.safeParse(valid).success).toBe(true);
    expect(settingsContentSchema.safeParse({ ...valid, contactEmail: "invalid" }).success).toBe(false);
    expect(settingsContentSchema.safeParse({ ...valid, canonicalBaseUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(settingsContentSchema.safeParse({ ...valid, heroRotatingRoles: [] }).success).toBe(false);
    expect(settingsContentSchema.safeParse({ ...valid, hireLabel: "" }).success).toBe(false);
  });

  it("requires a heading and exactly two homepage About paragraphs", () => {
    const valid = {
      aboutTitle: "About",
      paragraphsRich: [
        normalizeRichText("First paragraph with useful detail and enough context."),
        normalizeRichText("Second paragraph with useful detail and enough context."),
      ],
    };
    expect(homepageAboutContentSchema.safeParse(valid).success).toBe(true);
    expect(homepageAboutContentSchema.safeParse({ ...valid, paragraphsRich: valid.paragraphsRich.slice(0, 1) }).success).toBe(false);
    expect(homepageAboutContentSchema.safeParse({
      ...valid,
      paragraphsRich: [...valid.paragraphsRich, normalizeRichText("A third paragraph should not be accepted.")],
    }).success).toBe(false);
    expect(homepageAboutContentSchema.safeParse({ ...valid, aboutTitle: "" }).success).toBe(false);
  });

  it("validates project status, URL protocols and required arrays", () => {
    const valid = {
      slug: "staywise-ai",
      title: "StayWise.ai",
      summary: "A full-stack hotel booking product with AI-assisted recommendations.",
      category: "Full-stack app",
      caseStudyTaglineRich: normalizeRichText("AI hotel booking, end to end"),
      caseStudyParagraphsRich: [
        normalizeRichText("StayWise.ai helps visitors discover hotels through AI-assisted recommendations and a direct search flow."),
        normalizeRichText("The product combines booking, payments, verified reviews and management tools in one application."),
        normalizeRichText("Redis-backed services keep repeated data paths responsive while MongoDB stores the underlying records."),
      ],
      caseStudyImageCaptionsRich: [
        normalizeRichText("AI hotel discovery and matching"),
        normalizeRichText("Booking and management dashboard"),
      ],
      caseStudyGalleryMediaIds: ["0123456789abcdef01234567", "89abcdef0123456789abcdef"],
      features: ["AI recommendations"],
      technologies: ["React", "Node.js", "MongoDB"],
      liveUrl: "https://example.com",
      githubUrl: "https://github.com/example/repo",
      status: "published",
      launchStatus: "live",
      coverMediaId: "",
      isFeatured: true,
    };
    expect(projectContentSchema.safeParse(valid).success).toBe(true);
    expect(projectContentSchema.safeParse({ ...valid, liveUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, status: "deleted" }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, slug: "Bad Slug" }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, launchStatus: "retired" }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, coverMediaId: "not-an-id" }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, caseStudyTaglineRich: [] }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, caseStudyParagraphsRich: [] }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, caseStudyImageCaptionsRich: [] }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, caseStudyGalleryMediaIds: [] }).success).toBe(false);
    expect(projectContentSchema.safeParse({
      ...valid,
      caseStudyImageCaptionsRich: [...valid.caseStudyImageCaptionsRich, normalizeRichText("Counter poster, scan or tap")],
      caseStudyGalleryMediaIds: [...valid.caseStudyGalleryMediaIds, "0123456789abcdef01234568"],
    }).success).toBe(true);
    expect(projectContentSchema.safeParse({
      ...valid,
      caseStudyGalleryMediaIds: [...valid.caseStudyGalleryMediaIds, "0123456789abcdef01234568"],
    }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, technologies: ["React", "Node.js"] }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, technologies: ["React", "Node.js", "MongoDB", "Redis"] }).success).toBe(true);
    expect(projectContentSchema.safeParse({ ...valid, technologies: ["React", "Node.js", "MongoDB", "Redis", "Python"] }).success).toBe(false);
    expect(projectContentSchema.safeParse({
      ...valid,
      status: "draft",
      isFeatured: false,
      caseStudyParagraphsRich: [],
      caseStudyImageCaptionsRich: [],
      caseStudyGalleryMediaIds: ["0123456789abcdef01234567"],
      technologies: ["React"],
    }).success).toBe(true);
    expect(projectContentSchema.safeParse({ ...valid, status: "draft", isFeatured: true }).success).toBe(false);
    expect(richTextToPlain(projectContentSchema.safeParse(valid).data?.caseStudyTaglineRich)).toBe("AI hotel booking, end to end");
  });

  it("validates Experience dates and contribution rules", () => {
    const valid = {
      company: "Xebia",
      role: "Full Stack Developer Intern",
      startDate: "2026-07-01",
      endDate: "2026-07-15",
      isCurrent: false,
      location: "Remote",
      description: "AI hospitality platform",
      contributions: ["Built Redis-backed REST APIs."],
      technologies: ["React", "Node.js"],
      isVisible: true,
    };
    expect(experienceContentSchema.safeParse(valid).success).toBe(true);
    expect(experienceContentSchema.safeParse({ ...valid, endDate: "2026-06-01" }).success).toBe(false);
    expect(experienceContentSchema.safeParse({ ...valid, contributions: [] }).success).toBe(false);
    expect(parseDateInput("2026-07-01")?.toISOString()).toBe("2026-07-01T00:00:00.000Z");
  });

  it("validates supported social platforms and safe URLs", () => {
    expect(socialLinkContentSchema.safeParse({ platform: "GitHub", url: "https://github.com/example", isActive: true }).success).toBe(true);
    expect(socialLinkContentSchema.safeParse({ platform: "Facebook", url: "https://example.com", isActive: true }).success).toBe(false);
    expect(socialLinkContentSchema.safeParse({ platform: "X", url: "javascript:alert(1)", isActive: true }).success).toBe(false);
    expect(socialLinkContentSchema.safeParse({ platform: "Other", label: "Dribbble", url: "https://dribbble.com/example", isActive: true }).success).toBe(true);
    expect(socialLinkContentSchema.safeParse({ platform: "Other", label: "", url: "https://dribbble.com/example", isActive: true }).success).toBe(false);
  });

  it("validates Tech Stack labels and icon keys", () => {
    expect(techStackContentSchema.safeParse({ label: "React", iconKey: "react", isVisible: true }).success).toBe(true);
    expect(techStackContentSchema.safeParse({ label: "", iconKey: "react", isVisible: true }).success).toBe(false);
    expect(techStackContentSchema.safeParse({ label: "React", iconKey: "unsupported", isVisible: true }).success).toBe(false);
  });

  it("validates testimonial author, rich quote bounds, and avatar ids", () => {
    const valid = {
      authorName: "Aarav Sharma",
      authorRole: "Product Designer",
      authorCompany: "Acme",
      quoteRich: normalizeRichText([
        { text: "The ", marks: [] },
        { text: "clearest onboarding flow", marks: ["emphasis", "underline"] },
        { text: " I have used in years.", marks: [] },
      ]),
      avatarMediaId: "0123456789abcdef01234567",
      isVisible: true,
    };
    const parsed = testimonialContentSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.quoteRich.some((span) => span.marks.includes("emphasis") && span.marks.includes("underline"))).toBe(true);
      expect(richTextToPlain(parsed.data.quoteRich)).toBe("The clearest onboarding flow I have used in years.");
    }

    expect(testimonialContentSchema.safeParse({ ...valid, authorName: " " }).success).toBe(false);
    expect(testimonialContentSchema.safeParse({ ...valid, authorRole: "x".repeat(121) }).success).toBe(false);
    expect(testimonialContentSchema.safeParse({ ...valid, authorCompany: "x".repeat(121) }).success).toBe(false);
    expect(testimonialContentSchema.safeParse({ ...valid, avatarMediaId: "not-an-id" }).success).toBe(false);
    expect(testimonialContentSchema.safeParse({ ...valid, quoteRich: normalizeRichText("Too short") }).success).toBe(false);
    expect(testimonialContentSchema.safeParse({ ...valid, quoteRich: normalizeRichText("x".repeat(601)) }).success).toBe(false);
    const manySpans = Array.from({ length: 241 }, (_, index) => ({
      text: "x",
      marks: index % 2 === 0 ? ["emphasis"] : [],
    }));
    expect(testimonialContentSchema.safeParse({ ...valid, quoteRich: manySpans }).success).toBe(false);
  });
});

describe("project ordering", () => {
  const projects = [
    { id: "a", order: 0 },
    { id: "b", order: 1 },
    { id: "c", order: 2 },
  ];

  it("swaps an item with its adjacent neighbour", () => {
    expect(planOrderMove(projects, "b", "up")).toEqual([
      { id: "b", order: 0 },
      { id: "a", order: 1 },
    ]);
  });

  it("returns no changes at the ends", () => {
    expect(planOrderMove(projects, "a", "up")).toEqual([]);
    expect(planOrderMove(projects, "c", "down")).toEqual([]);
  });

  it("normalizes gaps after deletion or legacy data", () => {
    expect(normalizeOrderUpdates([{ id: "a", order: 0 }, { id: "b", order: 2 }, { id: "c", order: 5 }])).toEqual([
      { id: "a", order: 0 },
      { id: "b", order: 1 },
      { id: "c", order: 2 },
    ]);
  });
});

describe("homepage project selection", () => {
  it("allows only published projects and enforces the three-project cap", () => {
    expect(homepageSelectionIssue({ status: "published", isFeatured: true, otherFeaturedCount: 2 })).toBeNull();
    expect(homepageSelectionIssue({ status: "published", isFeatured: false, otherFeaturedCount: 3 })).toBeNull();
    expect(homepageSelectionIssue({ status: "draft", isFeatured: true, otherFeaturedCount: 0 })).toMatch(/published/i);
    expect(homepageSelectionIssue({ status: "archived", isFeatured: true, otherFeaturedCount: 0 })).toMatch(/published/i);
    expect(homepageSelectionIssue({ status: "published", isFeatured: true, otherFeaturedCount: 3 })).toMatch(/three/);
  });
});
