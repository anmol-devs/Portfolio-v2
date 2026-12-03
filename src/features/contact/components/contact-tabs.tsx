"use client";

import Link from "next/link";
import { ArrowUpRight, Clock3, Mail, MapPin } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { MorphingTabs, type MorphingTabsItem } from "@/components/motion/morphing-tabs";
import type { ProfileView } from "@/features/public-home/types";

function ContactPanel({
  eyebrow,
  title,
  detail,
  children,
}: {
  eyebrow: string;
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex flex-1 flex-col justify-between overflow-hidden px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-11">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgb(0 0 0 / 0.14) 1px, transparent 1.4px)",
          backgroundSize: "1.6rem 1.6rem",
        }}
      />

      <div className="relative max-w-2xl">
        <p className="font-geist text-[0.62rem] font-medium uppercase tracking-[0.24em] text-paper-muted">
          {eyebrow}
        </p>
        <h2 className="mt-3 font-display text-4xl italic leading-[0.95] tracking-[-0.045em] text-paper-ink sm:text-5xl lg:text-6xl">
          {title}
        </h2>
        <p className="mt-4 max-w-lg text-sm leading-6 text-paper-muted sm:text-base">
          {detail}
        </p>
        <div className="mt-8">{children}</div>
      </div>

      <p className="relative mt-10 flex items-center gap-2 font-geist text-[0.6rem] uppercase tracking-[0.18em] text-paper-muted">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
        drag any tab to reorder
      </p>
    </div>
  );
}

export function ContactTabs({ profile }: { profile: ProfileView }) {
  const items = useMemo<MorphingTabsItem[]>(
    () => [
      {
        id: "email",
        label: "Email",
        content: (
          <ContactPanel
            eyebrow="Direct line"
            title="Email"
            detail="The fastest way to reach me. Tell me what you're building and I'll reply to your email."
          >
            <a
              href={`mailto:${profile.email}`}
              className="group flex items-center gap-3 rounded-2xl border border-black/10 bg-black/[0.035] p-3 transition-colors hover:bg-black/[0.06] sm:p-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-paper-ink text-paper max-[359px]:hidden">
                <Mail aria-hidden="true" className="size-4" strokeWidth={1.6} />
              </span>
              <span className="min-w-0">
                <span className="block font-geist text-[0.58rem] uppercase tracking-[0.2em] text-paper-muted">
                  Write to
                </span>
                <span className="mt-1 block break-all text-[0.8rem] font-medium leading-5 text-paper-ink sm:text-base">
                  {profile.email}
                </span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="ml-auto size-4 shrink-0 text-paper-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                strokeWidth={1.6}
              />
            </a>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-geist text-[0.66rem] uppercase tracking-[0.12em] text-paper-muted">
              <span className="inline-flex items-center gap-2">
                <MapPin aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                {profile.location}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock3 aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                {profile.responseTimeNote}
              </span>
            </div>
          </ContactPanel>
        ),
      },
      {
        id: "social",
        label: "Social",
        content: (
          <ContactPanel
            eyebrow="Elsewhere"
            title="Social"
            detail="Find me where I share work, experiments, and the occasional build note."
          >
            <div className="grid gap-2 sm:grid-cols-3">
              {profile.socials.map((social) => (
                <a
                  key={social.platform}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.035] px-4 py-3 text-sm font-medium text-paper-ink transition-colors hover:bg-black/[0.06]"
                >
                  <span>{social.platform}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 text-paper-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    strokeWidth={1.6}
                  />
                </a>
              ))}
            </div>
          </ContactPanel>
        ),
      },
      {
        id: "status",
        label: "Status",
        content: (
          <ContactPanel
            eyebrow="Current signal"
            title="Availability"
            detail={profile.availabilityNote}
          >
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-black/[0.035] px-4 py-2 text-sm text-paper-ink">
                <span aria-hidden="true" className="availability-dot relative size-2 rounded-full bg-success" />
                {profile.availability}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-black/[0.035] px-4 py-2 text-sm text-paper-ink">
                <MapPin aria-hidden="true" className="size-3.5" strokeWidth={1.6} />
                {profile.location}
              </span>
            </div>

            <Link
              href={profile.resumeUrl}
              className="group mt-5 inline-flex items-center gap-2 text-sm font-medium text-paper-ink underline decoration-black/20 underline-offset-4 transition-colors hover:decoration-black/60"
            >
              View resume
              <ArrowUpRight
                aria-hidden="true"
                className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                strokeWidth={1.6}
              />
            </Link>
          </ContactPanel>
        ),
      },
    ],
    [profile],
  );

  return (
    <MorphingTabs
      items={items}
      defaultValue="email"
      ariaLabel="Contact options"
      className="w-full"
      classNames={{ content: "min-h-[clamp(22rem,54dvh,38rem)]" }}
    />
  );
}
