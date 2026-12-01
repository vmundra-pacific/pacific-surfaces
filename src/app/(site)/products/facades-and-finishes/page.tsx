import type { Metadata } from "next";
import * as cms from "@/cms/read";
import { mapSanityToCatalogue } from "@/data/sanityToSlab";
import { ColourListingPage } from "@/components/catalogue/ColourListingPage";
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
 * /products/facades-and-finishes (Beyond Stone): the same colour listing
 * as /products, scoped to the stone finishes (productType
 * "granite-finish"). Each finish opens its own product page rather than
 * a zoom lightbox, and there is no video hero (owner, 2026-12-01).
 *
 * This static route takes precedence over the dynamic /products/[slug]
 * dispatcher for this exact URL (the entry was removed from
 * _lib/category.ts).
 */
// Rebuilt at most once a minute, so Sanity edits show without a deploy.
// At most once an hour since 24 Nov 2026, for fewer reads of the CMS and
// its database. A CMS edit still shows at once: the CMS's "content
// changed" call clears this cache (src/app/api/revalidate).
export const revalidate = 3600;

export default async function FacadesAndFinishesPage() {
  const finishes = mapSanityToCatalogue(await cms.productsCatalogue()).filter(
    (s) => s.productType === "granite-finish"
  );
  const crumbs = [
    { name: "Home", url: "/" },
    { name: "Products", url: "/products" },
    { name: "Beyond Stone", url: "/products/facades-and-finishes" },
  ];

  return (
    <>
      <BreadcrumbList items={crumbs} />
      <ColourListingPage
        title="Beyond Stone"
        crumbs={crumbs}
        slabs={finishes}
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
