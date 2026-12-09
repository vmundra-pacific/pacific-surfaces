/**
 * What the face check decides from one look at the camera picture. No
 * browser code here, so the rules can be checked on their own.
 */

/** A point of the face, across the picture from 0 (left edge) to 1. */
export type Point = { x: number; y: number };

export type Look = {
  faces: number;
  /** The one face is turned to the screen, or near enough. */
  facing: boolean;
  /** How light the whole picture is, 0 to 255. */
  light: number;
  /** How light the face is, 0 to 255; null without a face. */
  faceLight: number | null;
};

export type LightVerdict = "ok" | "dark" | "backlit" | "no-face" | "many";

/**
 * Is the face turned fully away? The detector marks the eyes, the nose
 * and the two ears. Facing the screen, the nose sits between the ears; a
 * head turned right round to one side puts the nose at, or past, an ear.
 * Anything short of that is only a moved head, and counts as facing.
 */
export function isFacing(points: Point[]): boolean {
  if (points.length < 6) return true;
  const nose = points[2];
  const a = points[4];
  const b = points[5];
  const wide = Math.abs(a.x - b.x);
  if (wide < 0.01) return false;
  const along = (nose.x - Math.min(a.x, b.x)) / wide;
  return along > 0.05 && along < 0.95;
}

/** What to tell the candidate about the picture before the start. */
export function lightVerdict(look: Look): LightVerdict {
  if (look.faces > 1) return "many";
  if (look.faces === 0 || !look.facing)
    return look.light < 45 ? "dark" : "no-face";
  const face = look.faceLight ?? look.light;
  if (face < 55) return look.light > 120 ? "backlit" : "dark";
  if (look.light > 130 && face < look.light * 0.5) return "backlit";
  return "ok";
}

export const LIGHT_WORDS: Record<LightVerdict, string> = {
  ok: "We can see you clearly.",
  dark: "The picture is too dark. Turn on a light, or sit facing a window.",
  backlit:
    "The light is behind you. Turn so that the light falls on your face, not on your back.",
  "no-face":
    "We cannot see your face. Sit facing the camera, with your whole face in the picture.",
  many: "More than one face is in the picture. Sit alone.",
};
