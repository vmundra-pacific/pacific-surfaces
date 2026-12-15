import "server-only";
import {
  cmsBaseUrl,
  PROTECTION_BYPASS_HEADER,
  protectionBypass,
} from "./client";

/**
 * The website's writer for the Pacific CMS: every form entry, CV,
 * customer sign-in and hiring-test call goes through `saveForm`,
 * `saveJobApplication`, `callCustomerDoor` or `callHiringTestDoor` here.
 *
 * The CMS has three kinds of door, all `POST`:
 * - `${CMS_URL}/api/forms/<kind>`: saves one form entry;
 * - `${CMS_URL}/api/customers/<action>`: the customer login and the
 *   customer pages' reads;
 * - `${CMS_URL}/api/hiring-test/<action>`: a job candidate's test at
 *   /careers/assessment.
 *
 * Every request is signed. Headers:
 * - `x-cms-timestamp`: milliseconds since 1970, as text;
 * - `x-cms-signature`: the hex HMAC-SHA256, keyed with CMS_FORMS_SECRET,
 *   of `${timestamp}.${sha256 hex of the raw request body bytes}`;
 * - `x-vercel-protection-bypass`: CMS_PROTECTION_BYPASS, when set.
 * The CMS refuses a time more than five minutes off.
 *
 * A request is sent once more, newly signed, only when the first try
 * most likely saved nothing: the CMS could not be reached, or it answered
 * 500, 502 or 503. "Most likely", not surely: a connection cut, or a 500
 * or 502 from the hosting platform, can come after the CMS has saved. An
 * order and a complaint are then known by their unique numbers, a CV as a
 * repeat, a newsletter address as already there; a contact, sample,
 * window-sills or Where to Buy entry may, very rarely, be kept twice.
 * It is not sent again when the website stopped waiting (its own time
 * limit) or on a 504: the CMS may still finish that first write, and a
 * second one would double the entry. Anything that is not the expected
 * answer throws a `CmsFormError`; the route then answers the visitor as
 * it does when a save fails.
 *
 * Settings, read on the server at call time, never with a NEXT_PUBLIC_
 * name: CMS_URL, CMS_FORMS_SECRET, CMS_PROTECTION_BYPASS. With no
 * CMS_FORMS_SECRET every call throws.
 *
 * Only `fetch` and Web Crypto are used, so the sign-in (imported by the
 * middleware through auth.config.ts) also loads on the edge.
 */

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export const CMS_TIMESTAMP_HEADER = "x-cms-timestamp";
export const CMS_SIGNATURE_HEADER = "x-cms-signature";
/**
 * How long one try of a JSON door may take. Long enough for the CMS to
 * start cold and wake its database, since a try that runs out of time
 * is not sent again.
 */
export const FORM_TIMEOUT_MS = 25_000;
/** How long one try of the careers door may take: it carries the files. */
export const UPLOAD_TIMEOUT_MS = 60_000;

/** The form doors, named as the CMS names them. */
export type FormKind =
  | "contact"
  | "order"
  | "sample-request"
  | "sills-enquiry"
  | "where-to-buy-lead"
  | "job-application"
  | "newsletter"
  | "grievance"
  | "warranty-registration"
  | "warranty-claim";

/** The doors that take files with the fields (multipart). */
type UploadKind =
  | "job-application"
  | "warranty-registration"
  | "warranty-claim";

/** The customer doors. */
export type CustomerAction = "sign-in" | "profile" | "grievances" | "grievance";

function formsSecret(): string | undefined {
  return process.env.CMS_FORMS_SECRET?.trim() || undefined;
}

/** Are CMS_URL and CMS_FORMS_SECRET both set and usable? */
export function cmsFormsConfigured(): boolean {
  return !("problem" in cmsBaseUrl()) && !!formsSecret();
}

/** The address of one entry of a CMS collection in its editor, or null. */
export function cmsEntryUrl(collection: string, id: string): string | null {
  const address = cmsBaseUrl();
  if ("problem" in address) return null;
  return `${address.base}/admin/collections/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`;
}

