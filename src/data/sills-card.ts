import type { Slab } from "@/data/slabs";
import { FINISHES, SILLS_PAGE } from "@/data/thresholds-and-sills";

/**
 * The window sill and threshold range as one card on the Fab Creations
 * grid (owner, 2026-12-01: Fab Creations shows the sinks, vanities,
 * window sills "and all"). The sills are not CMS products: they live in
 * data/thresholds-and-sills and have one page, which the card opens
 * (the swatch links to /products/<slug>).
 */
export const SILLS_CARD: Slab = {
  id: "window-sills-and-thresholds",
  name: "Window Sills & Thresholds",
  slug: "pacific-european-window-sill-threshold-collection",
  hues: [],
  collection: "Window Sills & Thresholds",
  pattern: "",
  finishes: FINISHES.map((f) => f.name),
  thicknesses: [],
  ribbon: null,
  swatch: "#3a3a38",
  photoUrl: SILLS_PAGE.hero.image,
};
