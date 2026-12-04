"use client";

import { Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { SocialLinks } from "@/features/public-home/components/social-links";
import type { ProfileView } from "@/features/public-home/types";

const EASE = [0.22, 1, 0.36, 1] as const;

type FormState = "idle" | "pending" | "success" | "error";

const fieldClass =
  "mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-muted/50 hover:border-white/20 focus:border-white/25 focus:ring-[3px] focus:ring-white/[0.06] sm:h-14";

export function DirectContactPanel({ profile }: { profile: ProfileView }) {
  const formRef = useRef<HTMLFormElement>(null);
  const submissionIdRef = useRef("");
  const [state, setState] = useState<FormState>("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "pending") return;

    submissionIdRef.current ||= crypto.randomUUID();
    setState("pending");
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          subject: "Website contact",
          message: formData.get("message"),
          website: formData.get("website"),
          submissionId: submissionIdRef.current,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string; fieldError?: string };
      if (!response.ok) {
        setState("error");
        setMessage(payload.fieldError ?? payload.error ?? "The message could not be sent.");
        return;
      }
      formRef.current?.reset();
      submissionIdRef.current = "";
      setState("success");
      setMessage("Message sent.");
    } catch {
      setState("error");
      setMessage("The message could not be sent. Try again in a moment.");
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-7">
      <div className="grid gap-6 rounded-[28px] border border-white/10 bg-white/[0.025] p-3 shadow-[0_1px_2px_rgba(0,0,0,0.3),0_24px_60px_-40px_rgba(0,0,0,0.9)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-6">
        <div className="flex flex-col px-3 pb-2 pt-4 sm:px-5 sm:pt-5 lg:py-5 lg:pr-0">
          <h2 className="font-geist text-[clamp(2.1rem,3.4vw,3.3rem)] font-medium leading-none tracking-[-0.045em] text-ink">
            Get in touch
          </h2>

          <dl className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-[1.2fr_1fr]">
            <div>
              <dt className="font-geist text-[0.62rem] font-medium uppercase tracking-[0.16em] text-ink-muted">Email</dt>
              <dd className="mt-2">
                <a
                  href={`mailto:${profile.email}`}
                  className="block break-words text-[15px] font-medium leading-6 text-ink decoration-white/20 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white/20"
                >
                  {profile.email}
                </a>
                <span className="mt-1 block text-[12px] leading-5 text-ink-muted">{profile.responseTimeNote}</span>
              </dd>
            </div>
            <div>
              <dt className="font-geist text-[0.62rem] font-medium uppercase tracking-[0.16em] text-ink-muted">Based in</dt>
              <dd className="mt-2">
                <span className="block text-[15px] font-medium leading-6 text-ink">{profile.location}</span>
                <span className="mt-1 block text-[12px] leading-5 text-ink-muted">Remote-ready</span>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-geist text-[0.62rem] font-medium uppercase tracking-[0.16em] text-ink-muted">Availability</dt>
              <dd className="mt-2">
                <span className="block text-[15px] font-medium leading-6 text-ink">{profile.availability}</span>
                <span className="mt-1 block max-w-[52ch] text-[12px] leading-5 text-ink-muted">{profile.availabilityNote}</span>
              </dd>
            </div>
          </dl>

          <div className="mt-8 lg:mt-auto lg:pt-8">
            <p className="font-geist text-[0.62rem] font-medium uppercase tracking-[0.16em] text-ink-muted">Follow me</p>
            <SocialLinks links={profile.socials} variant="circle" className="mt-3" />
          </div>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="relative grid grid-cols-1 gap-x-5 gap-y-5 rounded-[20px] bg-white/[0.035] p-4 sm:grid-cols-2 sm:p-6"
        >
          <div>
            <label htmlFor="direct-name" className="block font-geist text-[0.62rem] font-medium uppercase tracking-[0.14em] text-ink-muted">
              Your name
            </label>
            <input
              id="direct-name"
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              placeholder="Your full name"
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="direct-email" className="block font-geist text-[0.62rem] font-medium uppercase tracking-[0.14em] text-ink-muted">
              Email address
            </label>
            <input
              id="direct-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="Your email address"
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col sm:col-span-2">
            <label htmlFor="direct-message" className="block font-geist text-[0.62rem] font-medium uppercase tracking-[0.14em] text-ink-muted">
              Message
            </label>
            <textarea
              id="direct-message"
              name="message"
              required
              minLength={20}
              maxLength={5000}
              rows={6}
              placeholder="Write something…"
              className="mt-2 min-h-44 flex-1 resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-6 text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-muted/50 hover:border-white/20 focus:border-white/25 focus:ring-[3px] focus:ring-white/[0.06]"
            />
          </div>
          <div className="sm:col-span-2">
            <div className="absolute -left-[10000px] top-auto size-px overflow-hidden" aria-hidden="true">
              <label htmlFor="direct-website">Website</label>
              <input id="direct-website" name="website" tabIndex={-1} autoComplete="off" />
            </div>
            <button
              type="submit"
              disabled={state === "pending" || state === "success"}
              className="relative flex h-12 w-full items-center justify-center overflow-hidden rounded-xl bg-ink text-[15px] font-medium text-canvas transition-colors duration-150 hover:bg-ink/90 disabled:cursor-wait disabled:opacity-90"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={state}
                  initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                  transition={{ duration: 0.18, ease: EASE }}
                  className="flex items-center gap-2"
                >
                  {state === "pending" ? (
                    <>
                      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      Sending
                    </>
                  ) : state === "success" ? (
                    <>
                      <Check aria-hidden="true" className="size-4" />
                      Message sent
                    </>
                  ) : state === "error" ? (
                    "Try again"
                  ) : (
                    "Send message"
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
            {state === "error" && message ? (
              <p role="alert" className="mt-3 text-sm text-red-400">
                {message}
              </p>
            ) : null}
            <p className="sr-only" aria-live="polite">
              {state === "success" ? message : ""}
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
