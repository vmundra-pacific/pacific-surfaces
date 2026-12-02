"""
Put the sales team's APPROVED dealer and distributor list on Where to Buy,
region by region, leaving every other region as it is.

    python scripts/apply-approved-dealers.py "C:/Users/user/Downloads/Pacific_Dealers_Approved.xlsx"

The approved workbook (2 Dec 2026) covers Delhi, Hyderabad (Telangana and
Andhra Pradesh), Kerala, Kolkata and Tamil Nadu, each cross-checked with
its regional team. For those regions it REPLACES what
scripts/build-dealers-india.py produced; other regions keep their outlets
until their approved lists arrive.

Rules (owner, 2 Dec 2026):
- Only dealers and distributors: no kitchen studios, no interior or
  design studios. The Tamil Nadu tab has no type column, so its kitchen
  studios are named in KITCHENS below.
- Partners marked "Inactive" are left out. A "Vanity Dealer" is a dealer.
- No phone number on these listings for now: the number shown will be the
  regional sales rep's, never the partner's, once the reps' numbers are
  given. Contact persons and their mobiles never leave the sheet.

Coordinates: an outlet already on the site keeps its map point; a new one
is placed by the build script's own steps (the team's map link, then the
address, the area, the PIN code). Needs openpyxl.
"""

from __future__ import annotations

import importlib.util
import json
import re
import sys
from datetime import date
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("bdi", ROOT / "scripts" / "build-dealers-india.py")
bdi = importlib.util.module_from_spec(spec)
sys.argv = [sys.argv[0]] + sys.argv[1:]
spec.loader.exec_module(bdi)  # type: ignore[union-attr]

OUT = bdi.OUT_DEALERS
PLACES = bdi.OUT_PLACES

# The regions this list replaces: the states its tabs cover.
REGION_STATES = {"Delhi", "Telangana", "Andhra Pradesh", "Kerala", "West Bengal", "Tamil Nadu"}

# Towns not in the build script's city table.
bdi.CITIES.setdefault("Pathanamthitta", ("Kerala", ["Pathanamthitta", "Adoor", "Enathu"], 25))
# District towns: the outlet may sit 20-45 km from the district's centre.
REACH = {"Kerala": 45, "Tamil Nadu": 30, "Andhra Pradesh": 25}

KITCHENS = {"Küche7", "Cookscape", "Interwood Kitchens", "Kiba Kitchen & Bath Studio", "Haecker Kitchen"}

TYPE = {"Distributor": "distributor", "Dealer": "dealer", "Vanity Dealer": "dealer"}
LABEL = {"distributor": "Distributor", "dealer": "Dealer"}

# The address the sales team confirmed from the partner's own invoice.
ADDRESS = {
    "Kailas Marbles": "33/17, Pudhuthottam, Palladam Road, Tiruppur, Tamil Nadu 641604",
}

CITY = {
    "New Delhi": "Delhi", "Gurugram": "Delhi", "Trichy": "Tiruchirappalli",
    "Kuruppampady": "Perumbavoor", "Ernakulam": "Kochi",
}
AREA_CITY = {  # (sheet city, area) -> the town that is a city in our table
    ("Ernakulam", "Angamaly"): "Angamaly", ("Ernakulam", "Paravur"): "North Paravur",
    ("Malappuram", "Perinthalmanna"): "Perinthalmanna", ("Malappuram", "Manjeri"): "Manjeri",
}


NAME_FIX = {"S WORLD FLOORS": "S World Floors", "Modern Ambaince": "Modern Ambiance"}

# The sheet's spellings of an area -> the usual one; None: the area is the city itself.
AREA_FIX = {
    "Taliparumbu": "Taliparamba", "Vyitla": "Vyttila", "Patambi": "Pattambi", "Kothamanglam": "Kuruppampady",
    "Manarkkad": "Mannarkkad", "Edapally": "Edappally", "IFFCO Chowk, Gurgaon": "Gurugram",
    "Paradise, Secunderabad": "Secunderabad", "Newtown": "New Town", "Auropota": "Anandapur",
    "Kasargode": None, "Calicut": None, "Trivandrum": None,
}


def branchless(name: str, places: list[str]) -> str:
    """'Silvan Gallery – Angamaly' -> 'Silvan Gallery', but 'Ceramica - Sri Jayasakthi' stays."""
    parts = re.split(r"\s*[–-]\s*(?=[A-Z0-9])", name.strip(), maxsplit=1)
    if len(parts) == 2 and any(bdi.squash(parts[1]) and bdi.squash(parts[1]) in bdi.squash(p) or bdi.squash(p) in bdi.squash(parts[1]) for p in places if p):
        return parts[0].strip()
    return name.strip()


def key(name: str) -> str:
    return re.sub(r"(pvtltd|privatelimited|llp|ltd)$", "", bdi.squash(name).replace("enterprices", "enterprises"))


