"use client";

import { motion } from "framer-motion";

/**
 * Hero video block used at the top of every collection / catalogue
 * page (/products/[slug]/[item]).
 *
 * Plays a looping slab render as a fixed-height background with a
 * small editorial caption pinned in the bottom-left corner. The video
 * lives in normal document flow — NOT a fixed/sticky overlay — so the
 * page scrolls past it normally while the video continues to play. By
 * the time the user reaches the catalogue grid, the video has scrolled
 * off-screen and stops playing (browser default for muted autoplay).
 *
 * Defaults render the original Quartz hero — that's what /products
 * (and the unspecific /products/quartz/quartz) shows. Pass overrides
 * to swap the video and copy on a per-collection basis without
 * cloning the component (e.g. /products/quartz/chromia uses the
 * Vision Series render).
 *
 * Behaviour:
 *   - autoPlay + loop + muted + playsInline so it starts on every
 *     browser without a user gesture and survives mobile autoplay
 *     restrictions;
 *   - object-cover so it fills the frame regardless of aspect ratio;
 *   - a soft pacific-dark gradient scrim sits on top so the corner
 *     caption stays readable against any video frame;
 *   - text uses the brand pacific-light + tracked-out caps treatment
 *     to match the rest of the site.
 */
export interface QuartzHeroVideoProps {
  /** Public-relative path or absolute URL. Defaults to /videos/quartz-hero.mp4. */
  videoSrc?: string;
  /** Explicit poster path. By default this is derived from videoSrc by
   *  swapping `.mp4` for `-poster.jpg`. Provide this to override (e.g.
   *  for a posterOnly hero where the poster is hosted at an unrelated
   *  filename). */
  posterSrc?: string;
  /** When true, render only the poster image — no <video> element.
   *  Use for categories that have an editorial still but no hero clip,
   *  so we don't fire a 404 against /videos/<category>.mp4. */
  posterOnly?: boolean;
  /** Tracked-out caps line above the headline. */
  eyebrow?: string;
  /** First line of the headline (rendered upright). */
  headline?: string;
  /** Second line of the headline (rendered italic, lighter weight). */
  headlineItalic?: string;
  /** Body paragraph below the headline. */
  description?: string;
  /** When true, the caption block is centered horizontally + vertically
   *  inside the hero with center-aligned text. Default `false` keeps the
   *  bottom-left editorial layout used by every collection page. */
  centered?: boolean;
}

const DEFAULTS = {
  videoSrc: "/videos/quartz-hero.mp4",
  eyebrow: "Pacific Surfaces · Quartz",
  headline: "Engineered stone,",
  headlineItalic: "crafted for the everyday.",
  description:
    "Premium quartz slabs designed for kitchens, vanities, and feature walls — beautiful under any light, durable through any season.",
  centered: false,
  posterOnly: false,
} satisfies Partial<QuartzHeroVideoProps>;

export function QuartzHeroVideo(props: QuartzHeroVideoProps = {}) {
  const merged = { ...DEFAULTS, ...props };
  const {
    videoSrc,
    eyebrow,
    headline,
    headlineItalic,
    description,
    centered,
    posterOnly,
  } = merged;

  // Derive poster path. Explicit `posterSrc` wins (used for image-only
  // heroes where the still isn't co-located with a /videos/X.mp4).
  // Otherwise: every shipped /videos/X.mp4 has a matching
  // /videos/X-poster.jpg (extracted via ffmpeg -ss 1 -frames:v 1).
  // External URLs (someone passes an https:// value) get no poster.
  const posterSrc =
    merged.posterSrc ??
    (videoSrc.startsWith("/videos/")
      ? videoSrc.replace(/\.mp4$/, "-poster.jpg")
      : undefined);

  return (
    <section className="relative w-full h-screen overflow-hidden bg-pacific-dark">
      {/* Background — either an autoplay <video> or, when posterOnly
          is set, just the still image. posterOnly avoids hitting the
          network for a /videos/<X>.mp4 that doesn't exist; the result
          looks identical to a video that's stuck on its first frame. */}
      {posterOnly ? (
        posterSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterSrc}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            decoding="async"
          />
        ) : null
      ) : (
        <>
          {/* The same still as the video's poster, painted underneath
              it. A <video> poster is not reliably reported as Largest
              Contentful Paint, and the caption fades in from opacity 0,
              so without this a video hero can leave the page with no
              LCP at all. Same URL as the poster (and the server
              preload), so it downloads once; the video covers it as
              soon as it has a frame. Keyed like the video so a
              client-side switch to another hero never shows the
              previous still. */}
          {posterSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={posterSrc}
              src={posterSrc}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
              fetchPriority="high"
              decoding="async"
            />
          )}
          <video
            key={videoSrc}
            className="absolute inset-0 w-full h-full object-cover"
            src={videoSrc}
            poster={posterSrc}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
          />
        </>
      )}

      {/* Soft scrim — keeps the caption readable regardless of which
          frame the video is on, and ramps to the catalogue's exact
          background colour (#112732) at the bottom so the video
          transitions seamlessly into the page below with no visible
          seam. */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(17,39,50,0.10) 0%, rgba(17,39,50,0.05) 45%, rgba(17,39,50,0.55) 85%, #112732 100%)",
        }}
      />

      {/* Bottom-left caption — pinned in a corner so the video
          dominates the frame visually. */}
      {/* Slide only, no fade: the heading is the page's largest text and
          must paint with the server HTML, not after the script loads
          (6.2 s on a slow phone before, site audit 2026-11-19). */}
      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className={
          centered
            ? "absolute inset-0 flex flex-col items-center justify-center text-center px-6 max-w-3xl mx-auto"
            : "absolute left-6 md:left-10 bottom-6 md:bottom-10 max-w-md"
        }
      >
        <div
          className="text-[10px] md:text-xs tracking-[0.3em] uppercase text-pacific-light/95 mb-3"
          // Layered shadow: a tight inner shadow (sharp edge) plus
          // a wider outer halo (softens against bright frames).
          style={{
            textShadow: "0 1px 3px rgba(0,0,0,.85), 0 2px 18px rgba(0,0,0,.75)",
          }}
        >
          {eyebrow}
        </div>
        <h1
          className="text-white font-light leading-[1.05] text-3xl md:text-5xl lg:text-6xl tracking-tight"
          style={{
            textShadow: "0 2px 6px rgba(0,0,0,.9), 0 6px 32px rgba(0,0,0,.8)",
          }}
        >
          {/* The space keeps the two lines apart in the page's text
              (crawlers read "stone, crafted", not "stone,crafted"); a
              space before a line break is never drawn. */}
          {headline} <br />
          <em className="italic font-extralight text-white/90">
            {headlineItalic}
          </em>
        </h1>
        <p
          className={
            "mt-4 text-sm md:text-base text-pacific-light/95 font-light leading-relaxed " +
            (centered ? "max-w-xl" : "max-w-sm")
          }
          style={{
            textShadow: "0 1px 4px rgba(0,0,0,.85), 0 2px 18px rgba(0,0,0,.75)",
          }}
        >
          {description}
        </p>
      </motion.div>
    </section>
  );
}
