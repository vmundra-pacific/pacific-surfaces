"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CONTINENTS, LANGUAGES, findCountry } from "@/data/regions";
import { readRegion } from "@/lib/region";
import {
  SOURCE_LANG,
  applyLanguage,
  translatedLanguage,
} from "@/lib/site-translate";
import { FIELD, LABEL, WarrantyForms } from "./WarrantyForms";

/**
 * /warranty/registration's two cards (owner, 2026-12-14, after
 * cosentino.com/warranty-registration): a small card with "Select
 * language" and "Country of installation", then the form card.
 *
 * Language uses the site's own translation (lib/site-translate, the same
 * as the header's region selector): choosing one translates the page in
 * the browser. Country starts at the visitor's region and fills the
 * form's Country field. Both selects are translate="no", so every
 * language and country stays findable under its own name.
 */

const COUNTRIES = CONTINENTS.flatMap((c) => c.countries)
  .filter((c, i, all) => all.findIndex((x) => x.code === c.code) === i)
  .sort((a, b) => a.name.localeCompare(b.name));

export function WarrantyRegistrationForms() {
  const [lang, setLang] = useState(SOURCE_LANG);
  const [country, setCountry] = useState("");

  useEffect(() => {
    setLang(translatedLanguage());
    const saved = readRegion();
    const hit = findCountry(saved?.region.country);
    if (hit) setCountry(hit.country.code);
  }, []);

  const countryName = useMemo(
    () => findCountry(country)?.country.name,
    [country]
  );

  return (
    <>
      <div className="rounded-[10px] bg-white px-6 py-8 shadow-[0_20px_60px_-30px_rgba(17,39,50,0.35)] md:px-14 md:py-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
          <div>
            <label htmlFor="w-language" className={LABEL}>
              Select language
            </label>
            <div className="relative">
              <select
                id="w-language"
                translate="no"
                value={lang}
                onChange={(e) => {
                  setLang(e.target.value);
                  applyLanguage(e.target.value, false).catch(() => {});
                }}
                className={`${FIELD} notranslate appearance-none pr-10`}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native === l.english
                      ? l.english
                      : `${l.native} · ${l.english}`}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pacific-mid"
              />
            </div>
          </div>
          <div>
            <label htmlFor="w-install-country" className={LABEL}>
              Country of installation
            </label>
            <div className="relative">
              <select
                id="w-install-country"
                translate="no"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className={`${FIELD} notranslate appearance-none pr-10`}
              >
                <option value="">Choose…</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pacific-mid"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-[10px] bg-white px-6 py-10 shadow-[0_20px_60px_-30px_rgba(17,39,50,0.35)] md:px-14 md:py-14">
        <h2 className="mb-10 text-center text-2xl md:text-3xl">
          Please complete the required fields
        </h2>
        <WarrantyForms installCountry={countryName} />
      </div>
    </>
  );
}
