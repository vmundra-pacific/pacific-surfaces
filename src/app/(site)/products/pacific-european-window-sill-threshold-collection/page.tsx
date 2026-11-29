import type { Metadata } from "next";
import SillsPage from "@/components/sections/spaces/SillsPage";
import { BreadcrumbList, FaqSchema } from "@/components/global/JsonLd";
import { SILLS_PAGE } from "@/data/thresholds-and-sills";

/**
 * /products/pacific-european-window-sill-threshold-collection: window
 * sills, door sills and thresholds, a category of its own under Products
 * (owner, 2026-10-05; they are not sold through the store), laid out like
 * the kitchens page, in granite and quartz. Copy, figures and
 * media are in data/thresholds-and-sills.ts; the layout is
 * components/sections/spaces/SillsPage.tsx.
 */

const PATH = "/products/pacific-european-window-sill-threshold-collection";
const COLLECTION = SILLS_PAGE.hero.title;
const DESCRIPTION =
  "Granite and quartz window sills and door thresholds, cut to size and edge-bevelled. Sizes, crate weights, colours, finishes, packing, MOQ and HS codes.";

export const metadata: Metadata = {
  // Within 60 characters for search results (re-audit 2026-11-28: the
  // collection's name made it 62); the page's H1 is unchanged.
  title: "European Window Sills & Thresholds | Pacific Surfaces",
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  // A page-level openGraph replaces the root layout's wholesale, so the
  // type, site name and locale set there are repeated here.
  openGraph: {
    type: "website",
    siteName: "Pacific Surfaces",
    locale: "en_IN",
    title: `${COLLECTION} | Pacific Surfaces`,
    description: DESCRIPTION,
    url: PATH,
    images: [
      {
        url: SILLS_PAGE.hero.image,
        width: 1536,
        height: 1024,
        alt: SILLS_PAGE.hero.alt,
      },
    ],
  },
};

export default function WindowSillThresholdCollectionPage() {
  return (
    <>
      <BreadcrumbList
        items={[
          { name: "Home", url: "/" },
          { name: "Products", url: "/products" },
          { name: COLLECTION, url: PATH },
        ]}
      />
      <FaqSchema faqs={SILLS_PAGE.faqs} />
      <SillsPage />
    </>
  );
}
