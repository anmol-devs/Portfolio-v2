import type { AboutView, ExperienceView, ProfileView, ProjectView, SocialLinkView } from "@/features/public-home/types";
import { DEFAULT_HERO_TAGLINE } from "@/config/hero";
import { DEFAULT_TECH_STACK } from "@/config/portfolio-showcase";
import { PROJECT_CASE_STUDIES } from "@/config/project-case-studies";
import { legacyProjectCaptionRichText, legacyProjectParagraphRichText, normalizeRichText } from "@/lib/rich-text";

function previewCaseStudy(caseStudy: (typeof PROJECT_CASE_STUDIES)[keyof typeof PROJECT_CASE_STUDIES]): ProjectView["caseStudy"] {
  const paragraphs = [...caseStudy.paragraphs];
  const imageCaptions = [...(caseStudy.imageCaptions ?? [])];
  return {
    ...caseStudy,
    tagline: caseStudy.tagline ?? "",
    taglineRich: normalizeRichText(caseStudy.tagline ?? ""),
    paragraphs,
    paragraphsRich: paragraphs.map((paragraph) => legacyProjectParagraphRichText(paragraph)),
    imageCaptions,
    imageCaptionsRich: imageCaptions.map((caption) => legacyProjectCaptionRichText(caption)),
    images: [],
  };
}

export const previewProfile = {
  name: "Anmol Singh",
  role: "Full Stack Developer",
  availability: "Open to work",
  location: "Jaipur, India",
  tagline: DEFAULT_HERO_TAGLINE,
  focus: "Currently building AI-powered MERN applications.",
  email: "anmolbhambra24@gmail.com",
  availabilityNote: "Open to internships, entry-level roles\nand freelance product work with care.",
  responseTimeNote: "I typically reply within 24 hours.",
  resumeUrl: "/resume",
  socials: [
    { platform: "LinkedIn", href: "https://www.linkedin.com/in/anmol-singh-6b17b0298/" },
    { platform: "GitHub", href: "https://github.com/anmol-devs" },
    { platform: "X", href: "https://x.com/anmol_creates" },
  ] satisfies readonly SocialLinkView[],
} as const satisfies ProfileView;

export const previewProjects: ProjectView[] = [
  {
    id: "crodonian",
    title: "Crodonian",
    description: "A company site that turns brand direction, web development and automation into one clear digital presence.",
    category: "Company website",
    caseStudy: previewCaseStudy(PROJECT_CASE_STUDIES.crodonian),
    features: ["Brand-led experience", "Service and contact journeys"],
    technologies: ["React", "Node.js", "MongoDB"],
    liveUrl: "https://crodonian.com",
    status: "Live",
  },
  {
    id: "staywise",
    title: "StayWise.ai",
    description: "AI-assisted hotel booking with Redis-backed performance, secure payments and a complete management dashboard.",
    category: "Full-stack app",
    caseStudy: previewCaseStudy(PROJECT_CASE_STUDIES.staywise),
    features: ["AI recommendations", "Razorpay payments", "Hotel dashboard"],
    technologies: ["React", "Node.js", "MongoDB", "Redis", "Tailwind CSS"],
    liveUrl: "https://staywiseai.vercel.app/",
    githubUrl: "https://github.com/anmol-devs/StayWise.ai",
    status: "Live",
  },
  {
    id: "intervor",
    title: "Intervor AI",
    description: "A technical interview workspace with real-time voice, live coding and immediate AI feedback.",
    category: "AI platform",
    caseStudy: previewCaseStudy(PROJECT_CASE_STUDIES.intervor),
    features: ["Voice interviews", "Coding workspace", "AI feedback"],
    technologies: ["React", "TypeScript", "Node.js", "MongoDB", "Python"],
    liveUrl: "https://intervor.vercel.app/",
    githubUrl: "https://github.com/anmol-devs/AI-Interviewer",
    status: "Live",
  },
];

export const previewTechStack = DEFAULT_TECH_STACK.map((item, index) => ({
  id: item.label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  label: item.label,
  iconKey: item.iconKey,
  order: index,
}));

export const previewExperience: ExperienceView[] = [
  {
    company: "Xebia",
    role: "Full Stack Developer Intern",
    period: "July 2026",
    location: "Remote",
    description: "AI hospitality platform",
    contributions: [
      "Built Redis-backed REST APIs to reduce database load and response time.",
      "Added AI recommendation pipelines with secure authentication, payments and transactional workflows.",
    ],
    technologies: ["React", "Node.js", "Express", "MongoDB", "Redis", "Razorpay"],
  },
  {
    company: "Decodelabs",
    role: "Full Stack Developer Intern",
    period: "July - August 2026",
    location: "Remote",
    description: "MERN web applications",
    contributions: [
      "Built responsive React interfaces and modular Node.js APIs for reliable client-server data flow.",
      "Improved full-stack rendering performance by resolving execution bottlenecks.",
    ],
    technologies: ["React", "Node.js", "Express", "MongoDB", "Tailwind CSS"],
  },
];

export const previewAbout = {
  headline: "Full-stack work, without the noise.",
  introduction:
    "I'm a full-stack developer based in Jaipur, building products where the backend, interface and delivery details all matter.",
  paragraphs: [
    "I work across the MERN stack: shaping data models, building APIs, and carrying the product through to responsive, considered interfaces.",
    "My focus is on the parts that make software hold up: clear boundaries, fast interactions, secure workflows and code a team can keep changing.",
    "I'm currently exploring AI-assisted product experiences and looking for work where I can own meaningful engineering problems.",
  ],
  paragraphsRich: [
    "I work across the MERN stack: shaping data models, building APIs, and carrying the product through to responsive, considered interfaces.",
    "My focus is on the parts that make software hold up: clear boundaries, fast interactions, secure workflows and code a team can keep changing.",
    "I'm currently exploring AI-assisted product experiences and looking for work where I can own meaningful engineering problems.",
  ].map((paragraph) => normalizeRichText(paragraph)),
  education: {
    degree: "B.Tech in Computer Science (Full Stack)",
    institution: "JECRC University, Jaipur",
    detail: "9.12 CGPA",
    period: "Expected 2028",
  },
  currentFocus: "AI-powered MERN applications, backend engineering and product-quality frontend systems.",
  principles: [
    {
      title: "Make the path clear",
      description: "A product should explain itself before it asks the visitor to do work.",
    },
    {
      title: "Build for the real state",
      description: "Empty, loading, long-content and failure states are part of the interface, not afterthoughts.",
    },
    {
      title: "Keep the system legible",
      description: "Clean boundaries and straightforward code make the product easier to trust and improve.",
    },
  ],
} as const satisfies AboutView;
