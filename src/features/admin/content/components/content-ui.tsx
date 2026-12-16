import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { inputClassName } from "@/features/admin/auth/components/form-parts";

export const textareaClassName =
  "mt-2 min-h-28 w-full resize-y rounded-xl border border-white/10 bg-canvas px-4 py-3 text-base leading-7 text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-focus/60";

export const selectClassName =
  "mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-canvas px-4 text-base text-ink outline-none transition-colors focus:border-focus/60";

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
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0">
        <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-ink-muted">{eyebrow}</p>
        <h1 className="mt-2.5 font-geist text-[2.25rem] font-semibold leading-none tracking-[-0.05em] text-ink sm:text-[2.75rem]">{title}</h1>
        <p className="mt-3 max-w-[64ch] text-sm leading-6 text-ink-muted">{description}</p>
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
    <section className={`rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6 ${className}`}>
      <h2 className="font-geist text-lg font-semibold tracking-[-0.02em] text-ink">{title}</h2>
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
    <label htmlFor={id} className="flex items-start gap-3 rounded-xl border border-white/10 bg-canvas px-4 py-3 text-sm text-ink">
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
    <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-[#121210]/95 px-4 py-3 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.9)] sm:px-5">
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
