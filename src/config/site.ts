import { env } from "@/lib/env";

export const siteConfig = {
  name: "Anmol Singh",
  title: "Anmol Singh | Full Stack Developer",
  description:
    "Portfolio of Anmol Singh, a Full Stack Developer building database-backed web products with modern frontend engineering.",
  url: env.NEXT_PUBLIC_SITE_URL,
  githubUsername: "anmol-devs",
} as const;
