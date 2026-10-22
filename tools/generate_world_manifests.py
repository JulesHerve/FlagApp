#!/usr/bin/env python3
"""Generate subnational pack manifests for every country whose subdivisions have flags.

For each country in Natural Earth's admin-1 layer this compares the boundary codes with
the flags available in amckenna41/iso3166-flags and writes a manifest to
tools/manifests/<id>.json when enough regions have a flag. Hand-written manifests (those
without "generated": true) are never touched; re-running replaces generated ones.

It also rewrites the subnational sections of tools/catalog.json, grouped by continent.

Usage:
  python3 generate_world_manifests.py        # then: python3 build_packs.py && npm run flags
"""

import collections
import glob
import json
import os
import re

import build_packs as b

HERE = os.path.dirname(os.path.abspath(__file__))
MANIFESTS = os.path.join(HERE, "manifests")
MIN_COVERAGE = 0.6

CONTINENT_SECTIONS = {
    "Africa": ("subnational-africa", "Subnational — Africa", "globe.europe.africa.fill"),
    "Asia": ("subnational-asia", "Subnational — Asia", "globe.asia.australia.fill"),
    "North America": ("subnational-north-america", "Subnational — North America", "globe.americas.fill"),
    "South America": ("subnational-south-america", "Subnational — South America", "globe.americas.fill"),
    "Oceania": ("subnational-oceania", "Subnational — Oceania", "globe.asia.australia.fill"),
    "Europe": ("europe", "Subnational — Europe", "map.circle.fill"),
}

# Countries left out: boundaries don't match the flagged units.
SKIP = {
    "BA": "the Federation has no flag; Natural Earth splits it into cantons",
    "GL": "Natural Earth's municipalities predate Greenland's 2018 reform",
    "ZM": "the provincial flags available aren't official",
}

RF = "https://raw.githubusercontent.com/fonttools/region-flags/gh-pages/svg/"

NO_FLAG = {"flag": {}, "note": "No reliable image of this flag yet, so it isn't asked in quizzes."}
COATS_OF_ARMS = "These subdivisions have no official flags; their coats of arms are shown, as is customary."
EMBLEMS = "Many of these flags show the subdivision's seal, emblem or logo."

