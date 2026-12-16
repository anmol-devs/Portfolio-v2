"use client";

import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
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
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "relative inline-flex w-fit min-w-0 max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-white/10 bg-surface p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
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
            onClick={() => onChange(option.value)}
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
      style={{ display: "inline-block", position: "relative", height: "1em", width: "1ch", overflow: "hidden", verticalAlign: "baseline" }}
    >
      <motion.span
        style={{ position: "absolute", inset: "0 auto auto 0", display: "flex", flexDirection: "column" }}
        initial={false}
        animate={{ y: `-${digit}em` }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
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
    <span className={cn("inline-flex items-baseline tabular-nums", className)}>
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "baseline" }}>
        {[...formatted].map((character, index) => (
          /\d/.test(character) ? (
            <RollingDigit key={`${index}-${character}`} digit={Number(character)} />
          ) : (
            <span key={`${index}-${character}`} className="inline-block">{character}</span>
          )
        ))}
      </span>
    </span>
  );
}
