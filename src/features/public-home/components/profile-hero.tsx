import Image from "next/image";
import { BorderBeam } from "@/components/ui/border-beam";
import { RotatingRole } from "@/features/public-home/components/rotating-role";
import { SocialLinks } from "@/features/public-home/components/social-links";
import type { HeroView, ProfileView } from "@/features/public-home/types";

function AvailabilityPill({ label }: { label: string }) {
  return (
    <span className="inline-flex h-8 items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.025] px-4 font-geist text-sm font-medium text-ink">
      <span aria-hidden="true" className="availability-dot relative size-2 rounded-full bg-success" />
      {label}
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
    <section aria-labelledby="intro-title" className="pb-0 pt-10">
      <div className="mx-auto w-[calc(100%-2rem)] max-w-[47.5rem] sm:w-[calc(100%-2.5rem)] xl:w-full">
        <div className="hero-rise relative">
          <div className="relative aspect-[2.04] w-full overflow-hidden rounded-2xl bg-surface shadow-[0_22px_60px_rgba(0,0,0,0.32)] sm:aspect-[1000/442]">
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

          <div className="absolute -bottom-20 left-1/2 z-10 size-[136px] -translate-x-1/2 overflow-hidden rounded-full border-4 border-canvas bg-surface shadow-[0_14px_34px_rgba(0,0,0,0.46)] sm:-bottom-12 sm:left-8 sm:size-[148px] sm:translate-x-0">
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

          <div className="absolute right-0 top-full z-20 mt-5 hidden sm:flex">
            <AvailabilityPill label={profile.availability} />
          </div>
        </div>

        <div className="mt-24 flex justify-center sm:hidden">
          <AvailabilityPill label={profile.availability} />
        </div>

        <div className="hero-rise mt-5 text-center font-geist sm:mt-16 sm:text-left [animation-delay:100ms]">
          <h1 id="intro-title" className="font-display text-[2.2rem] italic leading-none tracking-[-0.035em] text-ink sm:text-[2.55rem]">
            {profile.name}
          </h1>

          <p className="sr-only">I am a {profile.role}. Also a {hero.rotatingRoles.join(", ")}.</p>
          <div
            aria-hidden="true"
            className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-sm leading-6 text-ink sm:justify-start sm:text-[1.25rem] sm:leading-7"
          >
            <span className="text-ink-muted">I&apos;m a</span>
            <BorderBeam className="inline-flex rounded-[7px]" color="#e7e7e7">
              <span className="inline-flex items-center rounded-[7px] border border-white/10 px-[7px] py-[3px] font-medium text-ink">
                {profile.role}
              </span>
            </BorderBeam>
            <span className="inline-flex items-center gap-x-2 whitespace-nowrap">
              <span className="text-ink-muted">&amp;</span>
              <RotatingRole roles={hero.rotatingRoles} />
            </span>
          </div>

          <p className="mt-2 text-balance text-sm leading-5 text-ink sm:text-base sm:leading-6">{profile.tagline}</p>

          <SocialLinks
            links={profile.socials}
            variant="hero"
            email={profile.email}
            className="mt-3 justify-center sm:mt-3 sm:justify-start"
          />
        </div>
      </div>
    </section>
  );
}