# Per-country adjustments found while reviewing the generated packs.
ADJUSTMENTS = {
    "BH": {"codeMap": {"BH-16": "BH-14"}, "flagNote": EMBLEMS},
    "CV": {"overrides": {"CV-BV": NO_FLAG, "CV-CF": NO_FLAG}, "flagNote": EMBLEMS},
    "NG": {"overrides": {"NG-TA": NO_FLAG, "NG-AD": NO_FLAG, "NG-ZA": NO_FLAG}, "flagNote": EMBLEMS},
    "TH": {"overrides": {"TH-58": NO_FLAG}, "flagNote": EMBLEMS},
    "VE": {"overrides": {"VE-X": {"name": "La Guaira", "aliases": ["Vargas"]}}},
    "ET": {"overrides": {"ET-SN": {"note": "Split into Sidama, South West Ethiopia, South Ethiopia and Central Ethiopia between 2020 and 2023."}}},
    "GE": {"overrides": {"GE-AB": {"note": "Breakaway region recognised by only a few states; internationally part of Georgia."}}},
    "PG": {"overrides": {"PG-NSB": {"name": "Bougainville", "aliases": ["North Solomons", "Autonomous Region of Bougainville"]}}},
    "ZA": {"flagNote": COATS_OF_ARMS},
    "GA": {"flagNote": COATS_OF_ARMS},
    "KR": {"flagNote": "Korean provinces and cities use their logos as flags."},
    "CL": {"flagNote": EMBLEMS}, "EG": {"flagNote": EMBLEMS}, "ID": {"flagNote": EMBLEMS},
    "SD": {"flagNote": EMBLEMS}, "SS": {"flagNote": EMBLEMS}, "TT": {"flagNote": EMBLEMS},

    "MX": {"codeMap": {"MX-DIF": "MX-CMX"}, "flagNote": COATS_OF_ARMS,
           "overrides": {"MX-CMX": {"name": "Mexico City", "aliases": ["Ciudad de México", "CDMX"]},
                         "MX-MEX": {"name": "State of Mexico", "aliases": ["México", "Estado de México"],
                                    "flagUrl": RF + "MX-MEX.svg"}}},
    "PH": {"absorbTypes": ["Highly Urbanized City", "Independent Component City", "Independent Municipality"],
           "units": "Provinces", "flagNote": "Most provincial flags show the province's official seal.",
           "overrides": {"PH-MNL": {"name": "Metro Manila", "aliases": ["National Capital Region", "NCR"]},
                         "PH-MAG": {"name": "Maguindanao"}}},
    "AE": {"overrides": {
        "AE-AJ": {"excludeFromQuiz": True, "note": "Ajman flies the same flag as Dubai, so it isn't asked in quizzes."},
        "AE-RK": {"excludeFromQuiz": True, "note": "Ras Al Khaimah flies the same flag as Sharjah, so it isn't asked in quizzes."},
        "AE-FU": {"note": "Fujairah uses the flag of the United Arab Emirates."}}},
    "PK": {"codeMap": {"PK-TA": "PK-KP"}, "units": "Provinces & Territories",
           "overrides": {"PK-JK": {"note": "Administered by Pakistan; claimed by India."},
                         "PK-GB": {"note": "Administered by Pakistan; claimed by India."}}},
    "LK": {"groupBy": "region_cod"},
    "SH": {"title": "Saint Helena, Ascension and Tristan da Cunha", "units": "Parts"},
    "WF": {"units": "Kingdoms"},
    "TW": {"units": "Counties & Cities", "flagNote": "Taiwanese counties and cities use their logos as flags.", "codeMap": {"TW-TPQ": "TW-NWT"},
           "overrides": {"TW-HSQ": {"name": "Hsinchu County"}, "TW-HSZ": {"name": "Hsinchu City"},
                         "TW-CYQ": {"name": "Chiayi County"}, "TW-CYI": {"name": "Chiayi City"},
                         "TW-NWT": {"name": "New Taipei"}}},
    "AR": {"overrides": {"AR-C": {"name": "Buenos Aires City", "aliases": ["Ciudad Autónoma de Buenos Aires", "CABA"]}}},
    "KR": {"units": "Provinces & Cities"},
    "SO": {"disputedNote": "Includes the regions of Somaliland, which is de facto independent."},
    "CN": {},
}

# Countries whose subdivisions are listed as "coming soon" with the reason they're missing.
COMING_SOON = {
    "IN": "No flag source for Indian states yet",
    "CN": "Chinese provinces have no official flags",
    "TR": "Turkish provinces have no official flags",
    "KE": "Natural Earth boundaries predate the 47 counties",
    "GH": "Natural Earth boundaries predate the 2019 regions",
    "IQ": "Most Iraqi governorates have no flags",
    "VN": "No flag source for Vietnamese provinces yet",
    "IR": "Iranian provinces have no official flags",
}


def pascal(text):
    return "".join(w[0].upper() + w[1:] for w in re.split(r"[^A-Za-z0-9]+", b.ascii_fold(text)) if w)


def plural(word):
    words = word.split()
    last = words[-1]
    if last.endswith("y") and not last.endswith(("ay", "ey", "oy")):
        last = last[:-1] + "ies"
    elif not last.endswith("s"):
        last += "s"
    return " ".join(w.capitalize() for w in words[:-1] + [last])


def units_label(types_by_code):
    """'Provinces', 'Regions & States', … from the subdivision types in the flag table."""
    types = collections.Counter(t for t in types_by_code.values() if t)
    common = [t for t, n in types.most_common(2) if n >= 2]
    if not common:
        common = [types.most_common(1)[0][0]] if types else ["Region"]
    return " & ".join(plural(t) for t in common)


PREFIXES = ("Emirate of ", "Province of ", "State of ", "Department of ", "Region of ", "Governorate of ")
SUFFIXES = (" State", " Province", " Region", " Department", " Governorate", " Prefecture", " County",
            " District", " Emirate")


