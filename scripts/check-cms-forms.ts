/**
 * Checks for the CMS writer (src/cms/forms.ts): the signing of every
 * door, the bodies the doors receive, when a save is tried once more and
 * when not, and the answers.
 * It needs no network and no real key: it runs a small stand-in CMS on
 * 127.0.0.1 and uses made-up values.
 *
 *   npm run check:cms-forms
 *
 * (that is: npx tsx --conditions=react-server scripts/check-cms-forms.ts;
 * the condition lets the server-only modules load outside Next.)
 *
 * Two routes are called here as they are, against the stand-in CMS: the
 * careers route and the complaint route (its session read replaced by a
 * stand-in, since the real one needs Next itself). The sign-in's session
 * rule (auth.config.ts) is called too, and the complaint page's sending
 * (send-grievance.ts) with stand-in answers. The hiring test's route
 * (/api/hiring-test/<action>) is called as it is too. The other routes need Next
 * itself; their imports are checked instead: no form route, customer
 * page or the sign-in loads Sanity any more.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server } from "node:http";
import Module from "node:module";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";

import authConfig from "../src/auth.config";
import { READ_TIMEOUT_MS } from "../src/cms/client";
import {
  callCustomerDoor,
  callHiringTestDoor,
  CmsFormError,
  cmsFormsConfigured,
  cmsJobApplicationUrl,
  FORM_TIMEOUT_MS,
  saveForm,
  saveJobApplication,
  sha256Hex,
  signFormRequest,
  UPLOAD_TIMEOUT_MS,
} from "../src/cms/forms";
import { sendGrievance } from "../src/components/customer/send-grievance";
import * as faceRules from "../src/components/assessment/face-rules";
import { rateLimit } from "../src/lib/rate-limit";

/* ------------------------------------------------------------------ */
/* A tiny test runner                                                  */
/* ------------------------------------------------------------------ */

let failures = 0;
let passes = 0;

