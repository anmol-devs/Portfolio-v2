import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { inputClassName } from "@/features/admin/auth/components/form-parts";
import { SmoothDatePicker } from "@/features/admin/components/smooth-date-picker";
import { SmoothSelect, type SmoothSelectOption } from "@/features/admin/components/smooth-dropdown";

export const textareaClassName =
  "mt-2 min-h-28 w-full min-w-0 resize-y rounded-xl border border-white/10 bg-canvas px-4 py-3 text-base leading-7 text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-focus/60";

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0">
        <h1 className="break-words font-geist text-[2rem] font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-[2.375rem]">{title}</h1>
        <p className="mt-2.5 max-w-[64ch] break-words text-sm leading-6 text-ink-muted">{description}</p>
      </div>
      {actions ? <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2.5">{actions}</div> : null}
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
    <section className={`min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6 ${className}`}>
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
  name,
  value,
  onChange,
  options,
  hint,
  disabled,
  required,
}: {
  label: string;
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SmoothSelectOption[];
  hint?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  return (
    <div className="block text-sm font-medium text-ink">
      <label id={`${id}-label`} htmlFor={id} className="block">{label}</label>
      <SmoothSelect
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        options={options}
        disabled={disabled}
        required={required}
        textSize="base"
        ariaLabelledBy={`${id}-label`}
      />
      {hint ? <span id={`${id}-hint`} className="mt-2 block text-xs leading-5 text-ink-muted">{hint}</span> : null}
    </div>
  );
}

export function AdminDateField({
  label,
  id,
  name,
  value,
  onChange,
  placeholder,
  hint,
  disabled,
  required,
}: {
  label: string;
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  return (
    <div className="block text-sm font-medium text-ink">
      <label id={`${id}-label`} htmlFor={id} className="block">{label}</label>
      <SmoothDatePicker
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        ariaLabelledBy={`${id}-label`}
        ariaDescribedBy={hint ? `${id}-hint` : undefined}
      />
      {hint ? <span id={`${id}-hint`} className="mt-2 block text-xs leading-5 text-ink-muted">{hint}</span> : null}
    </div>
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
    <div className="sticky bottom-2 z-20 flex items-center justify-between gap-3 rounded-[18px] border border-white/10 bg-[#101010]/95 p-2 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md sm:bottom-3 sm:rounded-[20px] sm:px-5 sm:py-3">
      <p className="hidden min-w-0 text-xs leading-5 text-ink-muted sm:block">Saving writes to MongoDB and invalidates the affected public cache tags.</p>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink transition-[background-color,transform] duration-150 hover:bg-paper/90 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 sm:w-auto sm:px-6"
      >
        {pending ? "Saving…" : label}
      </button>
    </div>
  );
}
