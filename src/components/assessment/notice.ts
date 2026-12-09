/**
 * What a candidate is told before they agree to the test: who keeps
 * what, why, who sees it, and where to write about it. The address and
 * the subject line are the privacy policy's own (app/(site)/privacy).
 */
/** The privacy policy's page on this site. */
export const PRIVACY_PAGE = "/privacy";
export const PRIVACY_EMAIL = "info@thepacific.group";
export const PRIVACY_SUBJECT = "Privacy Request";

/** Who keeps it, named as the privacy policy names the company. */
export const KEPT_BY = "Pacific Surfaces";

/** How the proctoring reaches the candidate: by camera, by screen, or both. */
const through = (camera: boolean, screen: boolean, mine = false): string => {
  const whose = mine ? "my" : "your";
  if (camera && screen) return `${whose} camera and ${whose} screen`;
  return camera ? `${whose} camera` : `${whose} screen`;
};

/**
 * What is kept with a test. The camera's and the screen's record only
 * when they are asked for.
 */
export function whatIsKept(camera: boolean, screen = false): string[] {
  return [
    "the details you typed",
    "your questions and your answers",
    "what the test notes while you take it, such as each time you leave the test window",
    ...(camera || screen
      ? [`what the proctoring records through ${through(camera, screen)}`]
      : []),
  ];
}

/** What the candidate ticks. */
export function consentWords(camera: boolean, screen = false): string {
  return camera || screen
    ? `I have read the rules and what Pacific keeps, and I agree to both. I agree to being proctored through ${through(camera, screen, true)} during the test.`
    : "I have read the rules and what Pacific keeps, and I agree to both.";
}
