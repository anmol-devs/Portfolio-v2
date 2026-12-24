import { describe, expect, it } from "vitest";
import { ContactMessage, Experience, MediaAsset, MusicLanguage, MusicTrack, Project, SocialLink, TechStackItem, Testimonial } from "@/server/db/models";

const validProject = {
  slug: "staywise-ai",
  title: "StayWise.ai",
  summary: "AI-assisted hotel booking platform.",
  status: "draft" as const,
};

describe("Project model", () => {
  it("rejects unsafe project URLs", async () => {
    const project = new Project({ ...validProject, liveUrl: "javascript:alert(1)" });
    const error = await project.validate().catch((validationError) => validationError);

    expect(error?.errors.liveUrl).toBeDefined();
  });

  it("sets publishedAt when a project is validated as published", async () => {
    const project = new Project({ ...validProject, status: "published" });
    await project.validate();

    expect(project.publishedAt).toBeInstanceOf(Date);
  });
});

describe("Experience model", () => {
  it("rejects an end date before the start date", async () => {
    const experience = new Experience({
      company: "Xebia",
      role: "Full Stack Developer Intern",
      startDate: new Date("2026-07-10"),
      endDate: new Date("2026-07-01"),
      isCurrent: false,
      location: "Remote",
      description: "AI hospitality platform",
      contributions: ["Built APIs"],
    });

    const error = await experience.validate().catch((validationError) => validationError);
    expect(error.errors.endDate).toBeDefined();
  });

  it("clears endDate for a current role", async () => {
    const experience = new Experience({
      company: "Xebia",
      role: "Full Stack Developer Intern",
      startDate: new Date("2026-07-01"),
      endDate: new Date("2026-07-10"),
      isCurrent: true,
      location: "Remote",
      description: "AI hospitality platform",
      contributions: ["Built APIs"],
    });

    await experience.validate();
    expect(experience.endDate).toBeUndefined();
  });
});

describe("MediaAsset model", () => {
  it("requires alt text and dimensions for images", async () => {
    const media = new MediaAsset({
      kind: "image",
      storageKey: "prod/images/hero.webp",
      url: "https://example.com/hero.webp",
      fileName: "hero.webp",
      mimeType: "image/webp",
      sizeBytes: 1200,
    });

    const error = await media.validate().catch((validationError) => validationError);
    expect(error.errors.altText).toBeDefined();
    expect(error.errors.width).toBeDefined();
  });

  it("allows a PDF document without image metadata", async () => {
    const media = new MediaAsset({
      kind: "document",
      storageKey: "prod/documents/resume.pdf",
      url: "https://example.com/resume.pdf",
      fileName: "resume.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1024,
    });

    await expect(media.validate()).resolves.toBeUndefined();
  });

  it("allows audio without alt text or image dimensions", async () => {
    const media = new MediaAsset({
      kind: "audio",
      storageKey: "prod/audio/2026/12/aphrodite.mp3",
      url: "https://example.com/aphrodite.mp3",
      fileName: "aphrodite.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 2048,
      durationSeconds: 180.5,
    });

    await expect(media.validate()).resolves.toBeUndefined();
  });
});

describe("MusicTrack model", () => {
  it("validates the supplied playlist fields and duplicate protection", async () => {
    const track = new MusicTrack({
      title: "Aphrodite",
      artist: "Arjan Dhillon",
      language: "punjabi",
      order: 0,
      isPublished: true,
    });
    await expect(track.validate()).resolves.toBeUndefined();

    expect(MusicTrack.schema.indexes()).toContainEqual([
      { language: 1, title: 1, artist: 1 },
      { unique: true },
    ]);
    const defaultIndexes = MusicTrack.schema.indexes().filter(([spec]) => JSON.stringify(spec) === JSON.stringify({ isDefault: 1 }));
    expect(defaultIndexes).toHaveLength(1);
    expect(defaultIndexes[0]?.[1]).toMatchObject({
      unique: true,
      partialFilterExpression: { isDefault: true },
    });

    const invalid = new MusicTrack({ title: " ", artist: "", language: "Bad Language", order: -1 });
    const error = await invalid.validate().catch((validationError) => validationError);
    expect(error.errors.title).toBeDefined();
    expect(error.errors.artist).toBeDefined();
    expect(error.errors.language).toBeDefined();
    expect(error.errors.order).toBeDefined();
  });
});

describe("MusicLanguage model", () => {
  it("validates dynamic language keys and enforces unique keys and ordering", async () => {
    const language = new MusicLanguage({ key: "english", label: "English Songs", order: 2, isVisible: true });
    await expect(language.validate()).resolves.toBeUndefined();

    expect(MusicLanguage.schema.indexes()).toContainEqual([{ key: 1 }, { unique: true }]);

    const generated = new MusicLanguage({ key: "english", order: 0 });
    await expect(generated.validate()).resolves.toBeUndefined();
    expect(generated.label).toBe("English Songs");

    const invalid = new MusicLanguage({ key: "English Songs", label: "x".repeat(81), order: -1 });
    const error = await invalid.validate().catch((validationError) => validationError);
    expect(error.errors.key).toBeDefined();
    expect(error.errors.label).toBeDefined();
    expect(error.errors.order).toBeDefined();
  });
});

describe("TechStackItem model", () => {
  it("requires a supported icon key", async () => {
    const valid = new TechStackItem({ label: "React", iconKey: "react" });
    await expect(valid.validate()).resolves.toBeUndefined();

    const invalid = new TechStackItem({ label: "Unknown", iconKey: "unsupported" });
    const error = await invalid.validate().catch((validationError) => validationError);
    expect(error.errors.iconKey).toBeDefined();
  });
});

describe("Testimonial model", () => {
  it("validates rich quote bounds and author limits", async () => {
    const valid = new Testimonial({
      authorName: "Aarav Sharma",
      authorRole: "Product Designer",
      authorCompany: "Acme",
      quote: "The clearest onboarding flow I have used in years.",
      quoteRich: [{ text: "The clearest onboarding flow I have used in years.", marks: [] }],
    });
    await expect(valid.validate()).resolves.toBeUndefined();
    expect(valid.isVisible).toBe(true);
    expect(valid.order).toBe(0);

    const invalid = new Testimonial({
      authorName: " ",
      quote: "",
      quoteRich: [{ text: "short", marks: [] }],
      order: -1,
    });
    const error = await invalid.validate().catch((validationError) => validationError);
    expect(error.errors.authorName).toBeDefined();
    expect(error.errors.quote).toBeDefined();
    expect(error.errors.quoteRich).toBeDefined();
    expect(error.errors.order).toBeDefined();
  });

  it("indexes visibility/order and avatar references", () => {
    const indexes = Testimonial.schema.indexes().map(([spec]) => spec);
    expect(indexes).toContainEqual({ isVisible: 1, order: 1 });
    expect(indexes).toContainEqual({ avatarMediaId: 1 });
  });
});

describe("contact and social validation", () => {
  it("rejects an invalid visitor email", async () => {
    const message = new ContactMessage({
      name: "Recruiter",
      email: "not-an-email",
      message: "Hello",
    });
    const error = await message.validate().catch((validationError) => validationError);

    expect(error.errors.email).toBeDefined();
  });

  it("rejects an unsafe social URL", async () => {
    const social = new SocialLink({
      platform: "LinkedIn",
      url: "javascript:alert(1)",
    });
    const error = await social.validate().catch((validationError) => validationError);

    expect(error.errors.url).toBeDefined();
  });
});
