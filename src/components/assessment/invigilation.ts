"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { call, type EndedBy, type Reply } from "./api";

/**
 * The hiring test's invigilation, as far as a web page can see:
 *
 * - leaving the test window (full screen left, tab hidden, window not in
 *   front) is reported and counted by the CMS; at the count the owner set
 *   the CMS ends the test. Staying away keeps counting, once every
 *   AWAY_REPEAT_MS, so one long absence is not one warning.
 * - copy, cut, paste, right-click and a few keys are blocked and noted;
 * - a second screen is noted.
 *
 * Everything is written into the result in the CMS. A page cannot see a
 * phone or a person beside the candidate: the camera photos are for that.
 *
 * The screen is asked to stay awake during the test, so a candidate who
 * works a sum on paper is not counted as away when the display dims.
 */

/** Reports of one absence that arrive together count once (the CMS does the same). */
const STRIKE_GAP_MS = 3_000;
/** Still away after this long: counted again. */
export const AWAY_REPEAT_MS = 20_000;
/** The same blocked thing is noted at most this often. */
const NOTE_GAP_MS = 5_000;
/** Nothing counts in the first moment, while the browser settles into full screen. */
const ARM_AFTER_MS = 1_500;

type StrikeKind =
  | "left-full-screen"
  | "tab-hidden"
  | "window-left"
  | "screen-stopped";
type NoteKind =
  | "came-back"
  | "copy"
  | "cut"
  | "paste"
  | "right-click"
  | "shortcut"
  | "camera-off"
  | "camera-on"
  | "second-screen"
  | "screen-on"
  | "face-away"
  | "face-back"
  | "faces-many"
  | "face-check-off"
  | "face-unclear";

/**
 * The browser's own "choose what to share" window takes the page out of
 * full screen and out of focus. While it is open, and for a moment after,
 * that is not a leaving of the test window.
 */
let choosing = false;
let quietUntil = 0;
const warningsHeld = () => choosing || Date.now() < quietUntil;

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Keys blocked with Ctrl or Cmd held: copy, paste, cut, select all, print, save, view source, find. */
const BLOCKED_WITH_CTRL = new Set([
  "c",
  "v",
  "x",
  "a",
  "p",
  "s",
  "u",
  "f",
  "g",
]);

function isBlockedKey(event: KeyboardEvent): boolean {
  const key = event.key.toLowerCase();
  if (key === "f12" || key === "printscreen") return true;
  const ctrl = event.ctrlKey || event.metaKey;
  if (ctrl && event.shiftKey && (key === "i" || key === "j" || key === "c")) {
    return true;
  }
  return ctrl && !event.altKey && BLOCKED_WITH_CTRL.has(key);
}

export function sendNote(kind: NoteKind): void {
  void call("event", { kind });
}

/** A name for one report, made afresh for each: 32 hex characters. */
export function newReportId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    ""
  );
}

/**
 * Tells the CMS of one leaving of the test window. `page-reloaded` is the
 * page being loaded again while a test runs, which is a leaving too. Tried
 * up to three times, and every try carries the same id, so the CMS counts
 * the leaving once however many tries reach it. Gives the CMS's answer, or
 * null when none came.
 */
export async function reportLeaving(
  kind: StrikeKind | "page-reloaded",
  id: string = newReportId()
): Promise<Reply | null> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reply = await call("event", { kind, id });
    if (reply.ok) return reply;
    if (reply.reason !== "network" && reply.reason !== "unavailable") {
      return null;
    }
    await wait(1_500);
  }
  return null;
}

export async function enterFullScreen(): Promise<boolean> {
  if (document.fullscreenElement) return true;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    return Boolean(document.fullscreenElement);
  } catch {
    return false;
  }
}

/** Is the candidate out of the test window right now? */
const isOutside = (): StrikeKind | null => {
  if (document.hidden) return "tab-hidden";
  if (!document.fullscreenElement) return "left-full-screen";
  if (!document.hasFocus()) return "window-left";
  return null;
};

