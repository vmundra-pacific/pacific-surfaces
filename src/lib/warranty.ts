/**
 * The Pacific Warranty Programme (owner, 2026-12-14), as the /warranty
 * page and its two routes use it: register an installation, and report a
 * suspected defect. Shared by the page (browser) and the routes (server),
 * so it holds no secrets and imports nothing server-only.
 *
 * The terms are the owner's PDF "Pacific Warranty Programme". The page
 * gives a summary only; the full terms are not published while two of
 * them still read "[to be confirmed]" (governing law, overhang limits).
 */

/** Installations on or after this day carry the programme's terms. */
export const PROGRAMME_START = "2026-12-01";
/** Register within this many days of installation (clause I). */
export const REGISTER_WITHIN_DAYS = 60;
/** Report a defect within this many days of noticing it (claims, A). */
export const REPORT_WITHIN_DAYS = 30;

/** The consent the owner ticks, kept word for word with the entry. */
export const WARRANTY_CONSENT_TEXT =
  "I agree that Pacific may use these details and files only to administer my warranty, as set out in the privacy policy.";

export const WARRANTY_EMAIL = "info@thepacific.group";
export const WARRANTY_WHATSAPP = "+91 98940 33566";
export const WARRANTY_WHATSAPP_LINK = "https://wa.me/919894033566";

export type CollectionValue =
  | "aurora"
  | "celestia"
  | "kosmic"
  | "luminara"
  | "nebula"
  | "solids"
  | "eclipse";

/** Every collection the programme covers, with its term (clause C). */
export const WARRANTY_COLLECTIONS: readonly {
  value: CollectionValue;
  label: string;
  term: string;
}[] = [
  { value: "aurora", label: "Aurora", term: "Lifetime limited" },
  { value: "celestia", label: "Celestia", term: "Lifetime limited" },
  { value: "kosmic", label: "Kosmic", term: "Lifetime limited" },
  { value: "luminara", label: "Luminara", term: "Lifetime limited" },
  { value: "nebula", label: "Nebula", term: "Lifetime limited" },
  { value: "solids", label: "Solids", term: "Lifetime limited" },
  { value: "eclipse", label: "Eclipse (printed)", term: "10-year limited" },
];

/** Where the surface is installed (clause A). */
export const WARRANTY_APPLICATIONS = [
  { value: "countertop", label: "Countertop" },
  { value: "vanity-top", label: "Vanity top" },
  { value: "backsplash", label: "Backsplash" },
  { value: "wall-panel", label: "Wall panel" },
  { value: "sill", label: "Sill" },
  { value: "table-top", label: "Table top" },
] as const;

export const PROPERTY_TYPES = [
  { value: "residential", label: "Home" },
  { value: "commercial", label: "Commercial" },
] as const;

/* ------------------------------------------------------------------ */
/* Files                                                               */
/* ------------------------------------------------------------------ */

/**
 * The site's host refuses a request body over about 4.5 MB, so the page
 * shrinks photos before sending and the whole request stays under this.
 */
export const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
/** An invoice sent as a PDF is not shrunk: it must fit as it is. */
export const MAX_INVOICE_PDF_BYTES = 3 * 1024 * 1024;
/** A photo after the page has shrunk it. */
export const MAX_PHOTO_BYTES = 900 * 1024;
export const MIN_CLAIM_PHOTOS = 4;
export const MAX_CLAIM_PHOTOS = 6;

/** The four photos the programme asks for (claims, B), in order. */
export const CLAIM_PHOTO_HINTS = [
  "The whole installation",
  "The defect, close up",
  "The defect beside a coin or ruler",
  "The edge or underside",
];

/** What a file is, from its first bytes: never from its name. */
export function sniffFileKind(
  bytes: Uint8Array
): "pdf" | "jpeg" | "png" | null {
  if (
    bytes.length > 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  )
    return "pdf";
  if (
    bytes.length > 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  )
    return "jpeg";
  if (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  )
    return "png";
  return null;
}

/* ------------------------------------------------------------------ */
/* Dates, phones, numbers                                              */
/* ------------------------------------------------------------------ */

/** A YYYY-MM-DD date that exists, or null. */
export function isoDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value
    ? null
    : value;
}

/** Whole days from `from` to `to`, both YYYY-MM-DD. */
export function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000
  );
}

/** Today as YYYY-MM-DD, in India's time (the programme's office). */
export function todayIso(): string {
  return new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * A phone number from any country: digits with an optional leading +,
 * spaces, dashes, dots and brackets; 7 to 15 digits (E.164's limit).
 */
export function worldPhone(value: string): string | null {
  const v = value.trim();
  if (!/^\+?[\d\s().-]{7,24}$/.test(v)) return null;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 ? v : null;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
