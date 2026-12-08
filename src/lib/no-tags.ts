/**
 * Pages that load no analytics and no advertising tags: Tag Manager,
 * Google Analytics and the Meta Pixel all stay off them.
 *
 * The hiring test is one. A candidate types their details there and sits
 * a timed test, and nothing but the test itself runs on that page.
 */
export const NO_TAGS_PATHS: readonly string[] = ["/careers/assessment"];

/** Is this a page that loads no tags? A slash at the end makes no difference. */
export const noTagsOn = (pathname: string | null | undefined): boolean =>
  NO_TAGS_PATHS.includes((pathname ?? "").replace(/\/+$/, ""));

/**
 * The same question as a piece of JavaScript, for a snippet that runs in
 * the page before React does (Tag Manager's, in the root layout). `w` is
 * the window.
 */
export const NO_TAGS_GUARD_JS = `${JSON.stringify(
  NO_TAGS_PATHS
)}.indexOf(w.location.pathname.replace(/\\/+$/,''))>-1`;