def tidy_address(a: str) -> tuple[str, str | None]:
    """Kolkata's 'kol-107' is PIN 700107; an all-lowercase address is put in title case."""
    pin = None
    m = re.search(r"\bkol[\s.-]*(\d{2,3})\b", a, re.I)
    if m:
        pin = "700" + m.group(1).zfill(3)
        a = (a[: m.start()] + a[m.end():]).strip(" ,-")
    words = a.split()
    if words and (m or sum(w[:1].islower() for w in words) > len(words) / 2):
        a = " ".join(w if (any(ch.isdigit() for ch in w) or w.lower() in bdi.SMALL_WORDS) else w[:1].upper() + w[1:] for w in words)
    return a, pin


def rows(ws):
    data = [r for r in ws.iter_rows(values_only=True) if any(c not in (None, "") for c in r)]
    head = [str(h).strip() if h else "" for h in data[0]]
    return [dict(zip(head, r)) for r in data[1:]]


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        sys.exit(__doc__)
    wb = openpyxl.load_workbook(args[0], data_only=True)
    current = json.loads(OUT.read_text("utf-8"))
    kept = [d for d in current["dealers"] if d["state"] not in REGION_STATES]
    old = [d for d in current["dealers"] if d["state"] in REGION_STATES]

    excluded, added, review = [], [], []
    used: set[str] = set()
    for tab in ["Delhi", "Hyderabad (TS & AP)", "Kerala", "Kolkata", "Tamil Nadu"]:
        for r in rows(wb[tab]):
            raw_name = str(r.get("Partner Name") or "").strip()
            if not raw_name:
                continue
            kind_raw = (r.get("Type") or "").strip() if r.get("Type") else ("Dealer" if tab == "Tamil Nadu" else "")
            if (r.get("Status") or "").strip() == "Inactive":
                excluded.append((tab, raw_name, "marked Inactive"))
                continue
            if tab == "Tamil Nadu" and raw_name in KITCHENS:
                excluded.append((tab, raw_name, "kitchen studio"))
                continue
            if kind_raw not in TYPE:
                excluded.append((tab, raw_name, f"type '{kind_raw or 'blank'}': not a dealer or distributor"))
                continue
            sheet_city = str(r.get("City") or "").strip()
            area_sheet = str(r.get("Area") or "").strip() or None
            city = AREA_CITY.get((sheet_city, area_sheet or ""), CITY.get(sheet_city, sheet_city))
            if city not in bdi.CITIES:
                excluded.append((tab, raw_name, f"city '{sheet_city}' not known"))
                continue
            state = bdi.CITIES[city][0]
            name = NAME_FIX.get(raw_name) or branchless(raw_name, [area_sheet or "", sheet_city, city])
            if area_sheet in AREA_FIX:
                area_sheet = AREA_FIX[area_sheet]
            kind = TYPE[kind_raw]
            addr_raw = ADDRESS.get(name) or str(r.get("Full Address") or "")
            link = r.get("Google Maps Link")

            match = None
            cands = [d for d in old if d["state"] == state and d["id"] not in used
                     and (key(d["name"]) == key(name) or key(d["name"]).startswith(key(name)) or key(name).startswith(key(d["name"])))]
            same_city = [d for d in cands if d["city"] == city]
            if len(same_city) > 1 and area_sheet:
                same_city = [d for d in same_city if bdi.squash(area_sheet) in bdi.squash(d["area"] + d["address"])] or same_city
            match = (same_city or (cands if len(cands) == 1 else [None]))[0]
            if match:
                used.add(match["id"])
            if tab == "Tamil Nadu" and match and match["type"] == "distributor":
                kind = "distributor"

            addr_raw, kol_pin = tidy_address(addr_raw)
            pin = bdi.find_pin(addr_raw, state) or kol_pin
            address = bdi.clean_address(addr_raw, name, city) if addr_raw else ""
            area = area_sheet if area_sheet and bdi.squash(area_sheet) != bdi.squash(city) else None

            lat = lng = geo = None
            moved = False
            c0 = bdi.CITIES[city]
            centre = None
            res = bdi.nominatim("search", {"q": f"{city}, {state}, India", "countrycodes": "in", "limit": 1})
            if isinstance(res, list) and res:
                centre = (float(res[0]["lat"]), float(res[0]["lon"]))
            reach = max(c0[2], REACH.get(state, 0))
            if match:
                lat, lng, geo = match["lat"], match["lng"], match["geo"]
                area = area or (match["area"] if match["area"] != city else None)
                pin = pin or match["pin"] or None
            if geo is None and link:
                target = bdi.resolve_short_link(link) if ("goo.gl" in link or "maps.app" in link) else link
                c = bdi.coords_from_maps_url(target or "")
                if c and centre and bdi.km(c, centre) <= reach * 1.5:
                    lat, lng, geo = c[0], c[1], "pin"
            if geo is None and address and centre:
                hit = bdi.geocode_address(addr_raw, city, centre, reach)
                if hit:
                    lat, lng, geo = hit[0], hit[1], "address"
            if geo is None and area and centre:
                hit = bdi.first_near(bdi.nominatim("search", {"q": f"{area}, {city}, {state}", "countrycodes": "in", "limit": 3}), centre, reach)
                if hit:
                    lat, lng, geo = hit[0], hit[1], "area"
            if geo is None and pin and centre:
                hit = bdi.first_near(bdi.nominatim("search", {"postalcode": pin, "country": "in", "limit": 3}), centre, reach)
                if hit:
                    lat, lng, geo = hit[0], hit[1], "pin-code"
            if geo is None and centre and city not in bdi.METROS:
                lat, lng, geo = centre[0], centre[1], "area"
            if geo is None:
                excluded.append((tab, raw_name, "no usable location"))
                continue

            branding = str(r.get("Branding at Store") or "")
            added.append({
                "id": "",
                "name": name,
                "type": kind,
                "typeLabel": LABEL[kind],
                "address": address,
                "area": area or city,
                "pin": pin or "",
                "city": city,
                "state": state,
                "phone": None,
                "lat": round(float(lat), 6),
                "lng": round(float(lng), 6),
                "geo": geo,
                "samples": bool(match and match["samples"]) or "Sample Stand" in branding,
                "slabs": bool(match and match["slabs"]),
                "onDisplay": (match or {}).get("onDisplay", []),
            })
            review.append((tab, raw_name, name, LABEL[kind], city, area or city, address, "already listed" if match else "new", geo))

    # Ids: unique, with the area or city added where a name repeats.
    dealers = kept + added
    taken = {d["id"] for d in kept}
    names = {}
    for d in added:
        names[d["name"]] = names.get(d["name"], 0) + 1
    for d in added:
        base = bdi.slug(d["name"])
        cand = base if names[d["name"]] == 1 and base not in taken else bdi.slug(f"{d['name']} {d['area'] if d['area'] != d['city'] else d['city']}")
        if cand in taken:
            cand = bdi.slug(f"{d['name']} {d['area']} {d['city']}")
        d["id"] = cand
        taken.add(cand)
    dealers.sort(key=lambda d: (d["city"] != "Bengaluru", d["city"], d["name"].lower()))
    assert len({d["id"] for d in dealers}) == len(dealers), "duplicate ids"

    gone = sorted((d["city"], d["name"]) for d in old if d["id"] not in used)
    OUT.write_text(json.dumps({
        "generated": date.today().isoformat(),
        "source": current["source"] + " Delhi, Telangana/Andhra Pradesh, Kerala, Kolkata and Tamil Nadu: the sales team's approved list (2 Dec 2026), scripts/apply-approved-dealers.py.",
        "dealers": dealers,
    }, indent=2, ensure_ascii=False) + "\n", "utf-8")

    # Cities and areas the search needs that it does not know yet.
    places = json.loads(PLACES.read_text("utf-8"))
    known = {(p["name"], p["city"]) for p in places["places"]}
    for d in added:
        if (d["city"], d["city"]) not in known:
            c = bdi.CITIES[d["city"]]
            res = bdi.nominatim("search", {"q": f"{d['city']}, {c[0]}, India", "countrycodes": "in", "limit": 1})
            if isinstance(res, list) and res:
                places["places"].append({"name": d["city"], "aliases": c[1], "city": d["city"], "state": c[0], "kind": "city",
                                         "lat": round(float(res[0]["lat"]), 5), "lng": round(float(res[0]["lon"]), 5)})
                known.add((d["city"], d["city"]))
        if d["area"] != d["city"] and (d["area"], d["city"]) not in known:
            places["places"].append({"name": d["area"], "aliases": [d["area"]], "city": d["city"], "state": d["state"],
                                     "kind": "area", "lat": d["lat"], "lng": d["lng"]})
            known.add((d["area"], d["city"]))
    PLACES.write_text(json.dumps(places, indent=1, ensure_ascii=False) + "\n", "utf-8")
    bdi.save_cache(True)

    print(f"Kept {len(kept)} outlets outside the approved regions; {len(old)} in them replaced by {len(added)}.")
    print("\nLISTED")
    for row in review:
        print("  + " + " | ".join(str(x) for x in row))
    print(f"\nLEFT OUT {len(excluded)}")
    for row in excluded:
        print("  - " + " | ".join(row))
    print(f"\nON THE SITE BEFORE, NOT ON THE APPROVED LIST {len(gone)}")
    for c, n in gone:
        print(f"  x {c} | {n}")
    json.dump({"listed": review, "excluded": excluded, "removed": gone},
              open(ROOT / "scripts" / "_state" / "approved-dealers-review.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
