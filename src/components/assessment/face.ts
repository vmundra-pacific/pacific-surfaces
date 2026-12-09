"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

import { sendNote } from "./invigilation";

/**
 * Looking for the candidate's face in the camera picture, on their own
 * computer: the picture never leaves it for this. Before the start it
 * says whether the face can be seen well enough; during the test it says
 * when the face is gone or fully turned away. Moving the head, or looking
 * down at paper for a moment, is not counted.
 */

/** Where the detector's own files are served from: this site, nowhere else. */
const FILES = "/face";
const MODEL = `${FILES}/blaze_face_short_range.tflite`;

import {
  isFacing,
  lightVerdict,
  type LightVerdict,
  type Look,
  type Point,
} from "./face-rules";

export { LIGHT_WORDS } from "./face-rules";

type Detector = {
  detectForVideo: (
    video: HTMLVideoElement,
    at: number
  ) => {
    detections: {
      boundingBox?: {
        originX: number;
        originY: number;
        width: number;
        height: number;
      };
      keypoints?: Point[];
    }[];
  };
};

let loading: Promise<Detector | null> | null = null;

/** The detector, loaded once for the page; null when this browser cannot run it. */
export function loadDetector(): Promise<Detector | null> {
  loading ??= (async () => {
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const files = await vision.FilesetResolver.forVisionTasks(FILES);
      return (await vision.FaceDetector.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
        runningMode: "VIDEO",
        // A real face scores 0.9 and more; a pattern that only looks like one scores under 0.6.
        minDetectionConfidence: 0.7,
      })) as unknown as Detector;
    } catch {
      return null;
    }
  })();
  return loading;
}

const SMALL_W = 64;
const SMALL_H = 48;

/** The mean lightness of a part of the small picture (all of it without a box). */
function lightOf(
  pixels: Uint8ClampedArray,
  box?: { x0: number; y0: number; x1: number; y1: number }
): number {
  const x0 = Math.max(0, Math.floor(box?.x0 ?? 0));
  const y0 = Math.max(0, Math.floor(box?.y0 ?? 0));
  const x1 = Math.min(SMALL_W, Math.ceil(box?.x1 ?? SMALL_W));
  const y1 = Math.min(SMALL_H, Math.ceil(box?.y1 ?? SMALL_H));
  let sum = 0;
  let count = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (y * SMALL_W + x) * 4;
      sum += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
      count += 1;
    }
  }
  return count === 0 ? 0 : sum / count;
}

/** One look at the camera picture; null when there is no picture to look at. */
export function lookAt(
  detector: Detector,
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement
): Look | null {
  if (video.readyState < 2 || video.videoWidth === 0) return null;
  let found;
  try {
    found = detector.detectForVideo(video, performance.now()).detections;
  } catch {
    return null;
  }
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  canvas.width = SMALL_W;
  canvas.height = SMALL_H;
  context.drawImage(video, 0, 0, SMALL_W, SMALL_H);
  const pixels = context.getImageData(0, 0, SMALL_W, SMALL_H).data;
  const first = found[0];
  const box = first?.boundingBox;
  const sx = SMALL_W / video.videoWidth;
  const sy = SMALL_H / video.videoHeight;
  return {
    faces: found.length,
    facing: first ? isFacing(first.keypoints ?? []) : false,
    light: lightOf(pixels),
    faceLight: box
      ? lightOf(pixels, {
          x0: box.originX * sx,
          y0: box.originY * sy,
          x1: (box.originX + box.width) * sx,
          y1: (box.originY + box.height) * sy,
        })
      : null,
  };
}

/** Looks in a row that must agree before the start is opened: about two seconds. */
const STEADY_LOOKS = 4;
const READY_EVERY_MS = 500;

export type FaceReady =
  | { status: "off" }
  | { status: "loading" }
  | { status: "failed" }
  | { status: "looking"; verdict: LightVerdict }
  | { status: "ok" };

/**
 * Before the start: is the face seen clearly enough for the check to
 * work during the test? `ok` only after several looks in a row say so.
 * It advises only: the start is never held up by it.
 */
export function useFaceReady({
  active,
  video,
  stream,
}: {
  active: boolean;
  video: RefObject<HTMLVideoElement | null>;
  stream: MediaStream | null;
}): FaceReady {
  const [ready, setReady] = useState<FaceReady>({ status: "off" });

  useEffect(() => {
    if (!active || !stream) {
      setReady({ status: "off" });
      return;
    }
    let stopped = false;
    let timer = 0;
    setReady({ status: "loading" });
    void loadDetector().then((detector) => {
      if (stopped) return;
      if (!detector) {
        setReady({ status: "failed" });
        return;
      }
      const canvas = document.createElement("canvas");
      let steady = 0;
      let last: LightVerdict = "no-face";
      timer = window.setInterval(() => {
        const element = video.current;
        const look = element ? lookAt(detector, element, canvas) : null;
        if (!look) return;
        const verdict = lightVerdict(look);
        steady = verdict === "ok" ? steady + 1 : 0;
        last = verdict;
        if (steady >= STEADY_LOOKS) {
          setReady({ status: "ok" });
        } else {
          setReady({ status: "looking", verdict: last });
        }
      }, READY_EVERY_MS);
    });
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [active, stream, video]);

  return ready;
}

const WATCH_EVERY_MS = 1_000;

/**
 * During the test: `away` turns true once the face has been gone, or
 * fully turned away, for `awaySeconds` in a row, and false as soon as it
 * is back. Each is noted in the result. It is never a warning. Nothing is
 * judged while the camera itself has stopped: that is noted on its own.
 */
export function useFaceWatch({
  active,
  video,
  cameraLost,
  awaySeconds,
}: {
  active: boolean;
  video: RefObject<HTMLVideoElement | null>;
  cameraLost: boolean;
  awaySeconds: number;
}): { away: boolean } {
  const [away, setAway] = useState(false);
  const lost = useRef(cameraLost);
  lost.current = cameraLost;

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let timer = 0;
    void loadDetector().then((detector) => {
      if (stopped) return;
      if (!detector) {
        sendNote("face-check-off");
        return;
      }
      const canvas = document.createElement("canvas");
      let goneSince: number | null = null;
      let manySince: number | null = null;
      let isAway = false;
      let manyNoted = false;
      timer = window.setInterval(() => {
        if (lost.current) {
          goneSince = null;
          manySince = null;
          return;
        }
        const element = video.current;
        const look = element ? lookAt(detector, element, canvas) : null;
        if (!look) return;
        const now = Date.now();
        const here = look.faces > 0 && look.facing;
        if (here) {
          goneSince = null;
          if (isAway) {
            isAway = false;
            setAway(false);
            sendNote("face-back");
          }
        } else {
          goneSince ??= now;
          if (!isAway && now - goneSince >= awaySeconds * 1000) {
            isAway = true;
            setAway(true);
            sendNote("face-away");
          }
        }
        if (look.faces > 1) {
          manySince ??= now;
          if (!manyNoted && now - manySince >= awaySeconds * 1000) {
            manyNoted = true;
            sendNote("faces-many");
          }
        } else {
          manySince = null;
          manyNoted = false;
        }
      }, WATCH_EVERY_MS);
    });
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [active, video, awaySeconds]);

  return { away: away && !cameraLost };
}
