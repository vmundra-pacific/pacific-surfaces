/**
 * POST /api/warranty/register
 *
 * The registration form of /warranty (owner, 2026-12-14): the owner of an
 * installation registers it, with a photo or PDF of the invoice (clause I
 * of the Pacific Warranty Programme). multipart/form-data: the fields
 * below and one file `invoice`.
 *
 * In order:
 *   1. check every field and the invoice (its kind from its bytes);
 *   2. make the registration number (PWR-…) and save the entry with the
 *      invoice in the CMS (src/cms/forms.ts, door "warranty-registration");
 *   3. email the team and the owner (best-effort, src/lib/warranty-server.ts);
 *   4. answer the number, shown on the page.
 *
 * A late registration (over 60 days) or one with no batch number is still
 * taken: clause I honours claims even with no registration, so the team
 * decides, not the form. The answer never carries the CMS's own id.
 *
 * LEADS_DRY_RUN=1 (never in production) logs instead of saving or mailing.
 */
import { NextRequest, NextResponse } from "next/server";
import { cmsEntryUrl, cmsFormsConfigured, saveWarranty } from "@/cms/forms";
import { clampField, FIELD_LIMITS } from "@/lib/escape";
import { getClientIp, rateLimit, FORM_RATE_LIMIT } from "@/lib/rate-limit";
import {
  EMAIL_PATTERN,
  PROPERTY_TYPES,
  WARRANTY_APPLICATIONS,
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
      { error: "Warranty registration is not available right now." },
      { status: 503 }
    );
  if (bodyTooLarge(req.headers.get("content-length")))
    return invalid(
      "invoice",
      "The files are too large. Send a smaller photo of the invoice."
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
    // A bot filled the hidden field: accept quietly, keep nothing.
    if (text("website", 200)) return NextResponse.json({ success: true });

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

    const propertyType = PROPERTY_TYPES.find(
      (p) => p.value === text("propertyType", 40)
    );
    if (!propertyType)
      return invalid("propertyType", "Choose home or commercial.");
    const collection = WARRANTY_COLLECTIONS.find(
      (c) => c.value === text("collection", 40)
    );
    if (!collection) return invalid("collection", "Choose the collection.");
    const design = text("design", FIELD_LIMITS.shortText);
    if (!design) return invalid("design", "Enter the design name.");
    const applications = form
      .getAll("applications")
      .map((v) => String(v))
      .filter((v) => WARRANTY_APPLICATIONS.some((a) => a.value === v))
      .slice(0, 8);
    if (applications.length === 0)
      return invalid("applications", "Choose where the surface is installed.");

    const today = todayIso();
    const installDate = isoDate(text("installDate", 10));
    if (!installDate || installDate > today || installDate < "2000-01-01")
      return invalid("installDate", "Enter the date of installation.");
    const invoiceNumber = text("invoiceNumber", FIELD_LIMITS.shortText);
    if (!invoiceNumber)
      return invalid("invoiceNumber", "Enter the invoice number.");
    const invoiceDateRaw = text("invoiceDate", 10);
    const invoiceDate = invoiceDateRaw ? isoDate(invoiceDateRaw) : null;
    if (invoiceDateRaw && (!invoiceDate || invoiceDate > today))
      return invalid(
        "invoiceDate",
        "Enter the invoice date, or leave it empty."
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
    const batchNumber = text("batchNumber", FIELD_LIMITS.shortText);
    const eclipseOk = text("eclipseIndoorsNoSun", 10) === "yes";
    if (collection.value === "eclipse" && !eclipseOk)
      return invalid(
        "eclipseIndoorsNoSun",
        "Eclipse is covered only indoors, not walked on and out of direct sun. Tick to confirm."
      );
    const comments = text("comments", FIELD_LIMITS.message);
    if (text("consent", 10) !== "yes")
      return invalid("consent", "Tick the box to agree.");

    const invoice = await readInvoice(form);
    if (!invoice.ok) return invalid("invoice", invoice.error);

    const registrationNumber = warrantyNumber("PWR");
    const fields = {
      submittedAt: new Date().toISOString(),
      registrationNumber,
      name,
      email,
      phone,
      country,
      address,
      city: city || undefined,
      postcode: postcode || undefined,
      propertyType: propertyType.value,
      collection: collection.value,
      design,
      applications,
      installDate,
      invoiceNumber,
      invoiceDate: invoiceDate || undefined,
      dealer,
      fabricator,
      batchNumber: batchNumber || undefined,
      eclipseIndoorsNoSun: collection.value === "eclipse" ? true : undefined,
      comments: comments || undefined,
      consent: true,
      consentText: WARRANTY_CONSENT_TEXT,
      referrer: text("referrer", FIELD_LIMITS.address) || undefined,
      pageUrl: text("pageUrl", FIELD_LIMITS.address) || undefined,
      status: "new",
    };

    if (dryRun) {
      console.info("[warranty/register] dry run, not saved:", {
        ...fields,
        invoice: `${invoice.file.name} (${invoice.file.type}, ${invoice.file.bytes.byteLength} bytes)`,
      });
      return NextResponse.json({
        success: true,
        number: registrationNumber,
        dryRun: true,
      });
    }

    const saved = await saveWarranty(
      "warranty-registration",
      fields,
      invoice.file
    );
    if (saved.outcome !== "duplicate" || saved.retried) {
      await sendWarrantyEmails({
        kind: "registration",
        number: registrationNumber,
        ownerName: name,
        ownerEmail: email,
        rows: [
          ["Owner", name],
          ["Email", email],
          ["Phone", phone],
          [
            "Address",
            [address, city, postcode, country].filter(Boolean).join(", "),
          ],
          ["Property", propertyType.label],
          ["Collection", `${collection.label} (${collection.term})`],
          ["Design", design],
          ["Installed as", applications.join(", ")],
          ["Installed on", installDate],
          [
            "Invoice",
            `${invoiceNumber}${invoiceDate ? ` of ${invoiceDate}` : ""}`,
          ],
          ["Dealer", dealer],
          ["Fabricator", fabricator],
          ["Batch number", batchNumber || "Not given"],
          ["Comments", comments],
        ],
        files: "Invoice attached in the CMS.",
        cmsLink: saved.id
          ? cmsEntryUrl("warranty-registrations", saved.id)
          : null,
      });
    }
    return NextResponse.json(
      { success: true, number: registrationNumber },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[warranty/register] failed:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
