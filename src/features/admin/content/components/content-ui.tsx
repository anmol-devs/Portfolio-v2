import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { inputClassName } from "@/features/admin/auth/components/form-parts";

export const textareaClassName =
  "mt-2 min-h-28 w-full resize-y rounded-xl border border-line bg-canvas px-4 py-3 text-base leading-7 text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-focus";

export const selectClassName =
  "mt-2 min-h-12 w-full rounded-xl border border-line bg-canvas px-4 text-base text-ink outline-none transition-colors focus:border-focus";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p className="type-eyebrow text-accent">{eyebrow}</p>
        <h1 className="type-title mt-4">{title}</h1>
        <p className="mt-4 max-w-[64ch] text-sm leading-6 text-ink-muted">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export function AdminPanel({
  title,
  description,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-line/70 bg-surface p-5 sm:p-6 ${className}`}>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      {description ? <p className="mt-1 max-w-[62ch] text-xs leading-5 text-ink-muted">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function AdminTextField({
  label,
  hint,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; id: string }) {
  return (
    <label htmlFor={id} className="block text-sm font-medium text-ink">
      {label}
      <input id={id} className={inputClassName} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint ? <span id={`${id}-hint`} className="mt-2 block text-xs leading-5 text-ink-muted">{hint}</span> : null}
    </label>
  );
}

export function AdminTextAreaField({
  label,
  hint,
  id,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; id: string }) {
  return (
    <label htmlFor={id} className="block text-sm font-medium text-ink">
      {label}
      <textarea id={id} className={textareaClassName} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint ? <span id={`${id}-hint`} className="mt-2 block text-xs leading-5 text-ink-muted">{hint}</span> : null}
    </label>
  );
}

export function AdminSelectField({
  label,
  id,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; id: string; children: ReactNode }) {
  return (
    <label htmlFor={id} className="block text-sm font-medium text-ink">
      {label}
      <select id={id} className={selectClassName} {...props}>{children}</select>
    </label>
  );
}

export function AdminCheckbox({
  label,
  hint,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; id: string }) {
  return (
    <label htmlFor={id} className="flex items-start gap-3 rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink">
      <input id={id} type="checkbox" className="mt-1 size-4 accent-[var(--focus-highlight)]" {...props} />
      <span>
        <span className="block font-medium">{label}</span>
        {hint ? <span className="mt-1 block text-xs leading-5 text-ink-muted">{hint}</span> : null}
      </span>
    </label>
  );
}

export function AdminActionMessage({ status, message }: { status: "idle" | "error" | "success"; message?: string }) {
  if (!message || status === "idle") return null;
  return (
    <p
      role={status === "error" ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm leading-6 ${
        status === "error" ? "border-red-400/40 text-red-200" : "border-success/40 text-success"
      }`}
    >
      {message}
    </p>
  );
}

export function AdminSaveBar({ pending, label = "Save changes" }: { pending: boolean; label?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line/60 pt-5">
      <p className="text-xs leading-5 text-ink-muted">Saving writes to MongoDB and invalidates the affected public cache tags.</p>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-paper px-6 text-sm font-semibold text-paper-ink transition-colors hover:bg-paper/90 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Saving…" : label}
      </button>
    </div>
  );
}
