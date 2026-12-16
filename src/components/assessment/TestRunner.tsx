"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Monitor } from "lucide-react";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { PacificLogoMark } from "@/components/ui/pacific-logo-mark";
import {
  call,
  clock,
  type EndedBy,
  type RunningState,
  type TestState,
} from "./api";
import {
  AWAY_REPEAT_MS,
  enterFullScreen,
  openCamera,
  openScreen,
  reportLeaving,
  sendNote,
  useCamera,
  useInvigilation,
  useScreen,
} from "./invigilation";
import { useFaceWatch } from "./face";
import { Watermark } from "./watermark";

/**
 * The test itself: one section open at a time, one question on screen,
 * the section's clock at the top. The CMS holds the clock and the
 * answers; this screen asks where the test stands every few seconds and
 * shows what it is told. A section that is over is never shown again.
 */

/** How often the page asks the CMS where the test stands. */
const ASK_EVERY_MS = 15_000;
/** While a section's time is up and the CMS has not yet said so. */
const ASK_AGAIN_MS = 2_000;
const LETTERS = ["A", "B", "C", "D", "E", "F"];

const EYEBROW =
  "text-xs font-medium tracking-[0.25em] uppercase text-pacific-dark/60";

const GRAIN = `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`;

/** Shown while the face is gone or fully turned away. It is recorded, and is never a warning. */
const AWAY_WORDS =
  "Stay in front of your screen while you take the test. Face the screen now.";

const OFFLINE_WORDS =
  "The connection is lost. The clock is still running. Answers you give now are saved only if the connection is back before this section's time ends.";

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const numbered = (answers: Record<string, number>): Record<number, number> =>
  Object.fromEntries(
    Object.entries(answers).map(([n, option]) => [Number(n), option])
  );

type SaveStatus = "saved" | "saving" | "retrying";

