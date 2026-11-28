"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dockItems } from "@/config/navigation";
import { cn } from "@/lib/cn";

export function BottomDock() {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="fixed inset-x-0 z-50 flex justify-center px-3" style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}>
      <ul className="flex w-max max-w-full items-center gap-1.5 rounded-2xl bg-paper p-2 text-paper-ink shadow-[0_18px_50px_rgba(0,0,0,0.28)] ring-1 ring-black/10 sm:gap-2">
        {dockItems.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.currentPath === pathname;

          return (
            <li key={item.label} className="relative group">
              <Link
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "flex size-11 items-center justify-center rounded-xl bg-white text-neutral-500 ring-1 ring-neutral-200 transition-colors duration-200 hover:text-orange-500 hover:ring-orange-300",
                  isCurrent && "bg-neutral-900 text-white ring-neutral-900 hover:text-white hover:ring-neutral-900",
                )}
              >
                <Icon aria-hidden="true" className="size-[1.05rem]" strokeWidth={1.8} />
                <span className="sr-only">{item.label}</span>
              </Link>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 translate-y-1 rounded-md bg-paper px-2 py-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] whitespace-nowrap text-paper-ink opacity-0 shadow-md ring-1 ring-black/10 transition duration-150 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
              >
                {item.label}
              </span>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
