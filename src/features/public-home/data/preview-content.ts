export type SocialPlatform = "LinkedIn" | "GitHub" | "X";

export type SocialLinkPreview = {
  platform: SocialPlatform;
  href: string;
};

export type ProjectPreview = {
  id: string;
  title: string;
  description: string;
  features: string[];
  technologies: string[];
  liveUrl: string;
  githubUrl?: string;
  status: "Live" | "Building";
  cover: "agency" | "hotel" | "interview";
};

export type ExperiencePreview = {
  company: string;
  role: string;
  period: string;
  location: string;
  description: string;
  contributions: string[];
  technologies: string[];
};

export const previewProfile = {
  name: "Anmol Singh",
  role: "Full Stack Developer",
  availability: "Open to work",
  location: "Jaipur, India",
  tagline: "I build reliable web products across the MERN stack, with a focus on performance, clean architecture and useful AI.",
  focus: "Currently building AI-powered MERN applications.",
  email: "anmolbhambra24@gmail.com",
  resumeUrl: "/resume",
  socials: [
    { platform: "LinkedIn", href: "https://www.linkedin.com/in/anmol-singh-6b17b0298/" },
    { platform: "GitHub", href: "https://github.com/anmol-devs" },
    { platform: "X", href: "https://x.com/anmol_creates" },
  ] satisfies SocialLinkPreview[],
} as const;

export const previewProjects: ProjectPreview[] = [
  {
    id: "crodonian",
    title: "Crodonian",
    description: "A company site that turns brand direction, web development and automation into one clear digital presence.",
    features: ["Brand-led experience", "Service and contact journeys"],
    technologies: [],
    liveUrl: "https://crodonian.com",
    status: "Live",
    cover: "agency",
  },
  {
    id: "staywise",
    title: "StayWise.ai",
    description: "AI-assisted hotel booking with Redis-backed performance, secure payments and a complete management dashboard.",
    features: ["AI recommendations", "Razorpay payments", "Hotel dashboard"],
    technologies: ["React", "Node.js", "MongoDB", "Redis", "Tailwind CSS"],
    liveUrl: "https://staywiseai.vercel.app/",
    githubUrl: "https://github.com/anmol-devs/StayWise.ai",
    status: "Live",
    cover: "hotel",
  },
  {
    id: "intervor",
    title: "Intervor AI",
    description: "A technical interview workspace with real-time voice, live coding and immediate AI feedback.",
    features: ["Voice interviews", "Coding workspace", "AI feedback"],
    technologies: ["React", "TypeScript", "Node.js", "MongoDB", "Python"],
    liveUrl: "https://intervor.vercel.app/",
    githubUrl: "https://github.com/anmol-devs/AI-Interviewer",
    status: "Live",
    cover: "interview",
  },
];

export const previewExperience: ExperiencePreview[] = [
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
  education: {
    degree: "B.Tech in Computer Science (Full Stack)",
    institution: "JECRC University, Jaipur",
    detail: "9.12 CGPA",
    period: "Expected 2028",
  },
  focus: "AI-powered MERN applications, backend engineering and product-quality frontend systems.",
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
} as const;

export const previewGitHub = {
  username: "anmol-devs",
  label: "12-month contribution activity",
} as const;
