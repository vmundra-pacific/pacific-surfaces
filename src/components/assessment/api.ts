/**
 * The hiring test page's calls to this site's own route
 * (/api/hiring-test/<action>), and the shapes it answers with. The page
 * never talks to the CMS, and no answer holds a right answer or a score.
 */

export type Plan = {
  sections: string[];
  questionsPerSection: number;
  minutesPerSection: number;
  strikesAllowed: number;
  camera: boolean;
  /** The candidate shares their entire screen. Absent from an older CMS. */
  screen?: boolean;
  face?: boolean;
};

export type Question = { n: number; text: string; options: string[] };

export type RunningState = {
  status: "in-progress";
  name: string;
  sections: string[];
  section: {
    index: number;
    label: string;
    msLeft: number;
    minutes: number;
    questions: Question[];
    answers: Record<string, number>;
  };
  totalQuestions: number;
  strikes: number;
  strikesAllowed: number;
  camera: boolean;
  photoSeconds: number;
  screen?: boolean;
  screenSeconds?: number;
  /** The page watches for the face, and says so after this many seconds without it. */
  face?: boolean;
  awaySeconds?: number;
};

export type EndedBy = "candidate" | "clock" | "rules";
export type FinishedState = { status: "finished"; endedBy: EndedBy };
export type TestState = RunningState | FinishedState;

export type Candidate = {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  qualification: string;
};

export type Action =
  | "check"
  | "start"
  | "state"
  | "answer"
  | "next-section"
  | "finish"
  | "event"
  | "photo";

/**
 * An answer from the route. `reason` on a "no":
 *   token          not a token that can start a test
 *   session        this browser holds no test
 *   cookies        this browser did not keep the cookie a test needs
 *   rules-changed  the rules were changed after the page showed them
 *   not-ready      the question bank cannot make a paper just now
 *   running        a test is already running in this browser
 *   too-many       too many tries; wait
 *   unavailable    the CMS could not be reached
 *   network        this browser could not reach the site
 */
export type Reply = {
  ok: boolean;
  reason?: string;
  error?: string;
  field?: string | null;
  plan?: Plan;
  state?: TestState;
  saved?: boolean;
  strikes?: number;
  kept?: boolean;
};

const TIMEOUT_MS = 20_000;

export async function call(
  action: Action,
  body: Record<string, unknown> = {}
): Promise<Reply> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`/api/hiring-test/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    });
    const json: unknown = await response.json().catch(() => null);
    if (
      typeof json === "object" &&
      json !== null &&
      typeof (json as Reply).ok === "boolean"
    ) {
      return json as Reply;
    }
    return { ok: false, reason: "network" };
  } catch {
    return { ok: false, reason: "network" };
  } finally {
    window.clearTimeout(timer);
  }
}

/** Minutes and seconds, as a clock shows them. */
export function clock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
    seconds % 60
  ).padStart(2, "0")}`;
}

/** A token as it is typed: capitals in groups of four, `K7QM-2XRP-9DHT`. */
export function shapeToken(typed: string): string {
  const bare = typed
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
  return (bare.match(/.{1,4}/g) ?? []).join("-");
}
