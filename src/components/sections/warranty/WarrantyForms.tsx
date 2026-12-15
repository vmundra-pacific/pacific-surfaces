"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle, FileText, ImagePlus, X } from "lucide-react";
import { MagneticButton } from "@/components/ui/magnetic-button";
import {
  CLAIM_PHOTO_HINTS,
  MAX_CLAIM_PHOTOS,
  MAX_INVOICE_PDF_BYTES,
  MAX_PHOTO_BYTES,
  MAX_REQUEST_BYTES,
  MIN_CLAIM_PHOTOS,
  PROGRAMME_START,
  PROPERTY_TYPES,
  REGISTER_WITHIN_DAYS,
  WARRANTY_APPLICATIONS,
  WARRANTY_COLLECTIONS,
  WARRANTY_CONSENT_TEXT,
  WARRANTY_EMAIL,
  WARRANTY_WHATSAPP,
  WARRANTY_WHATSAPP_LINK,
  daysBetween,
  todayIso,
} from "@/lib/warranty";
import { cn } from "@/lib/utils";

/**
 * The two forms of /warranty (owner, 2026-12-14): register an
 * installation, and report a suspected defect. Tabs, opened by the
 * address too (#register, #claim), so a dealer or an email can link
 * straight to either. Photos are shrunk in the browser before sending:
 * the site's host takes at most about 4.5 MB in one request, and a
 * phone photo alone can be larger (src/lib/warranty.ts).
 */

type Tab = "register" | "claim";

export const FIELD =
  "w-full border border-pacific-mid/25 rounded-md bg-white px-3 py-2.5 text-sm font-light text-pacific-dark placeholder-pacific-mid/60 focus:outline-none focus:border-pacific-dark transition-colors";
export const LABEL =
  "mb-1.5 block text-[10px] font-medium tracking-[0.25em] uppercase text-pacific-mid";
const NOTE = "mt-1.5 text-xs font-light text-pacific-dark/60";

/* ------------------------------------------------------------------ */
/* Shrinking files in the browser                                      */
/* ------------------------------------------------------------------ */

type Prepared = { file: File; preview: string | null };

/** A photo as a JPEG no wider or taller than `maxSide`, under `maxBytes`. */
async function shrinkImage(
  file: File,
  maxSide: number,
  maxBytes: number
): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      `“${file.name}” could not be opened. Please use a JPEG or PNG photo (on an iPhone: Settings › Camera › Formats › Most Compatible).`
    );
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx)
    throw new Error(
      "This browser cannot prepare photos. Please try another browser."
    );
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  // Smaller steps first in quality, then in size: a very detailed photo
  // still fits, a little smaller.
  for (const side of [maxSide, maxSide * 0.8, maxSide * 0.6]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.58]) {
      const blob = await new Promise<Blob | null>((r) =>
        canvas.toBlob(r, "image/jpeg", quality)
      );
      if (blob && blob.size <= maxBytes) {
        bitmap.close();
        return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
      }
    }
  }
  bitmap.close();
  throw new Error(
    `“${file.name}” is too large even after shrinking. Please use a smaller photo.`
  );
}

async function prepareInvoice(file: File): Promise<Prepared> {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    if (file.size > MAX_INVOICE_PDF_BYTES)
      throw new Error(
        "This PDF is larger than 3 MB. Please send a photo of the invoice instead."
      );
    return { file, preview: null };
  }
  const shrunk = await shrinkImage(file, 2000, MAX_PHOTO_BYTES * 1.4);
  return { file: shrunk, preview: URL.createObjectURL(shrunk) };
}

