import "server-only";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import type { FormFile } from "@/cms/forms";
import { escapeHtml } from "@/lib/escape";
import { transporter } from "@/lib/mail";
import {
  MAX_INVOICE_PDF_BYTES,
  MAX_PHOTO_BYTES,
  MAX_REQUEST_BYTES,
  WARRANTY_EMAIL,
  WARRANTY_WHATSAPP,
  sniffFileKind,
} from "@/lib/warranty";

/**
 * What the two warranty routes share (/api/warranty/register and
 * /api/warranty/claim): reading the files, making the entry's number and
 * the two emails. See src/lib/warranty.ts for the programme itself.
 */

/**
 * LEADS_DRY_RUN=1, outside production only: the entry is logged, not
 * saved, and no email goes out, so the page can be tried on a computer
 * with no CMS and no mail settings (as /api/where-to-buy/lead).
 */
export const warrantyDryRun = () =>
  process.env.LEADS_DRY_RUN === "1" && process.env.NODE_ENV !== "production";

/** Where the team's copy of every registration and claim goes. */
const inbox = () => process.env.WARRANTY_INBOX_EMAIL || WARRANTY_EMAIL;

const mailReady = () =>
  !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

/** A 400 naming the field, so the form can point at it. */
export const invalid = (field: string, error: string) =>
  NextResponse.json({ error, field }, { status: 400 });

/** Is the request body small enough for the host to have taken it whole? */
export function bodyTooLarge(contentLength: string | null): boolean {
  const n = Number(contentLength);
  return Number.isFinite(n) && n > MAX_REQUEST_BYTES + 64 * 1024;
}

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

// Crockford's letters: no I, L, O or U, so a number read out on the
// phone is not mistaken.
const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * A registration (PWR-) or claim (PWC-) number: the date, then six random
 * letters, e.g. PWR-261214-7KQ2MX. Random from the operating system, so
 * two the same in one day is a one-in-a-billion chance; the CMS holds
 * each number once.
 */
export function warrantyNumber(prefix: "PWR" | "PWC"): string {
  const d = new Date(Date.now() + 5.5 * 3_600_000).toISOString();
  const date = d.slice(2, 4) + d.slice(5, 7) + d.slice(8, 10);
  const bytes = randomBytes(6);
  const code = Array.from(bytes, (b) => LETTERS[b & 31]).join("");
  return `${prefix}-${date}-${code}`;
}

/* ------------------------------------------------------------------ */
/* Files                                                               */
/* ------------------------------------------------------------------ */

const MIME = { pdf: "application/pdf", jpeg: "image/jpeg", png: "image/png" };

type FileCheck = { ok: true; file: FormFile } | { ok: false; error: string };

