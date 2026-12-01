"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import type { ProfileView } from "@/features/public-home/types";
import { cn } from "@/lib/cn";

const REVEAL_EASE = "ease-[cubic-bezier(0.16,1,0.3,1)]";

export function LetsWorkSection({ profile, contactCta }: { profile: ProfileView; contactCta: string }) {
  const [activated, setActivated] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const emailRef = useRef<HTMLAnchorElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const mailHref = `mailto:${profile.email}?subject=${encodeURIComponent("Project inquiry")}`;

  useEffect(() => {
    return () => {
      if (openTimerRef.current) window.clearTimeout(openTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!overlayOpen) return;

    const focusTimer = window.setTimeout(() => emailRef.current?.focus(), 160);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOverlayOpen(false);
      setActivated(false);
      window.setTimeout(() => triggerRef.current?.focus(), 0);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [overlayOpen]);

  const openContact = () => {
    if (activated || openTimerRef.current) return;
    setActivated(true);
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setOverlayOpen(true);
    }, 360);
  };

  return (
    <section
      id="contact"
      aria-labelledby="lets-work-heading"
      data-lets-work
      className="relative flex min-h-[clamp(34rem,72dvh,42rem)] scroll-mt-6 items-center overflow-x-clip py-24 sm:py-28"
    >
      <PublicContainer>
        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center">
          <div
            aria-hidden={activated}
            className={cn(
              "flex w-full flex-col items-center transition-[opacity,transform] duration-500",
              REVEAL_EASE,
              activated && "pointer-events-none -translate-y-10 scale-[0.98] opacity-0",
            )}
          >
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="availability-dot relative size-2 rounded-full bg-success" />
              <span className="font-geist text-[0.68rem] font-medium uppercase leading-none tracking-[0.24em] text-ink-muted">
                {profile.availability}
              </span>
            </div>

            <div className="group relative mt-10 flex flex-col items-center">
              <div className="flex flex-col items-center gap-6">
                <h2
                  id="lets-work-heading"
                  aria-label="Let's work together"
                  className="relative text-center font-display text-5xl italic leading-[0.9] tracking-[-0.035em] text-ink sm:text-6xl md:text-7xl lg:text-8xl"
                >
                  <span className="block overflow-hidden pb-1">
                    <span className={cn("block transition-transform duration-700", REVEAL_EASE, "group-hover:-translate-y-[7%] group-focus-within:-translate-y-[7%]")}>
                      Let&apos;s work
                    </span>
                  </span>
                  <span className="block overflow-hidden pb-1">
                    <span className={cn("block text-ink-muted/60 transition-transform delay-75 duration-700", REVEAL_EASE, "group-hover:-translate-y-[7%] group-focus-within:-translate-y-[7%]")}>
                      together
                    </span>
                  </span>
                </h2>

                <div className="relative mt-1 flex size-16 items-center justify-center sm:size-20">
                  <span
                    data-contact-circle
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border border-line transition-[background-color,border-color,transform] duration-500 ease-out group-hover:scale-105 group-hover:border-ink group-hover:bg-ink group-focus-within:scale-105 group-focus-within:border-ink group-focus-within:bg-ink"
                  />
                  <ArrowUpRight
                    aria-hidden="true"
                    className={cn(
                      "relative size-6 text-ink transition-[color,transform] duration-500 sm:size-7",
                      REVEAL_EASE,
                      "group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-canvas group-focus-within:-translate-y-0.5 group-focus-within:translate-x-0.5 group-focus-within:text-canvas",
                    )}
                    strokeWidth={1.8}
                  />
                </div>
              </div>

              <span
                aria-hidden="true"
                className="absolute -left-8 top-1/2 h-px w-7 origin-right -translate-y-1/2 bg-line opacity-60 transition-[transform,opacity] duration-500 group-hover:scale-x-150 group-hover:opacity-100 sm:-left-16 sm:w-12"
              />
              <span
                aria-hidden="true"
                className="absolute -right-8 top-1/2 h-px w-7 origin-left -translate-y-1/2 bg-line opacity-60 transition-[transform,opacity] duration-500 group-hover:scale-x-150 group-hover:opacity-100 sm:-right-16 sm:w-12"
              />

              {!activated ? (
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={openContact}
                  aria-label="Show contact options"
                  className="absolute inset-0 z-10 cursor-pointer rounded-[3rem] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent"
                />
              ) : null}
            </div>

            <div className="mt-8 text-center">
              <p className="mx-auto max-w-[30rem] whitespace-pre-line text-sm leading-6 text-ink-muted sm:text-base sm:leading-7">
                {profile.availabilityNote}
              </p>
            </div>
          </div>

          {overlayOpen ? (
            <div className="lets-work-reveal absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 bg-canvas text-center">
              <div className="flex flex-col items-center gap-2">
                <span
                  className="lets-work-reveal-item font-geist text-[0.68rem] font-medium uppercase leading-none tracking-[0.3em] text-ink-muted"
                  style={{ animationDelay: "100ms" }}
                >
                  Perfect.
                </span>
                <h3
                  className="lets-work-reveal-item font-display text-4xl italic leading-none tracking-[-0.03em] text-ink sm:text-5xl"
                  style={{ animationDelay: "180ms" }}
                >
                  {contactCta}
                </h3>
              </div>

              <a
                ref={emailRef}
                href={mailHref}
                className="lets-work-reveal-item group/cta flex items-center gap-4 rounded-full focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent"
                style={{ animationDelay: "260ms" }}
              >
                <span aria-hidden="true" className="h-px w-6 bg-line opacity-60 transition-[transform,opacity] duration-500 group-hover/cta:scale-x-0 group-hover/cta:opacity-0 sm:w-12" />
                <span className="relative flex items-center gap-3 rounded-full border border-line px-5 py-3 font-geist text-sm font-medium tracking-wide text-ink transition-[background-color,border-color,color] duration-500 group-hover/cta:border-ink group-hover/cta:bg-ink group-hover/cta:text-canvas sm:px-8 sm:py-4 sm:text-base">
                  <Mail aria-hidden="true" className="size-4 sm:size-5" strokeWidth={1.6} />
                  Send an email
                  <ArrowUpRight
                    aria-hidden="true"
                    className={cn("size-4 transition-transform duration-500 sm:size-5", REVEAL_EASE, "group-hover/cta:-translate-y-1 group-hover/cta:translate-x-1")}
                    strokeWidth={1.6}
                  />
                </span>
                <span aria-hidden="true" className="h-px w-6 bg-line opacity-60 transition-[transform,opacity] duration-500 group-hover/cta:scale-x-0 group-hover/cta:opacity-0 sm:w-12" />
              </a>

              <span
                className="lets-work-reveal-item max-w-sm text-balance font-geist text-[0.66rem] uppercase leading-5 tracking-[0.18em] text-ink-muted"
                style={{ animationDelay: "340ms" }}
              >
                {profile.responseTimeNote}
              </span>
            </div>
          ) : null}
        </div>
      </PublicContainer>
    </section>
  );
}
