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

/** What is kept with a test. The camera's record only when the camera is on. */
export function whatIsKept(camera: boolean): string[] {
  return [
    "the details you typed",
    "your questions and your answers",
    "what the test notes while you take it, such as each time you leave the test window",
    ...(camera ? ["what the proctoring records through your camera"] : []),
  ];
}

/** What the candidate ticks. */
export function consentWords(camera: boolean): string {
  return camera
    ? "I have read the rules and what Pacific keeps, and I agree to both. I agree to being proctored through my camera during the test."
    : "I have read the rules and what Pacific keeps, and I agree to both.";
}