function check(name: string, ok: boolean, detail = ""): void {
  if (ok) {
    passes += 1;
    console.log(`  ok    ${name}`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${name}${detail ? ` (${detail})` : ""}`);
  }
}

function same(name: string, actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  check(name, a === e, `got ${a}, expected ${e}`);
}

async function rejects(
  run: () => Promise<unknown>
): Promise<CmsFormError | Error | null> {
  try {
    await run();
    return null;
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

/* ------------------------------------------------------------------ */
/* A stand-in CMS                                                      */
/* ------------------------------------------------------------------ */

/** A made-up secret, for these checks only. */
const SECRET = "made-up-forms-secret-for-checks";
const BYPASS = "made-up-bypass";

type Seen = {
  path: string;
  headers: IncomingMessage["headers"];
  body: Buffer;
  signed: boolean;
};

const seen: Seen[] = [];
/** Answers to give, per path, in turn; the last one repeats. */
const script = new Map<
  string,
  Array<"drop" | "hang" | { status: number; body: unknown }>
>();

function signedRightly(headers: IncomingMessage["headers"], body: Buffer) {
  const timestamp = String(headers["x-cms-timestamp"] ?? "");
  const signature = String(headers["x-cms-signature"] ?? "");
  if (!/^\d{1,15}$/.test(timestamp) || !/^[0-9a-f]{64}$/.test(signature)) {
    return false;
  }
  if (Math.abs(Date.now() - Number(timestamp)) > 5 * 60 * 1000) return false;
  const bodyHash = createHash("sha256").update(body).digest("hex");
  const want = createHmac("sha256", SECRET)
    .update(`${timestamp}.${bodyHash}`)
    .digest();
  const got = Buffer.from(signature, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

function startStandIn(): Promise<Server> {
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      const path = req.url ?? "";
      const signed = signedRightly(req.headers, body);
      seen.push({ path, headers: req.headers, body, signed });
      const queue = script.get(path) ?? [];
      const next = queue.length > 1 ? queue.shift()! : queue[0];
      if (next === "drop") {
        req.socket.destroy();
        return;
      }
      if (next === "hang") return; // never answers
      if (!signed) {
        res.writeHead(401, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "unauthorised" }));
        return;
      }
      const answer = next ?? { status: 404, body: { ok: false } };
      res.writeHead(answer.status, { "content-type": "application/json" });
      res.end(JSON.stringify(answer.body));
    });
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve(server))
  );
}

const created = (reference = "ref-abc", outcome = "created") => ({
  status: 200,
  body: { ok: true, id: 42, reference, outcome },
});

/* ------------------------------------------------------------------ */
/* Multipart, read back                                                */
/* ------------------------------------------------------------------ */

type Part = { headers: string; body: Buffer };

function multipartParts(body: Buffer, contentType: string): Part[] {
  const match = /boundary=(.+)$/.exec(contentType);
  if (!match) return [];
  const delimiter = Buffer.from(`--${match[1]}`);
  const parts: Part[] = [];
  let at = body.indexOf(delimiter);
  while (at !== -1) {
    const start = at + delimiter.length;
    if (body.subarray(start, start + 2).toString() === "--") break;
    const next = body.indexOf(delimiter, start);
    if (next === -1) break;
    const raw = body.subarray(start + 2, next - 2); // drop CRLFs
    const split = raw.indexOf("\r\n\r\n");
    parts.push({
      headers: raw.subarray(0, split).toString(),
      body: raw.subarray(split + 4),
    });
    at = next;
  }
  return parts;
}

/* ------------------------------------------------------------------ */
/* The checks                                                          */
/* ------------------------------------------------------------------ */

async function checkSigning(): Promise<void> {
  console.log("Signing");
  const body = new TextEncoder().encode('{"fields":{"name":"Test"}}');
  const hash = createHash("sha256").update(body).digest("hex");
  same("the body hash is hex SHA-256", await sha256Hex(body), hash);
  same(
    "the signature is hex HMAC-SHA256 of `${timestamp}.${sha256(body)}`",
    await signFormRequest(SECRET, "1700000000000", body),
    createHmac("sha256", SECRET).update(`1700000000000.${hash}`).digest("hex")
  );
}

async function checkSettings(base: string): Promise<void> {
  console.log("Settings");
  delete process.env.CMS_FORMS_SECRET;
  process.env.CMS_URL = base;
  check("no secret: not configured", !cmsFormsConfigured());
  const before = seen.length;
  const error = await rejects(() => saveForm("contact", { name: "Test" }));
  check(
    "no secret: a save throws and nothing is sent",
    error instanceof CmsFormError &&
      error.message.includes("CMS_FORMS_SECRET") &&
      seen.length === before
  );
  process.env.CMS_FORMS_SECRET = SECRET;
  check("secret and address: configured", cmsFormsConfigured());
  process.env.CMS_URL = "http://cms.example.com";
  check(
    "a plain http address that is not this machine: not configured",
    !cmsFormsConfigured()
  );
  process.env.CMS_URL = base;
  same(
    "the careers email links to the entry in the CMS editor",
    cmsJobApplicationUrl("42"),
    `${base}/admin/collections/job-applications/42`
  );
}

async function checkFormDoor(): Promise<void> {
  console.log("Form doors");
  process.env.CMS_PROTECTION_BYPASS = BYPASS;
  script.set("/api/forms/contact", [created("ref-contact")]);
  const before = seen.length;
  const fields = {
    submittedAt: "2026-11-23T20:00:00.000Z",
    name: "Test Person",
    email: "test@example.com",
    phone: undefined,
    status: "new",
  };
  const saved = await saveForm("contact", fields);
  const sent = seen.slice(before);
  same("one request", sent.length, 1);
  const [request] = sent;
  same("to /api/forms/contact", request?.path, "/api/forms/contact");
  check("signed rightly", request?.signed === true);
  same(
    "carries the protection pass when set",
    request?.headers["x-vercel-protection-bypass"],
    BYPASS
  );
  same("sends JSON", request?.headers["content-type"], "application/json");
  same(
    'the body is {"fields": ...}, an unset field left out',
    JSON.parse(request?.body.toString() ?? "null"),
    {
      fields: {
        submittedAt: "2026-11-23T20:00:00.000Z",
        name: "Test Person",
        email: "test@example.com",
        status: "new",
      },
    }
  );
  same("the answer is read", saved, {
    id: "42",
    reference: "ref-contact",
    outcome: "created",
    retried: false,
  });

  delete process.env.CMS_PROTECTION_BYPASS;
  script.set("/api/forms/newsletter", [
    created("ref-news", "already-subscribed"),
  ]);
  const mark = seen.length;
  const news = await saveForm("newsletter", { email: "test@example.com" });
  check(
    "no protection pass header when it is not set",
    seen[mark]?.headers["x-vercel-protection-bypass"] === undefined
  );
  same(
    "the newsletter outcome is passed on",
    news.outcome,
    "already-subscribed"
  );

  script.set("/api/forms/grievance", [created("ref-gr")]);
  const g = seen.length;
  await saveForm("grievance", { ticketId: "GR-20261123-ABCD" }, "7");
  same(
    "a grievance carries customerId beside fields",
    JSON.parse(seen[g]?.body.toString() ?? "null"),
    { fields: { ticketId: "GR-20261123-ABCD" }, customerId: "7" }
  );
}

async function checkRetry(): Promise<void> {
  console.log("Retry");
  script.set("/api/forms/order", [
    { status: 500, body: { ok: false, error: "failed" } },
    created("PS-TEST-0001"),
  ]);
  let before = seen.length;
  const saved = await saveForm("order", { reference: "PS-TEST-0001" });
  const tries = seen.slice(before);
  same("a 5xx is tried once more", tries.length, 2);
  check(
    "both tries are signed",
    tries.every((t) => t.signed)
  );
  same("and the second answer is used", saved.reference, "PS-TEST-0001");
  check("and it says so", saved.retried === true);

  script.set("/api/forms/sample-request", ["drop", created("ref-sample")]);
  before = seen.length;
  const again = await saveForm("sample-request", { name: "Test" });
  same("no answer is tried once more", seen.length - before, 2);
  same("and the second answer is used", again.reference, "ref-sample");

  script.set("/api/forms/sills-enquiry", [
    { status: 503, body: { ok: false } },
  ]);
  before = seen.length;
  const twice = await rejects(() => saveForm("sills-enquiry", { name: "T" }));
  same("two 5xx: two tries only", seen.length - before, 2);
  check("and then it throws", twice instanceof CmsFormError);

  script.set("/api/forms/sills-enquiry", [
    { status: 504, body: { ok: false } },
    created("ref-sills"),
  ]);
  before = seen.length;
  const gateway = await rejects(() => saveForm("sills-enquiry", { name: "T" }));
  same(
    "a 504 is not tried again (the CMS may still be saving)",
    seen.length - before,
    1
  );
  check("and it throws", gateway instanceof CmsFormError);

  // The website's own time limit, made short for this check only.
  script.set("/api/forms/contact", ["hang", created("ref-late")]);
  const realSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = ((handler: () => void) =>
    realSetTimeout(handler, 200)) as unknown as typeof setTimeout;
  before = seen.length;
  let late: Error | null;
  try {
    late = await rejects(() => saveForm("contact", { name: "T" }));
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
  same(
    "no answer in time is not tried again (the CMS may still be saving)",
    seen.length - before,
    1
  );
  check(
    "and it throws",
    late instanceof CmsFormError && late.message.includes("no answer")
  );

  script.set("/api/forms/order", [
    { status: 503, body: { ok: false } },
    { status: 400, body: { ok: false, error: "invalid", field: "reference" } },
  ]);
  before = seen.length;
  const known = await saveForm("order", { reference: "PS-TEST-0002" });
  same(
    "an order whose second try finds its reference already saved is saved",
    known,
    { id: null, reference: "PS-TEST-0002", outcome: "created", retried: true }
  );
  same("after two tries", seen.length - before, 2);

  script.set("/api/forms/order", [
    { status: 400, body: { ok: false, error: "invalid", field: "reference" } },
  ]);
  const first = await rejects(() =>
    saveForm("order", { reference: "PS-TEST-0003" })
  );
  check(
    "but a first try refused on its reference throws",
    first instanceof CmsFormError && first.field === "reference"
  );

  script.set("/api/forms/where-to-buy-lead", [
    { status: 400, body: { ok: false, error: "invalid", field: "email" } },
  ]);
  before = seen.length;
  const invalid = await rejects(() =>
    saveForm("where-to-buy-lead", { email: "x" })
  );
  same("a 400 is not tried again", seen.length - before, 1);
  check(
    "a 400 throws, naming the field",
    invalid instanceof CmsFormError &&
      invalid.message.includes("email") &&
      invalid.status === 400 &&
      invalid.field === "email"
  );

  script.set("/api/forms/contact", [
    {
      status: 302,
      body: { ok: true, id: 1, reference: "r", outcome: "created" },
    },
  ]);
  before = seen.length;
  const moved = await rejects(() => saveForm("contact", { name: "T" }));
  same("a redirect is not followed or tried again", seen.length - before, 1);
  check("a redirect throws", moved instanceof CmsFormError);

  script.set("/api/forms/contact", [
    { status: 200, body: { ok: true, reference: "r", outcome: "created" } },
  ]);
  const shape = await rejects(() => saveForm("contact", { name: "T" }));
  check("an answer without an id throws", shape instanceof CmsFormError);

  process.env.CMS_FORMS_SECRET = "a-different-made-up-secret";
  script.set("/api/forms/contact", [created()]);
  before = seen.length;
  const refused = await rejects(() => saveForm("contact", { name: "T" }));
  check(
    "a wrong secret: refused with 401, not tried again, and it throws",
    refused instanceof CmsFormError &&
      refused.status === 401 &&
      seen.length - before === 1
  );
  process.env.CMS_FORMS_SECRET = SECRET;
}

async function checkCareersDoor(): Promise<void> {
  console.log("Careers door");
  script.set("/api/forms/job-application", [created("ref-job")]);
  const resumeBytes = new Uint8Array([
    0x25, 0x50, 0x44, 0x46, 0x0d, 0x0a, 0x00, 0xff,
  ]);
  const portfolioBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x2d, 0x2d]);
  const before = seen.length;
  const saved = await saveJobApplication(
    { firstName: "Test", lastName: "Person", status: "new" },
    { name: 'my "cv".pdf', type: "application/pdf", bytes: resumeBytes },
    { name: "work.png", type: "image/png; x=1", bytes: portfolioBytes }
  );
  const request = seen[before];
  same(
    "one request, to /api/forms/job-application",
    [seen.length - before, request?.path],
    [1, "/api/forms/job-application"]
  );
  check(
    "signed over the SHA-256 of the raw multipart body",
    request?.signed === true
  );
  const type = String(request?.headers["content-type"] ?? "");
  check(
    "sent as multipart/form-data",
    type.startsWith("multipart/form-data; boundary=")
  );
  const parts = multipartParts(request?.body ?? Buffer.alloc(0), type);
  same("three parts", parts.length, 3);
  const [fields, resume, portfolio] = parts;
  check(
    'the first is the text part "fields"',
    !!fields &&
      /name="fields"/.test(fields.headers) &&
      !/filename=/.test(fields.headers)
  );
  same(
    "it holds the fields as JSON",
    JSON.parse(fields?.body.toString() ?? "null"),
    {
      firstName: "Test",
      lastName: "Person",
      status: "new",
    }
  );
  check(
    'then the file part "resume", its name made safe',
    !!resume &&
      /name="resume"; filename="my %22cv%22.pdf"/.test(resume.headers) &&
      /Content-Type: application\/pdf/.test(resume.headers)
  );
  check(
    "with its bytes unchanged",
    !!resume && Buffer.compare(resume.body, Buffer.from(resumeBytes)) === 0
  );
  check(
    'then the file part "portfolio", an odd type sent as octet-stream',
    !!portfolio &&
      /name="portfolio"; filename="work.png"/.test(portfolio.headers) &&
      /Content-Type: application\/octet-stream/.test(portfolio.headers) &&
      Buffer.compare(portfolio.body, Buffer.from(portfolioBytes)) === 0
  );
  same("the answer is read", saved.reference, "ref-job");

  script.set("/api/forms/job-application", [created("ref-job", "duplicate")]);
  const mark = seen.length;
  const dup = await saveJobApplication(
    { firstName: "Test" },
    { name: "cv.pdf", type: "", bytes: resumeBytes },
    null
  );
  same("a duplicate is passed on", dup.outcome, "duplicate");
  check("from the first try", dup.retried === false);
  const two = multipartParts(
    seen[mark]?.body ?? Buffer.alloc(0),
    String(seen[mark]?.headers["content-type"] ?? "")
  );
  same("no portfolio: two parts", two.length, 2);
  check(
    "a file with no type is sent as octet-stream",
    /Content-Type: application\/octet-stream/.test(two[1]?.headers ?? "")
  );

  script.set("/api/forms/job-application", [
    "drop",
    created("ref-job", "duplicate"),
  ]);
  const again = await saveJobApplication(
    { firstName: "Test" },
    { name: "cv.pdf", type: "", bytes: resumeBytes },
    null
  );
  check(
    "a duplicate from the second try says so (the first may have saved it)",
    again.outcome === "duplicate" && again.retried === true
  );

  script.set("/api/forms/job-application", [
    { status: 400, body: { ok: false, error: "invalid", field: "resume" } },
  ]);
  const refused = await rejects(() =>
    saveJobApplication(
      { firstName: "Test" },
      { name: "cv.doc", type: "", bytes: resumeBytes },
      null
    )
  );
  check(
    "a CV refused by its bytes throws, naming the field resume",
    refused instanceof CmsFormError &&
      refused.status === 400 &&
      refused.field === "resume"
  );
}

async function checkCustomerDoors(): Promise<void> {
  console.log("Customer doors");
  script.set("/api/customers/sign-in", [
    {
      status: 200,
      body: {
        ok: true,
        customer: { id: 7, name: "Test", email: "t@example.com" },
      },
    },
  ]);
  const before = seen.length;
  const answer = await callCustomerDoor("sign-in", {
    email: "t@example.com",
    password: "made-up-password",
  });
  same("sign-in: the answer is passed on", answer, {
    ok: true,
    customer: { id: 7, name: "Test", email: "t@example.com" },
  });
  same(
    "sign-in: to /api/customers/sign-in",
    seen[before]?.path,
    "/api/customers/sign-in"
  );
  check("sign-in: signed rightly", seen[before]?.signed === true);

  script.set("/api/customers/sign-in", [{ status: 200, body: { ok: false } }]);
  same(
    "sign-in: {ok:false} is passed on",
    await callCustomerDoor("sign-in", {
      email: "x@example.com",
      password: "y",
    }),
    { ok: false }
  );
  script.set("/api/customers/grievance", [
    { status: 404, body: { ok: false } },
  ]);
  same(
    "grievance: a 404 with {ok:false} is not found",
    await callCustomerDoor("grievance", { customerId: "7", ticketId: "GR-X" }),
    { ok: false }
  );
  process.env.CMS_FORMS_SECRET = "a-different-made-up-secret";
  const refused = await rejects(() =>
    callCustomerDoor("profile", { customerId: "7" })
  );
  check(
    "a refused signature (401) throws, never read as {ok:false}",
    refused instanceof CmsFormError && refused.status === 401
  );
  process.env.CMS_FORMS_SECRET = SECRET;
}

/** A made-up customer id, shaped like every CMS id. */
const CUSTOMER = "0b6f3c1e-4d2a-4c8e-9f1a-2b3c4d5e6f70";

/** Runs some code with the routes' error log silenced. */
async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const realError = console.error;
  console.error = () => undefined;
  try {
    return await run();
  } finally {
    console.error = realError;
  }
}

async function checkGrievanceResent(): Promise<void> {
  console.log("A complaint sent again");
  const fields = {
    ticketId: "GR-20261123-AB12",
    subject: "Chipped edge",
    category: "Delivery",
    priority: "Medium",
    description: "The edge was chipped on arrival.",
    status: "Open",
    createdAt: "2026-11-23T20:00:00.000Z",
  };
  const readBack = (subject: string, description: string) => ({
    status: 200,
    body: {
      ok: true,
      grievance: {
        id: "9d1c2b3a-0000-4000-8000-000000000001",
        ticketId: fields.ticketId,
        customer: CUSTOMER,
        subject,
        description,
        status: "Open",
      },
    },
  });
  const refusedTicket = {
    status: 400,
    body: { ok: false, error: "invalid", field: "ticketId" },
  };

  script.set("/api/forms/grievance", [
    { status: 500, body: { ok: false, error: "failed" } },
    refusedTicket,
  ]);
  script.set("/api/customers/grievance", [
    readBack(fields.subject, fields.description),
  ]);
  let before = seen.length;
  let answer: unknown = null;
  const thrown = await rejects(async () => {
    answer = await saveForm("grievance", fields, CUSTOMER);
  });
  same(
    "a complaint whose second try finds its ticket already saved, with the same subject and description, is saved",
    [answer, thrown?.message ?? null],
    [{ id: null, reference: null, outcome: "created", retried: true }, null]
  );
  const asked = seen
    .slice(before)
    .find((s) => s.path === "/api/customers/grievance");
  same(
    "it reads the complaint back by the customer and the ticket",
    asked ? JSON.parse(asked.body.toString()) : null,
    { customerId: CUSTOMER, ticketId: fields.ticketId }
  );

  script.set("/api/forms/grievance", [
    { status: 503, body: { ok: false } },
    refusedTicket,
  ]);
  script.set("/api/customers/grievance", [
    readBack("Another complaint", fields.description),
  ]);
  const clash = await rejects(() => saveForm("grievance", fields, CUSTOMER));
  check(
    "a ticket number already used by a different complaint still fails",
    clash instanceof CmsFormError && clash.field === "ticketId"
  );

  script.set("/api/forms/grievance", ["drop", refusedTicket]);
  script.set("/api/customers/grievance", [
    readBack(fields.subject, "Another description"),
  ]);
  const otherText = await rejects(() =>
    saveForm("grievance", fields, CUSTOMER)
  );
  check(
    "a complaint with the same subject but another description still fails",
    otherText instanceof CmsFormError && otherText.field === "ticketId"
  );

  script.set("/api/forms/grievance", [
    { status: 502, body: { ok: false } },
    refusedTicket,
  ]);
  script.set("/api/customers/grievance", [
    { status: 404, body: { ok: false } },
  ]);
  const notFound = await rejects(() => saveForm("grievance", fields, CUSTOMER));
  check(
    "a ticket the customer's own complaints do not hold still fails",
    notFound instanceof CmsFormError && notFound.field === "ticketId"
  );

  script.set("/api/forms/grievance", [refusedTicket]);
  script.set("/api/customers/grievance", [
    readBack(fields.subject, fields.description),
  ]);
  before = seen.length;
  const first = await rejects(() => saveForm("grievance", fields, CUSTOMER));
  check(
    "a first try refused on its ticket still fails",
    first instanceof CmsFormError && first.field === "ticketId"
  );
  check(
    "and nothing is read back",
    seen.slice(before).every((s) => s.path !== "/api/customers/grievance")
  );
}

async function checkSessions(): Promise<void> {
  console.log("Sessions (auth.config.ts)");
  type JwtArgs = Parameters<typeof authConfig.callbacks.jwt>[0];
  const jwt = (args: {
    token: Record<string, unknown>;
    user?: { id: string };
  }) =>
    authConfig.callbacks.jwt({ account: null, ...args } as unknown as JwtArgs);

  const signedIn = await jwt({ token: { sub: "x" }, user: { id: CUSTOMER } });
  check(
    "a sign-in through the CMS gives a marked session with the CMS id",
    !!signedIn && signedIn.id === CUSTOMER && signedIn.src === "cms"
  );
  const later = await jwt({ token: { ...(signedIn ?? {}) } });
  check(
    "a marked session with a CMS id is kept",
    !!later && later.id === CUSTOMER && later.src === "cms"
  );
  const old = await jwt({ token: { id: CUSTOMER, sub: CUSTOMER } });
  same(
    "a session without the mark is ended, even when its id is shaped like a CMS id (Studio made such ids)",
    old,
    null
  );
  const oldShape = await jwt({ token: { id: "customer-abc123", src: "cms" } });
  same(
    "a session whose id is not shaped like a CMS id is ended",
    oldShape,
    null
  );
  const oddSignIn = await jwt({ token: {}, user: { id: "customer-abc123" } });
  same(
    "a sign-in with an id not shaped like a CMS id gives no session",
    oddSignIn,
    null
  );
}

async function checkGrievanceRoute(): Promise<void> {
  console.log("The complaint route");
  // The session read is replaced by a stand-in that gives one signed-in
  // customer; the real one needs Next itself.
  const authPath = join(process.cwd(), "src/auth.ts");
  const stub = new Module(authPath);
  stub.filename = authPath;
  stub.loaded = true;
  stub.exports = { auth: async () => ({ user: { id: CUSTOMER } }) };
  (Module as unknown as { _cache: Record<string, Module> })._cache[authPath] =
    stub;
  const route = await import("../src/app/api/customer/grievance/route");
  const send = () =>
    quietly(() =>
      route.POST(
        new Request("http://localhost/api/customer/grievance", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            subject: "Chipped edge",
            description: "The edge was chipped on arrival.",
          }),
        })
      )
    );

  script.set("/api/forms/grievance", [
    { status: 400, body: { ok: false, error: "invalid", field: "customerId" } },
  ]);
  const unknown = await send();
  same(
    "a customer the CMS does not know (any more) is answered 401",
    unknown.status,
    401
  );

  script.set("/api/forms/grievance", [
    { status: 400, body: { ok: false, error: "invalid", field: "subject" } },
  ]);
  same("any other refusal is still a 500", (await send()).status, 500);

  script.set("/api/forms/grievance", [created("ref-gr-route")]);
  const ok = await send();
  same("a saved complaint is a 200", ok.status, 200);
}

async function checkGrievancePage(): Promise<void> {
  console.log("The complaint page (NewGrievanceForm)");
  const draft = {
    subject: "Chipped edge",
    category: "Delivery",
    priority: "Medium",
    description: "The edge was chipped on arrival.",
  };
  /** Sends the draft against one made-up answer of the route. */
  const sendWith = async (answer: Response) => {
    const signOuts: unknown[] = [];
    const asked: string[] = [];
    const sent = await sendGrievance(
      draft,
      async (options) => {
        signOuts.push(options);
      },
      async (input) => {
        asked.push(String(input));
        return answer;
      }
    ).catch(() => ({ kind: "threw" }));
    return { sent, signOuts, asked };
  };

  // A body that is not JSON: reading it would throw.
  const refused = new Response("not json", { status: 401 });
  const signedOut = await sendWith(refused);
  same(
    "a 401 from the complaint route signs the customer out and sends him to the sign-in page",
    [signedOut.sent, signedOut.signOuts],
    [{ kind: "signed-out" }, [{ callbackUrl: "/customer/login" }]]
  );
  check("and the 401's body is not read", !refused.bodyUsed);
  same("the complaint page sends to the complaint route", signedOut.asked, [
    "/api/customer/grievance",
  ]);

  const failed = await sendWith(
    Response.json({ error: "Could not submit." }, { status: 500 })
  );
  same(
    "any other refusal shows its message and does not sign out",
    [failed.sent, failed.signOuts.length],
    [{ kind: "error", message: "Could not submit." }, 0]
  );
  const saved = await sendWith(
    Response.json({ success: true, ticketId: "GR-20261123-AB12" })
  );
  same(
    "a saved complaint does not sign out",
    [saved.sent, saved.signOuts.length],
    [{ kind: "saved" }, 0]
  );

  const form = readFileSync(
    join(process.cwd(), "src/components/customer/NewGrievanceForm.tsx"),
    "utf8"
  );
  check(
    "the complaint page sends through sendGrievance with next-auth's signOut",
    /import \{ signOut \} from "next-auth\/react";/.test(form) &&
      /await sendGrievance\([^)]*,\s*signOut\s*\)/.test(form) &&
      !/fetch\(/.test(form)
  );
}

async function checkCareersRoute(): Promise<void> {
  console.log("The careers route");
  // The route also loads the content reads, which need these two names
  // set; made-up values, nothing is read here.
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ??= "madeup0";
  process.env.NEXT_PUBLIC_SANITY_DATASET ??= "made-up";
  const route = await import("../src/app/api/careers/apply/route");
  let visitor = 0;
  const apply = async (extra: Record<string, string> = {}) => {
    visitor += 1;
    const form = new FormData();
    const fields = {
      firstName: "Test",
      lastName: "Person",
      email: "test@example.com",
      phone: "0000000000",
      ...extra,
    };
    for (const [name, value] of Object.entries(fields)) form.set(name, value);
    form.set(
      "resume",
      new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "cv.pdf", {
        type: "application/pdf",
      })
    );
    const response = await quietly(() =>
      route.POST(
        new NextRequest("http://localhost/api/careers/apply", {
          method: "POST",
          body: form,
          headers: { "x-forwarded-for": `203.0.113.${visitor}` },
        })
      )
    );
    const body = (await response.json()) as { error?: string };
    return { status: response.status, error: body.error };
  };
  const LINK_MESSAGE =
    "Portfolio link must be a valid URL starting with http:// or https://.";
  const sentFields = (mark: number): Record<string, unknown> | null => {
    const request = seen
      .slice(mark)
      .find((s) => s.path === "/api/forms/job-application");
    if (!request) return null;
    const parts = multipartParts(
      request.body,
      String(request.headers["content-type"] ?? "")
    );
    return JSON.parse(parts[0]?.body.toString() ?? "null");
  };

  // 20 + 478 + 2 = 500 characters as pasted; the space makes it 502.
  const longLink = `https://example.com/${"a".repeat(478)} b`;
  script.set("/api/forms/job-application", [
    { status: 400, body: { ok: false, error: "invalid", field: "resume" } },
  ]);
  let mark = seen.length;
  const long = await apply({ portfolioUrl: longLink });
  same(
    "a portfolio link over 500 characters once its spaces are %20 is refused with the link's message, not cut",
    long,
    { status: 400, error: LINK_MESSAGE }
  );
  same("and nothing is sent to the CMS", seen.length - mark, 0);

  // 20 + 476 + 2 = 498 characters as pasted; the space makes it 500.
  mark = seen.length;
  await apply({ portfolioUrl: `https://example.com/${"a".repeat(476)} b` });
  const whole = `https://example.com/${"a".repeat(476)}%20b`;
  same(
    "a link of exactly 500 characters once its spaces are %20 is sent whole",
    [sentFields(mark)?.portfolioUrl, whole.length],
    [whole, 500]
  );

  const refusal = async (field: string) => {
    script.set("/api/forms/job-application", [
      { status: 400, body: { ok: false, error: "invalid", field } },
    ]);
    return apply();
  };
  same(
    "a CMS refusal of the applicant's email is a 400 with the email message",
    await refusal("email"),
    { status: 400, error: "A valid email address is required." }
  );
  same(
    "a CMS refusal of the CV is a 400 with the CV message",
    await refusal("resume"),
    { status: 400, error: "Resume must be a PDF, DOC, or DOCX file." }
  );
  for (const field of [
    "firstName",
    "lastName",
    "phone",
    "address",
    "currentLocation",
    "age",
    "totalExperience",
    "department",
    "appliedFor",
    "comments",
    "portfolio",
    "portfolioUrl",
  ]) {
    const answer = await refusal(field);
    check(
      `a CMS refusal of the applicant's own field ${field} is a 400`,
      answer.status === 400,
      `got ${answer.status}`
    );
  }
  for (const field of ["fields", "body", "status", "submittedAt"]) {
    same(
      `a CMS refusal of ${field}, not the applicant's to fix, is the usual 500`,
      await refusal(field),
      { status: 500, error: "Something went wrong. Please try again later." }
    );
  }
}

function checkTimeLimits(): void {
  console.log("Time limits of the server code that waits on the CMS");
  const limits: Array<[string, number]> = [
    ["src/app/api/contact/submit/route.ts", 60],
    ["src/app/api/order/submit/route.ts", 60],
    ["src/app/api/sample-request/submit/route.ts", 60],
    ["src/app/api/sills-enquiry/route.ts", 60],
    ["src/app/api/where-to-buy/lead/route.ts", 60],
    ["src/app/api/newsletter/subscribe/route.ts", 60],
    ["src/app/api/customer/grievance/route.ts", 110],
    ["src/app/api/careers/apply/route.ts", 150],
    ["src/app/api/auth/[...nextauth]/route.ts", 60],
    ["src/app/customer/dashboard/page.tsx", 60],
    ["src/app/customer/profile/page.tsx", 60],
    ["src/app/customer/grievance/page.tsx", 60],
    ["src/app/customer/grievance/[ticketId]/page.tsx", 60],
  ];
  const declared = (file: string) => {
    const source = readFileSync(join(process.cwd(), file), "utf8");
    const match = /^export const maxDuration = (\d+);$/m.exec(source);
    return match ? Number(match[1]) : null;
  };
  for (const [file, seconds] of limits) {
    same(`${file} may run ${seconds} seconds`, declared(file), seconds);
  }

  // The longest each one may wait on the CMS, in seconds, from the time
  // limits of src/cms: a read is tried once; a door is tried at most
  // twice, the first try ending before its limit.
  const read = READ_TIMEOUT_MS / 1000;
  const door = (2 * FORM_TIMEOUT_MS) / 1000;
  const upload = (2 * UPLOAD_TIMEOUT_MS) / 1000;
  const SPARE = 10;
  const waits: Array<[string, string, number]> = [
    ["src/app/api/contact/submit/route.ts", "its form door", door],
    ["src/app/api/order/submit/route.ts", "its form door", door],
    ["src/app/api/sample-request/submit/route.ts", "its form door", door],
    ["src/app/api/sills-enquiry/route.ts", "its form door", door],
    ["src/app/api/where-to-buy/lead/route.ts", "its form door", door],
    ["src/app/api/newsletter/subscribe/route.ts", "its form door", door],
    [
      "src/app/api/customer/grievance/route.ts",
      "the complaint door and the read back",
      2 * door,
    ],
    [
      "src/app/api/careers/apply/route.ts",
      "the role look-up and the careers door",
      read + upload,
    ],
    ["src/app/api/auth/[...nextauth]/route.ts", "the sign-in door", door],
    ["src/app/customer/dashboard/page.tsx", "its customer door", door],
    ["src/app/customer/profile/page.tsx", "its customer door", door],
    ["src/app/customer/grievance/page.tsx", "its customer door", door],
    [
      "src/app/customer/grievance/[ticketId]/page.tsx",
      "its customer door",
      door,
    ],
  ];
  for (const [file, what, seconds] of waits) {
    const limit = declared(file);
    check(
      `${file} may run at least ${SPARE} seconds longer than ${what} may take (${seconds} s)`,
      limit !== null && limit >= seconds + SPARE,
      `its limit is ${limit}`
    );
  }
  same(
    "the middleware (edge) sets no time limit",
    declared("src/middleware.ts"),
    null
  );
}

function checkImports(): void {
  console.log(
    "No Sanity left in the forms, the sign-in and the customer pages"
  );
  const files = [
    "src/app/api/contact/submit/route.ts",
    "src/app/api/order/submit/route.ts",
    "src/app/api/sample-request/submit/route.ts",
    "src/app/api/sills-enquiry/route.ts",
    "src/app/api/where-to-buy/lead/route.ts",
    "src/app/api/careers/apply/route.ts",
    "src/app/api/newsletter/subscribe/route.ts",
    "src/app/api/customer/grievance/route.ts",
    "src/auth.config.ts",
    "src/app/customer/dashboard/page.tsx",
    "src/app/customer/profile/page.tsx",
    "src/app/customer/grievance/page.tsx",
    "src/app/customer/grievance/[ticketId]/page.tsx",
    "src/app/api/cdn/[...path]/route.ts",
  ];
  for (const file of files) {
    const source = readFileSync(join(process.cwd(), file), "utf8");
    check(
      `${file} loads no Sanity module`,
      !/from\s+["'](@sanity\/|@\/sanity\/|next-sanity)/.test(source)
    );
  }
  const careers = readFileSync(
    join(process.cwd(), "src/app/api/careers/apply/route.ts"),
    "utf8"
  );
  check(
    "the careers email carries no Sanity link",
    !/sanity\.(studio|io)/.test(careers)
  );
  check("/studio is gone", !existsSync(join(process.cwd(), "src/app/studio")));
  check(
    "sanity.config.ts is gone",
    !existsSync(join(process.cwd(), "sanity.config.ts"))
  );
}

/* ------------------------------------------------------------------ */
/* The hiring test (/careers/assessment)                               */
/* ------------------------------------------------------------------ */

async function checkHiringTest(): Promise<void> {
  console.log("The hiring test");
  const PLAN = {
    sections: ["Logic", "English"],
    questionsPerSection: 10,
    minutesPerSection: 8,
    strikesAllowed: 3,
    camera: true,
  };
  const RUNNING = { status: "in-progress", strikes: 0 };
  const sent = (index: number) =>
    JSON.parse(seen[index]?.body.toString() ?? "null") as Record<
      string,
      unknown
    >;

  // The caller.
  script.set("/api/hiring-test/check", [
    { status: 200, body: { ok: true, plan: PLAN } },
  ]);
  let before = seen.length;
  same(
    "the door's answer is passed on",
    await callHiringTestDoor("check", { token: "K7QM-2XRP-9DHT" }),
    { kind: "answer", body: { ok: true, plan: PLAN } }
  );
  same(
    "to /api/hiring-test/check",
    seen[before]?.path,
    "/api/hiring-test/check"
  );
  check("signed rightly", seen[before]?.signed === true);
  script.set("/api/hiring-test/check", [
    { status: 200, body: { ok: false, reason: "token" } },
  ]);
  same(
    "a token that cannot start a test is an answer, not a failure",
    await callHiringTestDoor("check", { token: "x" }),
    { kind: "answer", body: { ok: false, reason: "token" } }
  );
  script.set("/api/hiring-test/start", [
    {
      status: 400,
      body: { ok: false, error: "invalid", field: "candidate.email" },
    },
  ]);
  same(
    "a refused value names its field",
    await callHiringTestDoor("start", {}),
    { kind: "invalid", field: "candidate.email" }
  );
  process.env.CMS_FORMS_SECRET = "a-different-made-up-secret";
  const refused = await rejects(() => callHiringTestDoor("state", {}));
  check(
    "a refused signature (401) throws",
    refused instanceof CmsFormError && refused.status === 401
  );
  process.env.CMS_FORMS_SECRET = SECRET;

  // The route, called as it is.
  const route = await import("../src/app/api/hiring-test/[action]/route");
  let visitor = 0;
  const post = async (
    action: string,
    body: unknown,
    options: { cookie?: string; origin?: string | null; ip?: string } = {}
  ) => {
    visitor += 1;
    const headers: Record<string, string> = {
      host: "localhost",
      "content-type": "application/json",
      "x-forwarded-for": options.ip ?? `198.51.100.${visitor}`,
    };
    if (options.origin !== null) {
      headers.origin = options.origin ?? "http://localhost";
    }
    if (options.cookie) headers.cookie = `ps_test_session=${options.cookie}`;
    const response = await quietly(() =>
      route.POST(
        new NextRequest(`http://localhost/api/hiring-test/${action}`, {
          method: "POST",
          body: typeof body === "string" ? body : JSON.stringify(body),
          headers,
        }),
        { params: Promise.resolve({ action }) }
      )
    );
    return {
      status: response.status,
      body: (await response.json()) as Record<string, unknown>,
      cookie: response.headers.get("set-cookie") ?? "",
      cache: response.headers.get("cache-control"),
      retryAfter: response.headers.get("retry-after"),
    };
  };

  before = seen.length;
  same(
    "another site's page is refused (403)",
    (await post("check", { token: "x" }, { origin: "https://example.com" }))
      .status,
    403
  );
  same(
    "a call that names no origin is refused (403)",
    (await post("check", { token: "x" }, { origin: null })).status,
    403
  );
  same(
    "an unknown action is not found (404)",
    (await post("marks", {})).status,
    404
  );
  same(
    "a body that is not JSON is refused (400)",
    (await post("check", "not json")).status,
    400
  );
  same(
    "a body that is too large is refused (400)",
    (await post("answer", { question: 1, option: 0, filler: "x".repeat(5000) }))
      .status,
    400
  );
  same("none of those reached the CMS", seen.length, before);

  // check: a usable token sets the session key the test will use.
  script.set("/api/hiring-test/check", [
    { status: 200, body: { ok: true, plan: PLAN } },
  ]);
  before = seen.length;
  const checked = await post("check", { token: "K7QM-2XRP-9DHT", score: 40 });
  same("check: the plan is passed on", checked.body, { ok: true, plan: PLAN });
  same("check: never cached", checked.cache, "no-store");
  same("check: the CMS is sent the token only", sent(before), {
    token: "K7QM-2XRP-9DHT",
  });
  const session = /ps_test_session=([0-9a-f]{64});/.exec(checked.cookie)?.[1];
  check("check: a session key of 64 hex is set in a cookie", Boolean(session));
  check(
    "the cookie cannot be read by the page's scripts, goes to no other site, and only to this route",
    /HttpOnly/i.test(checked.cookie) &&
      /SameSite=strict/i.test(checked.cookie) &&
      /Path=\/api\/hiring-test/i.test(checked.cookie)
  );
  check(
    "check: the answer does not hold the key",
    !JSON.stringify(checked.body).includes(session ?? "?")
  );
  script.set("/api/hiring-test/check", [
    { status: 200, body: { ok: false, reason: "token" } },
  ]);
  const unknown = await post("check", { token: "nope" });
  same("check: a token that cannot start is told so", unknown.body, {
    ok: false,
    reason: "token",
  });
  same("check: and gets no key", unknown.cookie, "");

  // start: the key from the cookie, never one the page sends.
  script.set("/api/hiring-test/start", [
    { status: 200, body: { ok: true, state: RUNNING } },
  ]);
  before = seen.length;
  const candidate = { fullName: "Test Person", email: "t@example.com" };
  const started = await post(
    "start",
    {
      token: "K7QM-2XRP-9DHT",
      candidate,
      consent: true,
      shown: PLAN,
      session: "f".repeat(64),
      strikes: 0,
    },
    { cookie: session }
  );
  same("start: the state is passed on", started.body, {
    ok: true,
    state: RUNNING,
  });
  same(
    "start: the CMS is sent the token, the cookie's key, the details, the consent and the rules the page showed, nothing else",
    sent(before),
    {
      token: "K7QM-2XRP-9DHT",
      session,
      candidate,
      consent: true,
      shown: PLAN,
    }
  );
  check(
    "start: the same key is kept",
    started.cookie.includes(`ps_test_session=${session};`)
  );
  script.set("/api/hiring-test/start", [
    { status: 200, body: { ok: false, reason: "rules-changed" } },
  ]);
  same(
    "start: rules changed since the page showed them are told to the page",
    (
      await post(
        "start",
        { token: "K7QM-2XRP-9DHT", candidate, consent: true, shown: PLAN },
        { cookie: session }
      )
    ).body,
    { ok: false, reason: "rules-changed" }
  );

  // start: a browser that did not keep the key starts nothing.
  before = seen.length;
  const noKey = await post("start", {
    token: "K7QM-2XRP-9DHT",
    candidate,
    consent: true,
    shown: PLAN,
  });
  same(
    "start: without the key from the cookie nothing starts, and the page is told why",
    noKey.body,
    { ok: false, reason: "cookies" }
  );
  same("start: no key is made then", noKey.cookie, "");
  same(
    "start: and the CMS is not asked, so the token stays unused",
    seen.length,
    before
  );

  // In the test: nothing without the cookie; only the named values go on.
  before = seen.length;
  same(
    "state: a browser that holds no test is told so",
    (await post("state", {})).body,
    { ok: false, reason: "session" }
  );
  same(
    "state: a cookie that is not a key counts as none",
    (await post("state", {}, { cookie: "not-a-key" })).body,
    { ok: false, reason: "session" }
  );
  same("state: neither reached the CMS", seen.length, before);
  script.set("/api/hiring-test/answer", [
    { status: 200, body: { ok: true, saved: true } },
  ]);
  const saved = await post(
    "answer",
    { question: 3, option: null, session: "f".repeat(64), correct: 1 },
    { cookie: session }
  );
  same("answer: the answer is passed on", saved.body, {
    ok: true,
    saved: true,
  });
  same(
    "answer: the CMS is sent the cookie's key, the question and the choice only",
    sent(before),
    {
      session,
      question: 3,
      option: null,
    }
  );
  script.set("/api/hiring-test/event", [
    { status: 200, body: { ok: true, strikes: 1 } },
  ]);
  before = seen.length;
  const reportId = "0123456789abcdef0123456789abcdef";
  await post(
    "event",
    { kind: "tab-hidden", id: reportId, strikes: 0 },
    { cookie: session }
  );
  same(
    "event: the CMS is sent the key, the kind and the report's own id, nothing else",
    sent(before),
    { session, kind: "tab-hidden", id: reportId }
  );

  // A test running in this browser is not replaced by a new token.
  script.set("/api/hiring-test/state", [
    { status: 200, body: { ok: true, state: RUNNING } },
  ]);
  script.set("/api/hiring-test/check", [
    { status: 200, body: { ok: true, plan: PLAN } },
  ]);
  before = seen.length;
  const again = await post(
    "check",
    { token: "ANOT-HERT-KN22" },
    { cookie: session }
  );
  same("check: a test already running here is gone back to", again.body, {
    ok: false,
    reason: "running",
  });
  same("check: and its key is left alone", again.cookie, "");
  same(
    "check: the new token was not looked at",
    seen.slice(before).map((call) => call.path),
    ["/api/hiring-test/state"]
  );
  script.set("/api/hiring-test/state", [
    {
      status: 200,
      body: { ok: true, state: { status: "finished", endedBy: "clock" } },
    },
  ]);
  const next = await post(
    "check",
    { token: "ANOT-HERT-KN22" },
    { cookie: session }
  );
  const nextKey = /ps_test_session=([0-9a-f]{64});/.exec(next.cookie)?.[1];
  check(
    "check: after a finished test, the next candidate gets a new key",
    next.body.ok === true && Boolean(nextKey) && nextKey !== session
  );

  // The CMS cannot be reached.
  script.set("/api/hiring-test/finish", ["drop"]);
  const down = await post("finish", {}, { cookie: session });
  same("the CMS cannot be reached: 502", down.status, 502);
  same("the CMS cannot be reached: said plainly", down.body, {
    ok: false,
    reason: "unavailable",
  });
  script.set("/api/hiring-test/photo", [
    { status: 400, body: { ok: false, error: "invalid", field: "image" } },
  ]);
  const badPhoto = await post("photo", { image: "!" }, { cookie: session });
  same(
    "a refused value: 400 with its field",
    [badPhoto.status, badPhoto.body],
    [400, { ok: false, error: "invalid", field: "image" }]
  );

  // A photo says what it is of, and that is passed on with it.
  script.set("/api/hiring-test/photo", [
    { status: 200, body: { ok: true, kept: true } },
  ]);
  const beforeScreen = seen.length;
  await post(
    "photo",
    { image: "AAAA", of: "screen", more: 1 },
    { cookie: session }
  );
  const screenSent = JSON.parse(
    Buffer.from(seen[seen.length - 1].body).toString("utf8")
  ) as Record<string, unknown>;
  same(
    "a photo of the screen is passed on as one, with nothing else from the page",
    [
      seen.length - beforeScreen,
      screenSent.image,
      screenSent.of,
      "more" in screenSent,
    ],
    [1, "AAAA", "screen", false]
  );
  const largePhoto = await post(
    "photo",
    { image: "A".repeat(700 * 1024), of: "screen" },
    { cookie: session }
  );
  const tooLargePhoto = await post(
    "photo",
    { image: "A".repeat(830 * 1024), of: "screen" },
    { cookie: session }
  );
  same(
    "a photo of the screen of 700 KB is taken, one past the limit is not",
    [largePhoto.status, tooLargePhoto.status],
    [200, 400]
  );

  // Typing a token, and starting, are limited per address: 300 of each
  // in ten minutes, each on its own count, and apart from the calls of a
  // test that is running.
  script.set("/api/hiring-test/check", [
    { status: 200, body: { ok: false, reason: "token" } },
  ]);
  script.set("/api/hiring-test/start", [
    { status: 200, body: { ok: false, reason: "token" } },
  ]);
  script.set("/api/hiring-test/state", [
    { status: 200, body: { ok: true, state: RUNNING } },
  ]);
  const start = { token: "x", candidate, consent: true, shown: PLAN };
  const typing = "198.51.100.250";
  let taken = 0;
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const reply = await post("check", { token: "x" }, { ip: typing });
    if (reply.status === 200) taken += 1;
  }
  same(
    "300 tokens typed from one address in ten minutes are looked at",
    taken,
    300
  );
  before = seen.length;
  const tooMany = await post("check", { token: "x" }, { ip: typing });
  same(
    "the 301st is refused (429)",
    [tooMany.status, tooMany.body],
    [429, { ok: false, reason: "too-many" }]
  );
  check(
    "and is told when to try again, within the ten minutes",
    Number(tooMany.retryAfter) >= 1 && Number(tooMany.retryAfter) <= 600,
    `Retry-After ${tooMany.retryAfter}`
  );
  same("and does not reach the CMS", seen.length, before);
  same(
    "people still typing tokens do not use up the tries of those ready to start",
    (await post("start", start, { ip: typing, cookie: session })).status,
    200
  );
  same(
    "nor the calls of a test that is running",
    (await post("state", {}, { ip: typing, cookie: session })).status,
    200
  );
  const starting = "198.51.100.251";
  taken = 0;
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const reply = await post("start", start, { ip: starting, cookie: session });
    if (reply.status === 200) taken += 1;
  }
  same("300 starts from one address in ten minutes are passed on", taken, 300);
  same(
    "the 301st start is refused (429)",
    (await post("start", start, { ip: starting, cookie: session })).status,
    429
  );
  same(
    "and a token can still be typed from that address",
    (await post("check", { token: "x" }, { ip: starting })).status,
    200
  );
  same(
    "another address is not held back by either",
    (await post("check", { token: "x" }, { ip: "198.51.100.252" })).status,
    200
  );

  // The cookie that holds the key.
  const { sessionCookie } = await import("../src/lib/hiring-test-session");
  const setCookieFor = (secure: boolean): string => {
    const res = NextResponse.json({});
    res.cookies.set({ ...sessionCookie(secure), value: "k" });
    return res.headers.get("set-cookie") ?? "";
  };
  const live = setCookieFor(true);
  check(
    "on the live site the cookie belongs to this host alone: the __Host- name, HTTPS only, the whole host, no Domain",
    /^__Host-ps_test_session=k;/.test(live) &&
      /; Secure(;|$)/i.test(live) &&
      /; Path=\/(;|$)/i.test(live) &&
      !/Domain=/i.test(live),
    live
  );
  check(
    "there too the page's scripts cannot read it and no other site is sent it",
    /; HttpOnly(;|$)/i.test(live) && /; SameSite=strict(;|$)/i.test(live),
    live
  );
  check(
    "it lasts 12 hours, longer than any test",
    /; Max-Age=43200(;|$)/i.test(live),
    live
  );
  const local = setCookieFor(false);
  check(
    "on this machine (no HTTPS) it has the plain name, for the test's route only",
    /^ps_test_session=k;/.test(local) &&
      /; Path=\/api\/hiring-test(;|$)/i.test(local) &&
      !/; Secure/i.test(local) &&
      /; HttpOnly(;|$)/i.test(local),
    local
  );
  // The moment it runs out is the one thing that differs between two cookies.
  const shapeOf = (cookie: string): string =>
    cookie.replace(/=[0-9a-f]{64};/, "=k;").replace(/ Expires=[^;]+;/i, "");
  same(
    "the route sets the cookie as that rule gives it",
    shapeOf(checked.cookie),
    shapeOf(local)
  );
  const routeSource = readFileSync(
    join(process.cwd(), "src/app/api/hiring-test/[action]/route.ts"),
    "utf8"
  );
  check(
    "and by whether it runs as the live site",
    routeSource.includes('sessionCookie(process.env.NODE_ENV === "production")')
  );

  // The page loads no analytics and no advertising tags.
  const { NO_TAGS_GUARD_JS, noTagsOn } = await import("../src/lib/no-tags");
  check(
    "the test's page is one that loads no tags, with or without a slash at its end",
    noTagsOn("/careers/assessment") && noTagsOn("/careers/assessment/")
  );
  check(
    "no other page is",
    ["/", "/careers", "/careers/", "/careers/assessment/x", "", null].every(
      (path) => !noTagsOn(path)
    )
  );
  const guard = new Function("w", `return ${NO_TAGS_GUARD_JS}`) as (w: {
    location: { pathname: string };
  }) => boolean;
  same(
    "Tag Manager's snippet asks the same question of the address",
    [
      "/careers/assessment",
      "/careers/assessment/",
      "/careers",
      "/",
      "/careers/assessment/x",
    ].map((pathname) => guard({ location: { pathname } })),
    [true, true, false, false, false]
  );
  const layoutSource = readFileSync(
    join(process.cwd(), "src/app/layout.tsx"),
    "utf8"
  );
  check(
    "and stops at its first line there, before anything is loaded",
    layoutSource.includes(
      "(function(w,d,s,l,i){if(${NO_TAGS_GUARD_JS})return;w[l]=w[l]||[]"
    )
  );
  check(
    "the layout loads Google Analytics and the Meta Pixel only through the parts that leave themselves out",
    !/connect\.facebook\.net|googletagmanager\.com\/gtag/.test(layoutSource) &&
      layoutSource.includes("<GoogleAnalytics ") &&
      layoutSource.includes("<MetaPixel />")
  );
  for (const file of [
    "src/components/global/GoogleAnalytics.tsx",
    "src/components/global/MetaPixel.tsx",
  ]) {
    const source = readFileSync(join(process.cwd(), file), "utf8");
    check(
      `${file} leaves itself out on those pages`,
      /noTagsOn\(pathname\)/.test(source)
    );
  }

  // Only a computer can take the test.
  const { browserCanRunTest } =
    await import("../src/components/assessment/invigilation");
  type Device = {
    name: string;
    runs: boolean;
    fullScreen?: boolean;
    userAgent: string;
    saysMobile?: boolean;
    touchPoints: number;
    finePointer: boolean;
    hover: boolean;
  };
  const CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0";
  const SAFARI = "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6";
  const DEVICES: Device[] = [
    {
      name: "a Windows laptop",
      runs: true,
      userAgent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36`,
      saysMobile: false,
      touchPoints: 0,
      finePointer: true,
      hover: true,
    },
    {
      name: "a Windows laptop with a touch screen",
      runs: true,
      userAgent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36 Edg/131.0.0.0`,
      saysMobile: false,
      touchPoints: 10,
      finePointer: true,
      hover: true,
    },
    {
      name: "a MacBook",
      runs: true,
      userAgent: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${SAFARI} Safari/605.1.15`,
      touchPoints: 0,
      finePointer: true,
      hover: true,
    },
    {
      name: "a desktop with no mouse plugged in",
      runs: true,
      userAgent: `Mozilla/5.0 (X11; Linux x86_64) ${CHROME} Safari/537.36`,
      saysMobile: false,
      touchPoints: 0,
      finePointer: false,
      hover: false,
    },
    {
      name: "a computer whose browser has no full screen",
      runs: false,
      fullScreen: false,
      userAgent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36`,
      saysMobile: false,
      touchPoints: 0,
      finePointer: true,
      hover: true,
    },
    {
      name: "an Android phone that says it is one",
      runs: false,
      userAgent: `Mozilla/5.0 (X11; Linux x86_64) ${CHROME} Safari/537.36`,
      saysMobile: true,
      touchPoints: 5,
      finePointer: true,
      hover: true,
    },
    {
      name: "an Android phone, by its browser's name alone",
      runs: false,
      userAgent:
        "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
      touchPoints: 0,
      finePointer: true,
      hover: true,
    },
    {
      name: "an Android phone set to ask for the desktop site",
      runs: false,
      userAgent: `Mozilla/5.0 (X11; Linux x86_64) ${CHROME} Safari/537.36`,
      saysMobile: false,
      touchPoints: 5,
      finePointer: false,
      hover: false,
    },
    {
      name: "an Android tablet",
      runs: false,
      userAgent: `Mozilla/5.0 (Linux; Android 10; K) ${CHROME} Safari/537.36`,
      saysMobile: false,
      touchPoints: 10,
      finePointer: true,
      hover: true,
    },
    {
      name: "an iPad that says it is a Mac",
      runs: false,
      userAgent: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${SAFARI} Safari/605.1.15`,
      touchPoints: 5,
      finePointer: false,
      hover: false,
    },
    {
      name: "an iPhone",
      runs: false,
      fullScreen: false,
      userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) ${SAFARI} Mobile/15E148 Safari/604.1`,
      touchPoints: 5,
      finePointer: false,
      hover: false,
    },
  ];
  const world = globalThis as Record<string, unknown>;
  const real = {
    navigator: Object.getOwnPropertyDescriptor(world, "navigator"),
    document: Object.getOwnPropertyDescriptor(world, "document"),
    window: Object.getOwnPropertyDescriptor(world, "window"),
  };
  const stand = (name: keyof typeof real, value: unknown) =>
    Object.defineProperty(world, name, {
      value,
      configurable: true,
      writable: true,
    });
  try {
    for (const device of DEVICES) {
      stand("navigator", {
        userAgent: device.userAgent,
        maxTouchPoints: device.touchPoints,
        ...(device.saysMobile === undefined
          ? {}
          : { userAgentData: { mobile: device.saysMobile } }),
      });
      stand("document", {
        fullscreenEnabled: device.fullScreen !== false,
        documentElement:
          device.fullScreen === false
            ? {}
            : { requestFullscreen: () => Promise.resolve() },
      });
      stand("window", {
        matchMedia: (query: string) => ({
          matches:
            (query === "(any-pointer: fine)" && device.finePointer) ||
            (query === "(any-hover: hover)" && device.hover),
        }),
      });
      same(
        `${device.name} ${device.runs ? "can take the test" : "is asked to use a computer"}`,
        browserCanRunTest(),
        device.runs
      );
    }
  } finally {
    for (const name of ["navigator", "document", "window"] as const) {
      const was = real[name];
      if (was) Object.defineProperty(world, name, was);
      else delete world[name];
    }
  }

  // What a candidate is told before they agree.
  const notice = await import("../src/components/assessment/notice");
  const policySource = readFileSync(
    join(process.cwd(), "src/app/(site)/privacy/page.tsx"),
    "utf8"
  );
  const withCamera = notice.whatIsKept(true).join(" | ");
  const noCamera = notice.whatIsKept(false).join(" | ");
  check(
    "the notice names the company as the privacy policy does",
    notice.KEPT_BY === "Pacific Surfaces" &&
      policySource.includes("Pacific Surfaces is the")
  );
  check(
    "it lists the details, the answers and what the test notes",
    [withCamera, noCamera].every(
      (list) =>
        /details/.test(list) && /answers/.test(list) && /notes/.test(list)
    )
  );
  check(
    "it lists what the camera records when the camera is on, and only then",
    /records through your camera/.test(withCamera) &&
      !/camera|proctor/i.test(noCamera)
  );
  check(
    "the agreement names the camera when it is on, and only then",
    /proctored through my camera/.test(notice.consentWords(true)) &&
      !/camera|proctor/i.test(notice.consentWords(false))
  );

  // The page's words for the camera are the agreed ones ("proctored").
  // The older wording must not come back. Read from what the page can
  // show: its files without their comments.
  const shownBy = (file: string) =>
    readFileSync(join(process.cwd(), file), "utf8")
      .split("\n")
      .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
      .map((line) => line.replace(/\s\/\/\s.*$/, ""))
      .join("\n");
  const olderCameraWording = (text: string) =>
    /\b(a|the|your|of|takes?|taking|taken|these|those|no|any|more) photos?\b/i.test(
      text
    ) ||
    /\bphotos? (is|are|was|were|of|taken|kept|every|each)\b/i.test(text) ||
    /at short intervals/i.test(text) ||
    /\$\{[^}]*photoSeconds[^}]*\}/.test(text);
  check(
    "the check for the older camera wording can fail",
    olderCameraWording("Your camera takes a photo of you.") &&
      olderCameraWording("The photos are kept privately.") &&
      olderCameraWording("at short intervals during the test") &&
      olderCameraWording("`one every ${plan.photoSeconds} seconds`") &&
      !olderCameraWording('call("photo", { image })') &&
      !olderCameraWording("const { photoSeconds } = plan;") &&
      !olderCameraWording("You are being proctored for the whole test.")
  );
  const shownFiles = readdirSync(
    join(process.cwd(), "src/components/assessment")
  )
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => `src/components/assessment/${name}`)
    .concat("src/app/careers/assessment/page.tsx");
  check(
    "the older camera wording is nowhere on the page",
    shownFiles.length >= 6 &&
      shownFiles.every((file) => !olderCameraWording(shownBy(file))) &&
      !olderCameraWording(withCamera) &&
      !olderCameraWording(notice.consentWords(true))
  );
  check(
    "the notice and the agreement name the screen when it is asked for, and only then",
    /through your camera and your screen/.test(
      notice.whatIsKept(true, true).join(" | ")
    ) &&
      /through your screen/.test(notice.whatIsKept(false, true).join(" | ")) &&
      /through my camera and my screen/.test(notice.consentWords(true, true)) &&
      /through my screen during/.test(notice.consentWords(false, true)) &&
      !/screen/i.test(withCamera) &&
      !/screen/i.test(notice.consentWords(true))
  );
  const proctoring = shownBy("src/components/assessment/invigilation.ts");
  check(
    "only the entire screen is taken: a window or a tab is let go at once",
    /displaySurface: "monitor"/.test(proctoring) &&
      /surface !== "monitor"\) \{\s*stream\.getTracks\(\)\.forEach\(\(one\) => one\.stop\(\)\);\s*return "not-entire";/.test(
        proctoring
      )
  );
  const startStep = shownBy("src/components/assessment/AssessmentApp.tsx");
  check(
    "the test does not start, or go on, until the screen is shared",
    /const screenReady = !screen \|\| screenStream !== null;/.test(startStep) &&
      /disabled=\{!agreed \|\| !cameraReady \|\| !screenReady \|\| busy\}/.test(
        startStep
      )
  );
  const facing = (nose: number) =>
    faceRules.isFacing([
      { x: 0.42, y: 0.43 },
      { x: 0.55, y: 0.44 },
      { x: nose, y: 0.54 },
      { x: 0.47, y: 0.62 },
      { x: 0.35, y: 0.45 },
      { x: 0.63, y: 0.48 },
    ]);
  check(
    "a moved head still counts as facing the screen; only a head turned right round does not",
    facing(0.48) &&
      facing(0.4) &&
      facing(0.58) &&
      !facing(0.35) &&
      !facing(0.66)
  );
  const light = (faces: number, all: number, face: number | null) =>
    faceRules.lightVerdict({
      faces,
      facing: true,
      light: all,
      faceLight: face,
    });
  check(
    "before the start the picture is judged: clear, too dark, lit from behind, no face, or more than one",
    light(1, 140, 120) === "ok" &&
      light(1, 30, 28) === "dark" &&
      light(1, 190, 50) === "backlit" &&
      light(1, 180, 80) === "backlit" &&
      light(0, 130, null) === "no-face" &&
      light(0, 20, null) === "dark" &&
      light(2, 140, 120) === "many"
  );
  const faceCheck = shownBy("src/components/assessment/face.ts");
  check(
    "poor light never holds the start up: the page advises, and starting with an unclear face is noted",
    /active: camera && face && !resuming,/.test(startStep) &&
      /const startsUnclear =\s*faceReady\.status === "looking" && faceReady\.verdict !== "ok";/.test(
        startStep
      ) &&
      /if \(!words && startsUnclear\) sendNote\("face-unclear"\);/.test(
        startStep
      ) &&
      !/disabled=\{[^}]*face/i.test(startStep) &&
      /You can still start\./.test(startStep)
  );
  check(
    "being away from the screen is noted and shown, and is never a warning",
    /sendNote\("face-away"\)/.test(faceCheck) &&
      /sendNote\("face-back"\)/.test(faceCheck) &&
      !/reportLeaving/.test(faceCheck) &&
      /now - goneSince >= awaySeconds \* 1000/.test(faceCheck) &&
      /<p role="alert">\{AWAY_WORDS\}<\/p>/.test(
        shownBy("src/components/assessment/TestRunner.tsx")
      )
  );
  const watermark = await import("../src/components/assessment/watermark");
  const watermarkSource = shownBy("src/components/assessment/watermark.tsx");
  check(
    "every question carries the watermark: faint, taking no clicks, and not read out by a screen reader",
    /role="group"\s+aria-label=\{`Question \$\{current \+ 1\}`\}\s+className="relative"\s*>\s*<Watermark \/>/.test(
      shownBy("src/components/assessment/TestRunner.tsx")
    ) &&
      watermark.WATERMARK_LINES.length === 3 &&
      watermark.WATERMARK_LINES.every((line) =>
        /^[A-Z][a-z ,]+\.$/.test(line)
      ) &&
      watermark.WATERMARK_STRENGTH >= 0.03 &&
      watermark.WATERMARK_STRENGTH <= 0.12 &&
      /aria-hidden="true"/.test(watermarkSource) &&
      /pointer-events-none/.test(watermarkSource)
  );
  check(
    "the face is looked for on the candidate's own computer: its files come from this site only",
    /const FILES = "\/face";/.test(faceCheck) &&
      !/https?:\/\//.test(faceCheck) &&
      [
        "vision_wasm_internal.js",
        "vision_wasm_internal.wasm",
        "blaze_face_short_range.tflite",
      ].every((file) => existsSync(join(process.cwd(), "public/face", file)))
  );
  check(
    "the rules tell the candidate to stay in front of the screen, when the face is looked for",
    /\.\.\.\(plan\.camera && plan\.face\s*\?\s*\[\s*"Stay in front of your screen, facing it, for the whole test\./.test(
      startStep
    )
  );
  check(
    "ending the sharing is reported as a warning, and again while it stays ended",
    /reportLeaving\("screen-stopped"\)/.test(
      shownBy("src/components/assessment/TestRunner.tsx")
    ) &&
      /if \(!warningsHeld\(\)\) stopped\.current\(\);\s*\}, AWAY_REPEAT_MS\)/.test(
        proctoring
      )
  );
  check(
    "with the camera on, the rules say the candidate is proctored",
    /\.\.\.\(plan\.camera\s*\?\s*\[\s*"You are being proctored for the whole test\. Keep your camera on and your face in the picture\.",?\s*\]\s*:\s*\[\]\)/.test(
      shownBy("src/components/assessment/AssessmentApp.tsx")
    )
  );
  check(
    "the address and the subject to write with are the privacy policy's own",
    policySource.includes(`mailto:${notice.PRIVACY_EMAIL}`) &&
      policySource.includes(notice.PRIVACY_SUBJECT) &&
      existsSync(
        join(process.cwd(), `src/app/(site)${notice.PRIVACY_PAGE}/page.tsx`)
      )
  );
  const pageSource = readFileSync(
    join(process.cwd(), "src/components/assessment/AssessmentApp.tsx"),
    "utf8"
  );
  check(
    "the page shows the notice above the agreement, and sends the rules it showed when the test starts",
    pageSource.indexOf("whatIsKept(camera, screen)") > -1 &&
      pageSource.indexOf("whatIsKept(camera, screen)") <
        pageSource.indexOf("consentWords(camera, screen)") &&
      /call\("start", \{[^}]*shown: plan/.test(pageSource)
  );

  // The page's own files hold no secret and never name the CMS's address.
  for (const file of [
    "src/components/assessment/AssessmentApp.tsx",
    "src/components/assessment/TestRunner.tsx",
    "src/components/assessment/invigilation.ts",
    "src/components/assessment/api.ts",
  ]) {
    const source = readFileSync(join(process.cwd(), file), "utf8");
    check(
      `${file} reaches only this site's own route`,
      !/CMS_URL|CMS_FORMS_SECRET|@\/cms\//.test(source)
    );
  }
}

