import Link from "next/link";
import { CalendarDays, Heart, Mail } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { SignatureMark } from "@/components/layout/signature-mark";
import type { ProfileView } from "@/features/public-home/types";

export function SiteFooter({ profile }: { profile: ProfileView }) {
  return (
    <footer aria-label="Site footer" className="site-footer pt-2 sm:pt-3">
      <PublicContainer data-site-footer-content>
        <div className="-mt-1.5 mb-5 flex justify-center sm:-mt-3.5">
          <SignatureMark />
        </div>
        <p className="text-center text-lg font-medium leading-7 tracking-[-0.02em] text-ink-muted sm:text-xl">
          <span className="text-ink">Open to work,</span> internship or freelance.
        </p>

        <div className="mx-auto mt-5 flex w-full max-w-full flex-col items-center gap-2.5 sm:mt-6 sm:w-fit sm:flex-row sm:items-center sm:justify-center sm:gap-8">
          <div className="flex flex-col items-center gap-0.5 py-1.5 sm:flex-row sm:items-center sm:gap-8 sm:py-0">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-8 items-center gap-2 text-sm text-ink-muted transition-colors hover:text-ink sm:min-h-11"
            >
              <Mail aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.6} />
              <span>{profile.email}</span>
            </a>
            <Link
              href="/contact"
              className="inline-flex min-h-8 items-center gap-2 text-sm text-ink-muted transition-colors hover:text-ink sm:min-h-11"
            >
              <CalendarDays aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.6} />
              <span>Book a 15-minute call</span>
            </Link>
          </div>

          <p className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-muted">
            Made with passion and love
            <Heart
              aria-hidden="true"
              className="size-4 shrink-0 text-[#ff6b81]"
              fill="currentColor"
              strokeWidth={1.5}
            />
          </p>
        </div>
      </PublicContainer>
    </footer>
  );
}
