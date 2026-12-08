import type { Metadata } from "next";
import { AssessmentApp } from "@/components/assessment/AssessmentApp";

/**
 * /careers/assessment: the hiring test for candidates Pacific invites.
 *
 * Outside the (site) group on purpose: no header, no footer, no menu,
 * nothing to click away to. It is not linked from any page, is not in the
 * sitemap, and asks search engines to stay away. Without a token from the
 * CMS (Hiring test, Tokens) there is nothing here to see.
 */
export const metadata: Metadata = {
  title: "Hiring test | Pacific Surfaces",
  description: "The test for candidates invited by Pacific.",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
  // The test is taken as it is written: the browser is asked not to
  // translate it.
  other: { google: "notranslate" },
};

/**
 * The cookie banner is in every page's HTML (components/global/
 * ConsentBanner). Here it would sit over the questions, so it is not
 * shown: with no choice made, advertising storage stays denied.
 */
const NO_BANNER = "[data-consent-banner]{display:none!important}";

/** A sideways swipe on a trackpad must not take the candidate back a page. */
const NO_SWIPE_BACK = "html,body{overscroll-behavior-x:none}";

export default function AssessmentPage() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: NO_BANNER + NO_SWIPE_BACK }} />
      <div translate="no" className="notranslate">
        <AssessmentApp />
      </div>
    </>
  );
}
