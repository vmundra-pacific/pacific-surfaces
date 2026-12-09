/**
 * POST /api/hiring-test/<action>
 *
 * The one way the hiring test's page (/careers/assessment) reaches the
 * CMS. The browser never talks to the CMS itself: this route signs each
 * call and passes on only what a candidate may see. A right answer or a
 * score is never in any answer; the CMS marks the test and keeps the
 * result for the owner and HR.
 *
 * The candidate is known by a session key this route makes and keeps in a
 * cookie the page's scripts cannot read. The CMS keeps only its hash.
 *
 * Actions, each a JSON body:
 *   check         { token }                       is this token usable?
 *   start         { token, candidate, consent, shown }
 *                                                 uses the token, starts the clock;
 *                                                 `shown` is the plan the page showed
 *   state         {}                              where the test stands
 *   answer        { question, option }            saves one answer
 *   next-section  { from }                        closes a section early
 *   finish        {}                              hands the test in
 *   event         { kind, id }                    something the invigilation saw
 *   photo         { image, of }                     one picture of the camera or the screen (base64 JPEG)
 *
 * Required env vars: CMS_URL and CMS_FORMS_SECRET.
 */
import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  callHiringTestDoor,
  cmsFormsConfigured,
  CmsFormError,
  type HiringTestAction,
} from "@/cms/forms";
import { sessionCookie } from "@/lib/hiring-test-session";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Up to two tries of the CMS, 12 seconds each (src/cms/forms.ts).
export const maxDuration = 30;

/** The cookie that holds the session key: see lib/hiring-test-session. */
const SESSION_COOKIE = sessionCookie(process.env.NODE_ENV === "production");
const SESSION_SHAPE = /^[0-9a-f]{64}$/;

/** The largest body taken, in bytes: a photo of the screen is up to a 600 KB JPEG as base64. */
const MAX_BYTES: Record<HiringTestAction, number> = {
  check: 2 * 1024,
  start: 8 * 1024,
  state: 1024,
  answer: 1024,
  "next-section": 1024,
  finish: 1024,
  event: 1024,
  photo: 820 * 1024,
};

/**
 * Typing a token, and starting: 300 tries of each in ten minutes from one
 * address. A token has about 59 bits, so this is to stop a script, not a
 * guess. A whole hall of candidates behind one address must be able to
 * start together, and the two are counted apart, so people still typing
 * tokens never use up the tries of people ready to begin.
 */
const TOKEN_LIMIT = { limit: 300, windowMs: 10 * 60 * 1000 };
/**
 * Everything else. One candidate's page sends about 70 calls in five
 * minutes (where the test stands, answers, photos), so this is a hall of
 * about 170 behind one address.
 */
const CALL_LIMIT = { limit: 12_000, windowMs: 5 * 60 * 1000 };

const NO_STORE = { "Cache-Control": "no-store" };

function answer(body: Record<string, unknown>, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Only this site's own pages may call: the Origin must be the host asked. */
function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

function keepSession(res: NextResponse, session: string): NextResponse {
  res.cookies.set({ ...SESSION_COOKIE, value: session });
  return res;
}

const newSession = (): string => randomBytes(32).toString("hex");

/** The JSON body, or null when it is too large or not a JSON object. */
async function readBody(
  req: NextRequest,
  maxBytes: number
): Promise<Record<string, unknown> | null> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  const bytes = await req.arrayBuffer();
  if (bytes.byteLength > maxBytes) return null;
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const ACTIONS: readonly HiringTestAction[] = [
  "check",
  "start",
  "state",
  "answer",
  "next-section",
  "finish",
  "event",
  "photo",
];

/** What each in-test action sends on from the page's body, beside the session. */
const PASSED_ON: Partial<Record<HiringTestAction, readonly string[]>> = {
  state: [],
  answer: ["question", "option"],
  "next-section": ["from"],
  finish: [],
  event: ["kind", "id"],
  photo: ["image", "of"],
};

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const { action: asked } = await context.params;
  const action = ACTIONS.find((known) => known === asked);
  if (!action) return answer({ ok: false, reason: "unknown" }, 404);
  if (!sameOrigin(req)) return answer({ ok: false, reason: "origin" }, 403);
  if (!cmsFormsConfigured()) {
    return answer({ ok: false, reason: "unavailable" }, 503);
  }

  const ip = getClientIp(req);
  const limit =
    action === "check" || action === "start"
      ? rateLimit(
          `hiring-test-${action}:${ip}`,
          TOKEN_LIMIT.limit,
          TOKEN_LIMIT.windowMs
        )
      : rateLimit(`hiring-test:${ip}`, CALL_LIMIT.limit, CALL_LIMIT.windowMs);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, reason: "too-many" },
      {
        status: 429,
        headers: {
          ...NO_STORE,
          "Retry-After": String(limit.retryAfterSeconds),
        },
      }
    );
  }

  const body = await readBody(req, MAX_BYTES[action]);
  if (!body) return answer({ ok: false, error: "invalid", field: null }, 400);

  const kept = req.cookies.get(SESSION_COOKIE.name)?.value ?? "";
  const cookie = SESSION_SHAPE.test(kept) ? kept : null;

  try {
    if (action === "check") {
      // A test already running in this browser is gone back to, not
      // replaced: a new key here would lock its candidate out.
      if (cookie) {
        const running = await callHiringTestDoor("state", { session: cookie });
        if (
          running.kind === "answer" &&
          running.body.ok === true &&
          isObject(running.body.state) &&
          running.body.state.status === "in-progress"
        ) {
          return answer({ ok: false, reason: "running" });
        }
      }
      const result = await callHiringTestDoor("check", { token: body.token });
      if (result.kind === "invalid") {
        return answer(
          { ok: false, error: "invalid", field: result.field },
          400
        );
      }
      const res = answer(result.body);
      // The key `start` will use, set now: if the answer to `start` is
      // lost on its way back, asking again starts the same test.
      return result.body.ok === true ? keepSession(res, newSession()) : res;
    }

    if (action === "start") {
      // The key was set when the token was checked. A browser that did
      // not keep it would not keep one made now either, and its test
      // would start with nobody able to answer it. So nothing starts,
      // and the token stays unused.
      if (!cookie) return answer({ ok: false, reason: "cookies" });
      // `shown` is the plan the page showed this candidate. The CMS
      // starts nothing under rules that were changed since.
      const result = await callHiringTestDoor("start", {
        token: body.token,
        session: cookie,
        candidate: body.candidate,
        consent: body.consent,
        shown: body.shown,
      });
      if (result.kind === "invalid") {
        return answer(
          { ok: false, error: "invalid", field: result.field },
          400
        );
      }
      return keepSession(answer(result.body), cookie);
    }

    if (!cookie) return answer({ ok: false, reason: "session" });
    const payload: Record<string, unknown> = { session: cookie };
    for (const key of PASSED_ON[action] ?? []) {
      if (key in body) payload[key] = body[key];
    }
    const result = await callHiringTestDoor(action, payload);
    if (result.kind === "invalid") {
      return answer({ ok: false, error: "invalid", field: result.field }, 400);
    }
    return answer(result.body);
  } catch (error) {
    // A CmsFormError's message names the door and a status, never a value sent.
    console.error(
      error instanceof CmsFormError
        ? error.message
        : `hiring test ${action}: unexpected failure`
    );
    return answer({ ok: false, reason: "unavailable" }, 502);
  }
}
