import type { InputHTMLAttributes } from "react";

type AdminFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export const inputClassName =
  "mt-2 min-h-12 w-full rounded-xl border border-line bg-canvas px-4 text-base text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent";

export const submitClassName =
  "mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-paper px-5 text-sm font-semibold text-paper-ink transition-colors hover:bg-paper/90 disabled:cursor-wait disabled:opacity-70";

export function AdminField({ label, hint, id, ...props }: AdminFieldProps) {
  const describedBy = hint ? `${id}-hint` : undefined;
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input id={id} className={inputClassName} aria-describedby={describedBy} {...props} />
      {hint ? (
        <span id={describedBy} className="mt-2 block text-xs leading-5 text-ink-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function FormMessage({ status, message }: { status: "idle" | "error" | "success"; message?: string }) {
  if (!message || status === "idle") return null;
  return (
    <p
      role={status === "error" ? "alert" : "status"}
      className={`mt-4 rounded-xl border px-4 py-3 text-sm leading-6 ${
        status === "error" ? "border-red-400/40 text-red-200" : "border-success/40 text-success"
      }`}
    >
      {message}
    </p>
  );
}
