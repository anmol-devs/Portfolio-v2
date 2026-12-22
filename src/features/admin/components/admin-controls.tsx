"use client";

import { motion } from "motion/react";
import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SegmentedOption<T extends string | number> = {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
  count?: number;
};

export function SegmentedTabs<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = "md",
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const layoutId = useId();
  const tablistRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);
  const optionSignature = options.map((option) => String(option.value)).join("|");

  useLayoutEffect(() => {
    const container = tablistRef.current;
    if (!container) return;
    const alignActive = () => {
      const active = container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!active) return;
      const containerRect = container.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      const fullyVisible = activeRect.left >= containerRect.left - 0.5 && activeRect.right <= containerRect.right + 0.5;
      if (!fullyVisible) {
        const activeLeft = activeRect.left - containerRect.left + container.scrollLeft;
        const centered = activeLeft - Math.max(0, (container.clientWidth - activeRect.width) / 2);
        const maximum = Math.max(0, container.scrollWidth - container.clientWidth);
        container.scrollTo({
          left: Math.max(0, Math.min(centered, maximum)),
          behavior: hasScrolledRef.current ? "smooth" : "auto",
        });
      }
      hasScrolledRef.current = true;
    };
    alignActive();
    window.addEventListener("resize", alignActive);
    return () => window.removeEventListener("resize", alignActive);
  }, [value, optionSignature]);

  const moveSelection = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % options.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + options.length) % options.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = options.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextOption = options[nextIndex];
    if (!nextOption) return;
    onChange(nextOption.value);
    tablistRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
  };

  return (
    <div
      ref={tablistRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex w-fit min-w-0 max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-white/10 bg-surface p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => moveSelection(event, options.indexOf(option))}
            className={cn(
              "relative z-10 inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              size === "sm" ? "h-7 px-2.5 text-[11px]" : "h-8 px-3.5 text-xs",
              selected ? "text-paper-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {selected ? (
              <motion.span
                layoutId={`admin-segment-${layoutId}`}
                className="absolute inset-0 -z-10 rounded-full bg-paper shadow-[0_2px_8px_rgba(0,0,0,0.25)]"
                transition={{ type: "spring", stiffness: 440, damping: 34, mass: 0.55 }}
              />
            ) : null}
            {option.label}
            {typeof option.count === "number" ? (
              <span
                className={cn(
                  "inline-flex min-w-4 items-center justify-center rounded-full px-1 py-0.5 font-mono text-[0.55rem] leading-none",
                  selected ? "bg-paper-ink/10 text-paper-ink" : "bg-white/10 text-ink-muted",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function RollingDigit({ digit }: { digit: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ display: "inline-grid", placeItems: "center", position: "relative", height: "1em", width: "1ch", overflow: "hidden", lineHeight: 1 }}
    >
      <motion.span
        style={{ position: "absolute", inset: "0 auto auto 0", display: "flex", flexDirection: "column" }}
        initial={{ y: 0 }}
        animate={{ y: `-${digit}em` }}
        transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
      >
        {Array.from({ length: 10 }, (_, value) => (
          <span
            key={value}
            style={{ display: "flex", height: "1em", width: "1ch", flexShrink: 0, alignItems: "center", justifyContent: "center", lineHeight: 1 }}
          >
            {value}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function RollingNumber({ value, className }: { value: number | string; className?: string }) {
  const formatted = typeof value === "number" ? new Intl.NumberFormat("en-US").format(value) : value;
  return (
    <span className={cn("inline-flex items-center justify-center tabular-nums", className)} style={{ lineHeight: 1 }}>
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
        {[...formatted].map((character, index) => (
          /\d/.test(character) ? (
            <RollingDigit key={`digit-${index}`} digit={Number(character)} />
          ) : (
            <span key={`sep-${index}`} className="inline-block" style={{ lineHeight: 1 }}>{character}</span>
          )
        ))}
      </span>
    </span>
  );
}
