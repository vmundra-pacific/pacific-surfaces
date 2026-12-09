"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, Check, Monitor } from "lucide-react";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { PacificLogoMark } from "@/components/ui/pacific-logo-mark";
import {
  call,
  shapeToken,
  type Candidate,
  type EndedBy,
  type Plan,
  type Reply,
  type RunningState,
} from "./api";
import {
  AWAY_REPEAT_MS,
  browserCanRunTest,
  enterFullScreen,
  newReportId,
  openCamera,
  openScreen,
  reportLeaving,
  sendNote,
} from "./invigilation";
import { LIGHT_WORDS, useFaceReady } from "./face";
import {
  consentWords,
  KEPT_BY,
  PRIVACY_EMAIL,
  PRIVACY_PAGE,
  PRIVACY_SUBJECT,
  whatIsKept,
} from "./notice";
import { TestRunner } from "./TestRunner";

/**
 * The hiring test, /careers/assessment: a candidate types the token HR
 * gave them, gives their details, agrees to the rules, and sits a timed,
 * invigilated multiple-choice test. Questions, the clock and the marking
 * all live in the CMS; this page only shows and reports.
 */

type Phase =
  | { name: "loading" }
  | { name: "unsupported" }
  | { name: "token"; message?: string }
  | { name: "details"; token: string; plan: Plan; refused?: string }
  | { name: "ready"; token: string; plan: Plan; candidate: Candidate }
  | { name: "resume"; state: RunningState }
  | { name: "test"; state: RunningState }
  | { name: "finished"; endedBy: EndedBy };

const EYEBROW =
  "text-xs font-medium tracking-[0.25em] uppercase text-pacific-dark/60";
const FIELD_LABEL =
  "mb-2 block text-[10px] font-medium tracking-[0.25em] uppercase text-pacific-dark/60";
const FIELD =
  "w-full rounded-md border border-pacific-dark/25 bg-white px-3 py-3 text-base font-light text-pacific-dark placeholder:text-pacific-dark/35 focus:border-pacific-dark focus:outline-none transition-colors";
const PROBLEM = "mt-3 text-sm font-light text-pacific-dark";

const WORDS: Record<string, string> = {
  token:
    "This token is not valid, or it has already been used. Check it with the person who sent it to you.",
  "not-ready":
    "The test is not ready just now. Please tell the person who invited you.",
  "too-many": "Too many tries. Please wait a few minutes and try again.",
  cookies:
    "Your browser did not keep this page's cookie, which the test needs to know it is you. Allow cookies for this site, then type your token again. Your token has not been used.",
  "rules-changed":
    "The rules of the test were changed while you were reading them. Type your token again and read the rules as they are now. Your token has not been used.",
  unavailable: "The test could not be reached. Please try again in a moment.",
  network:
    "The test could not be reached. Check your internet connection and try again.",
};
const wordsFor = (reason: string | undefined) =>
  WORDS[reason ?? ""] ?? WORDS.unavailable;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9][0-9 ()-]{5,24}$/;

