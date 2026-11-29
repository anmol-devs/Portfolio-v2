"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const fieldClass = "mt-2 min-h-11 w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none placeholder:text-ink-muted/60 focus:border-accent";

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const submissionIdRef = useRef("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  const [message, setMessage] = useState<string>();

  return (
    <form
      ref={formRef}
      className="mt-8 max-w-[42rem] rounded-2xl border border-line/70 bg-surface p-5 sm:p-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        submissionIdRef.current ||= crypto.randomUUID();
        setPending(true);
        setStatus("idle");
        setMessage(undefined);
        const formData = new FormData(event.currentTarget);
        try {
          const response = await fetch("/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: formData.get("name"),
              email: formData.get("email"),
              subject: formData.get("subject"),
              message: formData.get("message"),
              website: formData.get("website"),
              submissionId: submissionIdRef.current,
            }),
          });
          const payload = await response.json() as { error?: string; fieldError?: string };
          if (!response.ok) {
            setStatus("error");
            setMessage(payload.fieldError ?? payload.error ?? "The message could not be sent.");
            return;
          }
          formRef.current?.reset();
          submissionIdRef.current = "";
          setStatus("success");
          setMessage("Message received. I’ll reply to your email address.");
        } catch {
          setStatus("error");
          setMessage("The message could not be sent. Try again in a moment.");
        } finally {
          setPending(false);
        }
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-ink">Send a message</h3>
          <p className="mt-1 text-xs leading-5 text-ink-muted">Stored securely so it is not lost if email delivery has a problem.</p>
        </div>
        <Link href="/privacy" className="text-xs text-ink-muted underline underline-offset-4 hover:text-ink">Privacy</Link>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label htmlFor="contact-name" className="block text-sm font-medium text-ink">Name<input id="contact-name" name="name" autoComplete="name" required minLength={2} maxLength={100} className={fieldClass} /></label>
        <label htmlFor="contact-email" className="block text-sm font-medium text-ink">Email<input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} className={fieldClass} /></label>
      </div>
      <label htmlFor="contact-subject" className="mt-4 block text-sm font-medium text-ink">Subject <span className="font-normal text-ink-muted">(optional)</span><input id="contact-subject" name="subject" maxLength={160} className={fieldClass} /></label>
      <label htmlFor="contact-message" className="mt-4 block text-sm font-medium text-ink">Message<textarea id="contact-message" name="message" required minLength={20} maxLength={5000} rows={5} className="mt-2 w-full resize-y rounded-xl border border-line bg-canvas px-3 py-3 text-sm leading-6 text-ink outline-none placeholder:text-ink-muted/60 focus:border-accent" /></label>
      <div className="absolute -left-[10000px] top-auto size-px overflow-hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website<input id="contact-website" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {status !== "idle" && message ? (
        <p role={status === "error" ? "alert" : "status"} className={`mt-4 rounded-xl border px-4 py-3 text-sm leading-6 ${status === "error" ? "border-red-400/40 text-red-200" : "border-success/40 text-success"}`}>{message}</p>
      ) : null}
      <button type="submit" disabled={pending} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink disabled:cursor-wait disabled:opacity-60">
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
