import type { Metadata } from "next";
import { cache } from "react";
import * as cms from "@/cms/read";
import { mapSanityToCatalogue } from "@/data/sanityToSlab";
import { ColourListingPage } from "@/components/catalogue/ColourListingPage";
import { listedSlabs } from "@/components/catalogue/labels";
import { BreadcrumbList } from "@/components/global/JsonLd";

// Per-request dedupe: generateMetadata and the page share one fetch.
const getCatalogueSlabs = cache(async () =>
  listedSlabs(mapSanityToCatalogue(await cms.productsCatalogue()))
);

// At most once an hour; a CMS edit clears this cache at once through the
// CMS's "content changed" call (src/app/api/revalidate).
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const count = (await getCatalogueSlabs()).length;
  return {
    title: "All Products — Pacific Surfaces",
    description: `Browse the full Pacific Surfaces catalogue — ${count} premium quartz slabs, granite surfaces, semi-precious stones, sinks, and finishes.`,
    alternates: { canonical: "/products" },
  };
}

/**
 * /products — the colour listing. Opens straight onto every colour as a
 * square swatch (breadcrumb, title, filter bar, count/sort/size, grid);
 * the hero video, heritage strip and statement that used to sit above
 * the catalogue were removed on 2026-12-01.
 */
export default async function AllProductsPage() {
  const slabs = await getCatalogueSlabs();

  return (
    <>
      <BreadcrumbList
        items={[
          { name: "Home", url: "/" },
          { name: "Products", url: "/products" },
        ]}
      />
      <ColourListingPage
        title="Colours"
        crumbs={[
          { name: "Home", url: "/" },
          { name: "Products", url: "/products" },
        ]}
        slabs={slabs}
        onlyWhenPicked={["Translucent"]}
      />
    </>
  );
}
