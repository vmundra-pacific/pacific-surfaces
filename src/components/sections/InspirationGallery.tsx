"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatedSection } from "@/components/ui/animated-section";
import { MagneticButton } from "@/components/ui/magnetic-button";

/**
 * InspirationGallery: /inspirations/inspiration-gallery.
 *
 * Pacific colours shown in styled rooms, grouped by room the way a
 * showroom catalogue is, rather than one masonry collage (owner,
 * 2026-12-01: the old page mixed category images, several carrying a
 * generator's watermark, into a random-looking collage).
 *
 *   1. Hero
 *   2. Room tabs (All / Kitchens / Bathrooms / Bars & hospitality)
 *   3. One section per room: a feature frame and an even grid, every
 *      frame the same 4:3 crop, the colour and the room captioned below
 *   4. Lightbox at the photograph's own proportions, previous / next,
 *      arrow keys and Esc, with a link to the colour's page
 *   5. Next steps: samples, a showroom, the visualiser
 *
 * The photographs are renders from the marketing team's Applications
 * folder (2026-12-01), each showing a named catalogue colour; plain white
 * surfaces are left out (owner). Each colour links to its product page,
 * checked against the live catalogue on 2026-12-01. Files live in
 * public/images/inspirations/gallery with their smaller copies made by
 * scripts/make-image-variants.mjs.
 *
 * Section sizes are chosen so the grid closes without a gap: the feature
 * takes four cells of a three-column grid, so a section of 3, 6 or 9
 * frames fills its rows exactly.
 */

type Room = "kitchens" | "bathrooms" | "bars";
type Filter = "all" | Room;

interface Frame {
  id: string;
  room: Room;
  /** What the photograph shows. */
  title: string;
  /** The catalogue colour on the surfaces. */
  colour: string;
  /** Its product page. */
  href: string;
  image: string;
  /** The file's own pixel size, for the lightbox. */
  width: number;
  height: number;
  /** Where to hold the 4:3 crop on a portrait or square frame. */
  focus?: string;
}

const G = "/images/inspirations/gallery";

