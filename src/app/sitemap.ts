import type { MetadataRoute } from "next";
import * as cms from "@/cms/read";
import { APPLICATIONS } from "@/data/applications";
import { VANITY_TOP_PRODUCTS } from "@/data/store";
import { cmsImg } from "@/lib/media-url";

// Apex (no www) is the canonical hostname per the Vercel domains
// config — www 307-redirects here, so emitting apex URLs in the
// sitemap saves Googlebot a redirect hop on every crawled URL and
// improves crawl budget efficiency.
const SITE_URL = "https://pacific-surfaces.com";

// Rebuilt hourly, so an editor's change in Sanity reaches <lastmod>
// without a deploy.
export const revalidate = 3600;

/**
 * Where a page's content comes from in Sanity, if anywhere. Each key is
 * resolved below to the newest `_updatedAt` among those documents, so an
 * editor's change moves the page's date and nothing else does.
 */
type ContentKey =
  | "home"
  | "catalogue"
  | "facades"
  | "blog"
  | "resources"
  | "sustainability"
  | "careers"
  | `space:${string}`;

/**
 * Every static page, with the date its own copy or layout last changed
 * (`since`, YYYY-MM-DD) and, when it draws on Sanity, which documents.
 * A page's <lastmod> is the later of the two.
 *
 * `since` was seeded on 2026-10-05 from git history: the last commit
 * touching the page's own route and section files (brought up to date on
 * 2026-10-07 for the pages changed since, the catalogue re-filing among
 * them; on 2026-10-20 to 2026-10-18 for every page whose route changed in
 * 920c616: titles, descriptions, structured data and FAQ answers now in
 * the server HTML). Kitchens, Bathrooms and Hospitality are built in code now, not
 * from their Sanity space pages, so they carry no content key. Bump it when you
 * change a page's content; leave it alone for sitewide header, footer or
 * JSON-LD changes. Never stamp the build time: that would tell Google
 * every page changed on every deploy.
 *
 * Legacy /sinks, /granites, /semi-precious and /ecosurfaces are left out
 * (they 301 to /products/<category>), and so is /catalogue (it canonicals
 * to /products). So are the noindexed placeholders: the Learn topics with
 * no body yet and the /products/<category>/about pages other than quartz.
 */
