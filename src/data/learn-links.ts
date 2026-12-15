import type { LearnLink } from "@/components/sections/LearnAboutCategory";

// Learn-block configuration per category slug. The "About <Cat>"
// section on each category page (between catalogue and FAQ) renders
// these as link cards. Only quartz carries a warranty (lifetime on the
// quartz series, 10 years on Eclipse), so only that slug has a third
// Warranty link.
export const LEARN_LINKS_BY_CATEGORY: Record<string, LearnLink[]> = {
  quartz: [
    {
      label: "What is Quartz?",
      href: "/learn/what-is-quartz",
      description:
        "Material 101 — engineered quartz composition, manufacturing, performance, and where Pacific quartz lives.",
    },
    {
      label: "Maintenance",
      href: "/learn/maintenance-quartz",
      description:
        "Daily care, what to avoid, spills, and long-term upkeep for Pacific Quartz.",
    },
    {
      label: "Warranty",
      href: "/learn/warranty-quartz",
      description:
        "Lifetime limited warranty on Pacific quartz, 10 years on Eclipse, for homes and commercial spaces: what's covered and how to register.",
    },
    {
      label: "What is Eclipse?",
      href: "/learn/what-is-eclipse",
      description:
        "Pacific's inlayered design quartz: the pattern engineered through the slab, and where it works.",
    },
    {
      label: "Eclipse maintenance",
      href: "/learn/maintenance-eclipse",
      description:
        "Care for Eclipse quartz: the same as standard quartz, with a few pattern-specific notes.",
    },
  ],
  granites: [
    {
      label: "What is Granite?",
      href: "/learn/what-is-granites",
      description:
        "Geological origin, quarrying, finishing, and where Pacific granite shines in residential and commercial projects.",
    },
    {
      label: "Maintenance",
      href: "/learn/maintenance-granites",
      description:
        "Daily care, sealing, heat and impact, and spill response for natural granite.",
    },
  ],
  "semi-precious": [
    {
      label: "What is Semi-Precious Stones?",
      href: "/learn/what-is-semi-precious",
      description:
        "Composition, hand-laid craft, and where Pacific semi-precious surfaces work best.",
    },
    {
      label: "Maintenance",
      href: "/learn/maintenance-semi-precious",
      description:
        "Gentle daily care, what to avoid, and where these surfaces work best.",
    },
  ],
  "facades-and-finishes": [
    {
      label: "What are Beyond Stone?",
      href: "/learn/what-is-facades-and-finishes",
      description:
        "The product range, architectural use, and specification of Pacific large-format facade surfaces.",
    },
    {
      label: "Maintenance",
      href: "/learn/maintenance-facades-and-finishes",
      description:
        "Care for polished, honed, leathered, brushed, and flamed surfaces — plus exterior considerations.",
    },
  ],
  "centrepiece-couture": [
    {
      label: "What is Centrepiece Couture?",
      href: "/learn/what-is-centrepiece-couture",
      description:
        "Pacific's gallery-grade slab line — what makes it distinct and where it lives.",
    },
    {
      label: "Maintenance",
      href: "/learn/maintenance-centrepiece-couture",
      description:
        "Treat the polish carefully, trivets for hot pans, and long-term character.",
    },
  ],
  exotic: [
    {
      label: "What is the Exotic Collection?",
      href: "/learn/what-is-exotic",
      description:
        "Pacific's curated range of dramatic quartz designs — performance, specification, and where it fits.",
    },
    {
      label: "Maintenance",
      href: "/learn/maintenance-exotic",
      description:
        "Standard quartz care, pattern preservation, and replacement.",
    },
  ],
  vanity: [
    {
      label: "What is Pacific Vanity?",
      href: "/learn/what-is-vanity",
      description:
        "Bath-specific design, Integra sink integration, and where Pacific Vanity lives.",
    },
    {
      label: "Maintenance",
      href: "/learn/maintenance-vanity",
      description:
        "Daily care, personal-care product spills, and Integra sink upkeep.",
    },
  ],
};
