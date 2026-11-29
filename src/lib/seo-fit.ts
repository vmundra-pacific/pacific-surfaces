import { clipAtWord } from "@/lib/portable-text";

/**
 * Keeping titles and meta descriptions within what search results show:
 * about 60 characters of a title and 160 of a description. The site
 * audit of 2026-11-19 found 184 titles and 239 descriptions over those;
 * most were typed in the CMS (blog and product SEO fields) or built as
 * "<title> — Pacific Surfaces Blog".
 */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

/** A title's first sentence or part ("…in 2025?", "…: designs", "… |"),
 *  when that alone is a fair title (20 to 60 characters). */
function leadingPart(title: string): string | null {
  const m =
    title.match(/^(.{20,60}?[?!:])\s/) ?? title.match(/^(.{20,60}?)\s+[|—–]\s/);
  return m ? m[1].replace(/:$/, "").trim() : null;
}

/**
 * The first candidate that fits in 60 characters. If none does, the last
 * candidate's first sentence or part, else the last candidate cut at a
 * word. Empty candidates are skipped.
 */
export function fitTitle(...candidates: (string | null | undefined)[]): string {
  const list = candidates
    // "Meta title Best Quartz Brands in Kerala": a label pasted into the
    // CMS field with the title.
    .map((c) =>
      c
        ?.replace(/\s+/g, " ")
        .trim()
        .replace(/^meta title\b[:\s-]*/i, "")
    )
    .filter((c): c is string => !!c);
  const fits = list.find((c) => c.length <= TITLE_MAX);
  if (fits) return fits;
  const last = list[list.length - 1] ?? "";
  return leadingPart(last) ?? clipAtWord(last, TITLE_MAX - 1);
}

/** The first non-empty description, cut at a word near 155 if it runs
 *  past 160. undefined if there is none. */
export function fitDescription(
  ...candidates: (string | null | undefined)[]
): string | undefined {
  const first = candidates
    .map((c) => c?.replace(/\s+/g, " ").trim())
    .find((c): c is string => !!c);
  if (!first) return undefined;
  return first.length > DESCRIPTION_MAX ? clipAtWord(first, 155) : first;
}
