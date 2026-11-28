import { describe, expect, it } from "vitest";
import { buildLegacyMigration } from "../../../scripts/migration/legacy";

describe("legacy content migration", () => {
  it("maps only approved portfolio text content and resolves technology names", () => {
    const result = buildLegacyMigration({
      settings: {
        heroSubtitle: "I build scalable MERN applications.",
        aboutHeadline: "Building useful software.",
        aboutText: "First paragraph.\n\nSecond paragraph.\n\nThird paragraph.",
        aboutMetadata: [
          { id: "education", value: "B.Tech CSE (Full Stack) • 9.12 CGPA" },
          { id: "focus", value: "AI-powered MERN applications" },
        ],
        contactEmail: "anmol@example.com",
        contactPhone: "9999999999",
        contactLocation: "Jaipur, Rajasthan, India",
        contactAvailability: "Open to internships and freelance work.",
        siteTitle: "Anmol Singh | Full Stack Developer",
        metaDescription: "Portfolio description",
        resumeFileName: "Anmol_Singh_Resume.pdf",
      },
      projects: [{
        title: "StayWise.ai",
        description: "Hotel booking platform",
        keyFeatures: ["AI recommendations"],
        techStack: ["react-id", "node-id"],
        liveDemoLink: "https://staywise.example.com",
        githubLink: "#",
        status: "Live",
        isFeatured: true,
        order: 1,
        projectDate: new Date("2026-08-10"),
      }],
      experiences: [{
        company: "Xebia",
        role: "Full Stack Developer Intern",
        startDate: new Date("2026-07-01"),
        endDate: new Date("2026-07-15"),
        location: "Remote",
        specialization: "AI Hospitality Platform",
        description: "Overview paragraph ignored by frontend.\n\n- Built APIs.\n- Added caching.",
        technologies: ["node-id", "redis-id"],
        order: 1,
      }],
      socialLinks: [{
        platform: "Twitter / X",
        url: "https://x.com/anmol_creates",
        order: 1,
      }],
      skills: [
        { _id: "react-id", name: "React" },
        { _id: "node-id", name: "Node.js" },
        { _id: "redis-id", name: "Redis" },
      ],
      context: {
        ownerName: "Anmol Singh",
        professionalTitle: "Full Stack Developer",
        canonicalBaseUrl: "https://builtbyanmol.dev",
        defaultLocation: "Jaipur, Rajasthan, India",
        expectedGraduation: "Expected 2028",
      },
    });

    expect(result.siteSettings.contact.email).toBe("anmol@example.com");
    expect(result.aboutPage.paragraphs).toEqual(["Second paragraph.", "Third paragraph."]);
    expect(result.aboutPage.education).toMatchObject({
      degree: "B.Tech CSE (Full Stack)",
      detail: "9.12 CGPA",
      period: "Expected 2028",
    });

    expect(result.projects[0]).toMatchObject({
      slug: "staywise-ai",
      status: "published",
      technologies: ["React", "Node.js"],
      liveUrl: "https://staywise.example.com",
      githubUrl: undefined,
    });

    expect(result.experiences[0]).toMatchObject({
      description: "AI Hospitality Platform",
      contributions: ["Built APIs.", "Added caching."],
      technologies: ["Node.js", "Redis"],
    });

    expect(result.socialLinks[0]).toMatchObject({ platform: "X", url: "https://x.com/anmol_creates" });
    expect(result).not.toHaveProperty("skills");
    expect(result).not.toHaveProperty("achievements");
    expect(result).not.toHaveProperty("contactMessages");
  });
});
