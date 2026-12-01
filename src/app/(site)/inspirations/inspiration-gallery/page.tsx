import type { Metadata } from "next";
import { InspirationGallery } from "@/components/sections/InspirationGallery";
import { BreadcrumbList } from "@/components/global/JsonLd";

export const metadata: Metadata = {
  title: "Inspiration Gallery — Pacific Surfaces",
  description:
    "Kitchens, bathrooms and bars styled in Pacific quartz colours, room by room, from Taj Vein and Cristallo Gold to Stellar Fusion.",
  alternates: { canonical: "/inspirations/inspiration-gallery" },
};

/**
 * /inspirations/inspiration-gallery
 *
 * Pacific colours in styled rooms, grouped by room. The page shell is a
 * server component so metadata is statically rendered; the room tabs,
 * grid and lightbox run client-side in InspirationGallery, from the list
 * of frames inside it.
 */
export default function InspirationGalleryPage() {
  return (
    <>
      <BreadcrumbList
        items={[
          { name: "Home", url: "/" },
          {
            name: "Inspiration Gallery",
            url: "/inspirations/inspiration-gallery",
          },
        ]}
      />
      <InspirationGallery />
    </>
  );
}
