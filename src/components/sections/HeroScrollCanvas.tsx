"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ALTERNATE_NAME, ALTERNATE_NAME_PAGE, HOME_H1 } from "@/data/business";
import "./hero-scroll.css";

const TOTAL_FRAMES = 520;
const pad = (n: number) => String(n).padStart(4, "0");

/* Phones get no scroll animation (owner, 2026-10-27): the hero is one
   screen high and photographs cross-fade in it, 5 s each, so no frames
   load and no scroll loop runs. Three kitchens since 2026-10-28 (owner),
   which a swipe, or a tap on the dots, moves on early. A phone is narrow,
   portrait-tall or landscape-short; hero-scroll.css switches the layout
   on the same query before any script runs. (The phone frame set,
   /hero-frames-m/, is no longer used.) */
const PHONE_QUERY =
  "(max-width: 767px), (max-aspect-ratio: 3/5), (max-height: 500px)";
const isPhone = () => window.matchMedia(PHONE_QUERY).matches;

/** The phone hero's photographs, cut to a 9:16 strip of the original
 *  pixels; the first is the page's first paint there, the others fade in
 *  over it. */
const PHONE_SLIDES = [
  {
    src: "/images/home/phone-hero-super-white",
    label: "A kitchen island in Super White",
  },
  {
    src: "/images/home/phone-hero-sahara-camouflage",
    label: "A kitchen island in Sahara Camouflage",
  },
  {
    src: "/images/home/phone-hero-artemis",
    label: "A kitchen island in Artemis",
  },
];
const SLIDE_MS = 5000;

/** A phone-hero photograph: the one being shown fades in on top of the one
 *  leaving (which stays at full strength underneath), the rest are hidden. */
function slideStyle(
  i: number,
  active: number,
  leaving: number
): React.CSSProperties {
  const shown = i === active;
  return {
    opacity: shown || i === leaving ? 1 : 0,
    zIndex: shown ? 2 : i === leaving ? 1 : 0,
    transition: shown ? "opacity 1s ease-in-out" : "none",
  };
}

type FramePlan = { dir: string; total: number; initial: number; step: number };
const framePlan = (): FramePlan => ({
  dir: "/hero-frames",
  total: TOTAL_FRAMES,
  initial: 20,
  step: 1,
});

/* The lump sequence (a 206-frame slab cross-section reveal that used
   to play after the kitchen scrub) was removed. The kitchen frames
   now scrub through the entire scroll length end to end. If the
   lump experience is ever wanted back: restore /public/lump-frames/,
   re-add the LUMP_FRAMES_TOTAL constant + drawLumpFrame helper +
   crossfade branch in the tick loop. The frame folder is deleted
   intentionally — `git log --diff-filter=D -- public/lump-frames/`
   if you need to recover it from history. */

// `nowrapLastLine` only flips on for the "homes globally" headline —
// that one specifically wanted "homes" + "globally" kept on the same
// line. Every other headline lets the browser wrap naturally so a
// long one (like "Creating seamless experiences in every space.")
// doesn't blow past the viewport edge and chop the right side off.
const headlines: {
  range: [number, number];
  kicker: string;
  lines: string[];
  nowrapLastLine?: boolean;
}[] = [
  {
    range: [0.08, 0.22],
    kicker: "",
    lines: ["Where every space", "finds its surface."],
  },
  {
    range: [0.24, 0.38],
    kicker: "",
    // Dimensions ("79 inches wide / 137 inches long") removed per
    // editorial direction — kept only the experiential line so the
    // hero reads less spec-sheet, more brand.
    lines: ["Creating seamless experiences in every space."],
  },
  {
    range: [0.42, 0.56],
    kicker: "",
    lines: ["Where every detail reflects", "our zero compromise approach"],
  },
  {
    range: [0.6, 0.72],
    kicker: "",
    lines: ["Engineered in India.", "Installed in 10M+ homes globally."],
    nowrapLastLine: true,
  },
];

