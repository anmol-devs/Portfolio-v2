import {
  siCloudinary,
  siCplusplus,
  siExpress,
  siGit,
  siGithub,
  siJavascript,
  siMongodb,
  siMongoose,
  siNextdotjs,
  siNodedotjs,
  siOpenrouter,
  siPostman,
  siPython,
  siReact,
  siRedis,
  siRedux,
  siResend,
  siTailwindcss,
  siTypescript,
  siVite,
} from "simple-icons";

export const TECHNOLOGY_ICON_DEFINITIONS = {
  react: { label: "React", path: siReact.path, hex: "#61DAFB" },
  nextjs: { label: "Next.js", path: siNextdotjs.path, hex: "#FFFFFF" },
  tailwind: { label: "Tailwind CSS", path: siTailwindcss.path, hex: "#06B6D4" },
  typescript: { label: "TypeScript", path: siTypescript.path, hex: "#3178C6" },
  javascript: { label: "JavaScript", path: siJavascript.path, hex: "#F7DF1E" },
  nodejs: { label: "Node.js", path: siNodedotjs.path, hex: "#5FA04E" },
  mongodb: { label: "MongoDB", path: siMongodb.path, hex: "#47A248" },
  redis: { label: "Redis", path: siRedis.path, hex: "#FF4438" },
  express: { label: "Express", path: siExpress.path, hex: "#FFFFFF" },
  python: { label: "Python", path: siPython.path, hex: "#3776AB" },
  cplusplus: { label: "C++", path: siCplusplus.path, hex: "#00599C" },
  git: { label: "Git", path: siGit.path, hex: "#F03C2E" },
  github: { label: "GitHub", path: siGithub.path, hex: "#FFFFFF" },
  postman: { label: "Postman", path: siPostman.path, hex: "#FF6C37" },
  vite: { label: "Vite", path: siVite.path, hex: "#9135FF" },
  redux: { label: "Redux", path: siRedux.path, hex: "#764ABC" },
  cloudinary: { label: "Cloudinary", path: siCloudinary.path, hex: "#3448C5" },
  resend: { label: "Resend", path: siResend.path, hex: "#FFFFFF" },
  openrouter: { label: "OpenRouter", path: siOpenrouter.path, hex: "#94A3B8" },
  mongoose: { label: "Mongoose", path: siMongoose.path, hex: "#880000" },
  generic: { label: "Technology", path: "", hex: "#A3A3A3" },
} as const;

export type TechnologyIconKey = keyof typeof TECHNOLOGY_ICON_DEFINITIONS;

export const TECHNOLOGY_ICON_KEYS = Object.keys(TECHNOLOGY_ICON_DEFINITIONS) as TechnologyIconKey[];

export const TECHNOLOGY_ICON_OPTIONS = TECHNOLOGY_ICON_KEYS.map((key) => ({
  key,
  label: TECHNOLOGY_ICON_DEFINITIONS[key].label,
}));

const aliases: Record<string, TechnologyIconKey> = {
  react: "react",
  "react.js": "react",
  reactjs: "react",
  next: "nextjs",
  "next.js": "nextjs",
  nextjs: "nextjs",
  tailwind: "tailwind",
  "tailwind css": "tailwind",
  tailwindcss: "tailwind",
  ts: "typescript",
  typescript: "typescript",
  js: "javascript",
  javascript: "javascript",
  node: "nodejs",
  "node.js": "nodejs",
  nodejs: "nodejs",
  mongo: "mongodb",
  mongodb: "mongodb",
  redis: "redis",
  express: "express",
  "express.js": "express",
  expressjs: "express",
  python: "python",
  "c++": "cplusplus",
  cpp: "cplusplus",
  git: "git",
  github: "github",
  postman: "postman",
  vite: "vite",
  redux: "redux",
  cloudinary: "cloudinary",
  resend: "resend",
  openrouter: "openrouter",
  mongoose: "mongoose",
};

export function normalizeTechnologyLabel(label: string) {
  return label.trim().replace(/\s+/g, " ");
}

export function resolveTechnologyIcon(label: string): TechnologyIconKey | undefined {
  return aliases[normalizeTechnologyLabel(label).toLowerCase()];
}

export function technologyIconDefinition(key: TechnologyIconKey | undefined) {
  return key ? TECHNOLOGY_ICON_DEFINITIONS[key] : undefined;
}