async function preparePhoto(file: File): Promise<Prepared> {
  const shrunk = await shrinkImage(file, 1600, MAX_PHOTO_BYTES * 0.6);
  return { file: shrunk, preview: URL.createObjectURL(shrunk) };
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function Field({
  label,
  name,
  error,
  children,
  note,
  className,
}: {
  label: string;
  name: string;
  error?: string;
  children: React.ReactNode;
  note?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className} data-field={name}>
      <label htmlFor={`w-${name}`} className={LABEL}>
        {label}
      </label>
      {children}
      {note && <p className={NOTE}>{note}</p>}
      {error && (
        <p
          role="alert"
          className="mt-1.5 text-xs font-medium text-pacific-dark"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function SectionTitle({
  n,
  children,
}: {
  n: string;
  children: React.ReactNode;
}) {
  return (
    <h3 className="col-span-full flex items-baseline gap-3 border-t border-pacific-mid/20 pt-8 text-lg font-light tracking-tight text-pacific-dark">
      <span className="text-[10px] font-medium tracking-[0.25em] text-pacific-mid">
        {n}
      </span>
      {children}
    </h3>
  );
}

function InvoiceInput({
  value,
  onChange,
  error,
}: {
  value: Prepared | null;
  onChange: (p: Prepared | null, error?: string) => void;
  error?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Field
      label="Invoice (photo or PDF)"
      name="invoice"
      error={error}
      note="The invoice must show your name, the dealer and the design. A PDF up to 3 MB, or a clear photo."
      className="col-span-full"
    >
      {value ? (
        <div className="flex items-center gap-3 rounded-md border border-pacific-mid/25 bg-white p-3">
          {value.preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value.preview}
              alt=""
              className="h-14 w-14 rounded object-cover"
            />
          ) : (
            <FileText className="h-6 w-6 text-pacific-mid" />
          )}
          <span className="flex-1 truncate text-sm font-light text-pacific-dark">
            {value.file.name}
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="p-1 text-pacific-mid hover:text-pacific-dark"
            aria-label="Remove the invoice"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor="w-invoice"
          className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-pacific-mid/40 bg-white px-4 py-6 text-sm font-light text-pacific-dark/70 hover:border-pacific-dark"
        >
          <FileText className="h-4 w-4" />
          {busy ? "Preparing…" : "Choose the invoice"}
        </label>
      )}
      <input
        id="w-invoice"
        type="file"
        accept="application/pdf,image/*"
        className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true);
          try {
            onChange(await prepareInvoice(f));
          } catch (err) {
            onChange(null, (err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </Field>
  );
}

function PhotosInput({
  value,
  onChange,
  error,
}: {
  value: Prepared[];
  onChange: (p: Prepared[], error?: string) => void;
  error?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Field
      label={`Photos (${MIN_CLAIM_PHOTOS} to ${MAX_CLAIM_PHOTOS})`}
      name="photos"
      error={error}
      className="col-span-full"
      note={
        <>
          Please include:{" "}
          {CLAIM_PHOTO_HINTS.map((h, i) => `${i + 1}. ${h.toLowerCase()}`).join(
            "; "
          )}
          .
        </>
      }
    >
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {value.map((p, i) => (
          <div
            key={p.preview ?? i}
            className="relative aspect-square overflow-hidden rounded-md bg-pacific-light"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.preview ?? ""}
              alt={CLAIM_PHOTO_HINTS[i] ?? `Photo ${i + 1}`}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-pacific-dark"
              aria-label={`Remove photo ${i + 1}`}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {value.length < MAX_CLAIM_PHOTOS && (
          <label
            htmlFor="w-photos"
            className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-pacific-mid/40 bg-white text-center text-[11px] font-light text-pacific-dark/70 hover:border-pacific-dark"
          >
            <ImagePlus className="h-5 w-5" />
            {busy
              ? "Preparing…"
              : (CLAIM_PHOTO_HINTS[value.length] ?? "Add a photo")}
          </label>
        )}
      </div>
      <input
        id="w-photos"
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (!files.length) return;
          setBusy(true);
          const room = MAX_CLAIM_PHOTOS - value.length;
          const next = [...value];
          let problem: string | undefined;
          for (const f of files.slice(0, room)) {
            try {
              next.push(await preparePhoto(f));
            } catch (err) {
              problem = (err as Error).message;
            }
          }
          if (files.length > room)
            problem = `Only ${MAX_CLAIM_PHOTOS} photos can be sent.`;
          setBusy(false);
          onChange(next, problem);
        }}
      />
    </Field>
  );
}

/* ------------------------------------------------------------------ */
/* The forms                                                           */
/* ------------------------------------------------------------------ */

type Errors = Record<string, string>;
type Sent = { number: string; dryRun?: boolean } | null;

function useSubmit(endpoint: string) {
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState<Sent>(null);

  async function submit(data: FormData) {
    setState("sending");
    setErrors({});
    setMessage("");
    data.set("pageUrl", location.href);
    data.set("referrer", document.referrer);
    try {
      const res = await fetch(endpoint, { method: "POST", body: data });
      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        number?: string;
        dryRun?: boolean;
        error?: string;
        field?: string;
      };
      if (res.ok && json.success && json.number) {
        setSent({ number: json.number, dryRun: json.dryRun });
        setState("idle");
        window.scrollTo({
          top: document.getElementById("warranty-forms")?.offsetTop ?? 0,
          behavior: "smooth",
        });
        return;
      }
      if (json.field)
        setErrors({ [json.field]: json.error ?? "Please check this." });
      setMessage(json.error ?? "Something went wrong. Please try again.");
      setState("error");
      if (json.field)
        document
          .querySelector(`[data-field="${json.field}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch {
      setMessage("Your connection dropped. Please try again.");
      setState("error");
    }
  }
  return { errors, setErrors, state, message, sent, submit };
}

function Success({ kind, sent }: { kind: Tab; sent: NonNullable<Sent> }) {
  return (
    <div className="rounded-lg border border-pacific-mid/25 bg-white p-8 sm:p-12">
      <CheckCircle className="h-8 w-8 text-pacific-mid" />
      <h3 className="mt-5 text-2xl font-light tracking-tight text-pacific-dark sm:text-3xl">
        {kind === "register"
          ? "Your installation is registered."
          : "We have received your claim."}
      </h3>
      <p className="mt-3 text-sm font-light text-pacific-dark/70">
        {kind === "register" ? "Your registration number" : "Your claim number"}
      </p>
      <p className="mt-1 font-mono text-2xl tracking-wider text-pacific-dark">
        {sent.number}
      </p>
      <p className="mt-6 max-w-xl text-base font-light leading-relaxed text-pacific-dark/70">
        {kind === "register"
          ? "We have emailed you a copy. Keep it with your invoice: if you ever need to make a claim, quote this number."
          : "We have emailed you a copy. We will acknowledge your claim within 5 working days and arrange an inspection within 15 working days. Please stop using the affected area if the damage could spread, and do not repair it."}
      </p>
      {sent.dryRun && (
        <p className="mt-4 text-xs font-medium uppercase tracking-[0.2em] text-pacific-mid">
          Test mode: nothing was saved or emailed.
        </p>
      )}
    </div>
  );
}

function Consent({ error }: { error?: string }) {
  return (
    <div className="col-span-full" data-field="consent">
      <label className="flex items-start gap-3 text-sm font-light text-pacific-dark/80">
        <input
          type="checkbox"
          name="consent"
          value="yes"
          className="mt-1 h-4 w-4 accent-pacific-dark"
        />
        <span>
          {WARRANTY_CONSENT_TEXT.replace("privacy policy.", "")}
          <a href="/privacy#warranty" className="underline underline-offset-2">
            privacy policy
          </a>
          .
        </span>
      </label>
      {error && (
        <p
          role="alert"
          className="mt-1.5 text-xs font-medium text-pacific-dark"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function OwnerFields({
  errors,
  installCountry,
}: {
  errors: Errors;
  installCountry?: string;
}) {
  return (
    <>
      <Field label="Full name" name="name" error={errors.name}>
        <input
          id="w-name"
          name="name"
          required
          autoComplete="name"
          className={FIELD}
        />
      </Field>
      <Field label="Email" name="email" error={errors.email}>
        <input
          id="w-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={FIELD}
        />
      </Field>
      <Field label="Phone, with country code" name="phone" error={errors.phone}>
        <input
          id="w-phone"
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          placeholder="+91 98765 43210"
          className={FIELD}
        />
      </Field>
      <Field label="Country" name="country" error={errors.country}>
        <input
          key={installCountry}
          id="w-country"
          name="country"
          defaultValue={installCountry}
          required
          autoComplete="country-name"
          className={FIELD}
        />
      </Field>
      <Field
        label="Address of the installation"
        name="address"
        error={errors.address}
        className="col-span-full"
      >
        <textarea
          id="w-address"
          name="address"
          required
          rows={2}
          autoComplete="street-address"
          className={FIELD}
        />
      </Field>
      <Field label="City" name="city" error={errors.city}>
        <input
          id="w-city"
          name="city"
          autoComplete="address-level2"
          className={FIELD}
        />
      </Field>
      <Field label="PIN / postcode" name="postcode" error={errors.postcode}>
        <input
          id="w-postcode"
          name="postcode"
          autoComplete="postal-code"
          className={FIELD}
        />
      </Field>
    </>
  );
}

function CollectionSelect({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <Field label="Collection" name="collection" error={error}>
      <select
        id="w-collection"
        name="collection"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={FIELD}
      >
        <option value="">Choose…</option>
        {WARRANTY_COLLECTIONS.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}: {c.term}
          </option>
        ))}
      </select>
    </Field>
  );
}

function SupplyFields({ errors }: { errors: Errors }) {
  return (
    <>
      <Field label="Dealer or distributor" name="dealer" error={errors.dealer}>
        <input id="w-dealer" name="dealer" required className={FIELD} />
      </Field>
      <Field
        label="Fabricator / installer"
        name="fabricator"
        error={errors.fabricator}
      >
        <input id="w-fabricator" name="fabricator" required className={FIELD} />
      </Field>
    </>
  );
}

function Honeypot() {
  return (
    <input
      type="text"
      name="website"
      tabIndex={-1}
      autoComplete="off"
      className="hidden"
      aria-hidden="true"
    />
  );
}

function Footer({
  state,
  message,
  label,
}: {
  state: string;
  message: string;
  label: string;
}) {
  return (
    <div className="col-span-full flex flex-col gap-4 border-t border-pacific-mid/20 pt-8 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs font-light text-pacific-dark/60">
        Need help? Email{" "}
        <a
          href={`mailto:${WARRANTY_EMAIL}`}
          className="underline underline-offset-2"
        >
          {WARRANTY_EMAIL}
        </a>{" "}
        or WhatsApp{" "}
        <a
          href={WARRANTY_WHATSAPP_LINK}
          className="underline underline-offset-2"
          target="_blank"
          rel="noopener noreferrer"
        >
          {WARRANTY_WHATSAPP}
        </a>
        .
      </p>
      <div className="flex flex-col items-end gap-2">
        {state === "error" && message && (
          <p role="alert" className="text-sm font-medium text-pacific-dark">
            {message}
          </p>
        )}
        <MagneticButton
          type="submit"
          variant="primary"
          size="md"
          disabled={state === "sending"}
        >
          {state === "sending" ? "Sending…" : label}
        </MagneticButton>
      </div>
    </div>
  );
}

function totalBytes(...files: (File | undefined)[]) {
  return files.reduce((n, f) => n + (f?.size ?? 0), 0);
}

function RegisterForm({ installCountry }: { installCountry?: string }) {
  const { errors, setErrors, state, message, sent, submit } = useSubmit(
    "/api/warranty/register"
  );
  const [collection, setCollection] = useState("");
  const [installDate, setInstallDate] = useState("");
  const [invoice, setInvoice] = useState<Prepared | null>(null);
  const today = useMemo(() => todayIso(), []);

  if (sent) return <Success kind="register" sent={sent} />;

  const late =
    installDate && daysBetween(installDate, today) > REGISTER_WITHIN_DAYS;
  const early = installDate && installDate < PROGRAMME_START;

  return (
    <form
      noValidate={false}
      className="grid grid-cols-1 gap-6 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invoice) {
          setErrors({ invoice: "Add the invoice." });
          document
            .querySelector('[data-field="invoice"]')
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        const data = new FormData(e.currentTarget);
        data.set("invoice", invoice.file);
        submit(data);
      }}
    >
      <Honeypot />
      <SectionTitle n="01">The owner</SectionTitle>
      <OwnerFields errors={errors} installCountry={installCountry} />
      <Field label="Property" name="propertyType" error={errors.propertyType}>
        <select
          id="w-propertyType"
          name="propertyType"
          required
          className={FIELD}
          defaultValue=""
        >
          <option value="">Choose…</option>
          {PROPERTY_TYPES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>

      <SectionTitle n="02">The installation</SectionTitle>
      <CollectionSelect
        value={collection}
        onChange={setCollection}
        error={errors.collection}
      />
      <Field
        label="Design name"
        name="design"
        error={errors.design}
        note="As on the invoice, e.g. the design's name and code."
      >
        <input id="w-design" name="design" required className={FIELD} />
      </Field>
      <fieldset className="col-span-full" data-field="applications">
        <legend className={LABEL}>Installed as</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {WARRANTY_APPLICATIONS.map((a) => (
            <label
              key={a.value}
              className="flex items-center gap-2 text-sm font-light text-pacific-dark/80"
            >
              <input
                type="checkbox"
                name="applications"
                value={a.value}
                className="h-4 w-4 accent-pacific-dark"
              />
              {a.label}
            </label>
          ))}
        </div>
        {errors.applications && (
          <p
            role="alert"
            className="mt-1.5 text-xs font-medium text-pacific-dark"
          >
            {errors.applications}
          </p>
        )}
      </fieldset>
      <Field
        label="Date of installation"
        name="installDate"
        error={errors.installDate}
        note={
          early
            ? "Installations before 1 December 2026 are covered by the terms that applied when they were sold. Register anyway and we will confirm your cover."
            : late
              ? `We ask for registration within ${REGISTER_WITHIN_DAYS} days of installation. Please register anyway: we will review it with your invoice.`
              : `Register within ${REGISTER_WITHIN_DAYS} days of installation.`
        }
      >
        <input
          id="w-installDate"
          name="installDate"
          type="date"
          required
          max={today}
          value={installDate}
          onChange={(e) => setInstallDate(e.target.value)}
          className={FIELD}
        />
      </Field>
      <Field
        label="Slab batch number"
        name="batchNumber"
        error={errors.batchNumber}
        note="On the label on the back of the slab; your fabricator records it on the job sheet. Leave empty if you don't have it yet."
      >
        <input id="w-batchNumber" name="batchNumber" className={FIELD} />
      </Field>
      {collection === "eclipse" && (
        <div
          className="col-span-full rounded-md bg-pacific-light/60 p-4"
          data-field="eclipseIndoorsNoSun"
        >
          <label className="flex items-start gap-3 text-sm font-light text-pacific-dark/80">
            <input
              type="checkbox"
              name="eclipseIndoorsNoSun"
              value="yes"
              className="mt-1 h-4 w-4 accent-pacific-dark"
            />
            <span>
              I confirm the Eclipse surface is installed indoors in a closed
              building, is not walked on, and is kept out of direct sunlight
              (including sun through windows, skylights and glass doors).
            </span>
          </label>
          {errors.eclipseIndoorsNoSun && (
            <p
              role="alert"
              className="mt-1.5 text-xs font-medium text-pacific-dark"
            >
              {errors.eclipseIndoorsNoSun}
            </p>
          )}
        </div>
      )}

      <SectionTitle n="03">Purchase</SectionTitle>
      <Field
        label="Invoice number"
        name="invoiceNumber"
        error={errors.invoiceNumber}
      >
        <input
          id="w-invoiceNumber"
          name="invoiceNumber"
          required
          className={FIELD}
        />
      </Field>
      <Field
        label="Invoice date (optional)"
        name="invoiceDate"
        error={errors.invoiceDate}
      >
        <input
          id="w-invoiceDate"
          name="invoiceDate"
          type="date"
          max={today}
          className={FIELD}
        />
      </Field>
      <SupplyFields errors={errors} />
      <InvoiceInput
        value={invoice}
        error={errors.invoice}
        onChange={(p, err) => {
          setInvoice(p);
          setErrors((e) => ({ ...e, invoice: err ?? "" }));
        }}
      />
      <Field
        label="Anything else (optional)"
        name="comments"
        error={errors.comments}
        className="col-span-full"
      >
        <textarea id="w-comments" name="comments" rows={3} className={FIELD} />
      </Field>
      <Consent error={errors.consent} />
      <Footer state={state} message={message} label="Register my warranty" />
    </form>
  );
}

function ClaimForm() {
  const { errors, setErrors, state, message, sent, submit } = useSubmit(
    "/api/warranty/claim"
  );
  const [collection, setCollection] = useState("");
  const [invoice, setInvoice] = useState<Prepared | null>(null);
  const [photos, setPhotos] = useState<Prepared[]>([]);
  const today = useMemo(() => todayIso(), []);

  if (sent) return <Success kind="claim" sent={sent} />;

  return (
    <form
      className="grid grid-cols-1 gap-6 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const problems: Errors = {};
        if (!invoice) problems.invoice = "Add the invoice.";
        if (photos.length < MIN_CLAIM_PHOTOS)
          problems.photos = `Add at least ${MIN_CLAIM_PHOTOS} photos.`;
        if (
          !problems.photos &&
          totalBytes(invoice?.file, ...photos.map((p) => p.file)) >
            MAX_REQUEST_BYTES
        )
          problems.photos =
            "The files are too large together. Remove a photo, or send a photo of the invoice instead of a PDF.";
        if (Object.keys(problems).length) {
          setErrors(problems);
          document
            .querySelector(`[data-field="${Object.keys(problems)[0]}"]`)
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        const data = new FormData(e.currentTarget);
        data.set("invoice", invoice!.file);
        data.delete("photos");
        for (const p of photos) data.append("photos", p.file);
        submit(data);
      }}
    >
      <Honeypot />
      <div className="col-span-full rounded-md bg-pacific-light/60 p-4 text-sm font-light leading-relaxed text-pacific-dark/80">
        Report a suspected defect within 30 days of noticing it. Stop using the
        affected area if the damage could spread, and do not repair it. You can
        also report it to the dealer who sold you the surface.
      </div>
      <Field
        label="Registration number (if registered)"
        name="registrationNumber"
        error={errors.registrationNumber}
        note="Not registered? You can still claim with your original invoice."
        className="col-span-full sm:col-span-1"
      >
        <input
          id="w-registrationNumber"
          name="registrationNumber"
          placeholder="PWR-…"
          className={cn(FIELD, "uppercase")}
        />
      </Field>

      <SectionTitle n="01">The owner</SectionTitle>
      <OwnerFields errors={errors} />

      <SectionTitle n="02">The installation</SectionTitle>
      <CollectionSelect
        value={collection}
        onChange={setCollection}
        error={errors.collection}
      />
      <Field label="Design name" name="design" error={errors.design}>
        <input id="w-design" name="design" required className={FIELD} />
      </Field>
      <Field
        label="Slab batch number"
        name="batchNumber"
        error={errors.batchNumber}
        note="From the slab label or your fabricator's job sheet."
      >
        <input id="w-batchNumber" name="batchNumber" className={FIELD} />
      </Field>
      <Field
        label="Date of installation"
        name="installDate"
        error={errors.installDate}
      >
        <input
          id="w-installDate"
          name="installDate"
          type="date"
          required
          max={today}
          className={FIELD}
        />
      </Field>
      <SupplyFields errors={errors} />

      <SectionTitle n="03">The problem</SectionTitle>
      <Field
        label="When did you first notice it?"
        name="noticedDate"
        error={errors.noticedDate}
      >
        <input
          id="w-noticedDate"
          name="noticedDate"
          type="date"
          required
          max={today}
          className={FIELD}
        />
      </Field>
      <Field
        label="What happened"
        name="description"
        error={errors.description}
        className="col-span-full"
        note="When and how the problem appeared, where it is, and its size."
      >
        <textarea
          id="w-description"
          name="description"
          required
          rows={4}
          className={FIELD}
        />
      </Field>
      <PhotosInput
        value={photos}
        error={errors.photos}
        onChange={(p, err) => {
          setPhotos(p);
          setErrors((e) => ({ ...e, photos: err ?? "" }));
        }}
      />
      <InvoiceInput
        value={invoice}
        error={errors.invoice}
        onChange={(p, err) => {
          setInvoice(p);
          setErrors((e) => ({ ...e, invoice: err ?? "" }));
        }}
      />
      <Consent error={errors.consent} />
      <Footer state={state} message={message} label="Send my claim" />
    </form>
  );
}

/**
 * `installCountry`: the "Country of installation" chosen above the form on
 * /warranty/registration; it fills the Country field, which stays editable.
 */
export function WarrantyForms({
  installCountry,
}: { installCountry?: string } = {}) {
  const [tab, setTab] = useState<Tab>("register");
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fromHash = () => {
      if (location.hash === "#claim") setTab("claim");
      else if (location.hash === "#register") setTab("register");
      else return;
      top.current?.scrollIntoView({ behavior: "smooth" });
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const tabs: { id: Tab; label: string }[] = [
    { id: "register", label: "Register an installation" },
    { id: "claim", label: "Report a defect" },
  ];

  return (
    <div id="warranty-forms" ref={top} className="scroll-mt-24">
      <div
        role="tablist"
        aria-label="Warranty forms"
        className="mb-10 flex gap-2 border-b border-pacific-mid/20"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id);
              history.replaceState(null, "", `#${t.id}`);
            }}
            className={cn(
              "-mb-px border-b-2 px-1 pb-3 mr-6 text-xs font-medium uppercase tracking-[0.2em] transition-colors",
              tab === t.id
                ? "border-pacific-dark text-pacific-dark"
                : "border-transparent text-pacific-mid hover:text-pacific-dark"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "register" ? (
          <RegisterForm installCountry={installCountry} />
        ) : (
          <ClaimForm />
        )}
      </div>
    </div>
  );
}