def display_name(props, other_names=()):
    """NE's English name without generic prefixes/suffixes ("Emirate of Dubai" -> "Dubai",
    "Kebbi State" -> "Kebbi", but "Free State" stays)."""
    name = props.get("name_en") or props["name"]
    # Guard against NE errors: truncated ("of Bougainville") or another region's name.
    if name[:1].islower() or any(b.levenshtein(b.name_key(name), b.name_key(o)) <= 2 for o in other_names):
        name = props["name"]
    # NE sometimes truncates the English name ("Federal" for "Distrito Federal").
    english, local = b.name_key(name), b.name_key(props["name"])
    if english != local and english in local and len(local) - len(english) > 3:
        name = props["name"]
    for prefix in PREFIXES:
        if name.startswith(prefix):
            name = name[len(prefix):]
    for suffix in SUFFIXES:
        if name.endswith(suffix):
            stripped = name[: -len(suffix)]
            if b.levenshtein(b.name_key(stripped), b.name_key(props["name"])) <= 2:
                name = stripped
    return name


def country_names():
    names = {}
    for pid in ("world-countries", "territories", "partially-recognised"):
        path = os.path.join(b.OUT_PACKS, pid + ".json")
        if os.path.exists(path):
            for region in json.load(open(path, encoding="utf-8"))["regions"]:
                names.setdefault(region["id"], region["name"])
    return names


def continents():
    out = {}
    for feat in b.load_source("ne_50m_admin_0_countries"):
        p = feat["properties"]
        out.setdefault(p["ISO_A2_EH"], p["CONTINENT"])
    out.update({"SH": "Africa", "WF": "Oceania", "TW": "Asia"})
    return out


def main():
    source = b.load_source("ne_10m_admin_1_states_provinces")
    by_country = collections.defaultdict(list)
    for feat in source:
        p = feat["properties"]
        if p.get("name") and p.get("iso_a2") and len(p["iso_a2"]) == 2:
            by_country[p["iso_a2"]].append(p)

    manual = {}
    for path in glob.glob(os.path.join(MANIFESTS, "*.json")):
        m = json.load(open(path, encoding="utf-8"))
        if m.get("generated"):
            os.remove(path)
        elif m.get("country_filter"):
            manual[m["country_filter"]] = m["id"]

    names = country_names()
    continent_of = continents()
    generated = {}
    report = []

    for cc, feats in sorted(by_country.items()):
        if cc in manual or cc in COMING_SOON or cc in SKIP:
            continue
        rows = b.subdivision_flags(cc)
        if not rows:
            continue
        adjust = ADJUSTMENTS.get(cc, {})
        codes = {p["iso_3166_2"] for p in feats if not (p["iso_3166_2"].endswith("~") and p["iso_3166_2"] not in rows)}
        if adjust.get("groupBy"):
            keys = {(p.get(adjust["groupBy"]) or "").strip().replace(".", "-") for p in feats}
        else:
            keys = {adjust.get("codeMap", {}).get(c, c) for c in codes}
        # Flags matched by code, or by name for outdated codes.
        flag_rows = {k: (v[0], "") for k, v in rows.items()}
        taken = set(keys & set(rows))
        matched = len(taken)
        for p in feats:
            if p["iso_3166_2"] not in rows and p["iso_3166_2"] in keys:
                code = b.match_flag_by_name([p["name"], display_name(p)], flag_rows, taken)
                if code:
                    taken.add(code)
                    matched += 1
        coverage = matched / max(1, len(keys))
        if coverage < MIN_COVERAGE or len(keys) < 2:
            report.append(f"skip {cc}: {matched}/{len(keys)} regions have flags")
            continue

        country = names.get(cc, cc)
        types = b.subdivision_types(cc)
        units = adjust.get("units") or units_label({k: v for k, v in types.items() if k in taken} or types)
        pack_id = f"{cc.lower()}-{re.sub(r'[^a-z]+', '-', units.lower()).strip('-')}"
        overrides = {}
        # Areas made of several NE features take their name from the flag table instead.
        code_counts = collections.Counter(p["iso_3166_2"] for p in feats)
        single = [p for p in feats if code_counts[p["iso_3166_2"]] == 1]
        display = {p["iso_3166_2"]: display_name(p, [q["name"] for q in feats if q is not p]) for p in single}
        # NE's English names occasionally collide or are wrong; fall back to the local name.
        counts = collections.Counter(display.values())
        for p in single:
            name = display[p["iso_3166_2"]]
            if counts[name] > 1:
                name = p["name"]
            if name != p["name"]:
                overrides.setdefault(p["iso_3166_2"], {})["name"] = name
        for code, extra in adjust.get("overrides", {}).items():
            overrides.setdefault(code, {}).update(extra)

        manifest = {
            "id": pack_id,
            "generated": True,
            "title": f"{adjust.get('title', country)} — {units}",
            "subtitle": f"{len(keys)} {units.lower()}",
            "category": "subnational",
            "country": cc,
            "group": units,
            "source": "ne_10m_admin_1_states_provinces",
            "country_filter": cc,
            "simplify": "8%",
            "minIslandKm2": 10,
            "precision": 3,
            "markerKm2": "auto",
            "flags": "subdivision",
            "folder": pascal(country) + pascal(units.split(" & ")[0]),
            "matchNames": True,
            "missingFlags": "allow",
            "wikidataFallback": False,
            "exclude": sorted(p["iso_3166_2"] for p in feats
                              if p["iso_3166_2"].endswith("~") and p["iso_3166_2"] not in rows),
            "ignoredWords": sorted({w.lower() for t in units.split(" & ") for w in t.split()} | {"the", "of"}),
        }
        for key in ("groupBy", "codeMap", "absorbTypes", "disputedNote", "flagNote"):
            if key in adjust:
                manifest[key] = adjust[key]
        if overrides:
            manifest["overrides"] = overrides
        with open(os.path.join(MANIFESTS, pack_id + ".json"), "w", encoding="utf-8") as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)
            f.write("\n")
        generated[cc] = (pack_id, manifest["title"])
        report.append(f"pack {pack_id}: {matched}/{len(keys)} with flags")

    write_catalog(generated, manual, continent_of)
    print("\n".join(report))
    print(f"\n{len(generated)} manifests generated")


