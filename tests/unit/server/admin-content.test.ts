import { describe, expect, it } from "vitest";
import {
  aboutContentSchema,
  cleanStringList,
  experienceContentSchema,
  normalizeOrderUpdates,
  parseDateInput,
  planOrderMove,
  projectContentSchema,
  settingsContentSchema,
  socialLinkContentSchema,
  slugify,
  techStackContentSchema,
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
      musicIntro: "Music keeps me in flow; Jaipur time keeps me grounded.",
      contactTitle: "Contact",
      contactCta: "Let's talk",
      footerNote: "Designed & built with intent",
    };
    expect(settingsContentSchema.safeParse(valid).success).toBe(true);
    expect(settingsContentSchema.safeParse({ ...valid, contactEmail: "invalid" }).success).toBe(false);
    expect(settingsContentSchema.safeParse({ ...valid, canonicalBaseUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(settingsContentSchema.safeParse({ ...valid, heroRotatingRoles: [] }).success).toBe(false);
    expect(settingsContentSchema.safeParse({ ...valid, hireLabel: "" }).success).toBe(false);
  });

  it("requires three to five About paragraphs", () => {
    const valid = {
      headline: "Some headline",
      introduction: "A short introduction with enough detail.",
      paragraphs: ["First paragraph with useful detail.", "Second paragraph with useful detail.", "Third paragraph with useful detail."],
      educationDegree: "B.Tech",
      educationInstitution: "University",
      educationDetail: "9.0 CGPA",
      educationPeriod: "Expected 2028",
      currentFocus: "Building useful software.",
      principleTitles: ["Principle one"],
      principleDescriptions: ["Explain the principle clearly."],
    };
    expect(aboutContentSchema.safeParse(valid).success).toBe(true);
    expect(aboutContentSchema.safeParse({ ...valid, paragraphs: ["one", "two"] }).success).toBe(false);
    expect(aboutContentSchema.safeParse({ ...valid, principleTitles: [], principleDescriptions: [] }).success).toBe(false);
  });

  it("validates project status, URL protocols and required arrays", () => {
    const valid = {
      slug: "staywise-ai",
      title: "StayWise.ai",
      summary: "A full-stack hotel booking product with AI-assisted recommendations.",
      category: "Full-stack app",
      caseStudyTagline: "AI hotel booking, end to end",
      caseStudyParagraphs: [
        "StayWise.ai helps visitors discover hotels through AI-assisted recommendations and a direct search flow.",
        "The product combines booking, payments, verified reviews and management tools in one application.",
        "Redis-backed services keep repeated data paths responsive while MongoDB stores the underlying records.",
      ],
      caseStudyImageCaptions: ["AI hotel discovery and matching", "Booking and management dashboard"],
      caseStudyGalleryMediaIds: ["0123456789abcdef01234567", "89abcdef0123456789abcdef"],
      features: ["AI recommendations"],
      technologies: ["React", "Node.js"],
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
    expect(projectContentSchema.safeParse({ ...valid, caseStudyTagline: "" }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, caseStudyParagraphs: [] }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, caseStudyImageCaptions: [] }).success).toBe(false);
    expect(projectContentSchema.safeParse({ ...valid, caseStudyGalleryMediaIds: [] }).success).toBe(false);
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
  });

  it("validates Tech Stack labels and icon keys", () => {
    expect(techStackContentSchema.safeParse({ label: "React", iconKey: "react", isVisible: true }).success).toBe(true);
    expect(techStackContentSchema.safeParse({ label: "", iconKey: "react", isVisible: true }).success).toBe(false);
    expect(techStackContentSchema.safeParse({ label: "React", iconKey: "unsupported", isVisible: true }).success).toBe(false);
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
