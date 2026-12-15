/**
 * POST /api/warranty/claim
 *
 * The claim form of /warranty (owner, 2026-12-14): report a suspected
 * manufacturing defect, as "How do I make a claim?" B of the Pacific
 * Warranty Programme asks: the owner's details, the registration number
 * if registered, the invoice, the batch number, at least four photos and
 * a short description. multipart/form-data: the fields below, one file
 * `invoice` and 4 to 6 files `photos` (the page shrinks each photo first,
 * so the request fits the host's limit).
 *
 * Saved in the CMS with its files (door "warranty-claim"), then emailed
 * to the team and the owner (best-effort). The page shows the claim
 * number (PWC-…). The programme promises an acknowledgement within 5
 * working days: that is the team's, not this route's.
 *
 * LEADS_DRY_RUN=1 (never in production) logs instead of saving or mailing.
 */
import { NextRequest, NextResponse } from "next/server";
import { cmsEntryUrl, cmsFormsConfigured, saveWarranty } from "@/cms/forms";
import { clampField, FIELD_LIMITS } from "@/lib/escape";
import { getClientIp, rateLimit, FORM_RATE_LIMIT } from "@/lib/rate-limit";
import {
  EMAIL_PATTERN,
  MAX_CLAIM_PHOTOS,
  MIN_CLAIM_PHOTOS,
  WARRANTY_COLLECTIONS,
  WARRANTY_CONSENT_TEXT,
  isoDate,
  todayIso,
  worldPhone,
} from "@/lib/warranty";
import {
  bodyTooLarge,
  invalid,
  readInvoice,
  readPhotos,
  sendWarrantyEmails,
  warrantyDryRun,
  warrantyNumber,
} from "@/lib/warranty-server";

export const runtime = "nodejs";
// Up to two tries of the CMS's upload door, 60 seconds each, and the mail.
export const maxDuration = 150;

