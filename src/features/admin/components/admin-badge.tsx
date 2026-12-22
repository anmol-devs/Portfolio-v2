import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type AdminBadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "paper";

const toneClassName: Record<AdminBadgeTone, string> = {
  neutral: "border-white/[0.1] bg-white/[0.045] text-ink-muted",
  success: "border-success/25 bg-success/[0.11] text-success",
  warning: "border-accent/25 bg-accent/[0.11] text-accent",
  danger: "border-red-400/25 bg-red-400/[0.11] text-red-200",
  info: "border-focus/25 bg-focus/[0.11] text-focus",
  paper: "border-paper/20 bg-paper text-paper-ink",
};

export function AdminBadge({
  tone = "neutral",
  size = "md",
  dot = false,
  icon: Icon,
  iconClassName,
  className,
  children,
  title,
}: {
  tone?: AdminBadgeTone;
  size?: "sm" | "md";
  dot?: boolean;
  icon?: LucideIcon;
  iconClassName?: string;
  className?: string;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span
      data-admin-badge=""
      data-tone={tone}
      title={title}
      className={cn(
        "inline-flex min-w-0 max-w-full shrink-0 items-center rounded-full border font-medium leading-none shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
        size === "sm" ? "min-h-5 gap-1 px-2 py-0.5 text-[11px]" : "min-h-6 gap-1.5 px-2.5 py-1 text-[11px]",
        toneClassName[tone],
        className,
      )}
    >
      {dot ? <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current opacity-90" /> : null}
      {Icon ? <Icon aria-hidden="true" className={cn("shrink-0", size === "sm" ? "size-3" : "size-3.5", iconClassName)} strokeWidth={1.9} /> : null}
      <span className="truncate">{children}</span>
    </span>
  );
}
