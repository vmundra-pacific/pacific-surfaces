"use client";

import { motion } from "framer-motion";
import { MagneticButton } from "@/components/ui/magnetic-button";

/**
 * The copy of the /warranty hero (owner, 2026-12-14: "it has to sell
 * emotion"; the lines are the campaign's own).
 *
 * Two arrangements of the same words:
 *  - `overlay` (wide screens): white, over the full-bleed family photo,
 *    the headline bottom left and the actions and trust line bottom
 *    right (owner, 2026-12-14). `data-over-media` keeps it white under
 *    the site's temporary black-and-white skin (app/bw-temp.css).
 *  - stacked (phones): black, below the photo, which a tall screen
 *    would otherwise crop past the family.
 * Only the wide-screen copy is the page's h1.
 */

const EASE = [0.25, 0.4, 0.25, 1] as const;

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: EASE },
});

// Each campaign phrase holds one line (about 8.6em for the longest).
const LINES = ["Your kitchen.", "Your memories.", "Our lifetime promise."];

function Headline({ overlay }: { overlay: boolean }) {
  const Tag = overlay ? motion.h1 : motion.h2;
  return (
    <Tag
      {...rise(0.25)}
      className={
        overlay
          ? "mt-8 text-[clamp(2.5rem,3.9vw,4.75rem)] font-light leading-[1.04] tracking-[-0.02em] text-white"
          : "mt-6 text-[clamp(2rem,9.5vw,3.5rem)] font-light leading-[1.04] tracking-[-0.02em] text-[#14140f]"
      }
    >
      {LINES.map((line) => (
        <span key={line} className="block whitespace-nowrap">
          {line}
        </span>
      ))}
    </Tag>
  );
}

function Eyebrow({ overlay }: { overlay: boolean }) {
  return (
    <motion.p
      {...rise(0.1)}
      className={`flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.3em] ${
        overlay ? "text-white/85" : "text-[#14140f]/55"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-px w-10 ${overlay ? "bg-white/70" : "bg-[#14140f]/40"}`}
      />
      Pacific Lifetime Warranty
    </motion.p>
  );
}

function Actions({ overlay }: { overlay: boolean }) {
  return (
    <motion.div
      {...rise(0.6)}
      className="flex flex-wrap items-center gap-x-8 gap-y-4"
    >
      <MagneticButton
        href="/warranty/registration"
        variant={overlay ? "primary-dark" : "primary"}
        size="lg"
      >
        Register your warranty
      </MagneticButton>
      <a
        href="/warranty/registration#claim"
        className={`border-b pb-1 text-xs font-medium uppercase tracking-[0.2em] transition-colors ${
          overlay
            ? "border-white/50 text-white hover:border-white"
            : "border-[#14140f]/40 text-[#14140f] hover:border-[#14140f]"
        }`}
      >
        Report a defect
      </a>
    </motion.div>
  );
}

function Trust({ overlay }: { overlay: boolean }) {
  return (
    <motion.div
      {...rise(0.75)}
      className={`flex flex-col gap-2 text-[11px] font-medium uppercase tracking-[0.25em] sm:flex-row sm:items-center sm:gap-6 ${
        overlay ? "text-white/80" : "text-[#14140f]/50"
      }`}
    >
      <span>Powered by Breton</span>
      <span aria-hidden="true" className="hidden sm:inline">
        ·
      </span>
      <span>Trusted in 45+ countries</span>
    </motion.div>
  );
}

/** Wide screens: white copy laid over the photograph. */
export function WarrantyHeroOverlay() {
  return (
    <div
      data-over-media
      className="relative flex h-full w-full items-end justify-between gap-16 pb-[clamp(3.5rem,7vh,6rem)] pl-[5vw] pr-[max(5vw,7rem)] pt-32"
    >
      <div>
        <Eyebrow overlay />
        <Headline overlay />
        <motion.p
          {...rise(0.45)}
          className="mt-8 text-lg font-light italic text-white/90"
        >
          Made to last a lifetime.
        </motion.p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-10 pb-1">
        <Actions overlay />
        <Trust overlay />
      </div>
    </div>
  );
}

/** Phones: black copy below the photograph. */
export function WarrantyHeroStacked() {
  return (
    <div className="w-full px-6 py-12 sm:px-10">
      <Eyebrow overlay={false} />
      <Headline overlay={false} />
      <motion.p
        {...rise(0.45)}
        className="mt-6 max-w-[30rem] text-base font-light leading-relaxed text-[#14140f]/70"
      >
        Made to last a lifetime.
      </motion.p>
      <div className="mt-10">
        <Actions overlay={false} />
      </div>
      <div className="mt-12 border-t border-[#14140f]/10 pt-6">
        <Trust overlay={false} />
      </div>
    </div>
  );
}
