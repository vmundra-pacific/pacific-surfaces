import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import * as cms from "@/cms/read";
import { mapSanityToCatalogue } from "@/data/sanityToSlab";
import { ColourListing } from "@/components/catalogue/ColourListing";
import { listedSlabs } from "@/components/catalogue/labels";
import { BreadcrumbList } from "@/components/global/JsonLd";
import { LIGHT } from "@/components/sections/professionals/ProKit";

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
    // A div, not a <main>: the (site) layout already wraps every page in one.
    <div data-light-page className="bg-white text-[#14140f]">
      <BreadcrumbList
        items={[
          { name: "Home", url: "/" },
          { name: "Products", url: "/products" },
        ]}
      />

      <header className="mx-auto max-w-[1600px] px-4 pt-28 sm:px-6 lg:px-10 lg:pt-32">
        <nav aria-label="Breadcrumb" className="text-[14px] sm:text-[15px]">
          <Link href="/" className="opacity-70 hover:opacity-100">
            Home
          </Link>
          <span className="mx-1.5 opacity-50">»</span>
          <span aria-current="page">Products</span>
        </nav>
        <h1
          style={LIGHT}
          className="pb-10 pt-8 text-center text-[44px] leading-none tracking-[-0.02em] sm:pb-14 sm:text-6xl lg:text-[72px]"
        >
          Colours
        </h1>
      </header>

      <ColourListing slabs={slabs} />
    </div>
  );
}