/** The address of one application in the CMS editor, or null. */
export function cmsJobApplicationUrl(id: string): string | null {
  const address = cmsBaseUrl();
  if ("problem" in address) return null;
  return `${address.base}/admin/collections/job-applications/${encodeURIComponent(id)}`;
}

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

/**
 * A door that did not give the expected answer. The message names the
 * door and the reason (a status, a field name), never a value sent.
 * `field` is the field the CMS named when it refused a value (a 400).
 */
export class CmsFormError extends Error {
  readonly door: string;
  readonly status: number | null;
  readonly field: string | null;
  constructor(
    door: string,
    reason: string,
    status: number | null = null,
    field: string | null = null
  ) {
    super(`CMS door "${door}" failed: ${reason}`);
    this.name = "CmsFormError";
    this.door = door;
    this.status = status;
    this.field = field;
  }
}

/* ------------------------------------------------------------------ */
/* Signing                                                             */
/* ------------------------------------------------------------------ */

const encoder = new TextEncoder();

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

/** The hex SHA-256 of some bytes. */
export async function sha256Hex(body: Uint8Array): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", body as BufferSource));
}

/**
 * The signature of one request: the hex HMAC-SHA256, keyed with the
 * secret, of `${timestamp}.${sha256 hex of the body}`.
 */
