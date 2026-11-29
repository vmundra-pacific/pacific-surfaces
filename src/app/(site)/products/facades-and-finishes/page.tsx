import type { Metadata } from "next";
import * as cms from "@/cms/read";
import { FacadesAndFinishesContent } from "@/components/sections/FacadesAndFinishesContent";
import { BreadcrumbList } from "@/components/global/JsonLd";
import { LearnAboutCategory } from "@/components/sections/LearnAboutCategory";
import { LEARN_LINKS_BY_CATEGORY } from "@/data/learn-links";

export const metadata: Metadata = {
  title: "Beyond Stone: Stone Finishes & Textures | Pacific Surfaces",
  description:
    "Polished, honed, leathered, brushed — explore the full palette of finishes available across Pacific's quartz and granite collections.",
  alternates: { canonical: "/products/facades-and-finishes" },
};

/**
 * /products/facades-and-finishes — bespoke layout (NOT the
 * standard catalogue UI).
 *
 * Layout:
 *   1. Full-screen hero with looped video background.
 *   2. Editorial intro split.
 *   3. Grid of finish products from the "Beyond Stone"
 *      Sanity Collection. Tap → high-res lightbox with scroll-zoom.
 *
 * Editor setup checklist (one-time):
 *   1. /studio → Collections → +Add → name "Natural Stone
 *      Finishes", slug "facades-and-finishes". Publish.
 *   2. /studio → Products → +Add per finish (Polished, Honed,
 *      Leathered, …). Upload the texture as Main Image. Tag the
 *      "Beyond Stone" collection. Publish.
 *   3. (Optional) /studio → Beyond Stone Page → tweak
 *      hero / intro / grid copy. The page works with sensible
 *      defaults if this is left untouched.
 *
 * This static route takes precedence over the dynamic
 * /products/[slug] dispatcher for this exact URL — see
 * `_lib/category.ts` where the `facades-and-finishes` entry has
 * been removed.
 */
// Rebuilt at most once a minute, so Sanity edits show without a deploy.
// At most once an hour since 24 Nov 2026, for fewer reads of the CMS and
// its database. A CMS edit still shows at once: the CMS's "content
// changed" call clears this cache (src/app/api/revalidate).
export const revalidate = 3600;

export default async function FacadesAndFinishesPage() {
  const [pageData, finishes] = await Promise.all([
    cms.beyondStonePage(),
    // Pull the slug from the singleton if the editor has overridden
    // it; default to "facades-and-finishes" otherwise.
    (async () => {
      // Fall back to "stone-finishes" — the existing collection in
      // the Pacific dataset. The singleton's collectionSlug field
      // overrides if the collection is ever renamed.
      const slug =
        ((await cms.beyondStoneCollectionSlug()) as string | null) ||
        "stone-finishes";
      return cms.beyondStoneProducts(slug);
    })(),
  ]);

  return (
    <>
      <BreadcrumbList
        items={[
          { name: "Home", url: "/" },
          { name: "Products", url: "/products" },
          {
            name: "Beyond Stone",
            url: "/products/facades-and-finishes",
          },
        ]}
      />
      <FacadesAndFinishesContent
        pageData={pageData}
        finishes={finishes ?? []}
      />
      {/* The Beyond Stone guides: listed for this slug in learn-links but
          never shown, as this page is not the [slug] category route (site
          audit 2026-11-29: both guides had no inbound content link). */}
      <LearnAboutCategory
        categoryName="Beyond Stone"
        links={LEARN_LINKS_BY_CATEGORY["facades-and-finishes"] ?? []}
      />
    </>
  );
}
