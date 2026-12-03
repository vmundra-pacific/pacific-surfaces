/**
 * Where to Buy: the search behind /where-to-buy.
 *
 * Outlets across India (Bengaluru was the pilot, 2026-10-24), built from the
 * internal all-regions dealer and distributor master by
 * scripts/build-dealers-india.py (public business details only).
 * The outlets themselves are NOT imported here: this module is bundled into
 * the browser, and the list is shown only after the lead form (marketing,
 * 2026-10-26), so it lives in where-to-buy-dealers.ts (server only) and
 * reaches the page once a lead is saved. Everything here is pure, so the
 * server and the browser rank the same way.
 *
 * Ranking (owner's brief): an exact PIN or area match first, then distance
 * from what was searched (the PIN's or locality's centre, or the visitor's
 * own location), then name.
 */
import placeData from "@/data/india-places.json";

/** Kitchen studios were taken off the website (owner, 2026-12-01). */
export type DealerType = "dealer" | "distributor" | "interior-studio";

export interface Dealer {
  id: string;
  name: string;
  type: DealerType;
  typeLabel: string;
  /** Street address without city/PIN; empty when the master names only an area. */
  address: string;
  area: string;
  pin: string;
  city: string;
  state: string;
  phone: { display: string; href: string } | null;
  lat: number;
  lng: number;
  /** How the position was found: the team's own map pin, the street
   *  address, the locality, or only the PIN code's centre. */
  geo: "pin" | "address" | "area" | "pin-code";
  /** Pacific samples (a sample stand) on show. */
  samples: boolean;
  /** Full display slabs or a display wall on show. */
  slabs: boolean;
  /** Colours on the display slabs or wall, as recorded. */
  onDisplay: string[];
}

export interface Locality {
  name: string;
  aliases: string[];
  /** The city a locality is in; a city's own entry names itself. */
  city: string;
  state: string;
  kind: "city" | "area";
  lat: number;
  lng: number;
}

export const PIN_CENTRES: Record<string, number[]> = placeData.pins;
export const LOCALITIES = placeData.places as Locality[];

/** The states with outlets, and the other names people type for them. */
const STATES: Record<string, string[]> = {
  Karnataka: ["Karnataka"],
  Maharashtra: ["Maharashtra"],
  Telangana: ["Telangana"],
  "Andhra Pradesh": ["Andhra Pradesh", "Andhra", "AP"],
  Kerala: ["Kerala"],
  "Tamil Nadu": ["Tamil Nadu", "Tamilnadu", "TN"],
  Punjab: ["Punjab"],
  Haryana: ["Haryana"],
  Chandigarh: [],
  Uttarakhand: ["Uttarakhand"],
  Delhi: [],
  "West Bengal": ["West Bengal", "Bengal", "WB"],
  Gujarat: ["Gujarat"],
};

export const TYPE_ORDER: {
  value: DealerType;
  label: string;
  plural: string;
}[] = [
  { value: "dealer", label: "Dealer", plural: "Dealers" },
  { value: "distributor", label: "Distributor", plural: "Distributors" },
  {
    value: "interior-studio",
    label: "Interior studio",
    plural: "Interior studios",
  },
];