export async function signFormRequest(
  secret: string,
  timestamp: string,
  body: Uint8Array
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${timestamp}.${await sha256Hex(body)}`)
  );
  return toHex(signed);
}

/* ------------------------------------------------------------------ */
/* Sending                                                             */
/* ------------------------------------------------------------------ */

type Prepared = { body: Uint8Array; contentType: string };

/** The status, the JSON body (null when not JSON) and the tries made. */
type DoorAnswer = { status: number; json: unknown; tries: number };

/** The statuses after which the CMS most likely saved nothing. */
const RETRY_STATUSES = new Set([500, 502, 503]);

/**
 * One signed POST, sent once more only when the first try most likely
 * saved nothing (see the top of this file).
 */
async function postSigned(
  path: string,
  door: string,
  prepared: Prepared,
  timeoutMs: number
): Promise<DoorAnswer> {
  const address = cmsBaseUrl();
  if ("problem" in address) throw new CmsFormError(door, address.problem);
  const secret = formsSecret();
  if (!secret) throw new CmsFormError(door, "CMS_FORMS_SECRET is not set");
  const url = `${address.base}${path}`;
  const bypass = protectionBypass();

  let lastReason = "";
  let lastStatus: number | null = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const timestamp = String(Date.now());
    const headers: Record<string, string> = {
      accept: "application/json",
      "content-type": prepared.contentType,
      [CMS_TIMESTAMP_HEADER]: timestamp,
      [CMS_SIGNATURE_HEADER]: await signFormRequest(
        secret,
        timestamp,
        prepared.body
      ),
    };
    if (bypass) headers[PROTECTION_BYPASS_HEADER] = bypass;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      let response: Response;
      try {
        response = await fetch(url, {
          method: "POST",
          headers,
          body: prepared.body as BodyInit,
          redirect: "manual",
          cache: "no-store",
          signal: controller.signal,
        });
      } catch {
        if (controller.signal.aborted) {
          // The CMS may still be saving: a second try could double it.
          throw new CmsFormError(door, `no answer within ${timeoutMs} ms`);
        }
        // Most often nothing reached the CMS. But a connection cut after
        // the CMS saved looks the same: then the second try may keep the
        // entry twice (see the top of this file).
        lastReason = "the CMS could not be reached";
        lastStatus = null;
        continue;
      }
      if (RETRY_STATUSES.has(response.status)) {
        // Most likely nothing saved; a 500 or 502 from the hosting
        // platform can still come after the CMS saved (see the top).
        await response.body?.cancel().catch(() => undefined);
        lastReason = `status ${response.status}`;
        lastStatus = response.status;
        continue;
      }
      let json: unknown = null;
      try {
        json = JSON.parse(await response.text());
      } catch {
        json = null;
      }
      return { status: response.status, json, tries: attempt };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new CmsFormError(door, `${lastReason}, twice`, lastStatus);
}

/** The field a 400 answer names, or null. */
function refusedField(json: unknown): string | null {
  return isObject(json) && typeof json.field === "string"
    ? json.field.slice(0, 64)
    : null;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function jsonBody(value: unknown): Prepared {
  return {
    body: encoder.encode(JSON.stringify(value)),
    contentType: "application/json",
  };
}

/* ------------------------------------------------------------------ */
/* The form doors                                                      */
/* ------------------------------------------------------------------ */

/**
 * What a form door answers on success. `id` is the CMS's id of the row:
 * it stays on the server and is never sent to the browser; it is null
 * only for an order or a complaint known to be saved by the first try
 * (see `saveForm`). `reference` is a random text kept on the row; the
 * cart shows it, Where to Buy signs it into its cookie. `retried` is true
 * when the answer came from the second try.
 */
export type FormSaved = {
  id: string | null;
  reference: string;
  outcome: string;
  retried: boolean;
};

/**
 * What saving a complaint answers: as `FormSaved`, but `reference` is
 * null for a complaint known to be saved by reading it back (the read
 * does not give the reference).
 */
export type GrievanceSaved = Omit<FormSaved, "reference"> & {
  reference: string | null;
};

function readSaved(door: string, answer: DoorAnswer): FormSaved {
  const { status, json, tries } = answer;
  if (status === 200 && isObject(json) && json.ok === true) {
    const id = json.id;
    const reference = json.reference;
    const outcome = json.outcome;
    if (
      (typeof id === "string" || typeof id === "number") &&
      String(id) !== "" &&
      typeof reference === "string" &&
      reference !== "" &&
      typeof outcome === "string"
    ) {
      return { id: String(id), reference, outcome, retried: tries > 1 };
    }
    throw new CmsFormError(door, "the answer is not of the agreed shape", 200);
  }
  const field = status === 400 ? refusedField(json) : null;
  throw new CmsFormError(
    door,
    `status ${status}${field ? ` (field ${field})` : ""}`,
    status,
    field
  );
}

/** The form fields, as the route wrote them to Sanity, without `_type`. */
export type FormFields = Record<string, unknown>;

/**
 * Saves one form entry: `POST ${CMS_URL}/api/forms/<kind>` with
 * `{"fields": {...}}`, plus `customerId` beside `fields` for a grievance.
 * Throws a `CmsFormError` when it is not saved.
 *
 * An order's reference is unique in the CMS. When the first try failed
 * in a way that may still have saved it, and the second try is refused
 * because that reference is already there, the order is saved: the
 * answer then carries the reference and no id.
 *
 * A complaint's ticket number is unique too. When its second try is
 * refused on the ticket number, the complaint is read back by the
 * customer and the ticket: it counts as saved (no id, no reference) only
 * when the one found has the same subject and description, so another
 * complaint that happens to hold the same number does not count.
 */
export async function saveForm(
  kind: Exclude<FormKind, UploadKind | "grievance">,
  fields: FormFields
): Promise<FormSaved>;
export async function saveForm(
  kind: "grievance",
  fields: FormFields,
  customerId: string
): Promise<GrievanceSaved>;
export async function saveForm(
  kind: Exclude<FormKind, UploadKind>,
  fields: FormFields,
  customerId?: string
): Promise<GrievanceSaved> {
  const door = `forms/${kind}`;
  const payload = kind === "grievance" ? { fields, customerId } : { fields };
  const answer = await postSigned(
    `/api/forms/${kind}`,
    door,
    jsonBody(payload),
    FORM_TIMEOUT_MS
  );
  const refusedOnSecondTry =
    answer.tries > 1 && answer.status === 400
      ? refusedField(answer.json)
      : null;
  if (
    kind === "order" &&
    refusedOnSecondTry === "reference" &&
    typeof fields.reference === "string" &&
    fields.reference !== ""
  ) {
    return {
      id: null,
      reference: fields.reference,
      outcome: "created",
      retried: true,
    };
  }
  if (
    kind === "grievance" &&
    refusedOnSecondTry === "ticketId" &&
    customerId &&
    (await grievanceAlreadySaved(customerId, fields))
  ) {
    return { id: null, reference: null, outcome: "created", retried: true };
  }
  return readSaved(door, answer);
}

/**
 * Is this very complaint already in the CMS? Read back by the customer
 * and the ticket number, it must have the same subject and description.
 * Any failure of the read counts as no.
 */
async function grievanceAlreadySaved(
  customerId: string,
  fields: FormFields
): Promise<boolean> {
  const { ticketId, subject, description } = fields;
  if (
    typeof ticketId !== "string" ||
    ticketId === "" ||
    typeof subject !== "string" ||
    typeof description !== "string"
  ) {
    return false;
  }
  try {
    const found = await callCustomerDoor("grievance", { customerId, ticketId });
    return (
      found.ok &&
      isObject(found.grievance) &&
      found.grievance.subject === subject &&
      found.grievance.description === description
    );
  } catch {
    return false;
  }
}

/** A file to send on: its bytes, name and claimed type. */
export type FormFile = {
  name: string;
  type: string;
  bytes: Uint8Array;
};

/** A file name made safe for a multipart header, as browsers do it. */
function headerFileName(name: string): string {
  const cleaned = name
    .replace(/"/g, "%22")
    .replace(/\r/g, "%0D")
    .replace(/\n/g, "%0A")
    .slice(0, 255);
  return cleaned || "file";
}

/** A content type made safe for a multipart header. */
function headerContentType(type: string): string {
  return /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(type)
    ? type
    : "application/octet-stream";
}

function randomBoundary(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `----pacific-form-${toHex(bytes.buffer)}`;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/**
 * The careers door's body: `multipart/form-data` with a text part
 * `fields` (JSON), a file part `resume` and, when given, a file part
 * `portfolio`. Built here as bytes, so the signature covers exactly
 * what is sent.
 */
export function jobApplicationBody(
  fields: FormFields,
  resume: FormFile,
  portfolio: FormFile | null
): Prepared {
  const files: [string, FormFile][] = [["resume", resume]];
  if (portfolio) files.push(["portfolio", portfolio]);
  return multipartBody(fields, files);
}

/**
 * A multipart body: a text part `fields` (JSON), then each file as its
 * own part, in order. Several parts may share a name (a claim's photos).
 */
function multipartBody(
  fields: FormFields,
  files: readonly (readonly [string, FormFile])[]
): Prepared {
  const boundary = randomBoundary();
  const parts: Uint8Array[] = [
    encoder.encode(
      `--${boundary}\r\nContent-Disposition: form-data; name="fields"\r\n\r\n${JSON.stringify(fields)}\r\n`
    ),
  ];
  const addFile = (name: string, file: FormFile) => {
    parts.push(
      encoder.encode(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${headerFileName(file.name)}"\r\nContent-Type: ${headerContentType(file.type)}\r\n\r\n`
      ),
      file.bytes,
      encoder.encode("\r\n")
    );
  };
  for (const [name, file] of files) addFile(name, file);
  parts.push(encoder.encode(`--${boundary}--\r\n`));
  return {
    body: concat(parts),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

/**
 * Saves one job application with its CV and, when given, its portfolio
 * file. The answer's outcome is "duplicate" when the CMS already holds
 * the same application (it then stores nothing new); with `retried` true
 * that may be this very application, saved by the first try.
 */
export async function saveJobApplication(
  fields: FormFields,
  resume: FormFile,
  portfolio: FormFile | null
): Promise<FormSaved> {
  const door = "forms/job-application";
  const answer = await postSigned(
    "/api/forms/job-application",
    door,
    jobApplicationBody(fields, resume, portfolio),
    UPLOAD_TIMEOUT_MS
  );
  return readSaved(door, answer);
}

/**
 * Saves one warranty registration or claim with its files: the invoice
 * (part `invoice`) and, for a claim, the photos (parts `photos`). The
 * website makes the entry's number, so a second try of the same request
 * carries the same number: the CMS then answers "duplicate" with the
 * entry the first try saved, and keeps nothing new.
 */
export async function saveWarranty(
  kind: "warranty-registration" | "warranty-claim",
  fields: FormFields,
  invoice: FormFile,
  photos: readonly FormFile[] = []
): Promise<FormSaved> {
  const door = `forms/${kind}`;
  const files: [string, FormFile][] = [
    ["invoice", invoice],
    ...photos.map((photo): [string, FormFile] => ["photos", photo]),
  ];
  const answer = await postSigned(
    `/api/forms/${kind}`,
    door,
    multipartBody(fields, files),
    UPLOAD_TIMEOUT_MS
  );
  return readSaved(door, answer);
}

/* ------------------------------------------------------------------ */
/* The customer doors                                                  */
/* ------------------------------------------------------------------ */

/**
 * Calls one customer door: `POST ${CMS_URL}/api/customers/<action>` with
 * a JSON body. Gives the CMS's answer when it is `{"ok": true, ...}` or
 * `{"ok": false}`; throws a `CmsFormError` on a refused signature (401),
 * a failure that did not clear on the second try, or any other answer.
 */
export async function callCustomerDoor(
  action: CustomerAction,
  payload: Record<string, string>
): Promise<{ ok: true; [key: string]: unknown } | { ok: false }> {
  const door = `customers/${action}`;
  const { status, json } = await postSigned(
    `/api/customers/${action}`,
    door,
    jsonBody(payload),
    FORM_TIMEOUT_MS
  );
  if (status === 200 && isObject(json) && json.ok === true) {
    return json as { ok: true; [key: string]: unknown };
  }
  // `{"ok": false}` is an answer (wrong password, not found), but never
  // from a refused signature or a redirect (a login page, say).
  const answered = status === 200 || (status >= 400 && status !== 401);
  if (answered && isObject(json) && json.ok === false) {
    return { ok: false };
  }
  throw new CmsFormError(door, `status ${status}`, status);
}

/* ------------------------------------------------------------------ */
/* The hiring test's doors                                             */
/* ------------------------------------------------------------------ */

export type HiringTestAction =
  | "check"
  | "start"
  | "state"
  | "answer"
  | "next-section"
  | "finish"
  | "event"
  | "photo";

/** A test is on a clock: a call gets 12 seconds, not a form's 25. */
export const HIRING_TEST_TIMEOUT_MS = 12_000;

/** What a hiring-test door answered: the CMS's own JSON, or a refused value. */
export type HiringTestAnswer =
  | { kind: "answer"; body: Record<string, unknown> }
  | { kind: "invalid"; field: string | null };

/**
 * Calls one hiring-test door: `POST ${CMS_URL}/api/hiring-test/<action>`
 * with a JSON body. Every door may safely be called twice with the same
 * body (the CMS answers the second call like the first), so the one more
 * try `postSigned` makes after a failure never starts a second test. A
 * warning is counted once because the page gives each one an id, which is
 * in the body of every try.
 *
 * Gives the CMS's answer, `{"ok": true, ...}` or `{"ok": false,
 * "reason"}`, or the field a 400 names; throws a `CmsFormError` on
 * anything else.
 */
export async function callHiringTestDoor(
  action: HiringTestAction,
  payload: Record<string, unknown>
): Promise<HiringTestAnswer> {
  const door = `hiring-test/${action}`;
  const { status, json } = await postSigned(
    `/api/hiring-test/${action}`,
    door,
    jsonBody(payload),
    HIRING_TEST_TIMEOUT_MS
  );
  if (status === 200 && isObject(json) && typeof json.ok === "boolean") {
    return { kind: "answer", body: json };
  }
  if (status === 400 && isObject(json) && json.error === "invalid") {
    return { kind: "invalid", field: refusedField(json) };
  }
  throw new CmsFormError(door, `status ${status}`, status);
}
