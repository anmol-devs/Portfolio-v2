export type ProjectCaseStudy = {
  tagline: string;
  paragraphs: readonly string[];
  imageCaptions: readonly [string, string];
};

export const PROJECT_CASE_STUDIES: Readonly<Record<string, ProjectCaseStudy>> = {
  crodonian: {
    tagline: "Products built for scale",
    imageCaptions: ["Service system, six connected capabilities", "Project intake, brief to direct review"],
    paragraphs: [
      "Crodonian is an independent digital product studio working across brand direction, high-performance web systems, custom software and automation. The public site presents that range through one direct studio narrative instead of splitting it across disconnected service pages.",
      "The experience combines a dark editorial hero, a concise capability sequence and project proof from live systems such as NetSecure, NullCyberX, FuseFlow, Illumae Salon and GharJameen. Each section moves from the studio's positioning into concrete delivery areas and production outcomes.",
      "The build uses a React and Node.js foundation with MongoDB-backed content and automated workflows. The result is a company site that can present services, projects and contact paths without losing the studio's visual direction.",
    ],
  },
  staywise: {
    tagline: "Hotel booking with AI",
    imageCaptions: ["AI discovery and recommendation flow", "Booking, payments and hotel management"],
    paragraphs: [
      "StayWise.ai is a hotel discovery and booking product built around AI-assisted recommendations. Visitors can search by destination and dates or ask the recommendation engine to suggest stays based on their travel preferences.",
      "The product combines hotel discovery, verified review presentation, pricing and a complete management dashboard with secure payment flows. Redis-backed services keep repeated data paths responsive while MongoDB stores the booking and hotel records behind the interface.",
      "The front end turns those services into a single booking journey, from the first search and AI-curated picks through reservation details and account access. The result keeps a broad travel catalogue readable without flattening every property into the same generic card.",
    ],
  },
  intervor: {
    tagline: "Voice, code, feedback",
    imageCaptions: ["Live voice interview workspace", "Code execution and AI evaluation"],
    paragraphs: [
      "Intervor is a technical interview workspace built around a live voice interview. It combines real-time speech input and output with a coding environment so a candidate can explain an approach, write code and receive feedback in one session.",
      "The interview flow is structured across multiple stages, with dynamic question generation, live code execution and AI assessment aligned to the selected role and difficulty. The interface keeps the conversation, editor and performance feedback visible together.",
      "Its stack pairs a React and TypeScript client with Node.js, MongoDB and Python services for execution and evaluation. Sessions are designed around ephemeral processing and zero-retention code execution rather than treating interview data as permanent content.",
    ],
  },
};

export function planProjectCaseStudyUpdates(
  projects: ReadonlyArray<{
    slug: string;
    caseStudy?: { tagline?: string; paragraphs?: readonly string[]; imageCaptions?: readonly string[] } | null;
  }>,
) {
  return projects.flatMap((project) => {
    const caseStudy = PROJECT_CASE_STUDIES[project.slug];
    if (!caseStudy) return [];
    const legacyTaglines = new Set([
      "Digital products built for scale",
      "AI hotel booking, end to end",
      "Voice, code and feedback together",
    ]);
    const currentTagline = project.caseStudy?.tagline?.trim();
    const hasTagline = Boolean(currentTagline) && !legacyTaglines.has(currentTagline ?? "");
    const hasParagraphs = Boolean(project.caseStudy?.paragraphs?.some((paragraph) => paragraph.trim()));
    const hasCaptions = (project.caseStudy?.imageCaptions?.filter((caption) => caption.trim()).length ?? 0) >= 2;
    if (hasTagline && hasParagraphs && hasCaptions) return [];
    return [{
      slug: project.slug,
      updates: {
        "caseStudy.tagline": hasTagline ? currentTagline : caseStudy.tagline,
        "caseStudy.paragraphs": hasParagraphs ? project.caseStudy?.paragraphs : [...caseStudy.paragraphs],
        "caseStudy.imageCaptions": hasCaptions ? project.caseStudy?.imageCaptions : [...caseStudy.imageCaptions],
      },
    }];
  });
}