/** The first thing wrong with the details, as `field: words`, or null. */
function problemWith(candidate: Candidate): [keyof Candidate, string] | null {
  if (candidate.fullName.trim().length < 2) {
    return ["fullName", "Please type your full name."];
  }
  if (!EMAIL.test(candidate.email.trim())) {
    return ["email", "Please type a valid email address."];
  }
  if (!PHONE.test(candidate.phone.trim())) {
    return [
      "phone",
      "Please type your phone number, for example +91 98765 43210.",
    ];
  }
  if (candidate.city.trim().length < 2) {
    return ["city", "Please type the city you live in."];
  }
  if (candidate.qualification.trim().length < 2) {
    return ["qualification", "Please type your highest qualification."];
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* The frame around every screen before the test                       */
/* ------------------------------------------------------------------ */

const STEPS = ["Token", "Your details", "Rules and start"];

function Frame({
  step,
  title,
  lead,
  children,
}: {
  step: number | null;
  title: string;
  lead?: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-white text-pacific-dark">
      <div className="border-b border-pacific-dark/15">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-8">
          <PacificLogoMark className="h-7 w-auto text-pacific-dark" />
          <p className={EYEBROW}>Test</p>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-16 md:py-24 lg:grid-cols-[5fr_6fr] lg:gap-24 lg:px-8">
        <div>
          {step !== null && (
            <p className={EYEBROW}>
              Step {step + 1} of {STEPS.length}
            </p>
          )}
          <h1 className="mt-6 text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            {title}
          </h1>
          {lead && (
            <p className="mt-6 max-w-md text-base font-light leading-relaxed text-pacific-dark/70">
              {lead}
            </p>
          )}
          {step !== null && (
            <ol className="mt-12 space-y-3">
              {STEPS.map((label, index) => (
                <li
                  key={label}
                  className={`flex items-center gap-4 text-sm font-light ${
                    index === step
                      ? "text-pacific-dark"
                      : "text-pacific-dark/40"
                  }`}
                >
                  <span className="w-6 text-xs font-medium tabular-nums">
                    {index < step ? (
                      <Check className="h-4 w-4" aria-label="Done" />
                    ) : (
                      String(index + 1).padStart(2, "0")
                    )}
                  </span>
                  <span
                    className={`h-px w-8 ${
                      index === step ? "bg-pacific-dark" : "bg-pacific-dark/20"
                    }`}
                  />
                  {label}
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>{children}</div>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Step 1: the token                                                   */
/* ------------------------------------------------------------------ */

function TokenStep({
  message,
  onChecked,
  onRunning,
}: {
  message?: string;
  onChecked: (token: string, plan: Plan) => void;
  onRunning: () => void;
}) {
  const [token, setToken] = useState("");
  const [problem, setProblem] = useState(message ?? "");
  const [busy, setBusy] = useState(false);
  const complete = token.length === 14;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!complete || busy) return;
    setBusy(true);
    setProblem("");
    const reply = await call("check", { token });
    setBusy(false);
    if (reply.ok && reply.plan) return onChecked(token, reply.plan);
    if (reply.reason === "running") return onRunning();
    setProblem(
      reply.error === "invalid" ? WORDS.token : wordsFor(reply.reason)
    );
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      <label htmlFor="token" className={FIELD_LABEL}>
        Your token
      </label>
      <input
        id="token"
        name="token"
        value={token}
        onChange={(event) => setToken(shapeToken(event.target.value))}
        placeholder="XXXX-XXXX-XXXX"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        autoFocus
        aria-describedby="token-help"
        className={`${FIELD} py-4 text-2xl tracking-[0.2em]`}
      />
      <p
        id="token-help"
        className="mt-3 text-sm font-light leading-relaxed text-pacific-dark/60"
      >
        Twelve letters and numbers, sent to you by Pacific&rsquo;s hiring team.
        A token works once, for one person.
      </p>
      {problem && (
        <p role="alert" className={PROBLEM}>
          {problem}
        </p>
      )}
      <div className="mt-10">
        <MagneticButton type="submit" disabled={!complete || busy}>
          {busy ? "Checking" : "Continue"}
          <ArrowRight className="h-4 w-4" />
        </MagneticButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Step 2: the candidate's details                                     */
/* ------------------------------------------------------------------ */

const DETAIL_FIELDS: Array<{
  name: keyof Candidate;
  label: string;
  type: string;
  autoComplete: string;
  placeholder: string;
}> = [
  {
    name: "fullName",
    label: "Full name",
    type: "text",
    autoComplete: "name",
    placeholder: "As on your CV",
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    placeholder: "name@example.com",
  },
  {
    name: "phone",
    label: "Phone",
    type: "tel",
    autoComplete: "tel",
    placeholder: "+91 98765 43210",
  },
  {
    name: "city",
    label: "City",
    type: "text",
    autoComplete: "address-level2",
    placeholder: "Where you live now",
  },
  {
    name: "qualification",
    label: "Highest qualification",
    type: "text",
    autoComplete: "off",
    placeholder: "For example: B.E. Mechanical, 2024",
  },
];

const NO_DETAILS: Candidate = {
  fullName: "",
  email: "",
  phone: "",
  city: "",
  qualification: "",
};

function DetailsStep({
  initial,
  refused,
  onDone,
}: {
  initial: Candidate;
  refused?: string;
  onDone: (candidate: Candidate) => void;
}) {
  const [candidate, setCandidate] = useState(initial);
  const [problem, setProblem] = useState<[string, string] | null>(
    refused ? [refused, "Please check this and try again."] : null
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = problemWith(candidate);
    setProblem(found);
    if (!found) onDone(candidate);
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-xl">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {DETAIL_FIELDS.map((field) => (
          <div
            key={field.name}
            className={
              field.name === "fullName" || field.name === "qualification"
                ? "sm:col-span-2"
                : ""
            }
          >
            <label htmlFor={field.name} className={FIELD_LABEL}>
              {field.label}
            </label>
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              placeholder={field.placeholder}
              value={candidate[field.name]}
              onChange={(event) =>
                setCandidate({ ...candidate, [field.name]: event.target.value })
              }
              aria-invalid={problem?.[0] === field.name}
              className={FIELD}
            />
            {problem?.[0] === field.name && (
              <p role="alert" className={PROBLEM}>
                {problem[1]}
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm font-light leading-relaxed text-pacific-dark/60">
        These are kept with your answers, for Pacific&rsquo;s hiring team only.
      </p>
      <div className="mt-10">
        <MagneticButton type="submit">
          Continue
          <ArrowRight className="h-4 w-4" />
        </MagneticButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Step 3: the rules, the camera, and the start                        */
/* ------------------------------------------------------------------ */

function rulesFor(plan: {
  sections: string[];
  questionsPerSection: number;
  minutesPerSection: number;
  strikesAllowed: number;
  camera: boolean;
  screen?: boolean;
  face?: boolean;
}): string[] {
  const total = plan.sections.length * plan.minutesPerSection;
  return [
    `${plan.sections.length} sections: ${plan.sections.join(", ")}. Each has ${plan.questionsPerSection} questions and its own clock of ${plan.minutesPerSection} minutes. ${total} minutes in all.`,
    "When a section's time ends, it closes. You cannot open a section again once it is closed.",
    "The clock starts when you press Start and does not stop, even if you close the page or lose your connection.",
    `The test runs in full screen. Leaving it, opening another tab or another program, or loading this page again is a warning, and every ${AWAY_REPEAT_MS / 1000} seconds you stay away is one more. At ${plan.strikesAllowed} warnings the test ends by itself.`,
    "Do not press Esc during the test: it leaves full screen and counts as a warning. Close every other program before you start, so that nothing pops up over the test.",
    "Copy, paste and right-click are switched off, and each try is recorded.",
    ...(plan.camera
      ? [
          "You are being proctored for the whole test. Keep your camera on and your face in the picture.",
        ]
      : []),
    ...(plan.camera && plan.face
      ? [
          "Stay in front of your screen, facing it, for the whole test. Moving your head is fine. Turning away or leaving your seat is recorded.",
        ]
      : []),
    ...(plan.screen
      ? [
          `Share your entire screen before you start, and keep sharing it until the test ends. Ending the sharing is a warning, and every ${AWAY_REPEAT_MS / 1000} seconds without it is one more.`,
        ]
      : []),
    "Work alone. You may use a pen and paper. No phone, no calculator, no help from anyone.",
    "Every question has one right answer. A wrong answer takes no marks away, so answer every question.",
  ];
}

function ReadyStep({
  rules,
  camera,
  screen,
  face,
  resuming,
  stream,
  onStream,
  screenStream,
  onScreenStream,
  onBegin,
}: {
  rules: string[];
  camera: boolean;
  screen: boolean;
  /** The face is looked for: before the start, the picture must show it clearly. */
  face: boolean;
  resuming: boolean;
  stream: MediaStream | null;
  onStream: (stream: MediaStream | null) => void;
  screenStream: MediaStream | null;
  onScreenStream: (stream: MediaStream | null) => void;
  /** Starts (or continues) the test; gives words to show when it could not. */
  onBegin: () => Promise<string | null>;
}) {
  const preview = useRef<HTMLVideoElement | null>(null);
  const [agreed, setAgreed] = useState(resuming);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  /** The camera was asked for and could not be opened. */
  const [cameraFailed, setCameraFailed] = useState(false);
  const [sharing, setSharing] = useState(false);
  // A test already running is never held up by the light: its clock runs.
  const faceReady = useFaceReady({
    active: camera && face && !resuming,
    video: preview,
    stream,
  });
  // Poor light never holds a candidate up (owner, 9 Dec 2026): the page
  // says how to fix it, the start stays open, and starting that way is noted.
  const startsUnclear =
    faceReady.status === "looking" && faceReady.verdict !== "ok";

  useEffect(() => {
    const video = preview.current;
    if (!video) return;
    video.srcObject = stream;
    if (stream) void video.play().catch(() => undefined);
  }, [stream]);

  const turnOn = async () => {
    setAsking(true);
    setProblem("");
    const opened = await openCamera();
    setAsking(false);
    onStream(opened);
    setCameraFailed(!opened);
    if (!opened) {
      setProblem(
        resuming
          ? "The camera could not be turned on. Continue the test now: the missing camera is recorded, and you can turn it on again from the test screen."
          : "The camera could not be turned on. Allow the camera for this page in your browser, close any other program using it, then try again."
      );
    }
  };

  const share = async () => {
    setSharing(true);
    setProblem("");
    const opened = await openScreen();
    setSharing(false);
    if (typeof opened === "string") {
      onScreenStream(null);
      setProblem(
        opened === "not-entire"
          ? "Only your entire screen can be shared, not a window or a tab. Press the button again and choose “Entire screen”. If your browser does not offer it, use Chrome or Edge."
          : "Your screen was not shared. Press the button again, choose “Entire screen” and allow it. On a Mac, your browser may first need permission to record the screen in System Settings."
      );
      return;
    }
    onScreenStream(opened);
  };

  const begin = async () => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    const words = await onBegin();
    if (!words && startsUnclear) sendNote("face-unclear");
    if (words) {
      setProblem(words);
      setBusy(false);
    }
  };

  // A test that is already running goes on without the camera once it has
  // been tried: the test screen shows it as stopped, and it is recorded.
  const cameraReady = !camera || stream !== null || (resuming && cameraFailed);
  const screenReady = !screen || screenStream !== null;

  return (
    <div className="max-w-xl">
      {!resuming && (
        <ol className="space-y-4 border-t border-pacific-dark/15 pt-8">
          {rules.map((rule, index) => (
            <li
              key={rule}
              className="flex gap-5 text-base font-light leading-relaxed text-pacific-dark/80"
            >
              <span className="w-6 shrink-0 pt-1 text-xs font-medium tabular-nums text-pacific-dark/50">
                {String(index + 1).padStart(2, "0")}
              </span>
              {rule}
            </li>
          ))}
        </ol>
      )}

      {camera && (
        <div className="mt-10 flex items-center gap-6 border-t border-pacific-dark/15 pt-8">
          <div className="relative h-[120px] w-[160px] shrink-0 overflow-hidden rounded-md bg-pacific-light">
            <video
              ref={preview}
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover"
            />
            {!stream && (
              <Camera
                className="absolute inset-0 m-auto h-6 w-6 text-pacific-dark/40"
                aria-hidden
              />
            )}
          </div>
          <div>
            <p className="text-base font-light leading-relaxed text-pacific-dark/80">
              {stream
                ? "Your camera is on. Sit so that your face is clearly in the picture."
                : "Turn your camera on. Your browser will ask you to allow it."}
            </p>
            {stream && faceReady.status !== "off" && (
              <p
                role="status"
                className="mt-3 text-sm font-medium leading-relaxed text-pacific-dark"
              >
                {faceReady.status === "loading" ||
                (faceReady.status === "looking" && faceReady.verdict === "ok")
                  ? "Checking the light."
                  : faceReady.status === "failed"
                    ? "The light could not be checked on this computer. You can still start."
                    : faceReady.status === "ok"
                      ? LIGHT_WORDS.ok
                      : `${LIGHT_WORDS[faceReady.verdict]} You can still start.`}
              </p>
            )}
            {!stream && (
              <div className="mt-4">
                <MagneticButton
                  variant="outline"
                  size="sm"
                  onClick={turnOn}
                  disabled={asking}
                >
                  <Camera className="h-4 w-4" />
                  {asking ? "Waiting" : "Turn camera on"}
                </MagneticButton>
              </div>
            )}
          </div>
        </div>
      )}

      {!resuming && (
        <div className="mt-10 border-t border-pacific-dark/15 pt-8">
          <p className={EYEBROW}>What Pacific keeps</p>
          <div className="mt-4 space-y-3 text-base font-light leading-relaxed text-pacific-dark/80">
            <p>{KEPT_BY} keeps:</p>
            <ul className="list-disc space-y-1 pl-5">
              {whatIsKept(camera, screen).map((kept) => (
                <li key={kept}>{kept}</li>
              ))}
            </ul>
            <p>
              They are used only to assess your application, and only
              Pacific&rsquo;s hiring team sees them. How long they are kept, and
              your rights over them, are in the{" "}
              <a
                href={PRIVACY_PAGE}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 transition-colors hover:text-pacific-dark"
              >
                privacy policy
              </a>{" "}
              (it opens in a new tab). To see what is kept about you, or to have
              it deleted, write to {PRIVACY_EMAIL} with the subject &ldquo;
              {PRIVACY_SUBJECT}&rdquo;.
            </p>
          </div>
          <label className="mt-8 flex cursor-pointer items-start gap-4 text-base font-light leading-relaxed text-pacific-dark">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-pacific-dark"
            />
            <span>{consentWords(camera, screen)}</span>
          </label>
        </div>
      )}

      {screen && (
        <div className="mt-10 flex items-center gap-6 border-t border-pacific-dark/15 pt-8">
          <div className="relative flex h-[120px] w-[160px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-pacific-light">
            {screenStream ? (
              <Check className="h-6 w-6 text-pacific-dark" aria-hidden />
            ) : (
              <Monitor className="h-6 w-6 text-pacific-dark/40" aria-hidden />
            )}
          </div>
          <div>
            <p className="text-base font-light leading-relaxed text-pacific-dark/80">
              {screenStream
                ? "Your entire screen is shared. Keep sharing it until the test ends."
                : "Share your entire screen. Your browser will ask what to share: choose “Entire screen”."}
            </p>
            {!screenStream && (
              <div className="mt-4">
                <MagneticButton
                  variant="outline"
                  size="sm"
                  onClick={share}
                  disabled={sharing}
                >
                  <Monitor className="h-4 w-4" />
                  {sharing ? "Waiting" : "Share screen"}
                </MagneticButton>
              </div>
            )}
          </div>
        </div>
      )}

      {problem && (
        <p role="alert" className={PROBLEM}>
          {problem}
        </p>
      )}

      <div className="mt-10">
        <MagneticButton
          size="lg"
          onClick={begin}
          disabled={!agreed || !cameraReady || !screenReady || busy}
        >
          {busy ? "Opening" : resuming ? "Continue the test" : "Start the test"}
          <ArrowRight className="h-4 w-4" />
        </MagneticButton>
        {!resuming && (
          <p className="mt-4 text-sm font-light text-pacific-dark/60">
            The clock starts as soon as you press Start.
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The whole page                                                      */
/* ------------------------------------------------------------------ */

const ENDED_WORDS: Record<EndedBy, { title: string; lead: string }> = {
  candidate: {
    title: "Your test has been submitted.",
    lead: "Thank you. Your answers are saved. Pacific's hiring team will be in touch with you. You can close this window now.",
  },
  clock: {
    title: "Time is up. Your test has been submitted.",
    lead: "Thank you. The answers you gave are saved. Pacific's hiring team will be in touch with you. You can close this window now.",
  },
  rules: {
    title: "Your test has ended.",
    lead: "The test window was left too many times, so the test closed itself. The answers you had given are saved, and the hiring team can see what happened. You can close this window now.",
  },
};

export function AssessmentApp() {
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [details, setDetails] = useState<Candidate>(NO_DETAILS);
  const streamRef = useRef<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const screenRef = useRef<MediaStream | null>(null);
  /** The CMS has been told that this page was loaded again mid-test. */
  const reloadTold = useRef(false);
  /** The one name of that report, whatever is tried again. */
  const reloadId = useRef<string | null>(null);

  const keepStream = useCallback((next: MediaStream | null) => {
    if (streamRef.current && streamRef.current !== next) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    streamRef.current = next;
    setStream(next);
  }, []);

  const keepScreen = useCallback((next: MediaStream | null) => {
    if (screenRef.current && screenRef.current !== next) {
      screenRef.current.getTracks().forEach((track) => track.stop());
    }
    screenRef.current = next;
    setScreenStream(next);
  }, []);

  // A test already running in this browser (the page was loaded again) is
  // gone back to; otherwise the token is asked for.
  const lookForTest = useCallback(async () => {
    const reply = await call("state");
    if (reply.ok && reply.state?.status === "in-progress") {
      setPhase({ name: "resume", state: reply.state });
    } else if (!browserCanRunTest()) {
      setPhase({ name: "unsupported" });
    } else {
      setPhase({ name: "token" });
    }
  }, []);

  useEffect(() => {
    void lookForTest();
  }, [lookForTest]);

  // The camera and the screen are let go when the page goes away.
  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      screenRef.current?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  const finished = useCallback(
    (endedBy: EndedBy) => {
      keepStream(null);
      keepScreen(null);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      }
      setPhase({ name: "finished", endedBy });
    },
    [keepStream, keepScreen]
  );

  /** Tells the CMS, once, that this page was loaded again while a test runs. */
  const tellReload = useCallback(async (): Promise<Reply | null> => {
    if (reloadTold.current) return null;
    reloadId.current ??= newReportId();
    const reply = await reportLeaving("page-reloaded", reloadId.current);
    if (reply) reloadTold.current = true;
    return reply;
  }, []);

  // A page loaded again while a test runs is a leaving of the test window:
  // the CMS is told at once, and once more for every AWAY_REPEAT_MS the
  // candidate waits on this screen, as it is while the test screen is left.
  const waitingToResume = phase.name === "resume";
  useEffect(() => {
    if (!waitingToResume) return;
    let gone = false;
    const told = (reply: Reply | null) => {
      if (!gone && reply?.state?.status === "finished") {
        finished(reply.state.endedBy);
      }
    };
    void tellReload().then(told);
    const waiting = window.setInterval(() => {
      void (
        reloadTold.current ? reportLeaving("window-left") : tellReload()
      ).then(told);
    }, AWAY_REPEAT_MS);
    return () => {
      gone = true;
      window.clearInterval(waiting);
    };
  }, [waitingToResume, tellReload, finished]);

  const NO_FULL_SCREEN =
    "Your browser did not go into full screen. Please allow it, or use Chrome or Edge on a computer, and press the button again.";

  if (phase.name === "loading") {
    return <Frame step={null} title="One moment." />;
  }

  if (phase.name === "unsupported") {
    return (
      <Frame
        step={null}
        title="Please use a computer."
        lead="This test runs in full screen with a camera, which a phone or tablet cannot do. Open this page in Chrome or Edge on a laptop or desktop computer that has a camera."
      />
    );
  }

  if (phase.name === "token") {
    return (
      <Frame
        step={0}
        title="Hiring test"
        lead="A timed test of logic, basic English, and qualitative and quantitative reasoning, for candidates invited by Pacific."
      >
        <TokenStep
          message={phase.message}
          onChecked={(token, plan) =>
            setPhase({ name: "details", token, plan })
          }
          onRunning={() => void lookForTest()}
        />
      </Frame>
    );
  }

  if (phase.name === "details") {
    return (
      <Frame
        step={1}
        title="Your details"
        lead="Tell us who is taking the test. Please type them as they are on your application."
      >
        <DetailsStep
          key={phase.refused ?? "details"}
          initial={details}
          refused={phase.refused}
          onDone={(candidate) => {
            setDetails(candidate);
            setPhase({
              name: "ready",
              token: phase.token,
              plan: phase.plan,
              candidate,
            });
          }}
        />
      </Frame>
    );
  }

  if (phase.name === "ready") {
    const { token, plan, candidate } = phase;
    return (
      <Frame
        step={2}
        title="Before you begin"
        lead="Read every rule. Once you start, the test cannot be paused or taken again."
      >
        <ReadyStep
          rules={rulesFor(plan)}
          camera={plan.camera}
          screen={plan.screen === true}
          face={plan.face === true}
          resuming={false}
          stream={stream}
          onStream={keepStream}
          screenStream={screenStream}
          onScreenStream={keepScreen}
          onBegin={async () => {
            if (!(await enterFullScreen())) return NO_FULL_SCREEN;
            // `shown` is the plan these rules were written from: the
            // test does not start if it was changed since.
            const reply = await call("start", {
              token,
              candidate,
              consent: true,
              shown: plan,
            });
            if (reply.ok && reply.state) {
              if (reply.state.status === "finished") {
                finished(reply.state.endedBy);
              } else {
                setPhase({ name: "test", state: reply.state });
              }
              return null;
            }
            void document.exitFullscreen().catch(() => undefined);
            if (
              reply.error === "invalid" &&
              reply.field?.startsWith("candidate.")
            ) {
              setPhase({
                name: "details",
                token,
                plan,
                refused: reply.field.slice("candidate.".length),
              });
              return null;
            }
            if (
              reply.reason === "token" ||
              reply.reason === "cookies" ||
              reply.reason === "rules-changed"
            ) {
              setPhase({ name: "token", message: WORDS[reply.reason] });
              return null;
            }
            return wordsFor(reply.reason);
          }}
        />
      </Frame>
    );
  }

  if (phase.name === "resume") {
    const { state } = phase;
    return (
      <Frame
        step={null}
        title="Your test is still running."
        lead={`The clock did not stop while this page was closed. Loading the page again counts as a warning, and so does every ${AWAY_REPEAT_MS / 1000} seconds you wait on this screen. ${
          state.camera && state.screen
            ? "Turn your camera on, share your entire screen and continue at once."
            : state.camera
              ? "Turn your camera on and continue at once."
              : state.screen
                ? "Share your entire screen and continue at once."
                : "Continue at once."
        }`}
      >
        <ReadyStep
          rules={[]}
          camera={state.camera}
          screen={state.screen === true}
          face={false}
          resuming
          stream={stream}
          onStream={keepStream}
          screenStream={screenStream}
          onScreenStream={keepScreen}
          onBegin={async () => {
            if (!(await enterFullScreen())) return NO_FULL_SCREEN;
            // The CMS was told of the reload when this screen opened. If
            // that did not reach it, it is told now, before a question
            // shows; what it then says of the test already holds the count.
            await tellReload();
            const reply = await call("state");
            if (reply.ok && reply.state) {
              if (reply.state.status === "finished") {
                finished(reply.state.endedBy);
              } else {
                setPhase({ name: "test", state: reply.state });
              }
              return null;
            }
            void document.exitFullscreen().catch(() => undefined);
            return wordsFor(reply.reason);
          }}
        />
      </Frame>
    );
  }

  if (phase.name === "test") {
    return (
      <TestRunner
        initial={phase.state}
        stream={stream}
        onStream={keepStream}
        screenStream={screenStream}
        onScreenStream={keepScreen}
        onFinished={finished}
      />
    );
  }

  const words = ENDED_WORDS[phase.endedBy];
  return <Frame step={null} title={words.title} lead={words.lead} />;
}
