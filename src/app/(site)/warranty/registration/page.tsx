import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BreadcrumbList } from "@/components/global/JsonLd";
import { WarrantyRegistrationForms } from "@/components/sections/warranty/WarrantyRegistrationForms";
import {
  CONDITIONS,
  NOT_COVERED,
} from "@/components/sections/warranty/warranty-terms";
import { WARRANTY_EMAIL } from "@/lib/warranty";

/**
 * /warranty/registration (owner, 2026-12-14): the forms on their own
 * page, as cosentino.com/warranty-registration: a tinted page, the title
 * and a thank-you centred, a notice box, a card with language and
 * country of installation, the form on a white card that
 * overlaps a stone photograph, then the warranty conditions in two
 * columns. The tint is Pacific light (#DAE1E8), not Cosentino's peach.
 *
 * The forms keep their two tabs; /warranty/registration#claim opens
 * "Report a defect" directly.
 */

export const metadata: Metadata = {
  title: "Warranty Registration — Pacific Lifetime Limited Warranty",
  description:
    "Activate the Pacific Lifetime Limited Warranty on your quartz surface, or report a defect on a registered installation.",
  alternates: { canonical: "/warranty/registration" },
};

export default function WarrantyRegistrationPage() {
  return (
    <div data-warranty-tint className="text-[#14140f]">
      <BreadcrumbList
        items={[
          { name: "Home", url: "/" },
          { name: "Warranty", url: "/warranty" },
          { name: "Registration", url: "/warranty/registration" },
        ]}
      />

      {/* 1. Title, thank-you and the notice box */}
      <section className="px-6 pb-12 pt-32 md:pt-40">
        <div className="mx-auto max-w-[58rem] text-center">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-[#14140f]/50">
            <Link href="/warranty" className="hover:text-[#14140f]">
              Warranty
            </Link>
          </p>
          <h1 className="mt-4 text-4xl md:text-5xl">Warranty Registration</h1>
          <p className="mt-5 text-xl font-light md:text-2xl">
            Thank you for choosing Pacific.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-base font-light leading-relaxed text-[#14140f]/75 md:text-lg">
            Activating your Pacific Lifetime Limited Warranty is a simple
            process that takes a few minutes. Please have your invoice, the
            design name and the slab batch number to hand.
          </p>
          <div className="mx-auto mt-10 max-w-[58rem] rounded-[10px] bg-[#14140f]/[0.05] px-6 py-6 md:px-10">
            <p className="text-lg font-light">
              Already registered and need to report a defect?
            </p>
            <p className="mt-2 text-sm font-light leading-relaxed text-[#14140f]/75 md:text-base">
              Choose &ldquo;Report a defect&rdquo; at the top of the form and
              have your registration number ready.
            </p>
          </div>
        </div>
      </section>

      {/* 2. The form on a white card, over a stone photograph */}
      <section className="relative pb-24 md:pb-32">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[45%] overflow-hidden"
        >
          {/* Extra wrapper: app/bw-temp.css treats a section with an
              image under an absolute layer as "copy on a photo" and would
              ink the form's dark button text dark. */}
          <div className="relative h-full w-full">
            <Image
              src="/images/warranty/viola-dining-table.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        </div>
        <div className="relative mx-auto max-w-[58rem] px-4 md:px-0">
          <WarrantyRegistrationForms />
        </div>
      </section>

      {/* 3. Warranty conditions, in two columns */}
      <section className="bg-[#f2f4f6]">
        <div className="mx-auto w-full max-w-[1440px] px-6 py-20 md:py-28 lg:px-[5vw]">
          <h2 className="text-3xl md:text-4xl">Warranty conditions</h2>
          <div className="mt-12 grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
            <div>
              <h3 className="text-lg">Coverage applies when</h3>
              <ul className="mt-5 space-y-3">
                {CONDITIONS.map((c) => (
                  <li
                    key={c}
                    className="border-t border-[#14140f]/10 pt-3 text-sm leading-relaxed text-[#14140f]/75"
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-lg">Exclusions</h3>
              <ul className="mt-5 space-y-3">
                {NOT_COVERED.map((c) => (
                  <li
                    key={c}
                    className="border-t border-[#14140f]/10 pt-3 text-sm leading-relaxed text-[#14140f]/75"
                  >
                    {c}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-xs leading-relaxed text-[#14140f]/60">
                This is a summary. The full terms and conditions are available
                from your Pacific dealer or from{" "}
                <a
                  href={`mailto:${WARRANTY_EMAIL}`}
                  className="underline underline-offset-2"
                >
                  {WARRANTY_EMAIL}
                </a>
                . They do not affect your rights under the law of the country
                where the surface is installed.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
