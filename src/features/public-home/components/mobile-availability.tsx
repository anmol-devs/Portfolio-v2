"use client";

import { useEffect, useId, useRef, useState } from "react";

export function MobileAvailability({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${label} availability`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="grid size-11 place-items-center rounded-full"
      >
        <span aria-hidden="true" className="availability-dot mobile-availability-dot relative size-2.5 rounded-full bg-success" />
      </button>
      {open ? (
        <div
          id={menuId}
          data-mobile-availability-menu=""
          className="absolute right-0 top-full z-40 mt-2 flex h-9 items-center gap-2.5 whitespace-nowrap rounded-xl border border-white/12 bg-surface/95 px-3.5 font-geist text-sm font-medium text-ink shadow-[0_14px_34px_rgba(0,0,0,0.46)]"
        >
          <span aria-hidden="true" className="availability-dot relative size-2 rounded-full bg-success" />
          {label}
        </div>
      ) : null}
    </div>
  );
}