export function useInvigilation({
  active,
  initialStrikes,
  onEnded,
}: {
  active: boolean;
  initialStrikes: number;
  onEnded: (by: EndedBy) => void;
}) {
  const [strikes, setStrikes] = useState(initialStrikes);
  /** True from a counted absence until the candidate presses "Return". */
  const [away, setAway] = useState(false);
  const lastStrike = useRef(0);
  const lastNote = useRef<Record<string, number>>({});
  const ended = useRef(onEnded);
  useEffect(() => {
    ended.current = onEnded;
  }, [onEnded]);

  const note = useCallback((kind: NoteKind) => {
    const now = Date.now();
    if (now - (lastNote.current[kind] ?? 0) < NOTE_GAP_MS) return;
    lastNote.current[kind] = now;
    sendNote(kind);
  }, []);

  const strike = useCallback(async (kind: StrikeKind, gap = STRIKE_GAP_MS) => {
    setAway(true);
    const now = Date.now();
    if (now - lastStrike.current < gap) return;
    lastStrike.current = now;
    const reply = await reportLeaving(kind);
    if (!reply) return;
    if (typeof reply.strikes === "number") setStrikes(reply.strikes);
    if (reply.state?.status === "finished") ended.current(reply.state.endedBy);
  }, []);

  useEffect(() => {
    if (!active) return;
    const armedAt = Date.now() + ARM_AFTER_MS;
    const armed = () => Date.now() >= armedAt && !warningsHeld();

    const onFullScreen = () => {
      if (armed() && !document.fullscreenElement)
        void strike("left-full-screen");
    };
    const onVisibility = () => {
      if (armed() && document.hidden) void strike("tab-hidden");
    };
    const onBlur = () => {
      if (armed()) void strike("window-left");
    };
    const blockAndNote = (kind: NoteKind) => (event: Event) => {
      event.preventDefault();
      note(kind);
    };
    const onCopy = blockAndNote("copy");
    const onCut = blockAndNote("cut");
    const onPaste = blockAndNote("paste");
    const onMenu = blockAndNote("right-click");
    const onDrag = (event: Event) => event.preventDefault();
    const onKey = (event: KeyboardEvent) => {
      if (!isBlockedKey(event)) return;
      event.preventDefault();
      note("shortcut");
    };
    const onLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    // Still away: counted again, so a long absence is not one warning.
    const watch = window.setInterval(() => {
      if (!armed()) return;
      const outside = isOutside();
      if (outside) void strike(outside, AWAY_REPEAT_MS);
    }, 1_000);

    // The screen is asked to stay on. A browser lets go of this when the
    // page is hidden, so it is asked again each time the page shows.
    let awake: { release: () => Promise<void> } | null = null;
    let over = false;
    const stayAwake = () => {
      const lock = (
        navigator as Navigator & {
          wakeLock?: {
            request: (type: "screen") => Promise<typeof awake>;
          };
        }
      ).wakeLock;
      if (!lock || document.hidden) return;
      lock
        .request("screen")
        .then((held) => {
          if (over) void held?.release().catch(() => undefined);
          else awake = held;
        })
        .catch(() => undefined);
    };
    stayAwake();
    const onShown = () => {
      if (!document.hidden) stayAwake();
    };

    // Chromium tells a page when a second screen is connected.
    const screenInfo = window.screen as Screen &
      Partial<Pick<EventTarget, "addEventListener" | "removeEventListener">> & {
        isExtended?: boolean;
      };
    const onScreens = () => {
      if (screenInfo.isExtended === true) note("second-screen");
    };
    onScreens();

    document.addEventListener("fullscreenchange", onFullScreen);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("visibilitychange", onShown);
    window.addEventListener("blur", onBlur);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onMenu);
    document.addEventListener("dragstart", onDrag);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("beforeunload", onLeave);
    screenInfo.addEventListener?.("change", onScreens);
    return () => {
      window.clearInterval(watch);
      over = true;
      void awake?.release().catch(() => undefined);
      document.removeEventListener("fullscreenchange", onFullScreen);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("visibilitychange", onShown);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onMenu);
      document.removeEventListener("dragstart", onDrag);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("beforeunload", onLeave);
      screenInfo.removeEventListener?.("change", onScreens);
    };
  }, [active, note, strike]);

  /** The "Return to the test" button: back into full screen, and the warning closes. */
  const comeBack = useCallback(async () => {
    if (!(await enterFullScreen())) return;
    setAway(false);
    sendNote("came-back");
  }, []);

  /**
   * Shows the "Return to the test" screen without a warning, and gives the
   * candidate one stretch of staying away to press it: for the moment after
   * the browser's own sharing window has closed and left the page out of
   * full screen.
   */
  const rest = useCallback(() => {
    lastStrike.current = Date.now();
    setAway(true);
  }, []);

  return { strikes, setStrikes, away, comeBack, note, rest };
}

/** How wide a photo of the screen is sent. Words on it can still be read. */
const SCREEN_PHOTO_WIDTH = 1280;
/** The route takes a photo of the screen up to this many base64 characters. */
const SCREEN_PHOTO_MOST = 780 * 1024;

/**
 * Asks the candidate to share their screen. Only the entire screen is
 * taken: a window or a tab is let go at once. Gives the stream, or why
 * there is none: "refused" (nothing was shared) or "not-entire" (a window
 * or a tab was chosen, or this browser cannot say what was).
 */
export async function openScreen(): Promise<
  MediaStream | "refused" | "not-entire"
> {
  const media = navigator.mediaDevices as MediaDevices | undefined;
  if (!media || typeof media.getDisplayMedia !== "function") return "refused";
  choosing = true;
  try {
    const stream = await media.getDisplayMedia({
      audio: false,
      video: { displaySurface: "monitor", frameRate: { max: 5 } },
      // Chromium: offer the screens first, and never this tab alone.
      monitorTypeSurfaces: "include",
      selfBrowserSurface: "exclude",
      surfaceSwitching: "exclude",
    } as DisplayMediaStreamOptions);
    const track = stream.getVideoTracks()[0];
    const surface = (
      track?.getSettings() as MediaTrackSettings & { displaySurface?: string }
    )?.displaySurface;
    if (!track || surface !== "monitor") {
      stream.getTracks().forEach((one) => one.stop());
      return "not-entire";
    }
    return stream;
  } catch {
    return "refused";
  } finally {
    choosing = false;
    quietUntil = Date.now() + 2_000;
  }
}