export function TestRunner({
  initial,
  stream,
  onStream,
  screenStream,
  onScreenStream,
  onFinished,
}: {
  initial: RunningState;
  stream: MediaStream | null;
  onStream: (stream: MediaStream | null) => void;
  screenStream: MediaStream | null;
  onScreenStream: (stream: MediaStream | null) => void;
  onFinished: (endedBy: EndedBy) => void;
}) {
  const [state, setState] = useState(initial);
  const [deadline, setDeadline] = useState(
    () => Date.now() + initial.section.msLeft
  );
  const [now, setNow] = useState(() => Date.now());
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState(() =>
    numbered(initial.section.answers)
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [confirming, setConfirming] = useState(false);
  const [moving, setMoving] = useState(false);
  /** Closing was asked for while an answer could not be saved. */
  const [unsaved, setUnsaved] = useState(false);
  const [offline, setOffline] = useState(false);
  const [lostSession, setLostSession] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [screenBusy, setScreenBusy] = useState(false);
  const [screenProblem, setScreenProblem] = useState("");

  const sectionIndex = useRef(initial.section.index);
  const deadlineRef = useRef(deadline);
  const lastAsked = useRef(Date.now());
  const pending = useRef(new Map<number, number | null>());
  const flushing = useRef(false);
  const done = useRef(false);

  const ended = useCallback(
    (by: EndedBy) => {
      if (done.current) return;
      done.current = true;
      onFinished(by);
    },
    [onFinished]
  );

  const { strikes, setStrikes, away, comeBack, rest } = useInvigilation({
    active: true,
    initialStrikes: initial.strikes,
    onEnded: ended,
  });
  const { videoRef, lost: cameraLost } = useCamera({
    active: state.camera,
    stream,
    photoSeconds: state.photoSeconds,
  });
  const { away: faceAway } = useFaceWatch({
    active: state.camera && state.face === true,
    video: videoRef,
    cameraLost,
    awaySeconds: state.awaySeconds ?? 5,
  });
  // The sharing of the screen has ended: a warning now, and one more for
  // every stretch it stays ended.
  const screenStopped = useCallback(() => {
    void reportLeaving("screen-stopped").then((reply) => {
      if (!reply) return;
      if (typeof reply.strikes === "number") setStrikes(reply.strikes);
      if (reply.state?.status === "finished") ended(reply.state.endedBy);
    });
  }, [ended, setStrikes]);
  const { lost: screenLost } = useScreen({
    active: state.screen === true,
    stream: screenStream,
    seconds: state.screenSeconds ?? 15,
    onStopped: screenStopped,
  });

  /** Takes what the CMS says. The test only ever moves forward. */
  const apply = useCallback(
    (next: TestState) => {
      if (next.status === "finished") return ended(next.endedBy);
      if (next.section.index < sectionIndex.current) return;
      if (next.section.index > sectionIndex.current) {
        sectionIndex.current = next.section.index;
        pending.current.clear();
        setAnswers(numbered(next.section.answers));
        setCurrent(0);
        setConfirming(false);
        window.scrollTo({ top: 0 });
      }
      // The clock on the screen is read at the same moment as the time
      // left is taken, so it never shows a second more than there is.
      const at = Date.now();
      deadlineRef.current = at + next.section.msLeft;
      setDeadline(deadlineRef.current);
      setNow(at);
      setStrikes(next.strikes);
      setState(next);
    },
    [ended, setStrikes]
  );

  const ask = useCallback(async () => {
    const reply = await call("state");
    if (reply.ok && reply.state) {
      setOffline(false);
      apply(reply.state);
    } else if (reply.reason === "session") {
      setLostSession(true);
    } else {
      setOffline(true);
    }
  }, [apply]);

  // The clock, and asking the CMS: every few seconds, and at once when
  // the section's time is up.
  useEffect(() => {
    const tick = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      const due = at >= deadlineRef.current ? ASK_AGAIN_MS : ASK_EVERY_MS;
      if (at - lastAsked.current >= due) {
        lastAsked.current = at;
        void ask();
      }
    }, 250);
    return () => window.clearInterval(tick);
  }, [ask]);

  /** Sends every answer not yet saved, one at a time, until none is left. */
  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    setSaveStatus("saving");
    try {
      while (pending.current.size > 0 && !done.current) {
        const [question, option] = pending.current.entries().next().value!;
        const reply = await call("answer", { question, option });
        if (reply.ok) {
          setOffline(false);
          if (pending.current.get(question) === option) {
            pending.current.delete(question);
          }
          // Not taken (its section is over): the page is shown where the
          // test stands. Answers waiting for the section now open stay.
          if (reply.saved === false && reply.state) apply(reply.state);
        } else if (reply.reason === "session") {
          pending.current.clear();
          setLostSession(true);
        } else if (reply.error === "invalid") {
          pending.current.delete(question);
        } else {
          setSaveStatus("retrying");
          setOffline(true);
          await wait(3_000);
        }
      }
      setSaveStatus("saved");
    } finally {
      flushing.current = false;
    }
  }, [apply]);

  const choose = (question: number, option: number | null) => {
    setAnswers((before) => {
      const next = { ...before };
      if (option === null) delete next[question];
      else next[question] = option;
      return next;
    });
    pending.current.set(question, option);
    void flush();
  };

  /** Closes the open section; from the last one, hands the test in. */
  const moveOn = async () => {
    if (moving) return;
    setMoving(true);
    setUnsaved(false);
    const from = sectionIndex.current;
    const started = Date.now();
    while (pending.current.size > 0 && Date.now() - started < 6_000) {
      void flush();
      await wait(200);
    }
    // A section is never closed over an answer that is not saved yet.
    if (pending.current.size > 0 && sectionIndex.current === from) {
      setMoving(false);
      setUnsaved(true);
      return;
    }
    const reply = await call("next-section", { from });
    setMoving(false);
    if (reply.ok && reply.state) {
      setOffline(false);
      apply(reply.state);
      setConfirming(false);
    } else if (reply.reason === "session") {
      setLostSession(true);
    } else {
      setOffline(true);
    }
  };

  const cameraOn = async () => {
    setCameraBusy(true);
    const opened = await openCamera();
    setCameraBusy(false);
    if (opened) {
      onStream(opened);
      sendNote("camera-on");
    }
  };

  const screenOn = async () => {
    setScreenBusy(true);
    setScreenProblem("");
    const opened = await openScreen();
    setScreenBusy(false);
    if (typeof opened === "string") {
      setScreenProblem(
        opened === "not-entire"
          ? "Choose “Entire screen”, not a window or a tab."
          : "Your screen was not shared."
      );
    } else {
      onScreenStream(opened);
      sendNote("screen-on");
    }
    // The browser's sharing window takes the page out of full screen.
    if (!(await enterFullScreen())) rest();
  };

  const { section } = state;
  const question =
    section.questions[Math.min(current, section.questions.length - 1)];
  const chosen = question ? answers[question.n] : undefined;
  const answered = section.questions.filter(
    (entry) => answers[entry.n] !== undefined
  ).length;
  const left = deadline - now;
  const timeUp = left <= 0;
  const lastSection = section.index === state.sections.length - 1;
  const lastQuestion = current >= section.questions.length - 1;

  return (
    <main className="min-h-dvh select-none bg-white text-pacific-dark">
      {/* The bar: where the candidate is, the warnings, the camera, the clock. */}
      <div className="sticky top-0 z-30 border-b border-pacific-dark/15 bg-white">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6 lg:px-8">
          <PacificLogoMark className="hidden h-7 w-auto shrink-0 text-pacific-dark sm:block" />
          <ol className="hidden items-center gap-5 xl:flex">
            {state.sections.map((label, index) => (
              <li
                key={label}
                aria-current={index === section.index ? "step" : undefined}
                className={`flex items-center gap-2 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.12em] ${
                  index === section.index
                    ? "text-pacific-dark"
                    : index < section.index
                      ? "text-pacific-dark/35 line-through"
                      : "text-pacific-dark/35"
                }`}
              >
                <span className="tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {label}
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-6">
            <p className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.12em] text-pacific-dark/60">
              Warnings{" "}
              <span className="tabular-nums text-pacific-dark">
                {strikes} / {state.strikesAllowed}
              </span>
            </p>
            {state.camera && (
              <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded bg-pacific-light">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  aria-label="Your camera"
                  className="h-full w-full -scale-x-100 object-cover"
                />
              </div>
            )}
            <p
              role="timer"
              aria-label="Time left in this section"
              className={`rounded-md px-3 py-1 text-3xl font-light tabular-nums tracking-tight ${
                left <= 60_000
                  ? "bg-pacific-dark text-white"
                  : "text-pacific-dark"
              }`}
            >
              {clock(left)}
            </p>
          </div>
        </div>
        {(offline ||
          (state.camera && cameraLost) ||
          (state.screen === true && screenLost) ||
          faceAway) && (
          <div className="relative bg-pacific-dark text-white">
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.03]"
              style={{ backgroundImage: GRAIN }}
            />
            <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3 text-sm font-light lg:px-8">
              {offline ? (
                <p role="alert">{OFFLINE_WORDS}</p>
              ) : state.screen === true && screenLost ? (
                <>
                  <p role="alert">
                    Your screen is not shared. This counts as a warning, and
                    again every {AWAY_REPEAT_MS / 1000} seconds. Share your
                    entire screen again now. {screenProblem}
                  </p>
                  <MagneticButton
                    variant="primary-dark"
                    size="sm"
                    onClick={screenOn}
                    disabled={screenBusy}
                  >
                    <Monitor className="h-4 w-4" />
                    Share screen
                  </MagneticButton>
                </>
              ) : !(state.camera && cameraLost) ? (
                <p role="alert">{AWAY_WORDS}</p>
              ) : (
                <>
                  <p role="alert">
                    Your camera has stopped. This is recorded. Turn it on again
                    now.
                  </p>
                  <MagneticButton
                    variant="primary-dark"
                    size="sm"
                    onClick={cameraOn}
                    disabled={cameraBusy}
                  >
                    <Camera className="h-4 w-4" />
                    Turn camera on
                  </MagneticButton>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-12 md:py-16 lg:grid-cols-[260px_1fr] lg:gap-20 lg:px-8">
        {/* The section, and its questions by number. */}
        <div>
          <p className={EYEBROW}>
            Section {section.index + 1} of {state.sections.length}
          </p>
          <h1 className="mt-4 text-3xl font-light tracking-tight sm:text-4xl">
            {section.label}
          </h1>
          <p className="mt-3 text-sm font-light text-pacific-dark/60">
            {section.questions.length} questions, {section.minutes} minutes
          </p>
          <ol
            className="mt-8 grid grid-cols-5 gap-2"
            aria-label="Questions in this section"
          >
            {section.questions.map((entry, index) => {
              const isAnswered = answers[entry.n] !== undefined;
              const isCurrent = index === current;
              return (
                <li key={entry.n}>
                  <button
                    type="button"
                    onClick={() => setCurrent(index)}
                    aria-label={`Question ${index + 1}${isAnswered ? ", answered" : ", not answered"}`}
                    aria-current={isCurrent ? "true" : undefined}
                    className={`flex h-11 w-full items-center justify-center rounded-md border text-sm font-medium tabular-nums transition-colors duration-300 ${
                      isAnswered
                        ? "border-pacific-dark bg-pacific-dark text-white"
                        : "border-pacific-dark/25 text-pacific-dark hover:border-pacific-dark"
                    } ${
                      isCurrent
                        ? "outline outline-2 outline-offset-2 outline-pacific-dark"
                        : ""
                    }`}
                  >
                    {index + 1}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-6 text-sm font-light text-pacific-dark/60">
            <span className="tabular-nums">
              {answered} of {section.questions.length}
            </span>{" "}
            answered
          </p>
          <p
            aria-live="polite"
            className="mt-1 text-sm font-light text-pacific-dark/60"
          >
            {saveStatus === "saved"
              ? "All answers saved"
              : saveStatus === "saving"
                ? "Saving"
                : "Not saved yet. Trying again"}
          </p>
        </div>

        {/* The question on screen. */}
        {question && (
          <div
            role="group"
            aria-label={`Question ${current + 1}`}
            className="relative"
          >
            <Watermark />
            <p className={EYEBROW}>
              Question{" "}
              <span className="tabular-nums">
                {String(current + 1).padStart(2, "0")} /{" "}
                {String(section.questions.length).padStart(2, "0")}
              </span>
            </p>
            <p className="mt-6 max-w-3xl whitespace-pre-wrap text-xl font-light leading-relaxed sm:text-2xl">
              {question.text}
            </p>
            <fieldset className="mt-10 max-w-3xl space-y-3" disabled={timeUp}>
              <legend className="sr-only">Choose one answer</legend>
              {question.options.map((option, index) => {
                const isChosen = chosen === index;
                return (
                  <label
                    key={`${question.n}-${index}`}
                    className={`flex cursor-pointer items-start gap-5 rounded-md border px-5 py-4 text-base font-light leading-relaxed transition-colors duration-300 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-pacific-dark ${
                      isChosen
                        ? "border-pacific-dark bg-pacific-dark text-white"
                        : "border-pacific-dark/25 bg-white text-pacific-dark hover:border-pacific-dark"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${question.n}`}
                      checked={isChosen}
                      onChange={() => choose(question.n, index)}
                      className="sr-only"
                    />
                    <span className="w-5 shrink-0 text-sm font-medium leading-7">
                      {LETTERS[index]}
                    </span>
                    <span className="whitespace-pre-wrap">{option}</span>
                  </label>
                );
              })}
            </fieldset>

            <div className="mt-10 flex max-w-3xl flex-wrap items-center justify-between gap-4 border-t border-pacific-dark/15 pt-8">
              <div className="flex flex-wrap items-center gap-3">
                <MagneticButton
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrent(Math.max(0, current - 1))}
                  disabled={current === 0}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </MagneticButton>
                <MagneticButton
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrent(current + 1)}
                  disabled={lastQuestion}
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
                {chosen !== undefined && (
                  <MagneticButton
                    variant="ghost"
                    size="sm"
                    onClick={() => choose(question.n, null)}
                  >
                    Clear answer
                  </MagneticButton>
                )}
              </div>
              <MagneticButton
                size="sm"
                onClick={() => {
                  setUnsaved(false);
                  setConfirming(true);
                }}
              >
                {lastSection ? "Submit test" : "Finish section"}
              </MagneticButton>
            </div>
          </div>
        )}
      </div>

      {/* Closing a section is for good, so it is asked twice. */}
      {confirming && !timeUp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-pacific-dark/60 px-6"
        >
          <div className="w-full max-w-lg rounded-md bg-white p-8 text-pacific-dark md:p-10">
            <h2
              id="confirm-title"
              className="text-3xl font-light tracking-tight"
            >
              {lastSection ? "Submit your test?" : `Close ${section.label}?`}
            </h2>
            <p className="mt-4 text-base font-light leading-relaxed text-pacific-dark/70">
              You have answered {answered} of {section.questions.length}{" "}
              questions here, with {clock(left)} left.{" "}
              {lastSection
                ? "Once you submit, the test is over."
                : "Once you close this section you cannot open it again, and the next section's clock starts at once."}
            </p>
            {unsaved && (
              <p role="alert" className="mt-4 text-base font-light">
                Your last answer is not saved yet, so nothing was closed. Check
                your connection and press the button again in a moment.
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <MagneticButton
                variant="outline"
                size="sm"
                onClick={() => {
                  setConfirming(false);
                  setUnsaved(false);
                }}
                disabled={moving}
              >
                Keep working
              </MagneticButton>
              <MagneticButton size="sm" onClick={moveOn} disabled={moving}>
                {moving
                  ? "One moment"
                  : lastSection
                    ? "Submit test"
                    : "Close section"}
              </MagneticButton>
            </div>
          </div>
        </div>
      )}

      {/* Time is up here; the CMS opens the next section, or ends the test. */}
      {timeUp && !away && !lostSession && (
        <div
          role="status"
          className="fixed inset-0 z-40 flex items-center justify-center bg-white px-6 text-center text-pacific-dark"
        >
          <div>
            <p className={EYEBROW}>{section.label}</p>
            <p className="mt-6 text-4xl font-light tracking-tight sm:text-5xl">
              Time is up for this section.
            </p>
            <p className="mt-4 text-base font-light text-pacific-dark/70">
              {lastSection
                ? "Handing in your test."
                : "Opening the next section."}
            </p>
            {offline && (
              <p role="alert" className="mt-6 text-base font-light">
                The connection is lost. The clock is still running. This screen
                moves on as soon as the connection is back.
              </p>
            )}
          </div>
        </div>
      )}

      {/* The candidate left the test window. */}
      {away && !lostSession && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="away-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-pacific-dark px-6 text-white"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: GRAIN }}
          />
          <div className="relative max-w-xl">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-white/60">
              Warning{" "}
              <span className="tabular-nums">
                {strikes} of {state.strikesAllowed}
              </span>
            </p>
            <h2
              id="away-title"
              className="mt-6 text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl"
            >
              You left the test window.
            </h2>
            <p className="mt-6 text-base font-light leading-relaxed text-white/70">
              This is recorded. At {state.strikesAllowed} warnings the test ends
              by itself, and every {AWAY_REPEAT_MS / 1000} seconds you stay away
              counts as one more. The clock is still running.
            </p>
            <div className="mt-10">
              <MagneticButton
                variant="primary-dark"
                size="lg"
                onClick={() => void comeBack()}
              >
                Return to the test
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </div>
        </div>
      )}

      {/* The browser no longer holds this test (its cookie is gone). */}
      {lostSession && (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-white px-6 text-pacific-dark"
        >
          <div className="max-w-xl">
            <h2 className="text-4xl font-light tracking-tight sm:text-5xl">
              This browser has lost your test.
            </h2>
            <p className="mt-6 text-base font-light leading-relaxed text-pacific-dark/70">
              The answers you gave are saved and the clock is still running. Do
              not clear your browser&rsquo;s data during a test. Please tell the
              person who invited you what happened.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