const STATIC_PAGES: { path: string; since: string; content?: ContentKey }[] = [
  { path: "", since: "2026-10-18", content: "home" },
  { path: "/about", since: "2026-10-18" },
  { path: "/where-to-buy", since: "2026-10-24" },
  { path: "/products", since: "2026-10-18", content: "catalogue" },
  // Category landings, resolved by /products/[slug] through
  // CATEGORY_PAGES (products/_lib/category.ts).
  { path: "/products/quartz", since: "2026-10-18", content: "catalogue" },
  { path: "/products/quartz/about", since: "2026-10-18" },
  { path: "/products/granites", since: "2026-10-18", content: "catalogue" },
  {
    path: "/products/semi-precious",
    since: "2026-10-18",
    content: "catalogue",
  },
  { path: "/products/exotic", since: "2026-10-18", content: "catalogue" },
  {
    path: "/products/centrepiece-couture",
    since: "2026-10-18",
    content: "catalogue",
  },
  { path: "/products/integra", since: "2026-10-18", content: "catalogue" },
  {
    path: "/products/facades-and-finishes",
    since: "2026-10-18",
    content: "facades",
  },
  { path: "/products/vanity", since: "2026-10-18", content: "catalogue" },
  { path: "/products/ecosurfaces", since: "2026-10-18", content: "catalogue" },
  {
    path: "/products/fab-creations",
    since: "2026-10-18",
    content: "catalogue",
  },
  // Cut pieces: the Pacific European Window Sill & Threshold Collection,
  // built in code.
  {
    path: "/products/pacific-european-window-sill-threshold-collection",
    since: "2026-10-18",
  },
  { path: "/products/translucent", since: "2026-10-18", content: "catalogue" },
  // Quartz series landings, via /products/[slug]/[item].
  {
    path: "/products/quartz/chromia",
    since: "2026-10-18",
    content: "catalogue",
  },
  {
    path: "/products/quartz/aurora",
    since: "2026-10-18",
    content: "catalogue",
  },
  {
    path: "/products/quartz/celestia",
    since: "2026-10-18",
    content: "catalogue",
  },
  {
    path: "/products/quartz/kosmic",
    since: "2026-10-18",
    content: "catalogue",
  },
  {
    path: "/products/quartz/luminara",
    since: "2026-10-18",
    content: "catalogue",
  },
  {
    path: "/products/quartz/nebula",
    since: "2026-10-18",
    content: "catalogue",
  },
  // Left out until the site audit of 2026-11-19 found it: the route
  // serves it (lib/collection-route QUARTZ_SERIES) and it is indexable.
  {
    path: "/products/quartz/solid-series",
    since: "2026-10-18",
    content: "catalogue",
  },
  { path: "/spaces", since: "2026-10-18" },
  { path: "/spaces/kitchens", since: "2026-11-28" },
  { path: "/spaces/bathrooms", since: "2026-10-18" },
  {
    path: "/spaces/architecture",
    since: "2026-10-18",
    content: "space:architecture",
  },
  {
    path: "/spaces/commercial",
    since: "2026-10-18",
    content: "space:commercial",
  },
  { path: "/spaces/hospitality", since: "2026-10-18" },
  { path: "/spaces/outdoor", since: "2026-10-18", content: "space:outdoor" },
  { path: "/inspirations/inspiration-gallery", since: "2026-10-18" },
  { path: "/professionals/services", since: "2026-10-18" },
  { path: "/professionals/collaboration", since: "2026-10-18" },
  { path: "/professionals/applications", since: "2026-10-18" },
  { path: "/professionals/programs", since: "2026-10-18" },
  // Learn topics share one route file, learn/[topic]/page.tsx; each date
  // is the last change to that topic's own copy. Only the complete guides
  // (topics with a body) are listed. The same dates are the dateModified
  // in each guide's Article JSON-LD (GUIDE_UPDATED in that file): change
  // both together.
  { path: "/learn/what-is-quartz", since: "2026-10-24" },
  { path: "/learn/what-is-granites", since: "2026-09-12" },
  { path: "/learn/what-is-semi-precious", since: "2026-09-12" },
  { path: "/learn/what-is-eclipse", since: "2026-11-29" },
  { path: "/learn/what-is-facades-and-finishes", since: "2026-09-12" },
  { path: "/learn/what-is-centrepiece-couture", since: "2026-09-12" },
  { path: "/learn/what-is-exotic", since: "2026-09-12" },
  { path: "/learn/what-is-vanity", since: "2026-09-12" },
  { path: "/learn/maintenance-quartz", since: "2026-10-24" },
  { path: "/learn/maintenance-granites", since: "2026-09-12" },
  { path: "/learn/maintenance-semi-precious", since: "2026-09-12" },
  { path: "/learn/maintenance-eclipse", since: "2026-11-29" },
  { path: "/learn/maintenance-facades-and-finishes", since: "2026-09-12" },
  { path: "/learn/maintenance-centrepiece-couture", since: "2026-09-12" },
  { path: "/learn/maintenance-exotic", since: "2026-09-12" },
  { path: "/learn/maintenance-vanity", since: "2026-09-12" },
  { path: "/learn/warranty-quartz", since: "2026-11-28" },
  // Register an installation or make a claim (owner, 2026-12-14).
  { path: "/warranty", since: "2026-12-14" },
  { path: "/warranty/registration", since: "2026-12-14" },
  // The applications hub; the pages under it are listed below.
  { path: "/applications", since: "2026-09-12" },
  // The store. Which products it shelves is set in data/store.ts, so
  // these carry no content key.
  { path: "/shop", since: "2026-10-18" },
  { path: "/shop/vanity-tops", since: "2026-10-18" },
  { path: "/blog", since: "2026-10-18", content: "blog" },
  { path: "/resources", since: "2026-10-18", content: "resources" },
  { path: "/faqs", since: "2026-10-29" },
  { path: "/sustainability", since: "2026-10-18" },
  { path: "/careers", since: "2026-10-08", content: "careers" },
  { path: "/contact", since: "2026-10-18" },
  { path: "/visualize", since: "2026-10-18", content: "catalogue" },
  { path: "/privacy", since: "2026-10-18" },
];

/** The /applications/<slug> pages, built from data/applications.ts;
 *  Flooring has had a page of its own since 2026-10-05. */
const APPLICATIONS_SINCE = "2026-09-12";
const APPLICATION_SINCE: Record<string, string> = { flooring: "2026-10-05" };

/** The made-to-order vanity tops' store pages, /shop/<slug>, defined in
 *  data/store.ts. The Sanity products' /shop/<slug> pages are left out:
 *  they repeat /products/<slug>. */
const VANITY_TOPS_SINCE = "2026-10-18";

/** When the product and blog-post page templates last changed what the page
 *  says (920c616: Product and Article structured data, titles and
 *  descriptions). Each page's date is the later of this and its Sanity
 *  `_updatedAt`. */
const PRODUCT_PAGES_SINCE = "2026-10-18";
const BLOG_POSTS_SINCE = "2026-10-18";

/** The later of a code date (written as the plain date) and a content
 *  timestamp (written as Sanity gives it). Both are valid W3C dates. */
function later(since: string, content?: string | null): string {
  if (!content) return since;
  const edited = new Date(content).getTime();
  return Number.isNaN(edited) ||
    edited < new Date(`${since}T00:00:00Z`).getTime()
    ? since
    : content;
}