/** Lower case, letters and digits only: "J. P. Nagar" and "jp nagar" meet. */
export const squash = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Lower case words separated by single spaces, padded: " j p nagar ". */
const spaced = (s: string) =>
  ` ${s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

/** Does an address name a place: as whole words ("Agara" is not inside
 *  "Sadashivanagar"), or squeezed when the name is long ("JP Nagar"). */
function namesPlace(address: string, alias: string) {
  if (spaced(address).includes(spaced(alias))) return true;
  const sa = squash(alias);
  return sa.length >= 8 && squash(address).includes(sa);
}

/** Words that add nothing to a place: "HSR Layout, Bengaluru, India". */
const FILLER = /\b(india|pin|pincode|near)\b/gi;

export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface Origin {
  lat: number;
  lng: number;
  /** For the results line: "560102", "HSR Layout", "your location". */
  label: string;
  kind: "pin" | "area" | "name" | "geo";
}

export interface SearchResult {
  /** What the query was understood as, or null for "everything". */
  origin: Origin | null;
  /** Outlet ids that match the query exactly (PIN, area, name or street). */
  exact: Set<string>;
  /** The query was not empty but matched nothing we know. */
  unknown: boolean;
  /** A six-digit PIN outside the directory's coverage. */
  outsidePin: boolean;
}

const EMPTY: SearchResult = {
  origin: null,
  exact: new Set(),
  unknown: false,
  outsidePin: false,
};

function centroid(list: Dealer[]) {
  return {
    lat: list.reduce((s, d) => s + d.lat, 0) / list.length,
    lng: list.reduce((s, d) => s + d.lng, 0) / list.length,
  };
}

/** The city a query names anywhere in it ("andheri mumbai"), or null. */
function cityIn(s: string): Locality | null {
  let best: { l: Locality; n: number } | null = null;
  for (const l of LOCALITIES) {
    if (l.kind !== "city") continue;
    for (const a of l.aliases.concat(l.name)) {
      const sa = squash(a);
      if (sa.length >= 4 && s.includes(sa) && (!best || sa.length > best.n))
        best = { l, n: sa.length };
    }
  }
  return best?.l ?? null;
}

/** The locality or city a query names, best match first: an exact alias,
 *  then a prefix, then the longest alias inside it. An area wins over its
 *  city ("HSR Layout Bengaluru" is HSR Layout), and when the query names a
 *  city, that city's areas win over a namesake elsewhere. */
export function findLocality(q: string): Locality | null {
  const s = squash(q);
  if (s.length < 3) return null;
  const city = cityIn(s);
  const score = (l: Locality) =>
    (city && l.city === city.city ? 2 : 0) + (l.kind === "city" ? 1 : 0);
  const pick = (cands: Locality[]) =>
    cands.length ? cands.reduce((a, b) => (score(b) > score(a) ? b : a)) : null;

  const exact: Locality[] = [];
  const prefix: Locality[] = [];
  for (const l of LOCALITIES) {
    for (const a of l.aliases.concat(l.name)) {
      const sa = squash(a);
      if (sa === s) exact.push(l);
      else if (sa.startsWith(s)) prefix.push(l);
    }
  }
  if (exact.length) return pick(exact);
  if (prefix.length) return pick(prefix);
  // "HSR Layout Sector 2", "jayanagar 4th block", "Andheri West Mumbai":
  // the longest area alias inside, else the city.
  let best: { l: Locality; n: number } | null = null;
  for (const l of LOCALITIES) {
    if (l.kind !== "area") continue;
    for (const a of l.aliases.concat(l.name)) {
      const sa = squash(a);
      if (sa.length < 6 || !s.includes(sa)) continue;
      const n = sa.length + (city && l.city === city.city ? 100 : 0);
      if (!best || n > best.n) best = { l, n };
    }
  }
  return best?.l ?? city;
}

/** The state a query names, as the STATES key, or null. */
function findState(q: string): string | null {
  const s = squash(q);
  if (s.length < 2) return null;
  for (const [state, names] of Object.entries(STATES))
    for (const n of names) if (squash(n) === s) return state;
  return null;
}

/** A PIN's centre: its own, else the mean of the PINs we know that share
 *  its first three digits (its sorting district), else null. */
function pinCentre(pin: string): { lat: number; lng: number } | null {
  const own = PIN_CENTRES[pin];
  if (own) return { lat: own[0], lng: own[1] };
  const near = Object.entries(PIN_CENTRES).filter(([p]) =>
    p.startsWith(pin.slice(0, 3))
  );
  if (!near.length) return null;
  return {
    lat: near.reduce((t, [, c]) => t + c[0], 0) / near.length,
    lng: near.reduce((t, [, c]) => t + c[1], 0) / near.length,
  };
}

export function interpret(query: string, dealers: Dealer[]): SearchResult {
  const raw = query.trim();
  if (!raw) return EMPTY;

  // PIN code, whole or partial.
  const digits = raw.replace(/\s+/g, "");
  if (/^\d{3,6}$/.test(digits)) {
    const hits = dealers.filter((d) => d.pin.startsWith(digits));
    const exact = new Set(hits.map((d) => d.id));
    if (digits.length === 6) {
      const at = pinCentre(digits) ?? (hits.length ? centroid(hits) : null);
      if (!at) return { ...EMPTY, unknown: true, outsidePin: true };
      return { ...EMPTY, origin: { ...at, label: digits, kind: "pin" }, exact };
    }
    if (!hits.length) return { ...EMPTY, unknown: true };
    return {
      ...EMPTY,
      origin: { ...centroid(hits), label: `PIN ${digits}…`, kind: "pin" },
      exact,
    };
  }

  const text = raw.replace(FILLER, " ").replace(/[,]+/g, " ").trim();
  const s = squash(text);
  if (!s) return { ...EMPTY, unknown: true };

  // A whole state ("Kerala"): measured from its city with the most
  // outlets (the middle of a state can be far from all of them).
  const state = findState(text);
  if (state) {
    const hits = dealers.filter((d) => d.state === state);
    if (!hits.length) return { ...EMPTY, unknown: true };
    const count = new Map<string, number>();
    for (const d of hits) count.set(d.city, (count.get(d.city) ?? 0) + 1);
    const main = [...count].sort((a, b) => b[1] - a[1])[0][0];
    const at =
      LOCALITIES.find((l) => l.kind === "city" && l.city === main) ??
      centroid(hits.filter((d) => d.city === main));
    return {
      ...EMPTY,
      origin: { lat: at.lat, lng: at.lng, label: state, kind: "area" },
      exact: new Set(hits.map((d) => d.id)),
    };
  }

  // A city, or an area of one.
  const place = findLocality(text);
  if (place) {
    const aliases = place.aliases.concat(place.name);
    const exact = new Set(
      dealers
        .filter((d) =>
          place.kind === "city"
            ? d.city === place.city
            : d.city === place.city &&
              (d.area === place.name ||
                aliases.some((a) => namesPlace(d.address, a)))
        )
        .map((d) => d.id)
    );
    return {
      ...EMPTY,
      origin: {
        lat: place.lat,
        lng: place.lng,
        label: place.name,
        kind: "area",
      },
      exact,
    };
  }

  // A business by name, or a street in an address.
  const byName = dealers.filter((d) => squash(d.name).includes(s));
  const byStreet =
    s.length >= 4 ? dealers.filter((d) => squash(d.address).includes(s)) : [];
  const hits = byName.length ? byName : byStreet;
  if (hits.length) {
    const at = hits.length === 1 ? hits[0] : centroid(hits);
    return {
      ...EMPTY,
      origin: {
        lat: at.lat,
        lng: at.lng,
        label: hits.length === 1 ? hits[0].name : raw,
        kind: "name",
      },
      exact: new Set(hits.map((d) => d.id)),
    };
  }
  return { ...EMPTY, unknown: true };
}

export interface Ranked {
  dealer: Dealer;
  exact: boolean;
  km: number | null;
}

/** Exact matches first, then nearest to the origin, then by name. */
export function rank(
  dealers: Dealer[],
  search: SearchResult,
  origin: Origin | null = search.origin
): Ranked[] {
  return dealers
    .map((dealer) => ({
      dealer,
      exact: search.exact.has(dealer.id),
      km: origin ? distanceKm(origin, dealer) : null,
    }))
    .sort(
      (a, b) =>
        Number(b.exact) - Number(a.exact) ||
        (a.km ?? 0) - (b.km ?? 0) ||
        a.dealer.name.localeCompare(b.dealer.name, "en", {
          sensitivity: "base",
        })
    );
}

/** Google Maps directions, no key: the outlet's own pin when we have it,
 *  otherwise its name and address (or area), which Maps resolves to the
 *  business better than our approximate point. */
export function directionsUrl(d: Dealer) {
  const destination =
    d.geo === "pin"
      ? `${d.lat},${d.lng}`
      : [d.name, d.address, d.area, `${d.city} ${d.pin}`.trim()]
          .filter(Boolean)
          .join(", ");
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function fullAddress(d: Dealer) {
  const tail = `${d.city}${d.pin ? ` ${d.pin}` : ""}`;
  if (d.address) return `${d.address}, ${tail}`;
  if (d.area === d.city) return tail;
  return `${d.area}, ${tail}`;
}

export function formatKm(km: number) {
  if (km < 1) return `${Math.max(0.1, Math.round(km * 10) / 10)} km`;
  if (km < 20) return `${Math.round(km * 10) / 10} km`;
  return `${Math.round(km)} km`;
}

/* ---- Who is looking, and for what ---------------------------------------
 * The form at the top of /where-to-buy (like Cosentino's) asks who the
 * visitor is and what they want before it lists anything, and shows only
 * the outlets that suit them: homeowners see showrooms with Pacific on
 * display, the trade sees where Pacific is stocked.
 */

export type Audience =
  | "homeowner"
  | "designer"
  | "studio"
  | "builder"
  | "trade";
export type Interest =
  | "kitchen"
  | "bath"
  | "floors-walls"
  | "facades"
  | "sills"
  | "browsing";

export const AUDIENCES: {
  value: Audience;
  label: string;
  /** For the results line: "for homeowners". */
  plural: string;
  types: DealerType[];
  /** Only outlets with samples or slabs on show. */
  needsDisplay: boolean;
}[] = [
  {
    value: "homeowner",
    label: "Homeowner",
    plural: "homeowners",
    types: ["dealer", "interior-studio"],
    needsDisplay: true,
  },
  {
    value: "designer",
    label: "Architect or interior designer",
    plural: "architects and designers",
    types: ["dealer", "interior-studio", "distributor"],
    needsDisplay: false,
  },
  {
    value: "studio",
    label: "Kitchen or interior studio",
    plural: "kitchen and interior studios",
    types: ["distributor", "dealer"],
    needsDisplay: false,
  },
  {
    value: "builder",
    label: "Builder or developer",
    plural: "builders and developers",
    types: ["distributor", "dealer"],
    needsDisplay: false,
  },
  {
    value: "trade",
    label: "Fabricator or dealer",
    plural: "fabricators and dealers",
    types: ["distributor"],
    needsDisplay: false,
  },
];

export const INTERESTS: {
  value: Interest;
  label: string;
  /** The contact form's "Looking for" value, for the enquiry. */
  application: string;
  /** Studios fit out kitchens and bathrooms; stone for floors, walls,
   *  facades and sills is bought from dealers. */
  studios: boolean;
}[] = [
  {
    value: "kitchen",
    label: "Kitchen worktops",
    application: "kitchen-countertops",
    studios: true,
  },
  {
    value: "bath",
    label: "Bathrooms and vanities",
    application: "vanity-tops",
    studios: true,
  },
  {
    value: "floors-walls",
    label: "Flooring and walls",
    application: "flooring",
    studios: false,
  },
  {
    value: "facades",
    label: "Facades and outdoor",
    application: "wall-cladding",
    studios: false,
  },
  {
    value: "sills",
    label: "Window sills",
    application: "window-sills-thresholds",
    studios: false,
  },
  { value: "browsing", label: "Just browsing", application: "", studios: true },
];

export const audienceOf = (v: string | null) =>
  AUDIENCES.find((a) => a.value === v) ?? null;
export const interestOf = (v: string | null) =>
  INTERESTS.find((i) => i.value === v) ?? null;

/** The outlet types that suit a visitor and what they want. */
export function typesFor(
  who: Audience,
  interest: Interest | null
): DealerType[] {
  const a = audienceOf(who)!;
  const i = interest ? interestOf(interest) : null;
  if (!i || i.studios) return a.types;
  const narrowed = a.types.filter((t) => t !== "interior-studio");
  return narrowed.length ? narrowed : a.types;
}

/** The ranked outlets that pass the visitor's filters. */
export function matching(
  ranked: Ranked[],
  f: {
    types: DealerType[];
    /** Only outlets with samples or slabs on show (homeowners). */
    needsDisplay: boolean;
    samplesOnly?: boolean;
    slabsOnly?: boolean;
  }
) {
  return ranked.filter(
    ({ dealer: d }) =>
      f.types.includes(d.type) &&
      (!f.needsDisplay || d.samples || d.slabs) &&
      (!f.samplesOnly || d.samples) &&
      (!f.slabsOnly || d.slabs)
  );
}

/** The most outlets shown for a search, on the list and the map: the
 *  nearest one only, with no "Show more" and no totals, so the directory
 *  cannot be read off the page (marketing, 2026-10-26; one, not three,
 *  2026-12-03). */
export const MAX_SHOWN = 1;
/** Beyond this the results line says the nearest outlet is far. */
export const NEAR_KM = 15;

/* ---- The lead form ------------------------------------------------------
 * Marketing (2026-10-26, after Aquant's locator): visitors leave their
 * details before any outlet is shown, so the sales team can follow up and
 * competitors cannot read the directory freely. Shared by the form and
 * /api/where-to-buy/lead so both check the same way.
 */

/** An Indian mobile as its 10 digits, or null: "+91 98450 12345",
 *  "098450-12345" and "9845012345" all give "9845012345". */
export function indianMobile(s: string): string | null {
  const d = s.replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

/** "9845012345" as "+91 98450 12345". */
export const formatMobile = (ten: string) =>
  `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What the consent box says, saved word for word with each lead. */