def write_catalog(generated, manual, continent_of):
    path = os.path.join(HERE, "catalog.json")
    catalog = json.load(open(path, encoding="utf-8"))
    sections = catalog["sections"]
    old_ids = {s["id"] for s in sections}
    keep = [s for s in sections if s["id"] in ("national",)]
    tail = [s for s in sections if s["id"] not in ("national", "europe", "subnational") and not s["id"].startswith("subnational-")]
    europe = next(s for s in sections if s["id"] == "europe")
    # Drop packs whose manifest is gone (e.g. a country moved to SKIP).
    europe["packs"] = [p for p in europe["packs"]
                       if "title" in p or os.path.exists(os.path.join(MANIFESTS, p["id"] + ".json"))]

    titled = {}
    for pid, title in generated.values():
        titled[pid] = title
    for cc, pid in manual.items():
        manifest = json.load(open(os.path.join(MANIFESTS, pid + ".json"), encoding="utf-8"))
        titled[pid] = manifest["title"]

    grouped = collections.defaultdict(list)
    for cc, (pid, _) in generated.items():
        grouped[continent_of.get(cc, "Asia")].append(pid)
    for cc, pid in manual.items():
        continent = continent_of.get(cc, "Europe")
        if continent != "Europe":
            grouped[continent].append(pid)
    europe_ids = [p["id"] for p in europe["packs"]]
    for cc, (pid, _) in generated.items():
        if continent_of.get(cc) == "Europe" and pid not in europe_ids:
            europe["packs"].insert(0, {"id": pid})

    new_sections = list(keep)
    for continent in ("Europe", "North America", "South America", "Asia", "Africa", "Oceania"):
        sid, title, symbol = CONTINENT_SECTIONS[continent]
        if continent == "Europe":
            available = [p for p in europe["packs"] if "title" not in p]
            soon = [p for p in europe["packs"] if "title" in p]
            available.sort(key=lambda p: titled.get(p["id"], p["id"]))
            new_sections.append({**europe, "packs": available + soon})
            continue
        packs = [{"id": pid} for pid in sorted(grouped[continent], key=lambda p: titled.get(p, p))]
        packs += [{"id": f"{cc.lower()}-subdivisions", "title": f"{country_names().get(cc, cc)} — Subdivisions",
                   "subtitle": reason, "country": cc}
                  for cc, reason in COMING_SOON.items() if continent_of.get(cc) == continent]
        if continent == "North America":
            packs.append({"id": "us-cities", "title": "US — City Flags", "subtitle": "Flags of major US cities",
                          "country": "US"})
        new_sections.append({"id": sid, "title": title, "symbol": symbol, "packs": packs})
    catalog["sections"] = new_sections + tail
    with open(path, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
