"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  BarChart3,
  Briefcase,
  ChevronDown,
  Database,
  Ellipsis,
  ExternalLink,
  FileText,
  FolderOpen,
  ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Music2,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { signOutAction } from "@/server/auth/actions";

const primaryLinks = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Inquiries", href: "/admin/inquiries", icon: Inbox },
  { label: "Projects", href: "/admin/projects", icon: FolderOpen },
  { label: "Experience", href: "/admin/experience", icon: Briefcase },
  { label: "Music", href: "/admin/music", icon: Music2 },
] as const;

const toolLinks = [
  { label: "Settings", href: "/admin/settings", icon: Settings },
  { label: "Media Library", href: "/admin/media", icon: ImageIcon },
  { label: "About Page", href: "/admin/about", icon: FileText },
  { label: "Security", href: "/admin/security", icon: ShieldCheck },
  { label: "Backup", href: "/admin/backup", icon: Database },
] as const;

function isActivePath(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "AS";
}

export function AdminShell({
  userName,
  userEmail,
  unreadCount,
  children,
}: {
  userName: string;
  userEmail: string;
  unreadCount: number;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/admin";
  const initials = initialsOf(userName);
  const hasActiveTool = toolLinks.some((item) => isActivePath(pathname, item.href));
  const [accountOpen, setAccountOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const topNavScrollRef = useRef<HTMLDivElement>(null);
  const hasScrolledNavRef = useRef(false);

  useEffect(() => {
    const close = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (accountRef.current?.contains(target) || moreRef.current?.contains(target)) return;
      setAccountOpen(false);
      setMoreOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setMoreOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useLayoutEffect(() => {
    const container = topNavScrollRef.current;
    if (!container) return;
    const alignActive = () => {
      const active = container.querySelector<HTMLElement>('[aria-current="page"]');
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
          behavior: hasScrolledNavRef.current ? "smooth" : "auto",
        });
      }
      hasScrolledNavRef.current = true;
    };
    alignActive();
    window.addEventListener("resize", alignActive);
    return () => window.removeEventListener("resize", alignActive);
  }, [pathname]);

  const topNav = (
    <nav
      aria-label="Admin sections"
      className="mx-auto flex w-max items-center gap-1 rounded-full border border-white/10 bg-surface p-1.5 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.85)]"
    >
      {primaryLinks.map((item) => {
        const active = isActivePath(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative z-10 inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors sm:px-4 sm:text-[13px]",
              active ? "text-paper-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {active ? (
              <motion.span
                layoutId="admin-top-pill"
                className="absolute inset-0 -z-10 rounded-full bg-paper"
                transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.6 }}
              />
            ) : null}
            <Icon aria-hidden="true" className="hidden size-3.5 sm:block" strokeWidth={1.8} />
            <span>{item.label}</span>
            {item.href === "/admin/inquiries" && unreadCount > 0 ? (
              <span
                className={cn(
                  "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[0.58rem] leading-none",
                  active ? "bg-paper-ink/10 text-paper-ink" : "bg-white/10 text-ink",
                )}
              >
                {unreadCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="admin-theme min-h-dvh bg-canvas text-ink">
      <a href="#admin-content" className="skip-link">Skip to admin content</a>

      <header className="relative z-40 mx-auto w-full max-w-[88rem] px-4 pt-4 sm:px-6 lg:pl-20 lg:pr-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 min-[1360px]:grid-cols-[auto_1fr_auto] min-[1360px]:gap-4">
          <Link href="/admin" className="inline-flex min-w-0 items-center gap-2.5 rounded-xl outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper font-geist text-[0.72rem] font-semibold tracking-[-0.04em] text-paper-ink">
              AS
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-geist text-sm font-semibold tracking-[-0.02em] text-ink">{userName}</span>
              <span className="block truncate font-mono text-[0.56rem] uppercase tracking-[0.14em] text-ink-muted">Portfolio admin</span>
            </span>
          </Link>

          <div ref={topNavScrollRef} className="order-3 col-span-2 min-w-0 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[1360px]:order-none min-[1360px]:col-span-1 min-[1360px]:justify-self-center min-[1360px]:overflow-visible min-[1360px]:pb-0">
            {topNav}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Link
              href="/admin/inquiries"
              className="hidden items-center gap-2 rounded-full border border-white/10 bg-surface px-3.5 py-2 text-xs text-ink-muted transition-colors hover:text-ink md:inline-flex"
            >
              <span aria-hidden="true" className={cn("size-1.5 rounded-full", unreadCount > 0 ? "bg-accent" : "bg-success")} />
              {unreadCount > 0 ? `${unreadCount} unread` : "Inbox clear"}
            </Link>
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-white/10 bg-surface px-3.5 text-xs text-ink-muted transition-colors hover:text-ink sm:inline-flex"
            >
              View site
              <ExternalLink aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            </Link>

            <div ref={moreRef} className="relative lg:hidden">
              <button
                type="button"
                aria-label="More admin tools"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                onClick={() => {
                  setMoreOpen((open) => !open);
                  setAccountOpen(false);
                }}
                className={cn(
                  "relative grid size-9 place-items-center rounded-full border border-white/10 bg-surface transition-colors hover:text-ink",
                  hasActiveTool ? "text-ink" : "text-ink-muted",
                )}
              >
                <Ellipsis aria-hidden="true" className="size-4" strokeWidth={1.8} />
                {hasActiveTool ? <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-paper" /> : null}
              </button>
              <AnimatePresence>
                {moreOpen ? (
                  <motion.div
                    role="menu"
                    aria-label="Admin tools"
                    initial={{ opacity: 0, y: -5, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-full z-50 mt-2 w-52 origin-top-right rounded-2xl border border-white/10 bg-surface p-1.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]"
                  >
                    {toolLinks.map((item) => {
                      const Icon = item.icon;
                      const active = isActivePath(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          role="menuitem"
                          href={item.href}
                          onClick={() => setMoreOpen(false)}
                          className={cn(
                            "flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm transition-colors",
                            active ? "bg-paper text-paper-ink" : "text-ink-muted hover:bg-surface-raised hover:text-ink",
                          )}
                        >
                          <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
                          {item.label}
                        </Link>
                      );
                    })}
                    <Link
                      role="menuitem"
                      href="/"
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setMoreOpen(false)}
                      className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
                    >
                      <ExternalLink aria-hidden="true" className="size-4" strokeWidth={1.8} />
                      View public site
                    </Link>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div ref={accountRef} className="relative">
              <button
                type="button"
                aria-label={`${initials} — Admin account menu`}
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => {
                  setAccountOpen((open) => !open);
                  setMoreOpen(false);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-surface pl-1 pr-2 text-ink-muted transition-colors hover:text-ink"
              >
                <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-surface-raised font-geist text-[0.6rem] font-semibold text-ink">
                  {initials}
                </span>
                <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform duration-150", accountOpen && "rotate-180")} strokeWidth={1.8} />
              </button>
              <AnimatePresence>
                {accountOpen ? (
                  <motion.div
                    role="menu"
                    aria-label="Account"
                    initial={{ opacity: 0, y: -5, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-full z-50 mt-2 w-60 origin-top-right rounded-2xl border border-white/10 bg-surface p-1.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]"
                  >
                    <div className="border-b border-line/70 px-3 py-2.5">
                      <p className="truncate text-sm font-medium text-ink">{userName}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">{userEmail}</p>
                    </div>
                    <Link
                      role="menuitem"
                      href="/admin/security"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
                    >
                      <ShieldCheck aria-hidden="true" className="size-4" strokeWidth={1.8} />
                      Security &amp; sessions
                    </Link>
                    <form action={signOutAction}>
                      <button
                        type="submit"
                        role="menuitem"
                        className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
                      >
                        <LogOut aria-hidden="true" className="size-4" strokeWidth={1.8} />
                        Sign out
                      </button>
                    </form>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      <aside className="fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-1 rounded-full border border-white/10 bg-surface p-2 shadow-[0_22px_50px_-24px_rgba(0,0,0,0.9)] lg:flex" aria-label="Admin tools">
        {toolLinks.map((item) => {
          const Icon = item.icon;
          const active = isActivePath(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative grid size-10 place-items-center rounded-full outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                active ? "text-paper-ink" : "text-ink-muted hover:text-ink",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="admin-rail-pill"
                  className="absolute inset-0 rounded-full bg-paper"
                  transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.6 }}
                />
              ) : null}
              <Icon aria-hidden="true" className="relative z-10 size-[18px]" strokeWidth={1.75} />
              <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg border border-white/10 bg-[#121210] px-2.5 py-1 text-xs text-ink opacity-0 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.9)] transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                {item.label}
              </span>
            </Link>
          );
        })}
        <span aria-hidden="true" className="my-0.5 h-px bg-line/70" />
        <Link
          href="/"
          target="_blank"
          rel="noreferrer"
          aria-label="View public site"
          className="group relative grid size-10 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <ExternalLink aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
          <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg border border-white/10 bg-[#121210] px-2.5 py-1 text-xs text-ink opacity-0 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.9)] transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
            View public site
          </span>
        </Link>
      </aside>

      <main id="admin-content" tabIndex={-1}>{children}</main>
    </div>
    </MotionConfig>
  );
}
