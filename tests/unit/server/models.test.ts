import { describe, expect, it } from "vitest";
import { ContactMessage, Experience, MediaAsset, MusicTrack, Project, SocialLink, TechStackItem } from "@/server/db/models";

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

    const invalid = new MusicTrack({ title: " ", artist: "", language: "english", order: -1 });
    const error = await invalid.validate().catch((validationError) => validationError);
    expect(error.errors.title).toBeDefined();
    expect(error.errors.artist).toBeDefined();
    expect(error.errors.language).toBeDefined();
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
