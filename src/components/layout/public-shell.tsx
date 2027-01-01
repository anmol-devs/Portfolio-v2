"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { HomeOnboarding } from "@/features/public-home/components/home-onboarding";

const subscribeToHydration = () => () => {};

export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [trackedPathname, setTrackedPathname] = useState(pathname);
  const [introActive, setIntroActive] = useState(pathname === "/");
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );

  if (trackedPathname !== pathname) {
    setTrackedPathname(pathname);
    setIntroActive(pathname === "/");
  }

  const active = pathname === "/" && introActive;
  const shellHidden = hydrated && active;

  return (
    <>
      <div
        data-public-shell
        inert={shellHidden ? true : undefined}
        aria-hidden={shellHidden ? true : undefined}
      >
        {children}
      </div>
      {active ? (
        <HomeOnboarding
          onFinish={(focusMain = true) => {
            setIntroActive(false);
            if (!focusMain) return;
            window.requestAnimationFrame(() => {
              const main = document.getElementById("main-content");
              if (main instanceof HTMLElement && main.isConnected) {
                main.focus({ preventScroll: true });
              }
            });
          }}
        />
      ) : null}
    </>
  );
}
