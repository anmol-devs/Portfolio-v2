"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import type { ProfileView } from "@/features/public-home/types";

const JAIPUR_TIME = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
const EASE = [0.22, 1, 0.36, 1] as const;

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
const item = {
  hidden: { y: 10 },
  visible: { y: 0, transition: { duration: 0.5, ease: EASE } },
};
const divider = {
  hidden: { opacity: 0, scaleY: 0 },
  visible: { opacity: 1, scaleY: 1, transition: { duration: 0.55, ease: EASE, delay: 0.18 } },
};
const bottomRule = {
  hidden: { scaleX: 0 },
  visible: { scaleX: 1, transition: { duration: 0.6, ease: EASE, delay: 0.22 } },
};

let clientNow: Date | null = null;

function getClientNow() {
  if (!clientNow) clientNow = new Date();
  return clientNow;
}

function subscribeToClock(callback: () => void) {
  clientNow = new Date();
  callback();
  const timer = window.setInterval(() => {
    clientNow = new Date();
    callback();
  }, 30_000);
  return () => window.clearInterval(timer);
}

const getServerNow = () => null;

export function ContactMasthead({ profile }: { profile: ProfileView }) {
  const now = useSyncExternalStore(subscribeToClock, getClientNow, getServerNow);
  const localTime = now ? JAIPUR_TIME.format(now) : "--:--";

  return (
    <div data-contact-masthead className="relative">
      <motion.div initial="hidden" animate="visible">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.65fr)] lg:gap-12">
          <motion.div variants={container}>
            <motion.p variants={item} className="font-mono text-[0.68rem] font-medium text-ink-muted">
              Contact
            </motion.p>
            <motion.h1
              id="contact-heading"
              variants={item}
              className="mt-4 font-display text-[clamp(3.1rem,6vw,5.4rem)] italic leading-[0.9] tracking-[-0.05em] text-balance text-ink"
            >
              {profile.name}
            </motion.h1>
            <motion.p variants={item} className="mt-4 font-geist text-sm text-ink-muted sm:text-base">
              {profile.role}
            </motion.p>
          </motion.div>

          <div className="relative border-t border-white/10 pt-6 lg:border-t-0 lg:pl-10 lg:pt-0">
            <motion.span
              aria-hidden="true"
              variants={divider}
              className="absolute inset-y-0 left-0 hidden w-px origin-top bg-white/15 lg:block"
            />
            <motion.dl variants={container} className="grid grid-cols-2 gap-x-6 gap-y-6 sm:gap-x-10">
              <motion.div variants={item}>
                <dt className="font-geist text-[0.7rem] font-medium text-ink-muted">Status</dt>
                <dd className="mt-1.5 flex items-start gap-2 text-sm font-medium leading-5 text-ink">
                  <span aria-hidden="true" className="availability-dot relative mt-1.5 size-1.5 shrink-0 rounded-full bg-success" />
                  <span>{profile.availability}</span>
                </dd>
              </motion.div>

              <motion.div variants={item}>
                <dt className="font-geist text-[0.7rem] font-medium text-ink-muted">Based in</dt>
                <dd className="mt-1.5 text-sm font-medium leading-5 text-ink">{profile.location}</dd>
              </motion.div>

              <motion.div variants={item}>
                <dt className="font-geist text-[0.7rem] font-medium text-ink-muted">Replies</dt>
                <dd className="mt-1.5 text-sm font-medium leading-5 text-ink">{profile.responseTimeNote}</dd>
              </motion.div>

              <motion.div variants={item}>
                <dt className="font-geist text-[0.7rem] font-medium text-ink-muted">Local time</dt>
                <dd className="mt-1.5 text-sm font-medium leading-5 text-ink">
                  <time
                    data-contact-time
                    dateTime={now?.toISOString()}
                    aria-label={`Local time in Jaipur: ${localTime}`}
                    className="tabular-nums"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={localTime}
                        initial={{ y: 1 }}
                        animate={{ y: 0 }}
                        exit={{ y: -1 }}
                        transition={{ duration: 0.12, ease: EASE }}
                      >
                        {localTime}
                      </motion.span>
                    </AnimatePresence>
                  </time>
                </dd>
              </motion.div>
            </motion.dl>
          </div>
        </div>

        <motion.span
          aria-hidden="true"
          variants={bottomRule}
          className="mt-8 block h-px origin-left bg-white/10 sm:mt-10"
        />
      </motion.div>
    </div>
  );
}
