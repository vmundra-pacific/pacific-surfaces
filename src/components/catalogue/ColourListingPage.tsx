import Link from "next/link";
import { Fragment } from "react";
import type { Slab } from "@/data/slabs";
import { LIGHT } from "@/components/sections/professionals/ProKit";
import { ColourListing } from "./ColourListing";

/**
 * A colour listing page: visible breadcrumb, centred title, then the
 * filterable swatch grid. Used by /products and by every category and
 * collection page (Quartz, Eclipse, Granites, Beyond Stone…), which open
 * straight onto their colours with no video hero (owner, 2026-12-01).
 *
 * data-light-page: drawn black on white under the current skin.
 * data-header-light: the header starts solid, not white type on white.
 */
export function ColourListingPage({
  title,
  crumbs,
  slabs,
  // Translucent repeats Kosmic and Nebula colours, so on any page that
  // mixes it with them it waits until picked (owner, 2026-12-01).
  onlyWhenPicked = ["Translucent"],
}: {
  title: string;
  /** Collections held out of the grid until picked (see ColourListing). */
  onlyWhenPicked?: string[];
  /** Home first, this page last. The last one is not a link. */
  crumbs: { name: string; url: string }[];
  slabs: Slab[];
}) {
  return (
    // A div, not a <main>: the (site) layout already wraps every page in one.
    <div data-light-page data-header-light className="bg-white text-[#14140f]">
      <header className="mx-auto max-w-[1600px] px-4 pt-28 sm:px-6 lg:px-10 lg:pt-32">
        <nav aria-label="Breadcrumb" className="text-[14px] sm:text-[15px]">
          {crumbs.map((c, i) => (
            <Fragment key={c.url}>
              {i > 0 && <span className="mx-1.5 opacity-50">»</span>}
              {i < crumbs.length - 1 ? (
                <Link href={c.url} className="opacity-70 hover:opacity-100">
                  {c.name}
                </Link>
              ) : (
                <span aria-current="page">{c.name}</span>
              )}
            </Fragment>
          ))}
        </nav>
        <h1
          style={LIGHT}
          className="pb-10 pt-8 text-center text-[40px] leading-[1.05] tracking-[-0.02em] sm:pb-14 sm:text-6xl lg:text-[72px]"
        >
          {title}
        </h1>
      </header>

      <ColourListing slabs={slabs} onlyWhenPicked={onlyWhenPicked} />
    </div>
  );
}
