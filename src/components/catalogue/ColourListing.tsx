"use client";

/**
 * ColourListing — the /products page: every colour as a square swatch,
 * with a filter bar (Hue / Collection / Finish / Style / Thickness and a
 * search box), a result count, a sort control and an image-size toggle
 * above the grid. Laid out after a manufacturer's colour index: no hero,
 * the swatches are the page.
 *
 * Filtering, search and sort come from the shared useFilterState hook
 * (the same one the collection landings use); "Style" is its `patterns`
 * facet. Visitors in India see only the Indian quartz and Eclipse range,
 * exactly as on CatalogueClient (data/india-range).
 *
 * Drawn black on white for the light pages (data-light-page) rather than
 * the navy catalogue skin, so none of it relies on bw-temp.css flips.
 */

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Grid2x2,
  Grid3x3,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  HUE_OPTIONS,
  type Slab,
  type Collection,
  type Pattern,
  type Finish,
  type Thickness,
} from "@/data/slabs";
import { shownInRegion } from "@/data/india-range";
import { useRegionCountry } from "@/lib/use-region-country";
import { sanityImg } from "@/lib/sanity-img";
import { useFilterState, type SortKey, type FilterKey } from "./useFilterState";
import { formatCollection, titleCase } from "./labels";

const INK = "#14140f";

type FilterApi = ReturnType<typeof useFilterState>;
type PanelKey = "hue" | "collection" | "finish" | "style" | "thickness";

const SORT_LABELS: Record<SortKey, string> = {
  new: "New",
  "name-asc": "Name A–Z",
  "name-desc": "Name Z–A",
  collection: "Collection",
};