export async function POST(req: NextRequest) {
  const dryRun = warrantyDryRun();
  if (!cmsFormsConfigured() && !dryRun)
    return NextResponse.json(
      {
        error:
          "Warranty claims cannot be sent right now. Please email or WhatsApp us.",
      },
      { status: 503 }
    );
  if (bodyTooLarge(req.headers.get("content-length")))
    return invalid(
      "photos",
      "The files are too large together. Remove a photo and try again."
    );

  const limit = rateLimit(
    `form:${getClientIp(req)}`,
    FORM_RATE_LIMIT.limit,
    FORM_RATE_LIMIT.windowMs
  );
  if (!limit.allowed)
    return NextResponse.json(
      { error: "Too many tries. Please try again in a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );

  try {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return invalid("form", "The form could not be read. Please try again.");
    }
    const text = (name: string, max: number) => clampField(form.get(name), max);
    if (text("website", 200)) return NextResponse.json({ success: true });

    const registrationNumber = text("registrationNumber", 40).toUpperCase();
    const name = text("name", FIELD_LIMITS.name);
    if (name.length < 2) return invalid("name", "Enter your name.");
    const email = text("email", FIELD_LIMITS.email);
    if (!EMAIL_PATTERN.test(email))
      return invalid("email", "Enter a valid email address.");
    const phone = worldPhone(text("phone", FIELD_LIMITS.phone));
    if (!phone)
      return invalid("phone", "Enter a phone number with its country code.");
    const country = text("country", FIELD_LIMITS.shortText);
    if (!country) return invalid("country", "Enter the country.");
    const address = text("address", FIELD_LIMITS.address);
    if (address.length < 5)
      return invalid("address", "Enter the address of the installation.");
    const city = text("city", FIELD_LIMITS.shortText);
    const postcode = text("postcode", 40);

    const collection = WARRANTY_COLLECTIONS.find(
      (c) => c.value === text("collection", 40)
    );
    if (!collection) return invalid("collection", "Choose the collection.");
    const design = text("design", FIELD_LIMITS.shortText);
    if (!design) return invalid("design", "Enter the design name.");
    const batchNumber = text("batchNumber", FIELD_LIMITS.shortText);

    const today = todayIso();
    const installDate = isoDate(text("installDate", 10));
    if (!installDate || installDate > today || installDate < "2000-01-01")
      return invalid("installDate", "Enter the date of installation.");
    const noticedDate = isoDate(text("noticedDate", 10));
    if (!noticedDate || noticedDate > today || noticedDate < installDate)
      return invalid(
        "noticedDate",
        "Enter when you first noticed the problem."
      );
    const dealer = text("dealer", FIELD_LIMITS.shortText);
    if (!dealer)
      return invalid(
        "dealer",
        "Enter the dealer or distributor you bought from."
      );
    const fabricator = text("fabricator", FIELD_LIMITS.shortText);
    if (!fabricator)
      return invalid("fabricator", "Enter the fabricator who installed it.");
    const description = text("description", FIELD_LIMITS.message);
    if (description.length < 20)
      return invalid(
        "description",
        "Tell us when and how the problem appeared (a few sentences)."
      );
    if (text("consent", 10) !== "yes")
      return invalid("consent", "Tick the box to agree.");

    const invoice = await readInvoice(form);
    if (!invoice.ok) return invalid("invoice", invoice.error);
    const photos = await readPhotos(form, MIN_CLAIM_PHOTOS, MAX_CLAIM_PHOTOS);
    if (!photos.ok) return invalid("photos", photos.error);

    const claimNumber = warrantyNumber("PWC");
    const fields = {
      submittedAt: new Date().toISOString(),
      claimNumber,
      registrationNumber: registrationNumber || undefined,
      name,
      email,
      phone,
      country,
      address,
      city: city || undefined,
      postcode: postcode || undefined,
      collection: collection.value,
      design,
      batchNumber: batchNumber || undefined,
      installDate,
      noticedDate,
      dealer,
      fabricator,
      description,
      consent: true,
      consentText: WARRANTY_CONSENT_TEXT,
      referrer: text("referrer", FIELD_LIMITS.address) || undefined,
      pageUrl: text("pageUrl", FIELD_LIMITS.address) || undefined,
      status: "new",
    };

    if (dryRun) {
      console.info("[warranty/claim] dry run, not saved:", {
        ...fields,
        invoice: `${invoice.file.name} (${invoice.file.bytes.byteLength} bytes)`,
        photos: photos.files.map(
          (p) => `${p.name} (${p.bytes.byteLength} bytes)`
        ),
      });
      return NextResponse.json({
        success: true,
        number: claimNumber,
        dryRun: true,
      });
    }

    const saved = await saveWarranty(
      "warranty-claim",
      fields,
      invoice.file,
      photos.files
    );
    if (saved.outcome !== "duplicate" || saved.retried) {
      await sendWarrantyEmails({
        kind: "claim",
        number: claimNumber,
        ownerName: name,
        ownerEmail: email,
        rows: [
          [
            "Registration number",
            registrationNumber || "Not registered / not given",
          ],
          ["Owner", name],
          ["Email", email],
          ["Phone", phone],
          [
            "Address",
            [address, city, postcode, country].filter(Boolean).join(", "),
          ],
          ["Collection", `${collection.label} (${collection.term})`],
          ["Design", design],
          ["Batch number", batchNumber || "Not given"],
          ["Installed on", installDate],
          ["Noticed on", noticedDate],
          ["Dealer", dealer],
          ["Fabricator", fabricator],
          ["What happened", description],
        ],
        files: `Invoice and ${photos.files.length} photos attached in the CMS.`,
        cmsLink: saved.id ? cmsEntryUrl("warranty-claims", saved.id) : null,
      });
    }
    return NextResponse.json(
      { success: true, number: claimNumber },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[warranty/claim] failed:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