const FRAMES: Frame[] = [
  // Kitchens: the first frame of each room is its feature.
  {
    id: "taj-vein-kitchen",
    room: "kitchens",
    title: "A floating island under arched windows",
    colour: "Taj Vein",
    href: "/products/taj-vein-p01",
    image: `${G}/taj-vein-kitchen.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "ashen-bloom-kitchen",
    room: "kitchens",
    title: "Island in a white-panelled city kitchen",
    colour: "Ashen Bloom",
    href: "/products/ashen-bloom-quartz",
    image: `${G}/ashen-bloom-kitchen.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "arlina-kitchen",
    room: "kitchens",
    title: "Lit waterfall island in a black kitchen",
    colour: "Arlina",
    href: "/products/arlina-p05",
    image: `${G}/arlina-kitchen.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "cristallo-gold-kitchen",
    room: "kitchens",
    title: "Monolithic island in a dark timber room",
    colour: "Cristallo Gold",
    href: "/products/cristallo-gold",
    image: `${G}/cristallo-gold-kitchen.webp`,
    width: 1586,
    height: 992,
  },
  {
    id: "stellar-fusion-kitchen",
    room: "kitchens",
    title: "Charcoal island beneath a sculptural pendant",
    colour: "Stellar Fusion",
    href: "/products/stellar-fusion",
    image: `${G}/stellar-fusion-kitchen.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "elano-kitchen",
    room: "kitchens",
    title: "Waterfall island against walnut joinery",
    colour: "Elano",
    href: "/products/elano-p03",
    image: `${G}/elano-kitchen.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "taj-pearl-kitchen",
    room: "kitchens",
    title: "Warm stone kitchen with a breakfast bar",
    colour: "Taj Pearl",
    href: "/products/taj-pearl",
    image: `${G}/taj-pearl-kitchen.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "dolce-vita-kitchen",
    room: "kitchens",
    title: "Island and splashback under a glass roof",
    colour: "Dolce Vita",
    href: "/products/dolce-vita",
    image: `${G}/dolce-vita-kitchen.webp`,
    width: 1254,
    height: 1254,
    focus: "50% 70%",
  },
  {
    id: "cristallo-gold-island-detail",
    room: "kitchens",
    title: "A mitred island edge, up close",
    colour: "Cristallo Gold",
    href: "/products/cristallo-gold",
    image: `${G}/cristallo-gold-island-detail.webp`,
    width: 1121,
    height: 1403,
    focus: "50% 65%",
  },

  // Bathrooms
  {
    id: "cristallo-gold-bathroom",
    room: "bathrooms",
    title: "Book-matched walls around a floating vanity",
    colour: "Cristallo Gold",
    href: "/products/cristallo-gold",
    image: `${G}/cristallo-gold-bathroom.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "horizon-veil-shower",
    room: "bathrooms",
    title: "Gold-veined walk-in shower",
    colour: "Horizon Veil",
    href: "/products/horizon-veil-p22",
    image: `${G}/horizon-veil-shower.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "ashen-bloom-shower",
    room: "bathrooms",
    title: "The same shower in a softer grey",
    colour: "Ashen Bloom",
    href: "/products/ashen-bloom-quartz",
    image: `${G}/ashen-bloom-shower.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "arya-vanity",
    room: "bathrooms",
    title: "Integrated basin against an oxblood wall",
    colour: "Arya",
    href: "/products/arya-3008",
    image: `${G}/arya-vanity.webp`,
    width: 1121,
    height: 1403,
    focus: "50% 55%",
  },
  {
    id: "arya-shower",
    room: "bathrooms",
    title: "Full-height shower wall, matt black fittings",
    colour: "Arya",
    href: "/products/arya-3008",
    image: `${G}/arya-shower.webp`,
    width: 1121,
    height: 1403,
    focus: "50% 45%",
  },
  {
    id: "statuario-shower",
    room: "bathrooms",
    title: "An arched shower opening in veined white",
    colour: "Statuario",
    href: "/products/statuario",
    image: `${G}/statuario-shower.webp`,
    width: 1254,
    height: 1254,
  },

  // Bars and hospitality
  {
    id: "cappuccino-bar-wide",
    room: "bars",
    title: "A curved bar counter in a cocktail lounge",
    colour: "Cappuccino",
    href: "/products/cappuccino",
    image: `${G}/cappuccino-bar-wide.webp`,
    width: 1586,
    height: 992,
  },
  {
    id: "cappuccino-bar-arches",
    room: "bars",
    title: "Back bar with arched display niches",
    colour: "Cappuccino",
    href: "/products/cappuccino",
    image: `${G}/cappuccino-bar-arches.webp`,
    width: 1536,
    height: 1024,
  },
  {
    id: "stellar-fusion-bar",
    room: "bars",
    title: "Charcoal bar counter beneath lit shelving",
    colour: "Stellar Fusion",
    href: "/products/stellar-fusion",
    image: `${G}/stellar-fusion-bar.webp`,
    width: 1536,
    height: 1024,
  },
];

const ROOMS: { id: Room; label: string; intro: string }[] = [
  {
    id: "kitchens",
    label: "Kitchens",
    intro:
      "Islands, worktops and splashbacks, from warm marble looks to charcoal and gold.",
  },
  {
    id: "bathrooms",
    label: "Bathrooms",
    intro:
      "Full-height shower walls, vanities and integrated basins, cut from one slab.",
  },
  {
    id: "bars",
    label: "Bars & hospitality",
    intro: "Bar counters and back bars built to be leaned on all evening.",
  },
];

const count = (r: Room) => FRAMES.filter((f) => f.room === r).length;

export function InspirationGallery() {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<number | null>(null);

  const rooms = useMemo(
    () => (filter === "all" ? ROOMS : ROOMS.filter((r) => r.id === filter)),
    [filter]
  );
  // The lightbox steps through what is on screen, in the order shown.
  const shown = useMemo(
    () => rooms.flatMap((r) => FRAMES.filter((f) => f.room === r.id)),
    [rooms]
  );

  const step = useCallback(
    (by: number) =>
      setOpen((i) => (i === null ? i : (i + by + shown.length) % shown.length)),
    [shown.length]
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, step]);

  const current = open === null ? null : shown[open];

  return (
    <div data-light-page className="bg-white text-pacific-dark">
      {/* ── 1. Hero ── */}
      <section className="relative flex min-h-[72vh] items-end overflow-hidden bg-pacific-dark">
        <Image
          src={`${G}/taj-vein-kitchen.webp`}
          alt="A Taj Vein island under arched windows"
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-14 sm:pb-20 lg:px-8 lg:pb-24">
          <AnimatedSection animation="fadeUp">
            <div data-over-media className="text-white">
              <span className="text-xs font-medium uppercase tracking-[0.25em] text-white/75">
                Inspiration gallery
              </span>
              <h1 className="mt-5 max-w-4xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
                Pacific colours, room by room.
              </h1>
              <p className="mt-6 max-w-2xl text-base font-light leading-relaxed text-white/85 sm:text-lg">
                Kitchens, bathrooms and bars styled in colours from the Pacific
                range. Find a room you like, then open the colour behind it.
              </p>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── 2. Room tabs ── */}
      <nav
        aria-label="Rooms"
        className="sticky top-20 z-20 border-b border-pacific-mid/20 bg-white/95 backdrop-blur"
      >
        <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-6 no-scrollbar sm:gap-10 lg:px-8">
          {(
            [{ id: "all", label: "All rooms" }, ...ROOMS] as {
              id: Filter;
              label: string;
            }[]
          ).map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(t.id)}
                className={`relative shrink-0 py-5 text-xs font-medium uppercase tracking-[0.2em] transition-colors ${
                  active
                    ? "text-pacific-dark"
                    : "text-pacific-dark/45 hover:text-pacific-dark"
                }`}
              >
                {t.label}
                <span className="ml-2 tabular-nums text-pacific-dark/40">
                  {t.id === "all" ? FRAMES.length : count(t.id)}
                </span>
                {active && (
                  <motion.span
                    layoutId="gallery-tab"
                    className="absolute inset-x-0 bottom-0 h-px bg-pacific-dark"
                    transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* ── 3. Rooms ── */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {rooms.map((room) => {
          const frames = FRAMES.filter((f) => f.room === room.id);
          return (
            <section
              key={room.id}
              aria-labelledby={`room-${room.id}`}
              className="border-b border-pacific-mid/20 py-16 last:border-b-0 sm:py-20"
            >
              <AnimatedSection animation="fadeUp">
                <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2
                      id={`room-${room.id}`}
                      className="text-3xl font-light tracking-tight sm:text-4xl md:text-5xl"
                    >
                      {room.label}
                    </h2>
                    <p className="mt-3 max-w-xl text-base font-light leading-relaxed text-pacific-dark/65">
                      {room.intro}
                    </p>
                  </div>
                  <span className="text-xs font-medium uppercase tracking-[0.25em] text-pacific-dark/45">
                    {frames.length} rooms
                  </span>
                </div>
              </AnimatedSection>

              <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {frames.map((f, i) => {
                  const feature = i === 0;
                  return (
                    <AnimatedSection
                      key={f.id}
                      animation="fadeUp"
                      delay={feature ? 0 : Math.min(i, 4) * 0.05}
                      className={
                        feature
                          ? "sm:col-span-2 lg:row-span-2 flex flex-col"
                          : "flex flex-col"
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpen(shown.findIndex((s) => s.id === f.id))
                        }
                        aria-label={`Open ${f.title}, in ${f.colour}`}
                        className={`group relative block w-full overflow-hidden bg-pacific-light ${
                          feature
                            ? "aspect-[4/3] lg:aspect-auto lg:min-h-0 lg:flex-1"
                            : "aspect-[4/3]"
                        }`}
                      >
                        <Image
                          src={f.image}
                          alt={`${f.title}, in ${f.colour}`}
                          fill
                          sizes={
                            feature
                              ? "(min-width: 1024px) 860px, (min-width: 640px) 100vw, 100vw"
                              : "(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
                          }
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                          style={
                            f.focus ? { objectPosition: f.focus } : undefined
                          }
                        />
                      </button>
                      <div className="mt-4 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <Link
                            href={f.href}
                            className="text-[11px] font-medium uppercase tracking-[0.25em] text-pacific-dark underline-offset-4 hover:underline"
                          >
                            {f.colour}
                          </Link>
                          <p
                            className={`mt-1.5 font-light leading-snug text-pacific-dark/70 ${
                              feature ? "text-lg sm:text-xl" : "text-[15px]"
                            }`}
                          >
                            {f.title}
                          </p>
                        </div>
                        <Link
                          href={f.href}
                          aria-label={`View ${f.colour}`}
                          className="mt-0.5 shrink-0 text-pacific-dark/50 transition-colors hover:text-pacific-dark"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </AnimatedSection>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* ── 4. Lightbox ── */}
      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${current.title}, in ${current.colour}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex flex-col bg-black/92"
            onClick={() => setOpen(null)}
          >
            <div
              data-over-media
              className="flex items-center justify-between px-5 py-4 text-white sm:px-8"
            >
              <span className="text-xs font-medium tabular-nums tracking-[0.2em] text-white/60">
                {(open ?? 0) + 1} / {shown.length}
              </span>
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20">
              <motion.div
                key={current.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25, ease: [0.25, 0.4, 0.25, 1] }}
                className="relative h-full w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <Image
                  src={current.image}
                  alt={`${current.title}, in ${current.colour}`}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              </motion.div>
              {shown.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous"
                    onClick={(e) => {
                      e.stopPropagation();
                      step(-1);
                    }}
                    className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-5"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next"
                    onClick={(e) => {
                      e.stopPropagation();
                      step(1);
                    }}
                    className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-5"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div
              data-over-media
              className="flex flex-col gap-4 px-5 py-5 text-white sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:py-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.25em] text-white/65">
                  {current.colour}
                </div>
                <p className="mt-1.5 text-xl font-light tracking-tight sm:text-2xl">
                  {current.title}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <Link
                  href={current.href}
                  onClick={() => setOpen(null)}
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-white hover:text-white/80"
                >
                  View {current.colour}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setOpen(null)}
                  className="text-xs font-medium uppercase tracking-[0.15em] text-white/70 hover:text-white"
                >
                  Enquire
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 5. Next steps ── */}
      <section className="bg-pacific-light/60">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center md:py-28 lg:px-8">
          <AnimatedSection animation="fadeUp">
            <span className="text-xs font-medium uppercase tracking-[0.25em] text-pacific-dark/55">
              Found a colour?
            </span>
            <h2 className="mt-4 text-3xl font-light tracking-tight sm:text-4xl md:text-5xl">
              See the slab in person.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base font-light leading-relaxed text-pacific-dark/65 sm:text-lg">
              Visit a showroom near you, or try any colour in your own room with
              the visualiser.
            </p>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <MagneticButton href="/where-to-buy" variant="primary" size="lg">
                Find a showroom
              </MagneticButton>
              <MagneticButton href="/visualize" variant="outline" size="lg">
                Try the visualiser
              </MagneticButton>
            </div>
          </AnimatedSection>
        </div>
      </section>
    </div>
  );
}
