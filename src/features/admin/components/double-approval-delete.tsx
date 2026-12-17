"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { confirmDeletionAction, requestDeletionApprovalAction } from "@/server/admin/deletion-actions";
import type { DeleteEntityType } from "@/server/admin/deletion-token";

type DoubleApprovalDeleteProps = {
  entityType: DeleteEntityType;
  entityId: string;
  entityTitle: string;
  description: string;
  triggerLabel?: string;
  redirectTo?: string;
  className?: string;
};

const EASE = [0.22, 1, 0.36, 1] as const;

export function DoubleApprovalDelete({
  entityType,
  entityId,
  entityTitle,
  description,
  triggerLabel = "Delete",
  redirectTo,
  className,
}: DoubleApprovalDeleteProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"review" | "confirm">("review");
  const [approvalToken, setApprovalToken] = useState("");
  const [typedTitle, setTypedTitle] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    if (pending) return;
    setOpen(false);
    setStep("review");
    setApprovalToken("");
    setTypedTitle("");
    setError("");
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, [pending]);

  useEffect(() => {
    if (!open) return;
    const focusable = () => {
      const dialog = dialogRef.current;
      if (!dialog) return [];
      return [...dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        .filter((element) => element.offsetParent !== null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialogRef.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (active === last || active === dialogRef.current)) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, open]);

  useEffect(() => {
    if (!open) return;
    if (step === "confirm") inputRef.current?.focus();
    else requestAnimationFrame(() => dialogRef.current?.focus());
  }, [open, step]);

  const openDialog = () => {
    setOpen(true);
    setStep("review");
    setApprovalToken("");
    setTypedTitle("");
    setError("");
  };

  const requestApproval = () => {
    const formData = new FormData();
    formData.set("entityType", entityType);
    formData.set("entityId", entityId);
    startTransition(async () => {
      const result = await requestDeletionApprovalAction(formData);
      if (result.status !== "success" || !result.token) {
        setError(result.message ?? "Could not start the deletion review.");
        return;
      }
      setApprovalToken(result.token);
      setStep("confirm");
      setError("");
    });
  };

  const confirmDelete = () => {
    if (typedTitle.trim() !== entityTitle.trim()) {
      setError("Type the exact record title to confirm deletion.");
      return;
    }
    const formData = new FormData();
    formData.set("entityType", entityType);
    formData.set("entityId", entityId);
    formData.set("approvalToken", approvalToken);
    formData.set("confirmation", typedTitle.trim());
    startTransition(async () => {
      const result = await confirmDeletionAction(formData);
      if (result.status !== "success") {
        setError(result.message ?? "The record could not be deleted.");
        return;
      }
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  };

  const modal = (
    <MotionConfig reducedMotion="user">
    <AnimatePresence>
      {open ? (
        <motion.div
          className="admin-theme fixed inset-0 z-[90] grid place-items-center bg-black/65 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EASE }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-title-${entityId}`}
            aria-describedby={`delete-description-${entityId}`}
            tabIndex={-1}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="w-full max-w-md rounded-[24px] border border-white/10 bg-surface p-5 text-ink shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] outline-none sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-red-400/25 bg-red-400/10 text-red-300">
                <AlertTriangle aria-hidden="true" className="size-5" strokeWidth={1.8} />
              </span>
              <button
                type="button"
                aria-label="Close deletion dialog"
                disabled={pending}
                onClick={close}
                className="grid size-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink disabled:opacity-40"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </button>
            </div>

            <p className="mt-4 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-ink-muted">
              Step {step === "review" ? "1 of 2" : "2 of 2"} · Double approval
            </p>
            <h2 id={`delete-title-${entityId}`} className="mt-2 font-geist text-2xl font-semibold tracking-[-0.03em]">
              {step === "review" ? "Review this deletion" : "Confirm permanent deletion"}
            </h2>
            <p id={`delete-description-${entityId}`} className="mt-2 text-sm leading-6 text-ink-muted">
              {step === "review" ? description : "This action cannot be undone. The server will verify your approval token and exact title."}
            </p>

            <div className="mt-4 rounded-2xl border border-line/80 bg-canvas px-4 py-3">
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">Record</p>
              <p className="mt-1 break-words text-sm font-medium text-ink">{entityTitle}</p>
            </div>

            {step === "confirm" ? (
              <label className="mt-4 block text-sm font-medium text-ink">
                Type <span className="font-semibold text-white">{entityTitle}</span> to confirm
                <input
                  ref={inputRef}
                  value={typedTitle}
                  onChange={(event) => setTypedTitle(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  className="mt-2 h-12 w-full rounded-xl border border-line bg-canvas px-3 text-base text-ink outline-none focus:border-focus/60"
                />
              </label>
            ) : null}

            {error ? <p role="alert" className="mt-3 text-sm leading-5 text-red-300">{error}</p> : null}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={close}
                className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
              >
                Cancel
              </button>
              {step === "review" ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={requestApproval}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {pending ? "Preparing…" : "Continue to final confirmation"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={pending || typedTitle.trim() !== entityTitle.trim()}
                  onClick={confirmDelete}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-red-400 px-5 text-sm font-semibold text-[#160707] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.9} />
                  {pending ? "Deleting…" : "Delete permanently"}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
    </MotionConfig>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openDialog}
        className={className ?? "inline-flex min-h-11 items-center text-sm text-red-200 underline underline-offset-4 transition-colors hover:text-red-100"}
      >
        {triggerLabel}
      </button>
      {typeof document !== "undefined" ? createPortal(modal, document.body) : null}
    </>
  );
}