export const CONSENT_TEXT =
  "I agree to Pacific Surfaces contacting me by phone, WhatsApp, SMS or email about my enquiry, as set out in the Privacy Policy.";

/** Ad tags carried from the landing URL into the lead. */
export const TRACKING = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "fbclid",
];

/* ---- One search, run on the server ---------------------------------------
 * The browser never holds the directory, not even after the lead form
 * (marketing, 2026-10-26: "lock it down"): it sends the answers and the
 * refinements to /api/where-to-buy/search and gets back only the nearest
 * MAX_SHOWN, with what the page needs to describe them. Pure, like the
 * rest of this module; the server passes in the outlets.
 */

export interface SearchQuery {
  who: Audience | null;
  interest: Interest | null;
  /** A PIN code or an area, as typed. */
  where: string;
  /** Or the visitor's location, rounded to ~1 km. */
  geo: { lat: number; lng: number } | null;
  /** The whole directory, no questions asked (?all=1). */
  all: boolean;
  /** The visitor's own choice of outlet types; null for the suggested. */
  types: DealerType[] | null;
  samples: boolean;
  slabs: boolean;
}

export interface SearchOutcome {
  /** The nearest that match, at most MAX_SHOWN. */
  results: Ranked[];
  /** What the search was understood as, for the map and the heading. */
  origin: Origin | null;
  /** More match than are shown; never how many. */
  more: boolean;
  /** A six-digit PIN outside the directory. */
  outsidePin: boolean;
  /** A place we do not recognise. */
  unknown: boolean;
  /** The outlet types with something to show under the other filters. */
  available: DealerType[];
}

