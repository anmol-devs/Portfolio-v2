"use client";

import { Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { SocialLinks } from "@/features/public-home/components/social-links";
import type { ProfileView } from "@/features/public-home/types";

const EASE = [0.22, 1, 0.36, 1] as const;

type FormState = "idle" | "pending" | "success" | "error";

const fieldClass =
  "direct-contact-field mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm text-ink transition-[border-color] placeholder:text-ink-muted/50 hover:border-white/20 sm:mt-2 sm:h-14 sm:text-base lg:text-sm";

export function DirectContactPanel({ profile }: { profile: ProfileView }) {
  const [emailLocal, emailDomain] = profile.email.split("@");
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
          type: "direct_contact",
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
    <div className="grid gap-8 px-4 py-6 min-[360px]:px-5 min-[360px]:py-7 sm:px-7 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10 lg:px-9 lg:py-9">
      <div className="flex flex-col">
          <h2 className="font-geist text-[clamp(2.1rem,3.4vw,3.3rem)] font-medium leading-none tracking-[-0.045em] text-ink">
            Get in touch
          </h2>

          <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-[1.2fr_1fr]">
            <div>
              <dt className="font-geist text-[13px] font-medium text-ink-muted">Email</dt>
              <dd className="mt-2">
                <a
                  href={`mailto:${profile.email}`}
                  className="block break-words text-[15px] font-medium leading-6 text-ink decoration-white/20 underline-offset-4 outline-none hover:underline"
                >
                  {emailLocal}
                  <wbr />@{emailDomain}
                </a>
                <span className="mt-1 block text-[12px] leading-5 text-ink-muted">{profile.responseTimeNote}</span>
              </dd>
            </div>
            <div>
              <dt className="font-geist text-[13px] font-medium text-ink-muted">Based in</dt>
              <dd className="mt-2">
                <span className="block text-[15px] font-medium leading-6 text-ink">{profile.location}</span>
                <span className="mt-1 block text-[12px] leading-5 text-ink-muted">Remote-ready</span>
              </dd>
            </div>
            <div className="border-t border-white/10 pt-6 sm:col-span-2">
              <dt className="font-geist text-[13px] font-medium text-ink-muted">Availability</dt>
              <dd className="mt-2">
                <span className="block text-[15px] font-medium leading-6 text-ink">{profile.availability}</span>
                <span className="mt-1 block max-w-[52ch] text-[12px] leading-5 text-ink-muted">{profile.availabilityNote}</span>
              </dd>
            </div>
          </dl>

          <div className="mt-8 lg:mt-auto lg:pt-8">
            <p className="font-geist text-[13px] font-medium text-ink-muted">Follow me</p>
            <SocialLinks links={profile.socials} variant="circle" className="mt-3" />
          </div>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="contact-tabs-inner relative grid grid-cols-1 gap-x-4 gap-y-3.5 rounded-[24px] border border-white/10 p-3.5 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-5 sm:p-6"
      >
          <div>
            <label htmlFor="direct-name" className="block font-geist text-xs font-medium text-ink-muted sm:text-[13px]">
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
            <label htmlFor="direct-email" className="block font-geist text-xs font-medium text-ink-muted sm:text-[13px]">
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
            <label htmlFor="direct-message" className="block font-geist text-xs font-medium text-ink-muted sm:text-[13px]">
              Message
            </label>
            <textarea
              id="direct-message"
              name="message"
              required
              minLength={20}
              maxLength={5000}
              rows={3}
              placeholder="Write something…"
              className="direct-contact-field mt-1.5 min-h-28 flex-1 resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm leading-6 text-ink transition-[border-color] placeholder:text-ink-muted/50 hover:border-white/20 sm:mt-2 sm:min-h-44 sm:py-3 sm:text-base lg:text-sm"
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
              className="relative flex h-11 w-full items-center justify-center overflow-hidden rounded-xl bg-ink text-sm font-medium text-canvas transition-colors duration-150 hover:bg-ink/90 disabled:cursor-wait disabled:opacity-90 sm:h-12 sm:text-[15px]"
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
              <p role="alert" className="mt-3 text-xs text-red-400 sm:text-sm">
                {message}
              </p>
            ) : null}
            <p className="sr-only" aria-live="polite">
              {state === "success" ? message : ""}
            </p>
          </div>
      </form>
    </div>
  );
}
