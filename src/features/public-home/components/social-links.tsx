import { siGithub, siX } from "simple-icons";
import { ExternalLink, Mail } from "lucide-react";
import type { SocialLinkView, SocialPlatform } from "@/features/public-home/types";
import { cn } from "@/lib/cn";

const linkedInPath =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";

const iconPaths: Record<Exclude<SocialPlatform, "Other">, string> = {
  LinkedIn: linkedInPath,
  GitHub: siGithub.path,
  X: siX.path,
};

type SocialLinksProps = {
  links: readonly SocialLinkView[];
  className?: string;
  variant?: "default" | "hero" | "circle";
  email?: string;
};

const linkClassName = {
  default: "flex size-9 items-center justify-center rounded-lg text-ink-muted transition-colors duration-200 hover:bg-surface hover:text-ink",
  hero: "flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors duration-200 hover:text-ink",
  circle: "grid size-10 place-items-center rounded-full bg-ink text-canvas transition-colors duration-150 hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
} as const;

export function SocialLinks({ links, className, variant = "default", email }: SocialLinksProps) {
  return (
    <div className={cn("flex items-center", variant === "hero" ? "gap-2 sm:gap-3" : variant === "circle" ? "gap-2.5" : "gap-1", className)}>
      {links.map((link) => (
        <a
          key={`${link.platform}-${link.label ?? ""}`}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.label || link.platform}
          title={link.platform === "Other" ? link.label : undefined}
          className={linkClassName[variant]}
        >
          {link.platform === "Other" ? (
            <ExternalLink aria-hidden="true" className={variant === "hero" ? "size-5" : variant === "circle" ? "size-4" : "size-[1.05rem]"} strokeWidth={1.7} />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className={variant === "hero" ? "size-6" : variant === "circle" ? "size-4" : "size-[1.05rem]"}
              fill="currentColor"
            >
              <path d={iconPaths[link.platform]} />
            </svg>
          )}
        </a>
      ))}
      {email ? (
        <a href={`mailto:${email}`} aria-label="Email" className={linkClassName[variant]}>
          <Mail aria-hidden="true" className={variant === "hero" ? "size-6" : "size-[1.05rem]"} strokeWidth={1.7} />
        </a>
      ) : null}
    </div>
  );
}
