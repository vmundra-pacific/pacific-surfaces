"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { noTagsOn } from "@/lib/no-tags";

/**
 * Google Analytics 4. gtag.js loads from googletagmanager.com (Google's
 * preferred delivery), then the inline init script wires the page view
 * and future custom events.
 *
 * lazyOnload: GA waits for idle, which keeps gtag off the critical path.
 * Trade-off: sub-second bounces may go uncounted.
 *
 * Note (2026-10-24): Tag Manager also loads this same Google tag
 * (gtag/js?id=...&cx=c&gtm=...), so GA loads twice: about 270 ms of phone
 * main-thread work and likely double page views. The owner will decide
 * whether to drop this direct copy.
 *
 * A client component so that it can leave itself out on the pages that
 * load no tags (lib/no-tags).
 */
export default function GoogleAnalytics({
  measurementId,
}: {
  measurementId: string;
}) {
  const pathname = usePathname();
  if (noTagsOn(pathname)) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="lazyOnload"
      />
      <Script id="ga-init" strategy="lazyOnload">
        {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${measurementId}');
          `}
      </Script>
    </>
  );
}
