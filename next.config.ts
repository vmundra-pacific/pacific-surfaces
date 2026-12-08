import type { NextConfig } from "next";
import { LEGACY_WIX_REDIRECTS } from "./src/data/legacy-wix-redirects";
import { BLOG_SHORT_SLUG_REDIRECTS } from "./src/data/blog-short-slug-redirects";

/**
 * The CMS's media host, from NEXT_PUBLIC_MEDIA_BASE_URL (see
 * src/lib/media-url.ts), as an image remote pattern. None when it is not
 * set or is not an http(s) address.
 */
function mediaHostPattern(): Array<{
  protocol: "https" | "http";
  hostname: string;
  port?: string;
}> {
  const raw = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim();
  if (!raw) return [];
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return [];
    return [
      {
        protocol: url.protocol === "https:" ? "https" : "http",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
      },
    ];
  } catch {
    return [];
  }
}

/**
 * Security headers applied to every HTML route.
 *
 *   - Strict-Transport-Security: forces HTTPS for one year + applies to
 *     subdomains. Standard hardening — Vercel already serves HTTPS,
 *     this just commits browsers to it.
 *   - X-Content-Type-Options: blocks MIME sniffing.
 *   - Referrer-Policy: only send the origin (not the full path) when
 *     navigating cross-origin — privacy-preserving without breaking
 *     analytics on first-party links.
 *   - Permissions-Policy: explicitly deny APIs we never use. Lighthouse
 *     and Chrome's Issues panel both flag the absence.
 *   - X-Frame-Options: prevent the site from being framed by third
 *     parties — minor clickjacking defense.
 *
 * Notably absent: Content-Security-Policy. Adding a strict CSP would
 * collide with the inline style attributes we use for the parallax
 * canvas and a few dynamic backgrounds; that's a separate, non-trivial
 * task once nonces are wired through.
 */
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    // geolocation for this site only: Where to Buy's "Use my location"
    value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    // Site audit 2026-11-29: no Content-Security-Policy. Only directives
    // that cannot block the site's own scripts, styles, media or the
    // CMS: framing by this site only (as X-Frame-Options), no <base>
    // hijack, no plugins, and http subresources upgraded to https. A
    // script-src allow-list needs testing against every third party
    // first, so it is not here.
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests",
  },
];

