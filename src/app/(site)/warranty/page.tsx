import type { Metadata } from "next";
import Image from "next/image";
import { AnimatedSection } from "@/components/ui/animated-section";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { BreadcrumbList } from "@/components/global/JsonLd";
import {
  WarrantyHeroOverlay,
  WarrantyHeroStacked,
} from "@/components/sections/warranty/WarrantyHeroText";
import {
  WARRANTY_EMAIL,
  WARRANTY_WHATSAPP,
  WARRANTY_WHATSAPP_LINK,
} from "@/lib/warranty";

/**
 * /warranty (owner, 2026-12-14): the Pacific Warranty Programme and its
 * two forms (register an installation, report a defect). The programme's
 * own PDF names this address for both.
 *
 * Owner, same day: the campaign hero stays ("Your kitchen. Your
 * memories. Our lifetime promise.", full screen, uppercase Light). Below
 * it the page is laid out like cosentino.com/silestone/warranty: a
 * photo beside the title, one short paragraph and the button; a photo
 * beside a dark panel with the registration requirements; then the
 * claim steps and a card for the full terms. As on Silestone, the button
 * opens a separate page with the forms: /warranty/registration.
 * Headings below the hero in sentence case, Medium.
 *
 * Owner, same day: all other copy follows Silestone / Caesarstone
 * language: short, factual, product-led, no sentimental asides.
 *
 * The terms are summarised, not published in full: two still read "[to
 * be confirmed]" (governing law, overhang limits) in the owner's PDF.
 *
 * The page sits in `data-light-page` (black on white under the site's
 * temporary skin, app/bw-temp.css); copy over a photograph carries
 * `data-over-media` so it stays white. Beware: that skin darkens any
 * section whose text contains a phrase listed in app/bw-temp-sections.tsx
 * (e.g. "the origin", so never write "the original").
 */

export const metadata: Metadata = {
  title: "Lifetime Warranty — Register your Pacific surface or make a claim",
  description:
    "Pacific Lifetime Limited Warranty: manufacturing-defect cover on Pacific Quartz surfaces in more than 45 countries. Activate your warranty or make a claim online.",
  alternates: { canonical: "/warranty" },
};

const CLAIM_STEPS = [
  {
    when: "5 working days",
    what: "We acknowledge your claim with a claim number.",
  },
  {
    when: "15 working days",
    what: "We inspect the surface. The first inspection is free.",
  },
  {
    when: "10 working days",
    what: "After the inspection, a written decision with reasons.",
  },
  {
    when: "60 days",
    what: "From the decision, the remedy: repair, replacement material or a refund.",
  },
];

const HERO_SRC = "/images/warranty/family-kitchen-hero.webp";
const HERO_ALT =
  "A father cooking with his two children at a kitchen island, in front of a full-height grey veined Pacific quartz wall";

const REQUIREMENTS = [
  "Proof of purchase, such as the invoice.",
  "Registration on our website within 60 days of installation.",
  "The design name and slab batch number, printed on the label on the back of each slab.",
];

/** Silestone's measure: the content sits in one wide column. */
const WRAP = "mx-auto w-full max-w-[1440px] px-6 lg:px-[5vw]";