export function ColourListing({
  slabs: allSlabs,
  onlyWhenPicked = [],
}: {
  slabs: Slab[];
  /**
   * Collections left out of the grid until picked in the Collections
   * filter. On /products, Translucent: each of its colours is also a
   * Kosmic or Nebula colour, so it would show twice (owner, 2026-12-01).
   */
  onlyWhenPicked?: string[];
}) {
  const country = useRegionCountry();
  const slabs = useMemo(
    () =>
      country ? allSlabs.filter((s) => shownInRegion(s, country)) : allSlabs,
    [allSlabs, country]
  );
  const hiddenKey = onlyWhenPicked.join("|");
  // Held back only beside other colours: a page that is nothing but a
  // held-back collection (the Translucent category) shows it as usual.
  const hidden = useMemo(() => {
    const set = new Set(hiddenKey ? hiddenKey.split("|") : []);
    return slabs.some((s) => !set.has(s.collection)) ? set : new Set<string>();
  }, [hiddenKey, slabs]);
  // Whether a held-back collection is picked, so its colours join the list.
  const [showHidden, setShowHidden] = useState(false);
  const visible = useMemo(
    () =>
      showHidden || hidden.size === 0
        ? slabs
        : slabs.filter((s) => !hidden.has(s.collection)),
    [slabs, hidden, showHidden]
  );
  const api = useFilterState(visible);
  const picked = [...api.filters.collections].some((c) => hidden.has(c));
  useEffect(() => setShowHidden(picked), [picked]);
  // While held back, a hidden collection's option still shows its size.
  const heldBackCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (showHidden) return counts;
    for (const s of slabs)
      if (hidden.has(s.collection))
        counts.set(s.collection, (counts.get(s.collection) ?? 0) + 1);
    return counts;
  }, [slabs, hidden, showHidden]);

  return (
    <>
      <FilterBar api={api} slabs={slabs} heldBackCounts={heldBackCounts} />
      <ResultsRow api={api} />
      <ActiveFilters api={api} />
      <section className="mx-auto max-w-[1600px] px-4 pb-24 pt-2 sm:px-6 lg:px-10">
        {api.filtered.length === 0 ? (
          <EmptyState onReset={api.clearAll} />
        ) : (
          <ul
            className={[
              "grid gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:gap-x-7",
              api.dense
                ? "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6"
                : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
            ].join(" ")}
          >
            {api.filtered.map((slab, i) => (
              <ColourSwatch
                key={slab.id}
                slab={slab}
                dense={api.dense}
                eager={i < 8}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Filter bar                                                                  */
/* -------------------------------------------------------------------------- */

function FilterBar({
  api,
  slabs,
  heldBackCounts,
}: {
  api: FilterApi;
  slabs: Slab[];
  heldBackCounts: Map<string, number>;
}) {
  // A facet's dropdown (desktop), the whole filter sheet (below lg), or
  // nothing.
  const [open, setOpen] = useState<PanelKey | "sheet" | null>(null);
  // The expanded section inside the phone sheet.
  const [section, setSection] = useState<PanelKey | null>("hue");
  const [searchOpen, setSearchOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  // Close on a click outside the bar, or on Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node))
        setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Every collection on the page, granites and sinks included — the
  // shared hook's list hides those because the collection landings
  // carry a separate Product Type filter, which this page does not.
  // Stored names that share a label (Vision, Vision Series: "Eclipse")
  // are one option.
  const collections = useMemo(() => {
    const byLabel = new Map<string, string[]>();
    for (const c of new Set(slabs.map((s) => s.collection))) {
      if (!c) continue;
      const label = formatCollection(c);
      byLabel.set(label, [...(byLabel.get(label) ?? []), c]);
    }
    return Array.from(byLabel, ([label, values]) => ({
      value: label,
      label,
      values,
    })).sort((a, b) => a.label.localeCompare(b.label));
  }, [slabs]);

  const hueOptions = useMemo(() => {
    const known = new Set<string>(HUE_OPTIONS.map((o) => o.value));
    const custom = api.uniqueHues
      .filter((h) => !known.has(h))
      .map((h) => ({
        value: h,
        label: titleCase(h),
      }));
    return [
      ...HUE_OPTIONS.filter((o) => api.uniqueHues.includes(o.value)),
      ...custom,
    ];
  }, [api.uniqueHues]);

  type Cell = { key: PanelKey; label: string; facet: FilterKey };
  const cells = (
    [
      { key: "hue", label: "Hues", facet: "hues" },
      { key: "collection", label: "Collections", facet: "collections" },
      { key: "finish", label: "Finishes", facet: "finishes" },
      { key: "style", label: "Styles", facet: "patterns" },
      { key: "thickness", label: "Thicknesses", facet: "thicknesses" },
    ] as Cell[]
  ).filter(
    // A page of one collection (Exotic, Beyond Stone) has nothing to pick.
    (c) => c.key !== "collection" || collections.length > 1
  );

  /** The options for one facet: hue swatches, or a checklist. */
  function options(key: PanelKey) {
    if (key === "hue") {
      // Written out as words, like the other filters (owner, 2026-12-01).
      return (
        <CheckList
          api={api}
          facet="hues"
          items={hueOptions.map((o) => ({ value: o.value, label: o.label }))}
          onToggle={(v) => api.toggle("hues", v)}
        />
      );
    }
    if (key === "collection") {
      return (
        <CheckList
          api={api}
          facet="collections"
          items={collections.map((c) => {
            const held = c.values.reduce(
              (sum, v) => sum + (heldBackCounts.get(v) ?? 0),
              0
            );
            return held ? { ...c, count: held } : c;
          })}
          onToggle={(v) => api.toggle("collections", v as Collection)}
        />
      );
    }
    if (key === "finish") {
      return (
        <CheckList
          api={api}
          facet="finishes"
          items={api.uniqueFinishes.map((f) => ({ value: f, label: f }))}
          onToggle={(v) => api.toggle("finishes", v as Finish)}
        />
      );
    }
    if (key === "style") {
      return (
        <CheckList
          api={api}
          facet="patterns"
          items={api.uniquePatterns.map((p) => ({
            value: p,
            label: titleCase(p),
          }))}
          onToggle={(v) => api.toggle("patterns", v as Pattern)}
        />
      );
    }
    return (
      <CheckList
        api={api}
        facet="thicknesses"
        items={api.uniqueThicknesses.map((t) => ({ value: t, label: t }))}
        onToggle={(v) => api.toggle("thicknesses", v as Thickness)}
      />
    );
  }

  const openCell = cells.find((c) => c.key === open);
  const n = api.filtered.length;

  return (
    <div
      ref={barRef}
      // Sticks under the fixed 80px header so the filters stay in reach
      // all the way down the grid (owner, 2026-12-01).
      className="sticky top-20 z-30 border-y border-[#14140f]/15 bg-white"
    >
      {/* Desktop: five filter cells and a search cell in one row. */}
      <div
        className="mx-auto hidden max-w-[1600px] px-10 lg:grid"
        style={{
          gridTemplateColumns: `repeat(${cells.length + 1}, minmax(0, 1fr))`,
        }}
      >
        {cells.map((c) => {
          const count = api.filters[c.facet].size;
          const isOpen = open === c.key;
          return (
            <button
              key={c.key}
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : c.key)}
              className={[
                "flex h-[72px] items-center justify-center gap-2 border-r border-[#14140f]/15 px-3 text-base transition-colors first:border-l",
                isOpen ? "bg-black text-white" : "hover:bg-[#14140f]/[0.04]",
              ].join(" ")}
            >
              <span>{c.label}</span>
              {count > 0 && (
                <span
                  className={[
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] tabular-nums",
                    isOpen
                      ? "border border-white text-white"
                      : "bg-black text-white",
                  ].join(" ")}
                >
                  {count}
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </button>
          );
        })}
        <label className="relative flex h-[72px] items-center gap-3 border-r border-[#14140f]/15 px-4">
          <Search className="h-4 w-4 shrink-0" aria-hidden />
          <SearchInput api={api} />
        </label>
      </div>

      {/* Phone and tablet: one Filter button and a search toggle. */}
      <div className="flex bg-[#14140f]/[0.04] lg:hidden">
        <button
          type="button"
          aria-expanded={open === "sheet"}
          onClick={() => setOpen(open === "sheet" ? null : "sheet")}
          className="flex h-16 flex-1 items-center gap-3 px-5 text-[18px] sm:px-6"
        >
          <SlidersHorizontal className="h-5 w-5" aria-hidden />
          <span>Filter</span>
          {api.activeCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1.5 text-[11px] tabular-nums text-white">
              {api.activeCount}
            </span>
          )}
          <ChevronDown
            className={`ml-auto h-4 w-4 transition-transform ${open === "sheet" ? "rotate-180" : ""}`}
          />
        </button>
        <button
          type="button"
          aria-label={searchOpen ? "Close search" : "Search colours"}
          aria-expanded={searchOpen || Boolean(api.query)}
          onClick={() => {
            if (searchOpen) api.setQuery("");
            setSearchOpen((s) => !s);
          }}
          className="flex h-16 w-16 items-center justify-center border-l border-[#14140f]/15"
        >
          {searchOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Search className="h-5 w-5" />
          )}
        </button>
      </div>
      {(searchOpen || api.query) && (
        <label className="flex h-14 items-center gap-3 border-t border-[#14140f]/15 px-5 sm:px-6 lg:hidden">
          <Search className="h-4 w-4 shrink-0 opacity-60" aria-hidden />
          <SearchInput api={api} autoFocus />
        </label>
      )}

      {/* Desktop dropdown for one facet. */}
      {openCell && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-0 top-full hidden border-b border-[#14140f]/15 bg-white shadow-[0_24px_48px_-24px_rgba(20,20,15,0.25)] lg:block"
        >
          <div className="mx-auto max-h-[60vh] max-w-[1600px] overflow-y-auto px-10 py-8">
            <Panel
              title={openCell.label}
              onClear={() => api.clearKey(openCell.facet)}
              api={api}
              facet={openCell.facet}
            >
              {options(openCell.key)}
            </Panel>
          </div>
        </div>
      )}

      {/* Phone sheet: every facet as a section that opens in place. */}
      {open === "sheet" && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-0 top-full flex max-h-[75vh] flex-col border-b border-[#14140f]/15 bg-white shadow-[0_24px_48px_-24px_rgba(20,20,15,0.3)] lg:hidden"
        >
          <div className="overflow-y-auto">
            {cells.map((c) => {
              const count = api.filters[c.facet].size;
              const expanded = section === c.key;
              return (
                <div key={c.key} className="border-b border-[#14140f]/10">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setSection(expanded ? null : c.key)}
                    className="flex h-14 w-full items-center gap-2 px-5 text-left text-[16px] sm:px-6"
                  >
                    <span>{c.label}</span>
                    {count > 0 && (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1.5 text-[11px] tabular-nums text-white">
                        {count}
                      </span>
                    )}
                    <ChevronDown
                      className={`ml-auto h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
                    />
                  </button>
                  {expanded && (
                    <div className="px-5 pb-5 sm:px-6">{options(c.key)}</div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 border-t border-[#14140f]/15 px-5 py-3 sm:px-6">
            {api.activeCount > 0 && (
              <button
                type="button"
                onClick={api.clearAll}
                className="text-[14px] underline underline-offset-4"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="ml-auto bg-black px-5 py-3 text-[13px] uppercase tracking-[0.14em] text-white"
            >
              Show {n} {n === 1 ? "result" : "results"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SearchInput({
  api,
  autoFocus = false,
}: {
  api: FilterApi;
  autoFocus?: boolean;
}) {
  return (
    <>
      <input
        type="search"
        value={api.query}
        onChange={(e) => api.setQuery(e.target.value)}
        placeholder="Search colours…"
        aria-label="Search colours"
        autoFocus={autoFocus}
        className="w-full min-w-0 bg-transparent text-[16px] italic outline-none placeholder:text-[#14140f]/45 [&::-webkit-search-cancel-button]:hidden"
      />
      {api.query && (
        <button
          type="button"
          onClick={() => api.setQuery("")}
          aria-label="Clear search"
          className="shrink-0 opacity-60 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </>
  );
}

function Panel({
  title,
  onClear,
  api,
  facet,
  children,
}: {
  title: string;
  onClear: () => void;
  api: FilterApi;
  facet: FilterKey;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <span className="text-[11px] uppercase tracking-[0.16em] opacity-60">
          Filter by {title.toLowerCase()}
        </span>
        {api.filters[facet].size > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] uppercase tracking-[0.16em] underline underline-offset-4 opacity-70 hover:opacity-100"
          >
            Clear
          </button>
        )}
      </div>
      {children}
    </>
  );
}

function CheckList({
  api,
  facet,
  items,
  onToggle,
}: {
  api: FilterApi;
  facet: FilterKey;
  items: {
    value: string;
    label: string;
    values?: string[];
    /** Overrides the computed count. */
    count?: number;
  }[];
  onToggle: (value: string) => void;
}) {
  const selected = api.filters[facet] as Set<string>;
  return (
    <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((it) => {
        // An option can stand for several stored values that share a
        // label (Vision and Vision Series are both "Eclipse").
        const values = it.values ?? [it.value];
        const on = values.some((v) => selected.has(v));
        // countFor's value type depends on the facet; every facet is
        // keyed by plain strings underneath.
        const countFor = api.countFor as (k: FilterKey, v: string) => number;
        const count =
          it.count ?? values.reduce((sum, v) => sum + countFor(facet, v), 0);
        return (
          <button
            key={it.value}
            type="button"
            onClick={() =>
              (on ? values.filter((v) => selected.has(v)) : values).forEach(
                onToggle
              )
            }
            disabled={count === 0 && !on}
            aria-pressed={on}
            className="flex items-center gap-3 border-b border-[#14140f]/10 py-3 text-left text-[15px] transition-opacity disabled:cursor-not-allowed disabled:opacity-30"
          >
            <span
              className={[
                "flex h-4 w-4 shrink-0 items-center justify-center border",
                on ? "bg-black border-black text-white" : "border-[#14140f]/40",
              ].join(" ")}
              aria-hidden
            >
              {on && (
                <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                  <path
                    d="M1 3.5L3.5 6L8 1"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </span>
            <span className="flex-1">{it.label}</span>
            <span className="text-[12px] tabular-nums opacity-50">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Count, sort, image size                                                     */
/* -------------------------------------------------------------------------- */

function ResultsRow({ api }: { api: FilterApi }) {
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sortOpen) return;
    const onClick = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node))
        setSortOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [sortOpen]);

  const n = api.filtered.length;

  return (
    <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-6 sm:px-6 lg:px-10">
      <div className="flex w-full items-center justify-between gap-x-8 text-[15px] md:w-auto md:justify-start">
        <p aria-live="polite">
          Showing <span className="tabular-nums">{n}</span>{" "}
          {n === 1 ? "result" : "results"}
        </p>
        <div ref={sortRef} className="relative">
          <button
            type="button"
            aria-expanded={sortOpen}
            onClick={() => setSortOpen((o) => !o)}
            className="flex items-center gap-1.5"
          >
            <span className="opacity-60">Sort by</span>
            <span>{SORT_LABELS[api.sort]}</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${sortOpen ? "rotate-180" : ""}`}
            />
          </button>
          {sortOpen && (
            <ul className="absolute left-0 top-full z-40 mt-2 min-w-[180px] border border-[#14140f]/15 bg-white py-1 shadow-[0_24px_48px_-24px_rgba(20,20,15,0.3)]">
              {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => {
                      api.setSort(k);
                      setSortOpen(false);
                    }}
                    className={[
                      "block w-full px-4 py-2.5 text-left text-[14px] hover:bg-[#14140f]/[0.05]",
                      api.sort === k ? "font-medium" : "",
                    ].join(" ")}
                  >
                    {SORT_LABELS[k]}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="hidden items-center gap-3 text-[15px] md:flex">
        <span className="opacity-60">Image size</span>
        <div className="flex border border-[#14140f]/15">
          <SizeButton
            active={!api.dense}
            onClick={() => api.setDense(false)}
            label="Large images"
          >
            <Grid2x2 className="h-4 w-4" />
          </SizeButton>
          <SizeButton
            active={api.dense}
            onClick={() => api.setDense(true)}
            label="Small images"
          >
            <Grid3x3 className="h-4 w-4" />
          </SizeButton>
        </div>
      </div>
    </div>
  );
}

function SizeButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={[
        "flex h-9 w-9 items-center justify-center transition-colors",
        active ? "bg-black text-white" : "hover:bg-[#14140f]/[0.05]",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Applied filters                                                             */
/* -------------------------------------------------------------------------- */

function ActiveFilters({ api }: { api: FilterApi }) {
  if (api.activeCount === 0) return null;
  // One chip per label: Vision and Vision Series are both "Eclipse".
  const chips: { facet: FilterKey; values: string[]; label: string }[] = [];
  const push = (facet: FilterKey, fmt: (v: string) => string) =>
    (api.filters[facet] as Set<string>).forEach((v) => {
      const label = fmt(v);
      const same = chips.find((c) => c.facet === facet && c.label === label);
      if (same) same.values.push(v);
      else chips.push({ facet, values: [v], label });
    });
  push("hues", titleCase);
  push("collections", formatCollection);
  push("finishes", (v) => v);
  push("patterns", titleCase);
  push("thicknesses", (v) => v);

  return (
    <div className="mx-auto -mt-2 flex max-w-[1600px] flex-wrap items-center gap-2 px-4 pb-6 sm:px-6 lg:px-10">
      {chips.map((c) => (
        <button
          key={c.facet + c.label}
          type="button"
          onClick={() =>
            c.values.forEach((v) =>
              (api.remove as (k: FilterKey, v: string) => void)(c.facet, v)
            )
          }
          className="inline-flex items-center gap-2 border border-[#14140f]/20 px-3 py-1.5 text-[13px] hover:border-[#14140f]/60"
        >
          {c.label}
          <X className="h-3 w-3" aria-label="Remove" />
        </button>
      ))}
      <button
        type="button"
        onClick={api.clearAll}
        className="ml-1 text-[13px] underline underline-offset-4 opacity-70 hover:opacity-100"
      >
        Clear all
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Swatch                                                                      */
/* -------------------------------------------------------------------------- */

function ColourSwatch({
  slab,
  dense,
  eager,
}: {
  slab: Slab;
  dense: boolean;
  eager: boolean;
}) {
  const collection = formatCollection(slab.collection);
  return (
    // data-india-out: hidden for India by CSS until the region is known
    // and the list itself is filtered (data/india-range, lib/region).
    <li data-india-out={shownInRegion(slab, "IN") ? undefined : ""}>
      <Link href={`/products/${slab.slug}`} className="group block">
        <div
          className="relative aspect-square overflow-hidden"
          style={{ background: slab.dominantColor ?? slab.swatch }}
        >
          {slab.photoUrl ? (
            <Image
              src={sanityImg(slab.photoUrl, { w: 1080 }) ?? slab.photoUrl}
              alt={`${slab.name}, ${collection}`}
              fill
              sizes={
                dense
                  ? "(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 260px"
                  : "(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 380px"
              }
              quality={85}
              priority={eager}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(.2,.9,.3,1)] [@media(hover:hover)]:group-hover:scale-[1.04]"
            />
          ) : (
            slab.overlay && (
              <div
                className="absolute inset-0"
                style={{ background: slab.overlay }}
              />
            )
          )}
          {slab.ribbon === "new" && (
            <span
              className="absolute right-0 top-0 px-2.5 py-1 text-[11px] uppercase tracking-[0.12em] text-white sm:text-[12px]"
              style={{ background: INK }}
            >
              New
            </span>
          )}
        </div>
        <p
          className={[
            "mt-3 leading-tight underline-offset-4 group-hover:underline",
            dense ? "text-[14px] sm:text-[15px]" : "text-[16px] sm:text-[20px]",
          ].join(" ")}
        >
          {slab.name}
        </p>
        <p
          className={[
            "mt-1 opacity-60",
            dense ? "text-[12px] sm:text-[13px]" : "text-[13px] sm:text-[15px]",
          ].join(" ")}
        >
          {collection}
        </p>
      </Link>
    </li>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <p className="text-2xl">No colours match those filters.</p>
      <p className="mt-3 max-w-sm text-[15px] opacity-60">
        Remove a filter or clear the search to see more.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-6 border border-[#14140f] px-5 py-2.5 text-[12px] uppercase tracking-[0.16em] hover:bg-[#14140f]/[0.05]"
      >
        Reset filters
      </button>
    </div>
  );
}