/**
 * The candidate's screen during the test: a JPEG every `seconds`, sent to
 * the CMS's private file store through this site's route. When the sharing
 * ends, `lost` turns true until the screen is shared again; `onStopped`
 * is called then, and again for as long as it stays ended.
 */
export function useScreen({
  active,
  stream,
  seconds,
  onStopped,
}: {
  active: boolean;
  stream: MediaStream | null;
  seconds: number;
  onStopped: () => void;
}) {
  const [lost, setLost] = useState(false);
  /** Counts the endings of the sharing, so each is taken up as stopped. */
  const [endings, setEndings] = useState(0);
  const stopped = useRef(onStopped);
  useEffect(() => {
    stopped.current = onStopped;
  }, [onStopped]);

  useEffect(() => {
    if (!active) return;
    const track = stream?.getVideoTracks()[0];
    if (!track || track.readyState !== "live") {
      setLost(true);
      stopped.current();
      const again = window.setInterval(() => {
        if (!warningsHeld()) stopped.current();
      }, AWAY_REPEAT_MS);
      return () => window.clearInterval(again);
    }
    setLost(false);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    void video.play().catch(() => undefined);
    const canvas = document.createElement("canvas");
    const take = () => {
      if (video.readyState < 2 || track.readyState !== "live") return;
      if (!video.videoWidth || !video.videoHeight) return;
      const width = Math.min(SCREEN_PHOTO_WIDTH, video.videoWidth);
      canvas.width = width;
      canvas.height = Math.round(
        (video.videoHeight * width) / video.videoWidth
      );
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.5, 0.3, 0.15]) {
        const image = canvas.toDataURL("image/jpeg", quality).split(",")[1];
        if (image && image.length <= SCREEN_PHOTO_MOST) {
          void call("photo", { image, of: "screen" });
          return;
        }
      }
    };
    const onEnded = () => setEndings((count) => count + 1);
    track.addEventListener("ended", onEnded);
    const first = window.setTimeout(take, 2_000);
    const every = window.setInterval(take, seconds * 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
      track.removeEventListener("ended", onEnded);
      video.srcObject = null;
    };
  }, [active, stream, seconds, endings]);

  return { lost };
}

/**
 * The camera during the test: a small JPEG every `photoSeconds`, sent to
 * the CMS's private file store through this site's route. When the camera
 * stops, that is noted and `lost` turns true until it is turned on again.
 */
export function useCamera({
  active,
  stream,
  photoSeconds,
}: {
  active: boolean;
  stream: MediaStream | null;
  photoSeconds: number;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    if (stream) void video.play().catch(() => undefined);
  }, [stream]);

  useEffect(() => {
    if (!active) return;
    const track = stream?.getVideoTracks()[0];
    if (!track || track.readyState !== "live") {
      setLost(true);
      sendNote("camera-off");
      return;
    }
    setLost(false);
    const onLost = () => {
      setLost(true);
      sendNote("camera-off");
    };
    const onBack = () => {
      setLost(false);
      sendNote("camera-on");
    };
    track.addEventListener("ended", onLost);
    track.addEventListener("mute", onLost);
    track.addEventListener("unmute", onBack);

    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const take = () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || track.readyState !== "live") return;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL("image/jpeg", 0.6).split(",")[1];
      if (image) void call("photo", { image });
    };
    const first = window.setTimeout(take, 2_000);
    const every = window.setInterval(take, photoSeconds * 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
      track.removeEventListener("ended", onLost);
      track.removeEventListener("mute", onLost);
      track.removeEventListener("unmute", onBack);
    };
  }, [active, stream, photoSeconds]);

  return { videoRef, lost };
}

/** Asks for the camera: a small picture, the front camera where there are two. */
export async function openCamera(): Promise<MediaStream | null> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: "user",
      },
    });
  } catch {
    return null;
  }
}

/**
 * A phone or a tablet: by what the browser says it is, or a touch screen
 * with nothing else to point with (no mouse, no trackpad). A laptop that
 * also has a touch screen is a computer.
 */
function isPhoneOrTablet(): boolean {
  const browser = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };
  if (browser.userAgentData?.mobile === true) return true;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) return true;
  if (navigator.maxTouchPoints === 0) return false;
  if (typeof window.matchMedia !== "function") return false;
  return (
    !window.matchMedia("(any-pointer: fine)").matches &&
    !window.matchMedia("(any-hover: hover)").matches
  );
}

/**
 * Can this browser run the test at all? It needs full screen, and a
 * computer: on a phone the screen switching itself off, or a swipe from
 * the edge, would count as leaving the test.
 */
export function browserCanRunTest(): boolean {
  return (
    typeof document !== "undefined" &&
    document.fullscreenEnabled === true &&
    typeof document.documentElement.requestFullscreen === "function" &&
    !isPhoneOrTablet()
  );
}