export default function WarrantyPage() {
  return (
    <div className="bg-white text-[#14140f]">
      <BreadcrumbList
        items={[
          { name: "Home", url: "/" },
          { name: "Warranty", url: "/warranty" },
        ]}
      />

      {/* 1. The campaign hero. Wide screens: the photo fills the screen
          and the copy sits on it, clear of the family. Phones: the photo,
          cropped to the family, then the copy. */}
      <section
        data-warranty-hero
        className="relative isolate hidden h-[100svh] min-h-[680px] overflow-hidden bg-black lg:block"
      >
        <Image
          src={HERO_SRC}
          alt={HERO_ALT}
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover object-[50%_60%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.15)_42%,rgba(0,0,0,0)_60%,rgba(0,0,0,0.55)_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 -z-10 w-1/2 bg-gradient-to-r from-black/35 to-transparent"
        />
        <WarrantyHeroOverlay />
      </section>
      <section data-warranty-hero className="bg-[#f2f4f6] pt-16 lg:hidden">
        <div className="relative aspect-[4/5] overflow-hidden sm:aspect-[16/10]">
          <Image
            src={HERO_SRC}
            alt={HERO_ALT}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[48%_60%]"
          />
        </div>
        <WarrantyHeroStacked />
      </section>

      {/* 2. Photo and title, side by side (Silestone's opening block). */}
      <section className="pt-24 md:pt-36">
        <div
          className={`${WRAP} grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16 lg:gap-24`}
        >
          <AnimatedSection
            animation="fadeIn"
            className="relative aspect-[4/3] overflow-hidden"
          >
            <Image
              src="/images/warranty/artemis-vaulted-lobby.webp"
              alt="A Pacific quartz reception desk with fine gold veining beneath a vaulted arch and a rock wall"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </AnimatedSection>
          <AnimatedSection delay={0.1}>
            <h2 className="text-4xl text-[#14140f] md:text-5xl">
              Lifetime Warranty
            </h2>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#14140f]/75">
              Powered by Breton and inspected slab by slab, every Pacific Quartz
              surface is built to perform for a lifetime.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#14140f]/75">
              The Lifetime Limited Warranty covers manufacturing defects in
              residential and commercial installations in more than 45
              countries.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <MagneticButton
                href="/warranty/registration"
                variant="primary"
                size="md"
              >
                Activate your warranty
              </MagneticButton>
              <a
                href="/warranty/registration#claim"
                className="border-b border-[#14140f]/40 pb-1 text-xs font-medium uppercase tracking-[0.2em] transition-colors hover:border-[#14140f]"
              >
                Report a defect
              </a>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* 3. Photo and the requirements, on a dark panel. */}
      <section className="pt-24 md:pt-36">
        <div className={`${WRAP} grid grid-cols-1 md:grid-cols-2`}>
          <AnimatedSection
            animation="fadeIn"
            className="relative aspect-[4/3] overflow-hidden md:aspect-auto md:min-h-[32rem]"
          >
            <Image
              src="/images/warranty/viola-dining-table.webp"
              alt="A Pacific dining table top with bold violet veining, set with a wooden bowl and glass carafe"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </AnimatedSection>
          <div
            data-over-media
            className="flex items-center bg-[#112732] px-8 py-14 md:px-14 lg:px-20"
          >
            <AnimatedSection delay={0.1}>
              <h2 className="max-w-md text-2xl text-white md:text-3xl">
                What you need to register
              </h2>
              <ol className="mt-8 max-w-md space-y-5">
                {REQUIREMENTS.map((r, i) => (
                  <li
                    key={r}
                    className="text-base leading-relaxed text-white/85"
                  >
                    {i + 1}. {r}
                  </li>
                ))}
              </ol>
              <p className="mt-8 max-w-md text-sm leading-relaxed text-white/65">
                A registration number is issued on completion. Please keep it
                for future reference.
              </p>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* 4. After a claim */}
      <section className="pb-24 pt-24 md:pb-36 md:pt-36">
        <div className={WRAP}>
          <AnimatedSection>
            <h2 className="text-3xl md:text-4xl">The claims process</h2>
          </AnimatedSection>
          <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CLAIM_STEPS.map((s, i) => (
              <li key={s.when} className="border-t border-[#14140f] pt-6">
                <span className="text-[10px] font-medium tracking-[0.25em] text-[#14140f]/50">
                  0{i + 1}
                </span>
                <p className="mt-3 text-2xl font-light">{s.when}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#14140f]/70">
                  {s.what}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-12 max-w-3xl text-sm leading-relaxed text-[#14140f]/70">
            If a claim is refused, you can ask for a review within 30 days: a
            Pacific manager who did not make the first decision will look at it
            again. For any questions, contact{" "}
            <a
              href={`mailto:${WARRANTY_EMAIL}`}
              className="underline underline-offset-2"
            >
              {WARRANTY_EMAIL}
            </a>{" "}
            or WhatsApp{" "}
            <a
              href={WARRANTY_WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              {WARRANTY_WHATSAPP}
            </a>
            , or your local Pacific dealer.
          </p>
        </div>
      </section>
    </div>
  );
}