export function searchOutlets(
  dealers: Dealer[],
  q: SearchQuery
): SearchOutcome {
  const search = interpret(q.all ? "" : q.where, dealers);
  const origin: Origin | null = q.all
    ? null
    : q.geo
      ? { ...q.geo, label: "your location", kind: "geo" }
      : search.origin;
  const outsidePin = !q.geo && search.outsidePin;
  const unknown = !q.geo && search.unknown && !search.outsidePin;
  // Nowhere to measure from (a place we do not know, a PIN outside the
  // directory): nothing, rather than the first few by name, which would
  // let the directory be read a few names at a time.
  if (!origin)
    return {
      results: [],
      origin,
      more: false,
      outsidePin,
      unknown,
      available: [],
    };
  const ranked = rank(dealers, search, origin);
  const audience = q.all ? null : audienceOf(q.who);
  const types = q.types?.length
    ? q.types
    : audience
      ? typesFor(audience.value, q.interest)
      : TYPE_ORDER.map((t) => t.value);
  const filters = {
    needsDisplay: !q.types?.length && !!audience?.needsDisplay,
    samplesOnly: q.samples,
    slabsOnly: q.slabs,
  };
  const matches = matching(ranked, { types, ...filters });
  return {
    results: matches.slice(0, MAX_SHOWN),
    origin,
    more: matches.length > MAX_SHOWN,
    outsidePin,
    unknown,
    // As a type tab would search it (a chosen type drops the display
    // filter), so the tabs on offer do not change as the visitor picks one.
    available: TYPE_ORDER.map((t) => t.value).filter(
      (t) =>
        matching(ranked, { types: [t], ...filters, needsDisplay: false })
          .length > 0
    ),
  };
}

/** A location from untrusted JSON, rounded to ~1 km, or null. */
export function readGeo(v: unknown): { lat: number; lng: number } | null {
  const g = (v ?? {}) as { lat?: unknown; lng?: unknown };
  const lat = Number(g.lat);
  const lng = Number(g.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}