const nextConfig: NextConfig = {
  /* Don't advertise the framework in an `X-Powered-By` response header.
     Pure noise for clients and free fingerprinting for anyone scanning
     for framework-specific CVEs. */
  poweredByHeader: false,

  /* Every request gets its title, description and canonical in <head>.
     Next 15 otherwise streams generateMetadata into the <body> of pages
     rendered on demand (the Pacific Quartz page, blog posts, series
     pages) for any user agent outside its short bot list, Googlebot
     included; a canonical outside <head> is not one Google can rely on
     (site audit, 2026-10-08). */
  htmlLimitedBots: /.*/,

  /* Strip dev-time console.log/info/debug calls during production builds.
     Keeps console.error and console.warn so real production issues still
     surface. Lighthouse's `errors-in-console` audit is friendlier without
     stray dev logs leaking into the bundle. */
  compiler: {
    removeConsole: { exclude: ["error", "warn"] },
  },

  /* experimental.inlineCss was tried and left off (2026-10-27). It puts
     the whole stylesheet (208 KB before compression) into every page's
     HTML and again into its RSC payload: the homepage went from 42 KB to
     98 KB gzipped and a blog post from 19 KB to 75 KB, more than the
     ~0.2 s render-blocking round trip it removes, and the CSS stops being
     cached between pages. */

  /* productionBrowserSourceMaps was previously enabled but caused a
     measurable Performance regression (96 → 65) — Next.js 15 inlines
     extra `//# sourceMappingURL=` references and bumps bundle parse
     cost even when the .map files load on-demand. Lighthouse's
     `valid-source-maps` audit doesn't FAIL when maps are absent, only
     when the maps that exist are malformed, so leaving this off is
     net-positive. Re-enable only if production debugging needs it. */

  /* The certificate viewer rasterises PDFs on the server
     (src/lib/certificates/render.ts). @napi-rs/canvas is a native module,
     so it is required from node_modules at runtime. pdf.js is imported
     there by file path, past the bundler, rather than listed here: listing
     the package also externalised the catalogue Flipbook's client worker
     URL during server rendering and broke the build. Its files, and the
     standard fonts read by path, are invisible to file tracing, so they
     are included explicitly. */
  serverExternalPackages: ["@napi-rs/canvas"],
  outputFileTracingIncludes: {
    "/api/certificates/**": [
      "./node_modules/pdfjs-dist/legacy/build/pdf.mjs",
      "./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
      "./node_modules/pdfjs-dist/standard_fonts/**",
    ],
  },

  images: {
    // No recompression anywhere: our files are served as they are and
    // Sanity photographs are resized by Sanity at quality 100. See
    // src/lib/image-loader.ts. With a custom loader the optimizer, and
    // the formats / qualities below, are no longer used; they are kept
    // so switching back is a one-line change.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    // Vercel's /_next/image optimizer is re-enabled now that the
    // project is on the Pro plan (5,000 free transformations + PAYG
    // beyond that). The optimizer wraps `cdn.sanity.io` URLs through
    // Vercel's edge cache, serving AVIF/WebP at the responsive size
    // each viewport needs — noticeably faster than letting browsers
    // hit Sanity's CDN directly, especially for local /public/*
    // assets like the team photos which are unoptimized PNGs at
    // source. To bypass the optimizer on a specific <Image>, set
    // `unoptimized` per-component (e.g. the homepage carousel did
    // this historically; that prop is now redundant but harmless).
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "cdn.sanity.io" },
      ...mediaHostPattern(),
    ],
    // AVIF first, WebP fallback. Next defaults to WebP-only; AVIF is
    // ~20-40% smaller at the same visual quality, and the optimizer
    // negotiates per-browser via the Accept header.
    formats: ["image/avif", "image/webp"],
    // Next 15 requires every `quality` value used by an <Image> to be
    // declared here. 75 is the default; 90 is for slab photography,
    // where the veining is fine low-contrast detail and the first thing
    // aggressive compression smears.
    qualities: [75, 90],
    // Real breakpoints rather than Next's generic ladder. 390/430 are
    // the common phone widths at 1x, and their 2x/3x multiples are what
    // the optimizer actually needs to serve a sharp card.
    deviceSizes: [390, 640, 750, 828, 1080, 1170, 1290, 1920, 2048, 3840],
  },

  /* Security headers — applied to every route. See `securityHeaders`
     above for the per-header rationale. */
  async headers() {
    /* Long-cache for immutable static media under /public. These
       folders hold versioned, content-stable assets (hero frame
       sequences, project/team media, demo-room renders) that never
       change in place. NOTE: because of `immutable`, replacing one of
       these files now requires renaming it (cache-busting) — browsers
       will not revalidate for a year. */
    const immutableCache = [
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ];
    /* 30-day cache for the rest of the site's static media (photography,
       store scenes, badges, logos, the Hubot Sans files). These names are
       not content-hashed and a file can be replaced in place, so no
       `immutable`: a swapped file reaches returning visitors within 30
       days, and stale-while-revalidate refreshes it in the background.
       Without a rule they are revalidated on every visit. PDFs
       (/catalogues, /downloads) are left out on purpose: spec sheets get
       revised in place and must not be served stale. */
    const mediaCache = [
      {
        key: "Cache-Control",
        value: "public, max-age=2592000, stale-while-revalidate=86400",
      },
    ];
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      /* The hiring test is invigilated with the candidate's own camera,
         so this one page may use it. A later rule for the same header
         wins, and every other page keeps camera=(). */
      {
        source: "/careers/assessment",
        headers: [
          {
            key: "Permissions-Policy",
            value:
              "camera=(self), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
      { source: "/hero-frames/:path*", headers: immutableCache },
      { source: "/videos/:path*", headers: immutableCache },
      { source: "/projects/:path*", headers: immutableCache },
      { source: "/team/:path*", headers: immutableCache },
      { source: "/demo-rooms/:path*", headers: immutableCache },
      { source: "/images/:path*", headers: mediaCache },
      { source: "/fonts/:path*", headers: mediaCache },
      { source: "/store-basins/:path*", headers: mediaCache },
      { source: "/benefits/:path*", headers: mediaCache },
      { source: "/logos/:path*", headers: mediaCache },
      { source: "/certifications/:path*", headers: mediaCache },
    ];
  },
  // Allow LAN origins to fetch /_next/* dev assets when accessing the
  // dev server from another device (phone, second laptop) on the same
  // Wi-Fi. Required since `next dev -H 0.0.0.0` exposes the server on
  // the network IP. Add any other LAN IPs you might browse from here.
  // No effect on production builds.
  allowedDevOrigins: ["192.168.0.126", "192.168.0.0/24", "localhost"],

  /* ─── /collections/* removed; /products/[category]/[slug] owns it ─
     The collection detail page now lives at
       /products/[category]/[slug]
     as a real route (src/app/(site)/products/[category]/[slug]/page.tsx).
     The old /collections/* route files have been deleted.
     These permanent redirects catch any external links or bookmarks
     that still point at /collections/* and bounce them to the new
     hierarchy. Default category is "products" because we can't
     compute the correct one without fetching the collection at
     redirect time.
  */
  async redirects() {
    return [
      // The Eclipse guides were at /learn/*-vision: Vision is Eclipse's
      // former name, not another series (owner, 2026-11-28; site audit
      // 2026-11-29).
      {
        source: "/learn/what-is-vision",
        destination: "/learn/what-is-eclipse",
        permanent: true,
      },
      {
        source: "/learn/maintenance-vision",
        destination: "/learn/maintenance-eclipse",
        permanent: true,
      },
      {
        // "Vanity tops" is what people type and what gets printed on a
        // quotation, so the short URL resolves rather than 404s. The page
        // itself stays canonical at /applications/bathroom-vanity-tops.
        source: "/vanity-tops",
        destination: "/applications/bathroom-vanity-tops",
        permanent: true,
      },
      {
        source: "/vanity",
        destination: "/applications/bathroom-vanity-tops",
        permanent: true,
      },
      {
        // The triple basin top is off the range (owner, 2026-10-10).
        source: "/shop/triple-basin-quartz-vanity-top",
        destination: "/shop/vanity-tops",
        permanent: true,
      },
      {
        // Old /collections/<slug> links bounce to /products/quartz/<slug>.
        // The first segment is just URL aesthetic — the page only
        // looks up the collection by the second segment, so this works
        // even for non-quartz collections. Most are quartz anyway.
        source: "/collections/:slug",
        destination: "/products/quartz/:slug",
        permanent: true,
      },
      {
        // Vanity used to live as a sub-collection at
        // /products/centrepiece-couture/vanity but is now its own
        // top-level category at /products/vanity. Old bookmarks and
        // any external links still pointing at the deep URL bounce
        // to the new landing.
        source: "/products/centrepiece-couture/vanity",
        destination: "/products/vanity",
        permanent: true,
      },
      {
        // Exotic collections used to be mistakenly routed under
        // /products/semi-precious/* because the homepage carousel
        // lumped both "semi" and "exotic" name prefixes into the
        // semi-precious category. Anything still pointing at the old
        // URL shape rebounces under the correct Exotic top-level.
        source: "/products/semi-precious/:slug(exotic.*)",
        destination: "/products/exotic/:slug",
        permanent: true,
      },
      {
        // /collections still bounces into the unified product
        // hierarchy. /products itself is now its own page (the All
        // Products landing) — see src/app/(site)/products/page.tsx —
        // so the previous /products redirect has been removed.
        source: "/collections",
        destination: "/products/quartz",
        permanent: true,
      },
      // The four old standalone product landings (sinks, granites,
      // semi-precious, ecosurfaces) are gone. Every category now renders
      // through the unified /products/<slug> Catalogue UI, so the old
      // URLs redirect permanently into their new equivalents.
      {
        source: "/sinks",
        destination: "/products/integra",
        permanent: true,
      },
      {
        source: "/granites",
        destination: "/products/granites",
        permanent: true,
      },
      {
        source: "/semi-precious",
        destination: "/products/semi-precious",
        permanent: true,
      },
      {
        source: "/ecosurfaces",
        destination: "/products/ecosurfaces",
        permanent: true,
      },
      {
        // Natural Stone Finishes was renamed to Façades and Finishes.
        // Catch the old slug + any deeper sub-paths and bounce to the
        // new URL space so external links and indexed pages don't 404.
        source: "/products/natural-stone-finishes",
        destination: "/products/facades-and-finishes",
        permanent: true,
      },
      {
        source: "/products/natural-stone-finishes/:path*",
        destination: "/products/facades-and-finishes/:path*",
        permanent: true,
      },
      {
        // Legacy Wix URL. The old /category/all-products listing maps
        // to the new unified All Products landing at /products.
        source: "/category/all-products",
        destination: "/products",
        permanent: true,
      },
      // Every other old Wix page that has no 1:1 twin here (short colour
      // pages, renamed or retired products, categories, blog posts): see
      // src/data/legacy-wix-redirects.ts. Before the catch-all below.
      ...LEGACY_WIX_REDIRECTS.map((r) => ({ ...r, permanent: true })),
      // Short /blog links inside CMS post bodies (site audit, 2026-11-20):
      // see src/data/blog-short-slug-redirects.ts.
      ...BLOG_SHORT_SLUG_REDIRECTS.map((r) => ({ ...r, permanent: true })),
      {
        // Legacy Wix product detail URLs. Wix used /product-page/<slug>
        // for every product PDP; Google still has thousands of these
        // indexed under www.pacific-surfaces.com/product-page/<slug>
        // and clicking a search result would land on the not-found
        // handler and bounce to the homepage. The new Next.js URL
        // for the same product is /products/<slug>, so we map them
        // 1:1 here. The dispatcher at /products/[slug]/page.tsx
        // already resolves any slug to either a category catalogue
        // or a product detail page, so the redirected URL just works.
        source: "/product-page/:slug",
        destination: "/products/:slug",
        permanent: true,
      },
    ];
  },

  /* Unlisted pages.

     `public/new-arrivals-september-2026/` is a self-contained static page
     sent to selected customers. Next serves a public folder's index.html
     only at its literal path, and an unmatched route falls through to the
     not-found handler, which bounces to the homepage — so the clean URL
     needs an explicit rewrite. `beforeFiles` runs ahead of route matching,
     so nothing else can claim it first.

     Deliberately NOT in sitemap.ts, NOT in robots.txt (that file is
     public — listing the path would advertise it), and not linked from
     anywhere on the site. The page carries its own
     `noindex, nofollow, noarchive, noimageindex`. */
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/new-arrivals-september-2026",
          destination: "/new-arrivals-september-2026/index.html",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