// Dark-overlay opacity for a given progress. Evaluated inside the rAF
// and written imperatively to the overlay div — same formula the
// render path used before, just no longer routed through React state.
const overlayOpacityFor = (progress: number) => {
  const baseOpacity =
    progress < 0.06
      ? 0.25
      : progress < 0.18
        ? 0.15
        : progress < 0.72
          ? 0.55
          : 0.45;

  // End-of-parallax fade-out. The last 8% of progress ramps the
  // dark overlay to full opacity so the kitchen final frame
  // dissolves into black BEFORE the sticky-unstick begins, giving
  // the next section a clean dark seam to rise out of.
  const FADE_START = 0.92;
  if (progress > FADE_START) {
    const fadeT = Math.min(1, (progress - FADE_START) / (1 - FADE_START));
    return baseOpacity + (1 - baseOpacity) * fadeT;
  }
  return baseOpacity;
};

export function HeroScrollCanvas() {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const lastIdxRef = useRef(0);
  const sizedRef = useRef(false);

  // Lerp refs — smoothedProgress chases targetProgress every frame
  const targetProgressRef = useRef(0);
  const smoothedProgressRef = useRef(0);

  // Continuous visual consumers (overlay opacity, progress bar) are
  // driven imperatively inside the rAF via these element refs — zero
  // React re-renders per frame during steady scrubbing. Discrete
  // consumers (active headline, CTA, scroll hint) live in state but
  // only update when their value actually flips.
  const overlayRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const trackHeightRef = useRef(0);

  const [activeHeadline, setActiveHeadline] = useState(-1);
  const [showCta, setShowCta] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(true);
  const [ready, setReady] = useState(false);
  const planRef = useRef<FramePlan>(framePlan());
  // A phone: the cross-fading photographs instead of the scrub.
  const [phone, setPhone] = useState(false);
  const [slide, setSlide] = useState(0);
  const [prevSlide, setPrevSlide] = useState(-1);
  // Which later photographs have arrived (the first is in the HTML).
  const [slidesLoaded, setSlidesLoaded] = useState<boolean[]>([
    true,
    false,
    false,
  ]);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  /** Show another photograph (one that has arrived); the one leaving stays
   *  underneath until the new one has faded in, so the fade never dips. */
  const goTo = useCallback(
    (to: number) => {
      const n = PHONE_SLIDES.length;
      const next = ((to % n) + n) % n;
      if (next === slide || !slidesLoaded[next]) return;
      setPrevSlide(slide);
      setSlide(next);
    },
    [slide, slidesLoaded]
  );

  // Every 5 s on to the next photograph that has arrived. Any move,
  // by hand included, starts the 5 s again; reduced motion keeps still.
  useEffect(() => {
    if (!phone || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const t = window.setTimeout(() => {
      for (let step = 1; step < PHONE_SLIDES.length; step++) {
        const to = (slide + step) % PHONE_SLIDES.length;
        if (slidesLoaded[to]) return goTo(to);
      }
    }, SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [phone, slide, slidesLoaded, goTo]);

  // Swipe sideways for the next or the last photograph (up and down is
  // still the page scrolling).
  const swipeStart = (e: React.TouchEvent) => {
    swipeRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const swipeEnd = (e: React.TouchEvent) => {
    const s0 = swipeRef.current;
    swipeRef.current = null;
    if (!phone || !s0) return;
    const dx = e.changedTouches[0].clientX - s0.x;
    const dy = e.changedTouches[0].clientY - s0.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4)
      goTo(slide + (dx < 0 ? 1 : -1));
  };

  // Progressive frame preloading:
  // Phase 1: the first INITIAL_BATCH frames → the canvas takes over.
  // Phase 2: a sparse spread over the whole range, so any scroll position
  //          has a nearby frame (about 6 MB in all before any scroll).
  // Phase 3: the dense fill, only once the visitor scrolls, and never on
  //          Save-Data or 2G/3G connections. Loading all 520 frames up
  //          front cost every visitor about 77 MB (site audit, 2026-10-01).
  useEffect(() => {
    // Phones: no frames at all; the first photograph is already in the
    // server HTML, and the first headline stands still over it.
    if (isPhone()) {
      setPhone(true);
      setActiveHeadline(0);
      window.dispatchEvent(new Event("pacific:hero-ready"));
      return;
    }
    const plan = framePlan();
    planRef.current = plan;
    const TOTAL = plan.total;
    const INITIAL_BATCH = plan.initial; // the opening frames, ~1-3 MB
    let cancelled = false;
    let cleanupScroll = () => {};
    const imgs: HTMLImageElement[] = new Array(TOTAL);
    imagesRef.current = imgs;

    // One-shot AVIF feature detection. Probes a single AVIF — if it
    // loads, all subsequent frames request `.avif` directly; if it
    // fails (browser doesn't support AVIF, or the conversion hasn't
    // run yet), we lock to `.jpg` for every remaining frame. This
    // avoids paying a round-trip-per-frame penalty for the
    // try-AVIF-then-retry-JPG approach we had before.
    const detectExt = (): Promise<"avif" | "jpg"> =>
      new Promise((resolve) => {
        const probe = new window.Image();
        const t = setTimeout(() => resolve("jpg"), 1500);
        probe.onload = () => {
          clearTimeout(t);
          resolve("avif");
        };
        probe.onerror = () => {
          clearTimeout(t);
          resolve("jpg");
        };
        probe.src = `/hero-frames/frame-${pad(1)}.avif`;
      });

    // Load a single kitchen frame, locked to the chosen extension.
    const loadFrame = (i: number, ext: "avif" | "jpg"): Promise<void> =>
      new Promise((resolve) => {
        const img = new window.Image();
        // Frames beyond the eager batch are background fill — hint
        // the browser to deprioritize their fetch and decode them
        // off the main thread. Must be set before src.
        if (i >= INITIAL_BATCH) {
          img.fetchPriority = "low";
          img.decoding = "async";
        }
        const done = () => {
          resolve();
        };
        img.onload = () => {
          imgs[i] = img;
          // Kick off the (potentially expensive) AVIF decode now,
          // off the rAF draw path, so the first drawImage of this
          // frame doesn't pay a synchronous decode cost.
          img.decode().catch(() => {});
          done();
        };
        // On error, do NOT store the broken image — a 404'd frame has
        // `complete === true`, and drawImage on it throws inside the
        // rAF tick, permanently killing the hero loop.
        img.onerror = done;
        img.src = `${plan.dir}/frame-${pad(i + 1)}.${ext}`;
      });

    // Hard safety timeout — if any frame stalls (network blip, CDN
    // miss), the canvas still takes over from the poster.
    // 8s is long enough for any reasonable connection to load the
    // opening frames (~150 KB each at AVIF).
    const safety = setTimeout(() => {
      if (!cancelled) setReady(true);
    }, 8000);

    // Detect, then kick off Phase 1 with the locked extension.
    let phase1: Promise<void>[];
    detectExt().then((ext) => {
      if (cancelled) return;
      phase1 = Array.from({ length: INITIAL_BATCH }, (_, i) =>
        loadFrame(i, ext)
      );
      Promise.all(phase1).then(() => {
        if (cancelled) return;
        clearTimeout(safety);
        setTimeout(() => {
          setReady(true);
          // Tell the site splash screen it can dismiss without
          // showing an empty canvas. Fire-and-forget; if no listener
          // exists (e.g. user navigated past the splash already),
          // this is a no-op.
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("pacific:hero-ready"));
          }
        }, 200);

        // Phase 2 — wide-then-dense pyramid with a slow tail.
        //
        // After eager 0..79 (Phase 1), spread coverage across the full
        // 520-frame range as fast as possible, then progressively
        // densify, then quietly fill in the gaps. Pass strides:
        //
        //   Pass A — stride 80 → ~6 frames spread over the whole range.
        //   Pass B — stride 40 → ~7 more, halving the worst-case gap.
        //   Pass C — stride 20 → ~13 more.
        //   Pass D — stride 10 → ~25 more.
        //   Pass E — stride 5  → ~50 more.
        //   --- aggressive phase ends; ~100 frames after eager ---
        //   Pass F — stride 2  → fills every-other gap (slow drain).
        //   Pass G — stride 1  → fills remaining (slow drain).
        //
        // Aggressive passes drain back-to-back in 20-frame batches so
        // the user gets full-range coverage in a few seconds. Tail
        // passes (stride <= 2) drain via requestIdleCallback / setTimeout
        // so they don't compete with scroll, paint, or other late-loading
        // assets. Total bytes loaded = same 520 frames, smarter order.
        const FAST_BATCH = 20;
        const SLOW_BATCH = 8;
        const s = (strides: number[]) =>
          strides.map((n) => Math.max(1, Math.round(n / plan.step)));
        const FAST_STRIDES = s([40, 20]);
        const ON_SCROLL_STRIDES = s([10, 5]);
        const SLOW_STRIDES = s([2, 1]);
        const conn = (
          navigator as Navigator & {
            connection?: { saveData?: boolean; effectiveType?: string };
          }
        ).connection;
        const lightOnly =
          !!conn?.saveData || /(^|-)(2g|3g)$/.test(conn?.effectiveType ?? "");

        const loadedSet = new Set<number>();
        for (let i = 0; i < INITIAL_BATCH; i++) loadedSet.add(i);

        const buildQueue = (strides: number[]) => {
          const q: number[] = [];
          for (const stride of strides) {
            for (let i = 0; i < TOTAL; i += stride) {
              if (!loadedSet.has(i)) {
                loadedSet.add(i);
                q.push(i);
              }
            }
          }
          return q;
        };

        const fastQueue = buildQueue(FAST_STRIDES);
        const scrollQueue = buildQueue(ON_SCROLL_STRIDES);
        const slowQueue = buildQueue(SLOW_STRIDES);

        // Once the visitor is a screen past the hero, frames wait until
        // they come back, so the rest of the page loads unhindered.
        const heroNear = () =>
          (trackRef.current?.getBoundingClientRect().bottom ?? 0) >
          -window.innerHeight;
        const whenNear = (): Promise<void> =>
          new Promise((resolve) => {
            const check = () =>
              cancelled || heroNear() ? resolve() : setTimeout(check, 1000);
            check();
          });

        const drain = (queue: number[], qIdx: number): Promise<void> => {
          if (cancelled || qIdx >= queue.length) return Promise.resolve();
          const upTo = Math.min(qIdx + FAST_BATCH, queue.length);
          return whenNear().then(() => {
            const batch: Promise<void>[] = [];
            for (let i = qIdx; i < upTo; i++) {
              batch.push(loadFrame(queue[i], ext));
            }
            return Promise.all(batch).then(() => drain(queue, upTo));
          });
        };

        const idle = (cb: () => void) => {
          const w = window as unknown as {
            requestIdleCallback?: (
              cb: () => void,
              opts?: { timeout: number }
            ) => number;
          };
          if (typeof w.requestIdleCallback === "function") {
            w.requestIdleCallback(cb, { timeout: 1500 });
          } else {
            setTimeout(cb, 100);
          }
        };

        const drainSlow = (qIdx: number) => {
          if (cancelled || qIdx >= slowQueue.length) return;
          const upTo = Math.min(qIdx + SLOW_BATCH, slowQueue.length);
          whenNear().then(() => {
            const batch: Promise<void>[] = [];
            for (let i = qIdx; i < upTo; i++) {
              batch.push(loadFrame(slowQueue[i], ext));
            }
            Promise.all(batch).then(() => idle(() => drainSlow(upTo)));
          });
        };

        drain(fastQueue, 0).then(() => {
          if (cancelled || lightOnly) return;
          // The dense fill waits for the visitor to start scrolling.
          const start = () => {
            window.removeEventListener("scroll", start);
            if (cancelled) return;
            drain(scrollQueue, 0).then(() => {
              if (!cancelled) idle(() => drainSlow(0));
            });
          };
          if (window.scrollY > 0) start();
          else window.addEventListener("scroll", start, { passive: true });
          cleanupScroll = () => window.removeEventListener("scroll", start);
        });
      });
    });

    return () => {
      cancelled = true;
      clearTimeout(safety);
      cleanupScroll();
    };
  }, []);

  // Canvas drawing
  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Never more canvas pixels than the frames have (1080 tall): past
    // that a phone only fills and composites upscaled pixels.
    const dpr = Math.max(
      1,
      Math.min(
        window.devicePixelRatio || 1,
        2,
        1080 / (canvas.clientHeight || 1080)
      )
    );
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    }
  }, []);

  const drawFrame = useCallback(
    (idx: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;

      if (!sizedRef.current) {
        sizeCanvas();
        sizedRef.current = true;
      }

      // Find the requested frame, or fall back to nearest loaded frame
      let img = imagesRef.current[idx];
      if (!img || !img.complete || img.naturalWidth === 0) {
        for (let j = idx - 1; j >= 0; j--) {
          const fallback = imagesRef.current[j];
          if (fallback && fallback.complete && fallback.naturalWidth > 0) {
            img = fallback;
            break;
          }
        }
        if (!img || !img.complete || img.naturalWidth === 0) return;
      }

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const iR = img.naturalWidth / img.naturalHeight;
      const cR = w / h;
      let dw: number, dh: number, dx: number, dy: number;

      if (iR > cR) {
        dh = h;
        dw = h * iR;
        dx = (w - dw) / 2;
        dy = 0;
      } else {
        dw = w;
        dh = w / iR;
        dx = 0;
        dy = (h - dh) / 2;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
    },
    [sizeCanvas]
  );

  // Scroll controller with lerp smoothing.
  // Discrete UI flags are pushed to React state ONLY when they flip;
  // these refs mirror the last value pushed so steady scrubbing makes
  // zero setState calls per frame. (Without that, per-frame setState
  // churn can trip React 18's "Maximum update depth exceeded".)
  const activeHeadlineRef = useRef(-1);
  const showCtaRef = useRef(false);
  const showScrollHintRef = useRef(true);
  const lastOverlayRef = useRef(-1);
  const lastBarRef = useRef(-1);

  useEffect(() => {
    // Phones have nothing to scrub: no loop, no scroll listener.
    if (isPhone()) return;
    let raf = 0;
    let running = false;
    const LERP_SPEED = 0.12; // 0–1, higher = snappier, lower = smoother

    // Track height only changes on viewport resize (it's 700vh), so
    // cache it instead of reading offsetHeight (layout) every frame.
    const measureTrack = () => {
      trackHeightRef.current = trackRef.current?.offsetHeight ?? 0;
    };

    const tick = () => {
      const track = trackRef.current;
      if (!track) {
        if (running) raf = requestAnimationFrame(tick);
        return;
      }

      // Raw scroll position → target
      const r = track.getBoundingClientRect();
      if (trackHeightRef.current === 0) measureTrack();
      const total = trackHeightRef.current - window.innerHeight;
      const rawP = Math.max(0, Math.min(1, -r.top / total));
      targetProgressRef.current = rawP;

      // Lerp smoothedProgress toward target
      const prev = smoothedProgressRef.current;
      const diff = targetProgressRef.current - prev;
      const p =
        Math.abs(diff) < 0.0005
          ? targetProgressRef.current
          : prev + diff * LERP_SPEED;
      smoothedProgressRef.current = p;

      // Continuous consumers — written straight to the DOM, no React.
      if (barRef.current && p !== lastBarRef.current) {
        lastBarRef.current = p;
        barRef.current.style.transform = `scaleX(${p})`;
      }
      const overlayOpacity = overlayOpacityFor(p);
      if (overlayRef.current && overlayOpacity !== lastOverlayRef.current) {
        lastOverlayRef.current = overlayOpacity;
        overlayRef.current.style.opacity = String(overlayOpacity);
      }

      // Discrete consumers — setState only on actual flips.
      let active = -1;
      for (let i = 0; i < headlines.length; i++) {
        if (p >= headlines[i].range[0] && p <= headlines[i].range[1]) {
          active = i;
          break;
        }
      }
      if (active !== activeHeadlineRef.current) {
        activeHeadlineRef.current = active;
        setActiveHeadline(active);
      }
      const hint = p < 0.02;
      if (hint !== showScrollHintRef.current) {
        showScrollHintRef.current = hint;
        setShowScrollHint(hint);
      }
      const cta = p >= 0.78;
      if (cta !== showCtaRef.current) {
        showCtaRef.current = cta;
        setShowCta(cta);
      }

      // Kitchen scrub spans the entire scroll length now (the lump
      // phase + crossfade were removed). Map progress directly to a
      // frame index and only redraw when the index actually advances.
      if (ready) {
        const total = planRef.current.total;
        const idx = Math.min(total - 1, Math.floor(p * total));
        if (idx !== lastIdxRef.current) {
          drawFrame(idx);
          lastIdxRef.current = idx;
        }
      }

      // Settled (the lerp has caught up with the scroll): the loop sleeps
      // until the next scroll, leaving the main thread free for taps
      // (2026-10-22: phone INP was 238 ms against a 200 ms limit).
      if (running && p !== targetProgressRef.current)
        raf = requestAnimationFrame(tick);
      else running = false;
    };

    const startLoop = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stopLoop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    measureTrack();
    // Start immediately; the loop runs while the scrub is catching up
    // and sleeps once it has. A scroll wakes it, but only while the track
    // is within 200px of the screen (the observer below), so nothing
    // runs for the rest of the page. On each wake everything recomputes
    // from the live scroll position, so nothing visible ever stalls.
    let near = true;
    startLoop();
    const onScroll = () => {
      if (near) startLoop();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    let io: IntersectionObserver | null = null;
    if (trackRef.current && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            near = entry.isIntersecting;
            if (near) startLoop();
            else stopLoop();
          }
        },
        { rootMargin: "200px" }
      );
      io.observe(trackRef.current);
    }

    const handleResize = () => {
      measureTrack();
      sizedRef.current = false;
      drawFrame(lastIdxRef.current);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      stopLoop();
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [ready, drawFrame]);

  // Draw first frame once ready
  useEffect(() => {
    if (ready) drawFrame(0);
  }, [ready, drawFrame]);

  // Derived state.
  // Headline window / CTA / scroll-hint flips and the continuous
  // overlay + progress-bar values are all computed inside the rAF
  // tick above (against the same smoothed progress) — discrete flags
  // land in state only when they change; continuous values are
  // written straight to the DOM via refs.

  // No loading screen (2026-10-22, owner: Lighthouse performance above
  // 90): a full-screen loader held the whole hero, headline included,
  // until the opening frames arrived, which made it the page's largest
  // paint at ~4.6 s on a phone. The poster below is frame 1 in the
  // server HTML, so the hero shows at once and the canvas takes over
  // when its frames are in.
  return (
    <>
      {/* Scroll track — 700vh of kitchen scrub end-to-end.
          id="sec-hero" lets HomepageSectionNav detect "user is inside
          the parallax" and clear the active pill while the hero is
          on screen. The id is not in the nav's SECTIONS list — only
          the side-rail's separate hero observer cares about it. */}
      <section id="sec-hero" ref={trackRef} className="hero-track relative">
        {/* 700vh on larger screens, one screen on phones (hero-scroll.css). */}
        <div
          onTouchStart={swipeStart}
          onTouchEnd={swipeEnd}
          className="hero-stage sticky top-0 w-full overflow-hidden"
        >
          {/* Static poster of frame 0 — guarantees the first parallax
              image is visible on cold load even before the canvas paints
              (on some mobile cold loads the canvas isn't laid out until
              the first scroll). The canvas draws over this the moment it
              starts scrubbing, so there's no visible transition.
              A <picture>, not next/image: browsers with AVIF take the
              72 KB frame-0001.avif, the same file the canvas loader
              probes and draws as frame 1 (one download for all three);
              the rest fall back to the 563 KB JPG, also the exact URL the
              loader asks for. It is in the server HTML with high fetch
              priority, so the preload scanner finds this LCP image
              without a separate preload. */}
          {/* The photographs share one layer, so the fade's z-indexes stay
              inside it and the shading below still lies over all of them. */}
          <div className="absolute inset-0 z-0">
            <picture>
              {/* Phones: the first of the cross-fading photographs. */}
              <source
                media={PHONE_QUERY}
                type="image/avif"
                srcSet={`${PHONE_SLIDES[0].src}.avif`}
              />
              <source
                media={PHONE_QUERY}
                srcSet={`${PHONE_SLIDES[0].src}.webp`}
              />
              <source type="image/avif" srcSet="/hero-frames/frame-0001.avif" />
              <img
                src="/hero-frames/frame-0001.jpg"
                alt=""
                aria-hidden="true"
                fetchPriority="high"
                decoding="async"
                style={phone ? slideStyle(0, slide, prevSlide) : undefined}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </picture>
            {/* Phones: the other photographs, fading in over the first once
                they have loaded. */}
            {phone &&
              PHONE_SLIDES.slice(1).map((sl, k) => {
                const i = k + 1;
                return (
                  <picture key={sl.src}>
                    <source type="image/avif" srcSet={`${sl.src}.avif`} />
                    <img
                      src={`${sl.src}.webp`}
                      alt=""
                      aria-hidden="true"
                      decoding="async"
                      onLoad={() =>
                        setSlidesLoaded((l) =>
                          l.map((v, j) => (j === i ? true : v))
                        )
                      }
                      style={slideStyle(i, slide, prevSlide)}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </picture>
                );
              })}
          </div>

          {/* Canvas */}
          <canvas
            ref={canvasRef}
            className="hero-desktop-only absolute inset-0 w-full h-full"
          />

          {/* Dark overlay — opacity driven imperatively from the rAF
              (initial value matches overlayOpacityFor(0) = 0.25). */}
          <div
            ref={overlayRef}
            className="hero-overlay absolute inset-0 bg-black pointer-events-none transition-opacity duration-300"
            style={{ opacity: 0.25 }}
          />

          {/* The homepage's one H1: brand, what is made and where, in the
              brand line's place at the foot of the hero. Above the scroll
              hint on phones, bottom-left from md. The rotating lines below
              are taglines, so they are <p>. The skin pins h1 tracking and
              weight, hence the inline style. Under it, the name the brand
              is also searched under, linked to its page (owner,
              2026-10-07: the homepage names Pacific Quartz and links to
              it). */}
          <div
            data-over-media
            className="absolute bottom-32 left-5 right-5 z-20 md:bottom-8 md:left-8 md:right-auto"
          >
            <h1
              className="text-[11px] uppercase leading-relaxed text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
              style={{
                letterSpacing: "0.2em",
                fontVariationSettings: "'wght' 500, 'wdth' 100",
              }}
            >
              {HOME_H1}
            </h1>
            <Link
              href={ALTERNATE_NAME_PAGE}
              className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] uppercase leading-relaxed text-white underline-offset-4 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] hover:underline"
              style={{ letterSpacing: "0.2em" }}
            >
              About {ALTERNATE_NAME}
              <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {/* Headlines */}
          <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            {headlines.map((hl, i) => {
              const visible = activeHeadline === i;
              return (
                <div
                  key={i}
                  // max-w bumped 4xl → 6xl so longer lines like
                  // "Installed in 10M+ homes globally." don't bleed
                  // off the right edge. Extra horizontal padding
                  // (px-8) gives the drop-shadow room so the descender
                  // on "g" in "globally" isn't visually clipped.
                  // overflow-visible ensures the multi-layer
                  // drop-shadow filter renders past the text bounding
                  // box without the parent box-clipping it.
                  // hero-headline-first: on a phone the first headline
                  // stands in the server HTML (hero-scroll.css), not after
                  // the script sets it and a 700 ms fade (largest paint
                  // 7.2 s on a slow phone, re-audit 2026-11-28). Only
                  // until the script has decided phone or not.
                  className={`absolute max-w-6xl px-8 sm:px-10 text-center transition-all duration-700 overflow-visible ${
                    visible
                      ? "opacity-100 translate-y-0"
                      : "opacity-0 translate-y-6"
                  }${i === 0 && activeHeadline === -1 && !phone ? " hero-headline-first" : ""}`}
                >
                  {hl.kicker && (
                    <div className="mb-4 text-[10px] font-medium tracking-[0.25em] uppercase text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
                      {hl.kicker}
                    </div>
                  )}
                  <p
                    className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light tracking-tight leading-[1.05]"
                    style={{
                      // The weight an <h1> got from the skin, kept now
                      // that these are paragraphs.
                      fontVariationSettings: "'wght' 400, 'wdth' 100",
                      backgroundImage:
                        "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(200,220,235,0.82) 48%, rgba(160,185,210,0.78) 60%, rgba(255,255,255,0.95) 100%)",
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      filter:
                        "drop-shadow(0 1px 0 rgba(255,255,255,0.45)) drop-shadow(0 4px 14px rgba(0,0,0,0.5)) drop-shadow(0 0 24px rgba(180,210,240,0.25))",
                      // paddingRight + paddingBottom extend the H1 box
                      // outside the tight line-height so descenders
                      // (g, y, p) fall INSIDE the element. Without
                      // these, `backgroundClip: text` + the drop-
                      // shadow filter clip at the line-box and the
                      // bottom of the "g" in "globally" disappears.
                      paddingRight: "0.15em",
                      paddingBottom: "0.2em",
                    }}
                  >
                    {hl.lines.map((line, j) => (
                      <span key={j}>
                        {j === hl.lines.length - 1 ? (
                          // Only the headline whose final line carries
                          // `nowrapLastLine: true` (currently just the
                          // "Installed in 10M+ homes globally." one)
                          // forces single-line at lg+. The others
                          // wrap naturally so a long single-line
                          // headline (e.g. "Creating seamless
                          // experiences in every space.") doesn't
                          // overflow the viewport and clip on the
                          // right edge.
                          <em
                            className={`not-italic block ${hl.nowrapLastLine ? "lg:whitespace-nowrap" : ""}`}
                          >
                            {line}
                          </em>
                        ) : (
                          <>
                            {line}
                            <br />
                          </>
                        )}
                      </span>
                    ))}
                  </p>
                </div>
              );
            })}

            {/* Final CTA */}
            <div
              className={`absolute max-w-xl px-6 text-center transition-all duration-700 ${
                showCta
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-8"
              }`}
            >
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-light tracking-tight text-white leading-[1.1]">
                Moving design{" "}
                <em className="text-[#9AA8B6] not-italic">forward.</em>
              </h2>
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 pointer-events-auto">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-white text-[#112732] text-xs font-medium tracking-[0.15em] uppercase rounded-full hover:bg-pacific-light transition-colors"
                >
                  Explore the Collection
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
                <Link
                  href="/visualize"
                  className="inline-flex items-center gap-2 px-7 py-3.5 border border-white/30 text-white text-xs font-medium tracking-[0.15em] uppercase rounded-full hover:bg-white/10 transition-colors"
                >
                  Try the Visualizer
                </Link>
              </div>
            </div>
          </div>

          {/* Phones: which photograph this is, and a tap to go to another. */}
          {phone && (
            <div
              data-over-media
              className="absolute right-1 top-1/2 z-20 flex -translate-y-1/2 flex-col"
              role="group"
              aria-label="Hero photographs"
            >
              {PHONE_SLIDES.map((sl, i) => (
                <button
                  key={sl.src}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={sl.label}
                  aria-current={i === slide ? "true" : undefined}
                  className="flex h-7 w-7 items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className="block h-2 w-2 rounded-full bg-white transition-opacity duration-500"
                    style={{
                      opacity: i === slide ? 1 : 0.4,
                      boxShadow: "0 0 0 1px rgba(0,0,0,0.25)",
                    }}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Scroll hint */}
          <div
            className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-3 transition-opacity duration-500 ${
              showScrollHint ? "opacity-100" : "opacity-0"
            }`}
          >
            <span className="text-[10px] tracking-[0.2em] uppercase text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]">
              Scroll to explore
            </span>
            <div className="w-px h-8 bg-white/30 animate-bounce-slow" />
          </div>

          {/* Progress bar — full-width inner bar scaled on X from the
              rAF via ref (no rounded corners, so scaleX is visually
              identical to the old width changes; the lerp already
              supplies the smoothing the removed width transition
              approximated). */}
          <div className="hero-desktop-only absolute bottom-0 left-0 right-0 h-[2px] bg-white/10 z-20">
            <div
              ref={barRef}
              className="h-full w-full bg-white/60 origin-left"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
        </div>
      </section>
    </>
  );
}