/* ------------------------------------------------------------------ */
/* The rate limiter keeps each counter for its own window              */
/* ------------------------------------------------------------------ */

/**
 * Routes use different windows. A call with a short window, which may
 * start the once-a-minute cleanup, must not drop hits that are still
 * inside another key's longer window. Runs on a stand-in clock, last,
 * with keys no other check uses.
 */
function checkRateLimitWindows(): void {
  console.log("\nrate limiter windows");
  const realNow = Date.now;
  // Well past any cleanup the earlier checks started.
  let clock = realNow() + 24 * 60 * 60 * 1000;
  Date.now = () => clock;
  try {
    const longKey = "check-window-long:203.0.113.7";
    const tenMinutes = 10 * 60 * 1000;
    for (let i = 0; i < 3; i += 1) rateLimit(longKey, 3, tenMinutes);
    same(
      "a 10-minute counter filled to its limit is refused",
      rateLimit(longKey, 3, tenMinutes).allowed,
      false
    );
    clock += 61_000;
    rateLimit("check-window-short:203.0.113.8", 5, 60_000);
    same(
      "after a 1-minute caller's cleanup, the 10-minute counter is still refused",
      rateLimit(longKey, 3, tenMinutes).allowed,
      false
    );
    clock += tenMinutes;
    same(
      "once its own 10 minutes have passed, the counter allows again",
      rateLimit(longKey, 3, tenMinutes).allowed,
      true
    );
  } finally {
    Date.now = realNow;
  }
}

async function main(): Promise<void> {
  const server = await startStandIn();
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await checkSigning();
    await checkSettings(base);
    await checkFormDoor();
    await checkRetry();
    await checkCareersDoor();
    await checkCustomerDoors();
    await checkGrievanceResent();
    await checkSessions();
    await checkGrievanceRoute();
    await checkGrievancePage();
    await checkCareersRoute();
    await checkHiringTest();
    checkTimeLimits();
    checkImports();
    checkRateLimitWindows();
  } finally {
    server.closeAllConnections();
    server.close();
  }
  console.log(`\n${passes} passed, ${failures} failed`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