/** Up to this many photographs per product page in the image sitemap
 *  (the slab photo, then its gallery). */
const IMAGES_PER_PRODUCT = 5;

/** A picture's absolute address, escaped for XML: Next writes
 *  <image:loc> as given, and a CMS address can carry "&". */
function imageLoc(u: string): string {
  const address = cmsImg(u);
  const abs = address.startsWith("http") ? address : `${SITE_URL}${address}`;
  return abs
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Product photographs by slug, from the catalogue answer the shop
 *  already reads (it carries mainImage and gallery; the sitemap answer
 *  does not). Site audit 2026-11-19 / re-audit 2026-11-28: "0 image
 *  entries in 485 URLs". Soft: without it the sitemap is as before. */
async function productImages(): Promise<Map<string, string[]>> {
  type Row = {
    slug: { current: string } | string | null;
    mainImage?: string | null;
    gallery?: (string | null)[] | null;
  };
  const rows = await cms.productsCatalogue<Row[]>().catch((error) => {
    console.warn("[sitemap] product images left out:", error);
    return [] as Row[];
  });
  const bySlug = new Map<string, string[]>();
  for (const r of rows ?? []) {
    const slug = typeof r.slug === "string" ? r.slug : r.slug?.current;
    if (!slug) continue;
    const urls = [r.mainImage, ...(r.gallery ?? [])].filter(
      (u): u is string => typeof u === "string" && u.length > 0
    );
    const unique = [...new Set(urls)].slice(0, IMAGES_PER_PRODUCT);
    if (unique.length) bySlug.set(slug, unique.map(imageLoc));
  }
  return bySlug;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Pull dynamic slugs and the content dates from Sanity in parallel.
  // The product and post lists are allowed to throw: if Sanity fails
  // during an hourly regeneration, the last good sitemap keeps being
  // served, rather than one without every product and post URL. Only
  // the dates fall back softly (to the code dates).
  const [products, blogPosts, contentDates, images] = await Promise.all([
    cms.sitemapProducts<{ slug: string; updatedAt: string | null }[]>(),
    cms.sitemapPosts<{ slug: string; updatedAt: string | null }[]>(),
    cms
      .sitemapDates<Partial<Record<ContentKey, string | null>>>()
      .catch((error): Partial<Record<ContentKey, string | null>> => {
        cms.throwIfCmsFailure(error);
        return {};
      }),
    productImages(),
  ]);

  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: later(p.since, p.content ? contentDates[p.content] : null),
    changeFrequency: p.path === "" ? "weekly" : "monthly",
    priority: p.path === "" ? 1 : 0.8,
  }));

  // Application pages. Vanity Tops carries the long-form copy and FAQ,
  // so it is ranked above its siblings here.
  const applicationEntries: MetadataRoute.Sitemap = APPLICATIONS.map((a) => ({
    url: `${SITE_URL}/applications/${a.slug}`,
    lastModified: later(APPLICATION_SINCE[a.slug] ?? APPLICATIONS_SINCE),
    changeFrequency: "monthly",
    priority: a.seo ? 0.9 : 0.7,
  }));

  const vanityTopEntries: MetadataRoute.Sitemap = VANITY_TOP_PRODUCTS.map(
    (t) => ({
      url: `${SITE_URL}/shop/${t.slug}`,
      lastModified: VANITY_TOPS_SINCE,
      changeFrequency: "monthly",
      priority: 0.7,
    })
  );

  // Sanity catalogue uses `/products/[category]/[item]` — we don't
  // know the category from the slug query alone, so list every
  // product under the bare /products/[slug] convention. The actual
  // route resolution happens in the dynamic segment. Products and posts
  // carry their own `_updatedAt`; one without is left undated rather
  // than stamped with the build time.
  const productEntries: MetadataRoute.Sitemap = products.map((p) => {
    const photos = images.get(p.slug);
    return {
      // Lowercase: two CMS slugs carry capitals; the page serves and
      // redirects to the lowercase address (site audit 2026-11-29).
      url: `${SITE_URL}/products/${p.slug.toLowerCase()}`,
      lastModified: later(PRODUCT_PAGES_SINCE, p.updatedAt),
      changeFrequency: "monthly",
      priority: 0.7,
      ...(photos ? { images: photos } : {}),
    };
  });

  const blogEntries: MetadataRoute.Sitemap = blogPosts.map((b) => ({
    url: `${SITE_URL}/blog/${b.slug}`,
    lastModified: later(BLOG_POSTS_SINCE, b.updatedAt),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  // Signature projects don't have their own public routes today —
  // when a /projects/[slug] route exists, add a signatureProject
  // fetch here and emit entries for it.

  return [
    ...staticEntries,
    ...applicationEntries,
    ...vanityTopEntries,
    ...productEntries,
    ...blogEntries,
  ];
}
