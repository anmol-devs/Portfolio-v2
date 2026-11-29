import Image from "next/image";
import { RotatingRole } from "@/features/public-home/components/rotating-role";
import { SocialLinks } from "@/features/public-home/components/social-links";
import type { HeroView, ProfileView } from "@/features/public-home/types";

function RoleFrameCorners() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      <span className="absolute -left-[3px] -top-[3px] size-1.5 bg-[#2563eb]" />
      <span className="absolute -right-[3px] -top-[3px] size-1.5 bg-[#2563eb]" />
      <span className="absolute -bottom-[3px] -left-[3px] size-1.5 bg-[#2563eb]" />
      <span className="absolute -bottom-[3px] -right-[3px] size-1.5 bg-[#2563eb]" />
    </span>
  );
}

function HireAnnotation({ email, name, label }: { email: string; name: string; label: string }) {
  return (
    <div className="absolute right-[calc(100%+1.25rem)] top-[78%] hidden flex-col items-end xl:flex">
      <a
        href={`mailto:${email}`}
        aria-label={`${label} — ${name}`}
        className="-rotate-6 whitespace-nowrap font-geist text-sm font-semibold uppercase tracking-[0.05em] text-white/70 transition-colors duration-200 hover:text-white"
      >
        {label}
      </a>
      <svg aria-hidden="true" viewBox="0 0 88 62" className="mt-1 h-14 w-[5.5rem] overflow-visible text-white/40">
        <path
          d="M10 4c12 15 9 31 23 40 9 6 23 8 39 4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.25"
        />
        <path
          d="M63 41l10 7-9 6"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.25"
        />
      </svg>
    </div>
  );
}

export function ProfileHero({ profile, hero }: { profile: ProfileView; hero: HeroView }) {
  const initials = profile.name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <section aria-labelledby="intro-title" className="pb-0 pt-6 sm:pb-5 sm:pt-10 lg:pt-12">
      <div className="mx-auto w-[calc(100%-2rem)] max-w-[47.5rem] sm:w-[calc(100%-2.5rem)] xl:w-full">
        <div className="hero-rise relative">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-surface shadow-[0_22px_60px_rgba(0,0,0,0.32)] sm:aspect-[1000/442]">
            {hero.artwork ? (
              <Image
                src={hero.artwork.src}
                alt={hero.artwork.alt}
                fill
                preload
                sizes="(max-width: 1024px) 100vw, 760px"
                className="object-cover"
              />
            ) : (
              <div aria-hidden="true" className="absolute inset-0 bg-surface" />
            )}
          </div>

          <HireAnnotation email={profile.email} name={profile.name} label={hero.hireLabel} />

          <div className="absolute -bottom-[70px] left-1/2 z-10 size-[140px] -translate-x-1/2 overflow-hidden rounded-full border-4 border-canvas bg-surface shadow-[0_14px_34px_rgba(0,0,0,0.46)] sm:-bottom-14 sm:left-8 sm:size-40 sm:translate-x-0">
            {hero.portrait ? (
              <Image
                src={hero.portrait.src}
                alt={hero.portrait.alt}
                fill
                loading="eager"
                sizes="320px"
                quality={85}
                className="object-cover object-center"
              />
            ) : (
              <div aria-hidden="true" className="grid size-full place-items-center bg-paper font-semibold tracking-[-0.05em] text-paper-ink">
                {initials}
              </div>
            )}
          </div>
        </div>

        <div className="mt-[84px] flex justify-center sm:mt-10 sm:justify-end">
          <span className="inline-flex h-10 items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.025] px-4 font-geist text-sm font-medium text-ink">
            <span aria-hidden="true" className="availability-dot relative size-2 rounded-full bg-success" />
            {profile.availability}
          </span>
        </div>

        <div className="hero-rise mt-6 text-center font-geist sm:mt-[4.25rem] sm:text-left [animation-delay:100ms]">
          <h1 id="intro-title" className="font-display text-[2.2rem] italic leading-none tracking-[-0.035em] text-ink sm:text-[2.55rem]">
            {profile.name}
          </h1>

          <p className="sr-only">I am a {profile.role}. Also a {hero.rotatingRoles.join(", ")}.</p>
          <div
            aria-hidden="true"
            className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-[1.05rem] leading-7 text-ink sm:mt-5 sm:justify-start sm:text-[1.25rem]"
          >
            <span className="text-ink-muted">I&apos;m a</span>
            <span className="relative inline-flex items-center border border-[#2563eb] px-[7px] py-[3px] font-medium text-ink">
              {profile.role}
              <RoleFrameCorners />
            </span>
            <span className="inline-flex items-center gap-x-2 whitespace-nowrap">
              <span className="text-ink-muted">&amp;</span>
              <RotatingRole roles={hero.rotatingRoles} />
            </span>
          </div>

          <p className="mt-4 text-balance text-[1rem] leading-7 text-ink sm:mt-5 sm:text-[1.0625rem]">{profile.tagline}</p>

          <SocialLinks
            links={profile.socials}
            variant="hero"
            email={profile.email}
            className="-ml-2 mt-4 justify-center sm:mt-5 sm:justify-start"
          />
        </div>
      </div>
    </section>
  );
}