/** The bytes of one uploaded file, its kind read from the bytes. */
async function readFile(
  part: FormDataEntryValue | null,
  allowPdf: boolean,
  what: string
): Promise<FileCheck> {
  if (!part || typeof part === "string" || part.size === 0)
    return { ok: false, error: `Add ${what}.` };
  const bytes = new Uint8Array(await part.arrayBuffer());
  const kind = sniffFileKind(bytes);
  if (!kind || (kind === "pdf" && !allowPdf))
    return {
      ok: false,
      error: allowPdf
        ? `${capital(what)} must be a PDF, JPEG or PNG file.`
        : `${capital(what)} must be a JPEG or PNG photo.`,
    };
  const limit = kind === "pdf" ? MAX_INVOICE_PDF_BYTES : MAX_PHOTO_BYTES * 3;
  if (bytes.byteLength > limit)
    return {
      ok: false,
      error:
        kind === "pdf"
          ? `${capital(what)} is larger than 3 MB. Send a photo of it instead.`
          : `${capital(what)} is too large.`,
    };
  const name = (part.name || "file").slice(0, 120);
  return { ok: true, file: { name, type: MIME[kind], bytes } };
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const readInvoice = (form: FormData) =>
  readFile(form.get("invoice"), true, "the invoice");

export async function readPhotos(
  form: FormData,
  min: number,
  max: number
): Promise<{ ok: true; files: FormFile[] } | { ok: false; error: string }> {
  const parts = form.getAll("photos");
  if (parts.length < min)
    return { ok: false, error: `Add at least ${min} photos.` };
  if (parts.length > max)
    return { ok: false, error: `Add no more than ${max} photos.` };
  const files: FormFile[] = [];
  for (const [i, part] of parts.entries()) {
    const read = await readFile(part, false, `photo ${i + 1}`);
    if (!read.ok) return read;
    files.push(read.file);
  }
  return { ok: true, files };
}

/* ------------------------------------------------------------------ */
/* Emails                                                              */
/* ------------------------------------------------------------------ */

const row = (label: string, value: string | undefined) =>
  `<tr><td style="width:170px"><strong>${label}</strong></td><td>${escapeHtml(value ?? "") || "-"}</td></tr>`;

/**
 * The team's copy (to info@, or WARRANTY_INBOX_EMAIL) and the owner's
 * confirmation with their number. Best-effort: the entry is already saved
 * in the CMS, so a mail failure is logged and the visitor still sees the
 * number. Every value is visitor-typed and escaped.
 */
export async function sendWarrantyEmails(opts: {
  kind: "registration" | "claim";
  number: string;
  ownerName: string;
  ownerEmail: string;
  rows: [string, string | undefined][];
  files: string;
  cmsLink: string | null;
}) {
  if (!mailReady()) {
    console.warn("[warranty] SMTP is not set: no emails sent");
    return;
  }
  const title =
    opts.kind === "registration"
      ? "Warranty registration"
      : "Warranty claim (suspected defect)";
  const from = `"Pacific Warranty" <${process.env.SMTP_USER}>`;
  const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ");
  try {
    await transporter.sendMail({
      from,
      to: inbox(),
      replyTo: opts.ownerEmail,
      subject: `${opts.kind === "registration" ? "🛡️" : "⚠️"} ${title} ${opts.number} - ${oneLine(opts.ownerName)}`,
      html: `
      <div style="font-family:Arial,sans-serif;max-width:700px;margin:auto">
        <h2 style="color:#112732">${title} ${escapeHtml(opts.number)}</h2>
        <table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse;width:100%">
          ${opts.rows.map(([k, v]) => row(k, v)).join("")}
        </table>
        <p>${escapeHtml(opts.files)}</p>
        ${opts.cmsLink ? `<p><a href="${escapeHtml(opts.cmsLink)}">Open it in the CMS</a> (the files open there).</p>` : ""}
      </div>`,
    });
  } catch (error) {
    console.error("[warranty] team email failed:", error);
  }

  const next =
    opts.kind === "registration"
      ? `<p>Keep this number with your invoice. If you ever need to make a claim, quote it on the claim form.</p>`
      : `<p>We will acknowledge your claim within 5 working days and arrange an inspection within 15 working days. Please stop using the affected area if the damage could spread, and do not repair it.</p>`;
  try {
    await transporter.sendMail({
      from,
      to: opts.ownerEmail,
      replyTo: WARRANTY_EMAIL,
      subject: `Your Pacific ${opts.kind === "registration" ? "warranty registration" : "warranty claim"}: ${opts.number}`,
      html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#112732">
        <p>Dear ${escapeHtml(opts.ownerName)},</p>
        <p>Thank you. We have received your ${opts.kind === "registration" ? "warranty registration" : "warranty claim"}.</p>
        <p style="font-size:20px"><strong>${escapeHtml(opts.number)}</strong></p>
        ${next}
        <p>Questions: reply to this email, write to ${WARRANTY_EMAIL} or WhatsApp ${WARRANTY_WHATSAPP}.</p>
        <p>Pacific Warranty Services<br/>Pacific Engineered Surfaces Pvt. Ltd.</p>
      </div>`,
    });
  } catch (error) {
    console.error("[warranty] owner email failed:", error);
  }
}
