#!/usr/bin/env python3
"""Build FlagApp map packs from manifests.

Pipeline:
  1. Download Natural Earth sources into tools/.cache (once).
  2. For each manifest in tools/manifests, select the features it lists.
  3. Drop tiny islands and simplify the geometry with mapshaper.
  4. Write a compact pack JSON into flaggapp/assets/packs.
  5. Score every flag's nicheness (tools/nicheness.json) and rank them all.
  6. Write catalog.json (the browsable taxonomy, including "coming soon" packs).
  7. Print a gap report: missing features, missing flags, marker-only regions.

Usage:
  cd tools && npm install && python3 build_packs.py [pack-id ...]
"""

import hashlib
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, ".cache")
MANIFESTS = os.path.join(HERE, "manifests")
APP = os.path.join(ROOT, "flaggapp")
OUT_PACKS = os.path.join(APP, "assets", "packs")
OUT_FLAGS = os.path.join(APP, "assets", "flags")
# Metro can only bundle files that are require()d by a literal path, so the app imports
# packs and flags through these generated tables.
OUT_INDEX = os.path.join(APP, "src", "data", "generated")
MAPSHAPER = os.path.join(HERE, "node_modules", ".bin", "mapshaper")
# Flag images merged into another (the same flag in several packs): asset -> the one kept.
# Written by dedupe_flags; read on every build so a rebuilt pack points at the kept image.
ALIASES_PATH = os.path.join(HERE, "flag-aliases.json")
FLAG_ALIASES = json.load(open(ALIASES_PATH, encoding="utf-8")) if os.path.exists(ALIASES_PATH) else {}

NE_BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson"
COUNTRY_FLAGS_BASE = "https://raw.githubusercontent.com/hampusborgos/country-flags/main/svg"
SUBDIVISION_FLAGS_BASE = "https://raw.githubusercontent.com/amckenna41/iso3166-flags/main/iso3166-2-flags"

ATTRIBUTION_NE = "Boundaries: Natural Earth (public domain)"
ATTRIBUTION_FLAGS_BUNDLED = "Flags: hampusborgos/country-flags, from Wikimedia Commons (public domain)"
ATTRIBUTION_FLAGS_COMMONS = "Flags: Wikimedia Commons via Wikidata (licences vary per file)"
ATTRIBUTION_FLAGS_SUBDIVISION = ("Flags: amckenna41/iso3166-flags, from Wikimedia Commons (licences vary per file); "
                                 "any missing ones via Wikidata")


# ---------------------------------------------------------------------------
# Sources


def source_path(name):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name + ".geojson")
    if not os.path.exists(path):
        url = f"{NE_BASE}/{name}.geojson"
        print(f"  downloading {url}")
        urllib.request.urlretrieve(url, path)
    return path


_source_cache = {}


def load_source(name):
    if name not in _source_cache:
        with open(source_path(name), encoding="utf-8") as f:
            _source_cache[name] = json.load(f)["features"]
    return _source_cache[name]


def is_admin0(source):
    return "admin_0" in source


def feature_key_candidates(props, admin0):
    if admin0:
        return [props.get("ISO_A2_EH"), props.get("WIKIDATAID")]
    return [props.get("iso_3166_2"), props.get("wikidataid")]


# ---------------------------------------------------------------------------
# Geometry helpers


def ring_area_km2(ring):
    """Approximate planar area of a [lon, lat] ring in km²."""
    if len(ring) < 3:
        return 0.0
    lat0 = math.radians(sum(p[1] for p in ring) / len(ring))
    kx = 111.32 * math.cos(lat0)
    ky = 110.57
    s = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        s += (x1 * kx) * (y2 * ky) - (x2 * kx) * (y1 * ky)
    return abs(s) / 2.0


def polygons_of(geometry):
    if not geometry:
        return []
    if geometry["type"] == "Polygon":
        return [geometry["coordinates"]]
    if geometry["type"] == "MultiPolygon":
        return geometry["coordinates"]
    return []


def area_km2(polygons):
    total = 0.0
    for poly in polygons:
        if not poly:
            continue
        total += ring_area_km2(poly[0])
        for hole in poly[1:]:
            total -= ring_area_km2(hole)
    return max(total, 0.0)


def point_in_polygons(lon, lat, polygons):
    inside = False
    for poly in polygons:
        for ring in poly:
            j = len(ring) - 1
            for i in range(len(ring)):
                xi, yi = ring[i][0], ring[i][1]
                xj, yj = ring[j][0], ring[j][1]
                if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                    inside = not inside
                j = i
    return inside


def ring_centroid(ring):
    a = cx = cy = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        cross = x1 * y2 - x2 * y1
        a += cross
        cx += (x1 + x2) * cross
        cy += (y1 + y2) * cross
    if abs(a) < 1e-12:
        return sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)
    return cx / (3 * a), cy / (3 * a)


def interior_point(polygon):
    """A point guaranteed to be inside `polygon`: the middle of the widest horizontal
    span through it, scanning a few latitudes around the centroid."""
    outline = polygon[0]
    lats = [p[1] for p in outline]
    _, centroid_lat = ring_centroid(outline)
    best = None
    for t in [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]:
        lat = min(lats) + (max(lats) - min(lats)) * t if t != 0.5 else centroid_lat
        xs = []
        for ring in polygon:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
                if (y1 > lat) != (y2 > lat):
                    xs.append(x1 + (lat - y1) * (x2 - x1) / (y2 - y1))
        xs.sort()
        for a, b in zip(xs[0::2], xs[1::2]):
            if best is None or b - a > best[0]:
                best = (b - a, [lat, (a + b) / 2])
    return best[1] if best else None


def label_point(polygons, fallback):
    """Return (lat, lon) inside the shape. Prefer Natural Earth's label if it lies inside."""
    if fallback and polygons and point_in_polygons(fallback[1], fallback[0], polygons):
        return fallback
    if polygons:
        largest = max((p for p in polygons if p), key=lambda p: ring_area_km2(p[0]))
        lon, lat = ring_centroid(largest[0])
        if point_in_polygons(lon, lat, polygons):
            return [lat, lon]
        return interior_point(largest) or [lat, lon]
    return fallback


def flatten_ring(ring, precision):
    flat = []
    for lon, lat in ring[:-1] if ring and ring[0] == ring[-1] else ring:
        flat.append(round(lon, precision))
        flat.append(round(lat, precision))
    return flat


# ---------------------------------------------------------------------------
# Names


def ascii_fold(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


def clean_alias(s):
    if not s:
        return None
    s = s.strip()
    allowed = set(" '-.,()&’")
    if not all(c.isalpha() or c in allowed for c in s):
        return None
    return s


def unique_aliases(name, candidates):
    seen = {ascii_fold(name).lower()}
    out = []
    for c in candidates:
        c = clean_alias(c)
        if not c:
            continue
        key = ascii_fold(c).lower()
        if key in seen:
            continue
        seen.add(key)
        out.append(c)
    return out


def asset_name(name):
    """File name for a bundled flag: the place's full name in PascalCase, ASCII only,
    e.g. "Antigua and Barbuda" -> "AntiguaAndBarbuda", "Côte d'Ivoire" -> "CoteDIvoire"."""
    # Drop apostrophes inside words (transliterated soft signs, "Arkhangel'sk").
    name = re.sub(r"(?<=[a-z])['’](?=[a-z])", "", ascii_fold(name))
    words = re.split(r"[^A-Za-z0-9]+", name)
    return "".join(w[0].upper() + w[1:] for w in words if w)


def default_names(props, admin0):
    if admin0:
        name = props.get("NAME_EN") or props["NAME"]
        candidates = [props.get("NAME"), props.get("NAME_LONG"), props.get("BRK_NAME"),
                      props.get("FORMAL_EN"), props.get("ADMIN")]
        candidates += (props.get("NAME_ALT") or "").split("|")
        return name, candidates
    name = props["name"]
    candidates = [props.get("name_en"), props.get("woe_name"), props.get("gn_name")]
    candidates += (props.get("name_alt") or "").split("|")
    return name, candidates


def difficulty_for(rid, props, admin0, manifest):
    if rid in manifest.get("famous", []):
        return 1
    if rid in manifest.get("obscure", []):
        return 3
    if admin0 and props:
        rank = props.get("LABELRANK") or 5
        return 1 if rank <= 2 else 2 if rank <= 4 else 3
    return 2


# ---------------------------------------------------------------------------
# Nicheness

NICHENESS_PATH = os.path.join(HERE, "nicheness.json")
# Lowest score of each level: Known, Regional, Niche, Deep cut, Singular (the app's names).
LEVEL_FLOORS = [0, 20, 40, 60, 80]


def load_nicheness():
    with open(NICHENESS_PATH, encoding="utf-8") as f:
        return json.load(f)


def pack_niche(nicheness, pack_id):
    """(score, spread) of a pack, or None if nicheness.json doesn't list it."""
    entry = nicheness["packs"].get(pack_id)
    if entry is None:
        return None
    if isinstance(entry, dict):
        return entry["score"], entry.get("spread", nicheness["defaultSpread"])
    return entry, nicheness["defaultSpread"]


def level_for(score):
    return max(i + 1 for i, floor in enumerate(LEVEL_FLOORS) if score >= floor)


def fame_for(props, admin0, difficulty, area):
    """How prominent a region is within its pack; only the order within a pack matters."""
    def log(value):
        # Natural Earth uses -99 for unknown values.
        return math.log10(max(0, value or 0) + 1)

    fame = (2 - difficulty) * 1.5 + 0.4 * log(area)
    if props and admin0:
        fame += -(props.get("LABELRANK") or 6) + 0.6 * log(props.get("POP_EST")) + 0.3 * log(props.get("GDP_MD"))
    elif props:
        fame += -0.5 * (props.get("min_label") or 9)
    return fame


def assign_niche(pack_id, regions, nicheness, report):
    """Gives each region a 0-100 nicheness score from its pack's score and its prominence."""
    found = pack_niche(nicheness, pack_id)
    if found is None:
        report.append(f"[{pack_id}] not in nicheness.json; give it a score")
        return
    base, spread = found
    order = sorted(regions, key=lambda r: r["_fame"])
    for i, region in enumerate(order):
        prominence = i / (len(order) - 1) if len(order) > 1 else 0.5
        score = nicheness["flags"].get(f"{pack_id}/{region['id']}", base + spread * (0.5 - prominence))
        # One decimal place, so the global ranking has few ties.
        region["niche"] = max(0.0, min(100.0, round(score, 1)))


def is_ranked(region):
    return bool(region["flag"]) and not region.get("excludeFromQuiz") and "niche" in region


_thumbs = {}


def looks_alike(a, b, threshold=4.2):
    """Whether two flag images are the same flag: the same proportions and, shrunk to 24×16 on
    white, a mean difference under `threshold` (of 255) per channel."""
    try:
        from PIL import Image
    except ImportError:
        return False
    for asset in (a, b):
        if asset not in _thumbs:
            path = os.path.join(OUT_FLAGS, asset + ".png")
            if not os.path.exists(path):
                return False
            image = Image.open(path).convert("RGBA")
            ratio = image.width / image.height
            background = Image.new("RGBA", image.size, (255, 255, 255, 255))
            background.alpha_composite(image)
            _thumbs[asset] = (ratio, background.convert("RGB").resize((24, 16)).tobytes())
    (ra, pa), (rb, pb) = _thumbs[a], _thumbs[b]
    if abs(ra - rb) / max(ra, rb) > 0.2:
        return False
    return sum(abs(x - y) for x, y in zip(pa, pb)) / len(pa) < threshold


def dedupe_flags(built, flag_sources, report):
    """One image per flag. A flag that's in several packs (the Holy Roman Empire in Empires
    and in Extinct States) was drawn once per pack; every pack now points at one image: the
    copy used by its most mainstream place. Copies are the same file or the same source.
    Returns the asset renames, and deletes the spare images."""
    def file_hash(asset):
        path = os.path.join(OUT_FLAGS, asset + ".png")
        if not os.path.exists(path):
            return None
        with open(path, "rb") as f:
            return hashlib.sha1(f.read()).hexdigest()

    best = {}
    for pack in built.values():
        for region in pack["regions"]:
            asset = region["flag"].get("asset")
            if asset:
                best[asset] = min(best.get(asset, 101), region.get("niche", 100))
    parent = {}

    def find(a):
        while parent.get(a, a) != a:
            a = parent[a]
        return a

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    for key_of in (file_hash, flag_sources.get):
        seen = {}
        for asset in sorted(best):
            key = key_of(asset)
            if key:
                if key in seen:
                    union(seen[key], asset)
                else:
                    seen[key] = asset
    # The same place in two packs, drawn from two sources: the same name and the same look.
    # (Standards, ensigns and military flags are kinds of flag of their own, never merged.)
    own_kinds = {"PresidentialStandards", "FormerPresidentialStandards", "RoyalStandards", "NavalEnsigns", "Military"}
    by_name = {}
    for pack_id, pack in built.items():
        for region in pack["regions"]:
            asset = region["flag"].get("asset")
            if not asset or asset.split("/")[0] in own_kinds:
                continue
            for name in [region["name"], *region.get("aliases", [])]:
                key = re.sub(r"[^a-z0-9 ]", "", ascii_fold(name).lower()).strip()
                by_name.setdefault(key, set()).add(asset)
    for assets in by_name.values():
        assets = sorted(assets)
        for i, a in enumerate(assets):
            for b in assets[i + 1:]:
                if a.split("/")[0] != b.split("/")[0] and find(a) != find(b) and looks_alike(a, b):
                    union(a, b)
    groups = {}
    for asset in best:
        groups.setdefault(find(asset), []).append(asset)
    renames = {}
    for members in groups.values():
        if len(members) < 2:
            continue
        keep = min(members, key=lambda a: (best[a], a))
        for asset in members:
            if asset != keep:
                renames[asset] = keep
    for pack in built.values():
        for region in pack["regions"]:
            asset = region["flag"].get("asset")
            if asset in renames:
                region["flag"]["asset"] = renames[asset]
    for asset, keep in renames.items():
        if flag_sources.get(asset) and not flag_sources.get(keep):
            flag_sources[keep] = flag_sources[asset]
        flag_sources.pop(asset, None)
        path = os.path.join(OUT_FLAGS, asset + ".png")
        if os.path.exists(path):
            os.remove(path)
    if renames:
        print(f"  {len(renames)} duplicate flag images merged")
    FLAG_ALIASES.update(renames)
    for asset in FLAG_ALIASES:
        flag_sources.pop(asset, None)
    for asset, keep in list(FLAG_ALIASES.items()):
        while keep in FLAG_ALIASES and FLAG_ALIASES[keep] != keep:
            keep = FLAG_ALIASES[keep]
        FLAG_ALIASES[asset] = keep
    with open(ALIASES_PATH, "w", encoding="utf-8") as f:
        json.dump(dict(sorted(FLAG_ALIASES.items())), f, indent=1)
        f.write("\n")
    return FLAG_ALIASES


def flag_homes(built):
    """The places that share a flag across packs and are the same thing (the same or a
    containing name), so knowing it in one pack counts in the others: asset → [[pack, region]]."""
    def fold(text):
        return re.sub(r"[^a-z0-9 ]", "", ascii_fold(text).lower()).strip()

    by_asset = {}
    for pack_id in sorted(built):
        for region in built[pack_id]["regions"]:
            asset = region["flag"].get("asset")
            if asset and not region.get("excludeFromQuiz"):
                names = {fold(n) for n in [region["name"], *region.get("aliases", [])]}
                by_asset.setdefault(asset, []).append((pack_id, region["id"], names))
    homes = {}
    for asset, places in by_asset.items():
        if len({p for p, _, _ in places}) < 2:
            continue
        def same(a, b):
            return any(x == y or (len(x) > 3 and len(y) > 3 and (x in y or y in x)) for x in a for y in b)
        first = places[0]
        linked = [p for p in places if p is first or same(first[2], p[2])]
        if len({p for p, _, _ in linked}) > 1:
            homes[asset] = [[p, r] for p, r, _ in linked]
    return homes


def rank_niche(built):
    """Ranks every quizzable flag from most mainstream (1) to most niche. A flag that appears
    in several packs (the same image) is ranked once, at its most mainstream score."""
    best = {}
    for pack_id, pack in built.items():
        for region in pack["regions"]:
            if is_ranked(region):
                key = json.dumps(region["flag"], sort_keys=True)
                best[key] = min(best.get(key, 101), region["niche"])
    order = sorted(best, key=lambda k: (best[k], k))
    rank_of = {k: i + 1 for i, k in enumerate(order)}
    index = {}
    for pack_id, pack in built.items():
        for region in pack["regions"]:
            region.pop("nicheRank", None)
            if is_ranked(region):
                region["nicheRank"] = rank_of[json.dumps(region["flag"], sort_keys=True)]
            if "niche" in region:
                index[f"{pack_id}/{region['id']}"] = [region["niche"], region.get("nicheRank", 0)]
    return {"total": len(order), "flags": index}


# ---------------------------------------------------------------------------
# Build


def simplify(features, manifest, workdir, dissolve=False):
    src = os.path.join(workdir, manifest["id"] + ".in.geojson")
    dst = os.path.join(workdir, manifest["id"] + ".out.geojson")
    with open(src, "w", encoding="utf-8") as f:
        json.dump({"type": "FeatureCollection", "features": features}, f)
    cmd = [MAPSHAPER, "-i", src]
    if dissolve:
        cmd += ["-dissolve", "_rid"]
    if manifest.get("minIslandKm2"):
        cmd += ["-filter-islands", f"min-area={manifest['minIslandKm2']}km2"]
    cmd += ["-simplify", manifest.get("simplify", "10%"), "keep-shapes",
            "-o", dst, "format=geojson", f"precision={10 ** -manifest.get('precision', 3)}"]
    subprocess.run(cmd, check=True, capture_output=True)
    with open(dst, encoding="utf-8") as f:
        out = json.load(f)["features"]
    return {feat["properties"]["_rid"]: feat.get("geometry") for feat in out}


def levenshtein(a, b):
    previous = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        current = [i]
        for j, cb in enumerate(b, 1):
            current.append(min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (ca != cb)))
        previous = current
    return previous[-1]


_subdivision_flags = {}


def subdivision_flags(country):
    """{ISO 3166-2 code: (name, file URL)} for one country, parsed from the per-country
    README table in amckenna41/iso3166-flags (cached in .cache/iso3166-flags)."""
    if country in _subdivision_flags:
        return _subdivision_flags[country]
    path = os.path.join(CACHE, "iso3166-flags", country + ".md")
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        try:
            urllib.request.urlretrieve(f"{SUBDIVISION_FLAGS_BASE}/{country}/README.md", path)
        except urllib.error.HTTPError:
            open(path, "w").close()
    rows = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"\|\s*([A-Z]{2}-[A-Z0-9]+)\s*\|\s*([^|]+?)\s*\|.*\[[^\]]+\]\((https://[^)]+)\)", line)
            if m:
                rows[m.group(1)] = (m.group(2), m.group(3))
    _subdivision_flags[country] = rows
    return rows


def subdivision_types(country):
    """{ISO 3166-2 code: subdivision type}, e.g. "Province", from the same README table."""
    subdivision_flags(country)
    path = os.path.join(CACHE, "iso3166-flags", country + ".md")
    types = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"\|\s*([A-Z]{2}-[A-Z0-9]+)\s*\|\s*[^|]+?\s*\|\s*([^|]*?)\s*\|", line)
            if m:
                types[m.group(1)] = m.group(2)
    return types


def name_key(s):
    return re.sub(r"[^a-z]", "", ascii_fold(s).lower())


def match_flag_by_name(names, rows, taken):
    """Finds a flag whose subdivision name is (nearly) one of `names`, for sources whose
    codes are out of date. Allows about one typo per five letters."""
    best = None
    for code, (flag_name, _) in rows.items():
        if code in taken:
            continue
        b = name_key(flag_name)
        for name in names:
            d = levenshtein(name_key(name), b)
            if d <= max(1, len(b) // 5) and (best is None or d < best[0]):
                best = (d, code)
    return best[1] if best else None


def point_in_outlines(lon, lat, polygons):
    """Like point_in_polygons but ignoring holes, so an enclave's point counts as inside
    the region surrounding it."""
    return any(point_in_polygons(lon, lat, [[poly[0]]]) for poly in polygons if poly)


def select_admin0(manifest, source, report):
    """[(region key, [features])] for packs that list ISO codes / Wikidata IDs explicitly."""
    by_key = {}
    for feat in source:
        props = feat["properties"]
        if props.get("TYPE") == "Dependency" and props.get("ISO_A2_EH") == "AU":
            continue  # Australian Indian Ocean / Ashmore share the AU code
        for k in feature_key_candidates(props, True):
            if k and k not in by_key:
                by_key[k] = feat
    selected = []
    for key in manifest["regions"]:
        if key in by_key:
            selected.append((key, [by_key[key]]))
        else:
            report.append(f"[{manifest['id']}] no boundary feature for {key}")
    return selected


def select_admin1(manifest, source, report):
    """[(region key, [features])] for a country's subdivisions.

    Natural Earth sometimes uses a finer level than the one we want, or outdated codes:
      codeMap      NE code -> region key (renames, or merges when several map to one key)
      groupBy      NE field to merge by (e.g. "region_cod" for Italian provinces -> regions);
      groupMap     maps that field's values to region keys ("." becomes "-" by default)
      absorbTypes  NE types merged into the region that surrounds them (e.g. urban counties)
      reassign     [{"from", "to", "near": [lat, lon]}] fixes a feature with a duplicated code
      split        [{"from", "to", "near": [lat, lon]}] makes the part of a region (an island)
                   around a point its own region, for places that split after the map was drawn
      includeTypes keep only these NE types; extraCodes / exclude add or drop NE codes
    """
    country = manifest["country_filter"]
    extra = set(manifest.get("extraCodes", []))
    exclude = set(manifest.get("exclude", []))
    include_types = manifest.get("includeTypes")
    absorb_types = set(manifest.get("absorbTypes", []))
    code_map = manifest.get("codeMap", {})
    group_by = manifest.get("groupBy")
    group_map = manifest.get("groupMap", {})

    # Natural Earth occasionally gives two features the same code; "reassign" picks the one
    # whose label is nearest a given point and gives it the right code.
    reassigned = {}
    for rule in manifest.get("reassign", []):
        candidates = [f for f in source if f["properties"].get("iso_3166_2") == rule["from"]]
        lat, lon = rule["near"]
        best = min(candidates, key=lambda f: (f["properties"]["latitude"] - lat) ** 2
                   + (f["properties"]["longitude"] - lon) ** 2)
        reassigned[id(best)] = rule["to"]

    kept, absorbed = [], []
    for feat in source:
        p = feat["properties"]
        code = reassigned.get(id(feat), p.get("iso_3166_2"))
        if (p.get("iso_a2") != country and code not in extra) or code in exclude or not p.get("name"):
            continue
        if p.get("type_en") in absorb_types:
            absorbed.append(feat)
            continue
        if include_types and p.get("type_en") not in include_types:
            continue
        if code in code_map:
            key = code_map[code]
        elif group_by:
            value = (p.get(group_by) or "").strip()
            key = group_map.get(value, value.replace(".", "-"))
        else:
            key = code
        kept.append((key, feat))

    for feat in absorbed:
        p = feat["properties"]
        lon, lat = p["longitude"], p["latitude"]
        host = next((key for key, f in kept if point_in_outlines(lon, lat, polygons_of(f["geometry"]))), None)
        if host is None and kept:
            # Cut out of the surrounding region rather than a hole in it: take the nearest.
            def distance(item):
                return min((x - lon) ** 2 + (y - lat) ** 2
                           for poly in polygons_of(item[1]["geometry"]) for x, y in poly[0])
            host = min(kept, key=distance)[0]
        kept.append((host, feat))

    members = {}
    for key, feat in kept:
        members.setdefault(key, []).append(feat)
    for rule in manifest.get("split", []):
        lat, lon = rule["near"]
        whole = members[rule["from"]]
        moved = []
        for i, feat in enumerate(whole):
            parts = polygons_of(feat["geometry"])
            part = [p for p in parts if point_in_polygons(lon, lat, [p])]
            if part:
                rest = [p for p in parts if p not in part]
                whole[i] = {**feat, "geometry": {"type": "MultiPolygon", "coordinates": rest}}
                moved.append({"type": "Feature", "properties": {"iso_a2": country, "name": rule["to"]},
                              "geometry": {"type": "MultiPolygon", "coordinates": part}})
        if moved:
            members[rule["to"]] = moved
        else:
            report.append(f"[{manifest['id']}] split: no part of {rule['from']} is at {rule['near']}")
    return sorted(members.items())


def overrides_flag_code(manifest, key):
    return manifest.get("overrides", {}).get(key, {}).get("flagCode", key)


def select_composite(manifest, report):
    """[(region key, [features])] for packs whose regions are built from today's boundaries,
    e.g. a former country made of its successor states. Each region lists `admin0` ISO
    codes and/or `admin1` ISO 3166-2 codes (optionally `admin1Filter`: {country, minLat,
    maxLat}); a region with neither is shown as a marker at its `point`."""
    admin0 = {}
    for feat in load_source("ne_50m_admin_0_countries"):
        admin0.setdefault(feat["properties"]["ISO_A2_EH"], feat)
    admin1 = load_source("ne_10m_admin_1_states_provinces")
    selected = []
    for region in manifest["regions"]:
        feats = []
        for code in region.get("admin0", []):
            if code in admin0:
                feats.append(admin0[code])
            else:
                report.append(f"[{manifest['id']}] {region['id']}: no country boundary for {code}")
        wanted = set(region.get("admin1", []))
        rule = region.get("admin1Filter")
        for feat in admin1:
            p = feat["properties"]
            if p.get("iso_3166_2") in wanted:
                feats.append(feat)
            elif rule and p.get("iso_a2") == rule["country"] and p.get("latitude") is not None \
                    and rule.get("minLat", -90) <= p["latitude"] <= rule.get("maxLat", 90):
                feats.append(feat)
        selected.append((region["id"], feats))
    return selected


def build_pack(manifest, report, notes, flag_sources, nicheness):
    admin0 = is_admin0(manifest["source"])
    # "none": a pack of flags with no place on the map (signal flags, pirates, standards…).
    mapless = manifest["source"] == "none"
    composite = manifest["source"] in ("composite", "none")
    source = [] if composite else load_source(manifest["source"])
    precision = manifest.get("precision", 3)
    folder = manifest["folder"]
    flag_mode = manifest["flags"]
    flag_rows = subdivision_flags(manifest.get("country_filter", "")) if flag_mode == "subdivision" else {}
    used_flag_codes = set()

    if composite:
        selected = [(r["id"], []) for r in manifest["regions"]] if mapless else select_composite(manifest, report)
        admin0 = False
        # Each region's description doubles as its overrides (name, flagUrl, point, …).
        manifest.setdefault("overrides", {}).update({r["id"]: r for r in manifest["regions"]})
    else:
        selected = select_admin0(manifest, source, report) if admin0 else select_admin1(manifest, source, report)
    # Flags matched by code are taken before any name matching, so a name match can't
    # steal another region's flag.
    used_flag_codes.update(overrides_flag_code(manifest, key) for key, _ in selected)
    used_flag_codes.intersection_update(flag_rows)

    features = []
    for key, feats in selected:
        for feat in feats:
            features.append({"type": "Feature", "properties": {"_rid": key}, "geometry": feat["geometry"]})
    workdir = os.path.join(CACHE, "work")
    os.makedirs(workdir, exist_ok=True)
    simplified = {} if mapless else simplify(features, manifest, workdir, dissolve=any(len(f) > 1 for _, f in selected))

    overrides = manifest.get("overrides", {})
    total_area = sum(area_km2(polygons_of(f["geometry"])) for _, feats in selected for f in feats)
    marker_km2 = manifest.get("markerKm2", "auto")
    if marker_km2 == "auto":
        marker_km2 = total_area * 0.003
    regions = []

    def make_region(key, feats):
        o = overrides.get(key, {})
        rid = o.get("id", key)
        # Merged regions don't inherit a single NE feature's names, label or Wikidata ID.
        props = feats[0]["properties"] if len(feats) == 1 and not composite else None
        if composite:
            name, candidates = o["name"], []
        elif props:
            name, candidates = default_names(props, admin0)
        elif key in flag_rows:
            name, candidates = flag_rows[key][0], []
        elif feats:
            # Name a merged area after its largest piece (e.g. a province, not a city in it).
            largest = max(feats, key=lambda f: area_km2(polygons_of(f["geometry"])))
            name, candidates = default_names(largest["properties"], admin0)
        else:
            name, candidates = key, []
        name = o.get("name", name)
        if key in flag_rows and not admin0:
            candidates.append(flag_rows[key][0])
        aliases = unique_aliases(name, o.get("aliases", []) + candidates)

        polygons = polygons_of(simplified.get(key))
        original = [poly for f in feats for poly in polygons_of(f["geometry"])]
        full_area = area_km2(original)

        if props:
            ne_label = ([props.get("LABEL_Y"), props.get("LABEL_X")] if admin0
                        else [props.get("latitude"), props.get("longitude")])
            ne_label = ne_label if None not in ne_label else None
        else:
            ne_label = None
        label = label_point(polygons, o.get("point") or ne_label)
        if polygons and not (label and point_in_polygons(label[1], label[0], polygons)):
            report.append(f"[{manifest['id']}] label point for {rid} is outside its shape")

        qid = (props.get("WIKIDATAID") if admin0 else props.get("wikidataid")) if props else None
        # Generated packs use only bundled, reviewed flags.
        runtime_qid = qid if manifest.get("wikidataFallback", True) else None
        url = None
        if "flag" in o:
            flag = o["flag"]
        elif o.get("flagUrl"):
            # A checked replacement: another collection's file, or a local SVG in tools/flags.
            url = o["flagUrl"]
        elif flag_mode == "bundled":
            url = f"{COUNTRY_FLAGS_BASE}/{o.get('flagCode', key).lower()}.svg"
        elif flag_mode == "subdivision":
            code = o.get("flagCode", key)
            if code not in flag_rows and manifest.get("matchNames"):
                code = match_flag_by_name([name] + [c for c in candidates if c], flag_rows, used_flag_codes) or code
            if code in flag_rows:
                used_flag_codes.add(code)
                url = flag_rows[code][1]
            elif runtime_qid:
                notes.append(f"[{manifest['id']}] {rid}: no bundled flag, falls back to Wikidata {qid}")
        if url:
            flag = {"asset": f"{folder}/{asset_name(name)}"}
            aliased = flag["asset"] in FLAG_ALIASES
            flag["asset"] = FLAG_ALIASES.get(flag["asset"], flag["asset"])
            if aliased:
                # The same picture as a flag kept elsewhere, whose pack records its source.
                pass
            else:
                if flag_sources.get(flag["asset"], url) != url:
                    report.append(f"[{manifest['id']}] flag name {flag['asset']} is used for two different flags")
                flag_sources[flag["asset"]] = url
            if not os.path.exists(os.path.join(OUT_FLAGS, flag["asset"] + ".png")):
                report.append(f"[{manifest['id']}] bundled flag missing: {flag['asset']}.png (run `npm run flags`)")
        elif "flag" not in o:
            flag = {"wikidata": runtime_qid} if runtime_qid else None
        if flag is None:
            if manifest.get("missingFlags") == "allow" or key in manifest.get("allowMissingFlags", []):
                o.setdefault("note", "No flag of its own, so it isn't asked in quizzes.")
                notes.append(f"[{manifest['id']}] {rid} ({name}) has no flag; left out of quizzes")
            else:
                report.append(f"[{manifest['id']}] no flag source for {rid} ({name})")
            flag = {}

        difficulty = o.get("difficulty", difficulty_for(key, props, admin0, manifest))
        region = {
            "id": rid,
            "name": name,
            "difficulty": difficulty,
            "_fame": fame_for(props, admin0, difficulty, full_area),
            "flag": flag,
            "label": [round(label[0], 3), round(label[1], 3)] if label else None,
            "polygons": [[flatten_ring(r, precision) for r in poly] for poly in polygons],
        }
        if aliases:
            region["aliases"] = aliases
        local_field = manifest.get("localNameField")
        if local_field and props and props.get(local_field):
            region["localName"] = props[local_field]
        if qid:
            region["wikidata"] = qid
        if o.get("note"):
            region["note"] = o["note"]
        if o.get("excludeFromQuiz"):
            region["excludeFromQuiz"] = True
        if not polygons or full_area < marker_km2:
            region["marker"] = True
        if not polygons:
            notes.append(f"[{manifest['id']}] {rid} is marker-only (no polygon at this scale)")
        return region

    for key, feats in selected:
        regions.append(make_region(key, feats))

    for extra in manifest.get("extras", []):
        key = extra["id"]
        overrides.setdefault(key, {}).update(extra)
        regions.append(make_region(key, []))

    # Natural Earth's other names can be a neighbour's real name ("West Darfur" for Central
    # Darfur), which would mark a wrong answer right. "Bartholomew Roberts" stays fine for
    # "Bartholomew Roberts (second flag)".
    names = {ascii_fold(r["name"]).lower() for r in regions}
    for r in regions:
        if "aliases" in r:
            r["aliases"] = [a for a in r["aliases"] if ascii_fold(a).lower() not in names
                            or r["name"].startswith(a + " (")]
            if not r["aliases"]:
                del r["aliases"]

    regions.sort(key=lambda r: ascii_fold(r["name"]).lower())
    assign_niche(manifest["id"], regions, nicheness, report)
    for region in regions:
        del region["_fame"]
    found = pack_niche(nicheness, manifest["id"])

    flag_attribution = {
        "bundled": ATTRIBUTION_FLAGS_BUNDLED,
        "subdivision": ATTRIBUTION_FLAGS_SUBDIVISION,
    }.get(flag_mode, ATTRIBUTION_FLAGS_COMMONS)
    pack = {
        "id": manifest["id"],
        "version": manifest.get("version", 1),
        "title": manifest["title"],
        "subtitle": manifest.get("subtitle"),
        "category": manifest["category"],
        "level": level_for(found[0]) if found else None,
        "group": manifest.get("group"),
        "country": manifest.get("country"),
        "camera": manifest.get("camera") or ({"center": [0, 0], "span": [170, 360]} if mapless else camera_for(regions)),
        "ignoredWords": manifest.get("ignoredWords", []),
        "hasMap": False if manifest.get("source") == "none" else None,
        "disputedNote": manifest.get("disputedNote"),
        "flagNote": manifest.get("flagNote"),
        "attribution": [flag_attribution] if mapless else [ATTRIBUTION_NE, flag_attribution],
        "regions": regions,
    }
    return {k: v for k, v in pack.items() if v is not None}


def camera_for(regions):
    lats, lons = [], []
    for r in regions:
        for poly in r["polygons"]:
            for ring in poly:
                lons.extend(ring[0::2])
                lats.extend(ring[1::2])
        if r.get("label"):
            lats.append(r["label"][0])
            lons.append(r["label"][1])
    lat_span = max(lats) - min(lats)
    lon_span = max(lons) - min(lons)
    return {
        "center": [round((max(lats) + min(lats)) / 2, 3), round((max(lons) + min(lons)) / 2, 3)],
        "span": [round(min(lat_span * 1.15, 170), 3), round(min(lon_span * 1.15, 360), 3)],
    }


def build_basemap():
    """World land outlines drawn beneath every pack for geographic context. From Natural
    Earth's 1:50m land, the same scale as the country shapes, lightly simplified, so coasts
    line up with the packs' regions (the 1:110m land used before was visibly off when zoomed in)."""
    workdir = os.path.join(CACHE, "work")
    os.makedirs(workdir, exist_ok=True)
    dst = os.path.join(workdir, "basemap.out.geojson")
    subprocess.run([MAPSHAPER, "-i", source_path("ne_50m_land"), "-filter-islands", "min-area=150km2",
                    "-simplify", "45%", "keep-shapes", "-o", dst, "format=geojson", "precision=0.01"],
                   check=True, capture_output=True)
    with open(dst, encoding="utf-8") as f:
        features = json.load(f)["features"]
    polygons = []
    for feat in features:
        for poly in polygons_of(feat["geometry"]):
            # Skip Antarctica: it wraps the whole globe and breaks Mercator rendering.
            if poly and max(p[1] for p in poly[0]) > -60:
                polygons.append([flatten_ring(poly[0], 2)])
    return {"attribution": ATTRIBUTION_NE, "polygons": polygons}


def flag_for_country(built, iso):
    """The bundled flag of a country (or a territory, or a partially recognised state such as
    Taiwan), for catalog icons."""
    if not iso:
        return None
    for pack_id in ("world-countries", "partially-recognised", "territories"):
        pack = built.get(pack_id) or {}
        region = next((r for r in pack.get("regions", []) if r["id"] == iso), None)
        if region and region["flag"].get("asset"):
            return region["flag"]["asset"]
    return None


# The flag of the day is always niche, whatever the player's own level: Niche (40) or deeper.
DAILY_MIN_NICHE = 40
# A year of flags (so none repeats for a year), spread over as many packs as possible.
DAILY_COUNT = 365


def build_flag_of_the_day(built):
    """Flags the flag of the day (and the home-screen widgets, which bundle just these
    images) cycles through: niche flags from every pack, taken in turn from each pack so
    no pack dominates, flags with a note first."""
    by_pack = {}
    seen_assets, seen_names = set(), set()
    for pack_id in sorted(built):
        pack = built[pack_id]
        candidates = []
        for region in pack.get("regions", []):
            asset = region["flag"].get("asset")
            if not asset or region.get("excludeFromQuiz") or region.get("niche", 0) < DAILY_MIN_NICHE:
                continue
            candidates.append({"name": region["name"], "asset": asset, "packID": pack_id,
                               "regionID": region["id"], "packTitle": pack["title"], "note": region.get("note"),
                               "niche": region.get("niche"), "nicheRank": region.get("nicheRank")})
        # Flags with a story first; otherwise a fixed, even spread through the pack.
        candidates.sort(key=lambda f: (f["note"] is None, hashlib.sha1(f["asset"].encode()).hexdigest()))
        if candidates:
            by_pack[pack_id] = candidates
    flags = []
    while len(flags) < DAILY_COUNT and any(by_pack.values()):
        for pack_id in sorted(by_pack):
            while by_pack[pack_id]:
                flag = by_pack[pack_id].pop(0)
                if flag["asset"] in seen_assets or flag["name"].lower() in seen_names:
                    continue
                seen_assets.add(flag["asset"])
                seen_names.add(flag["name"].lower())
                flags.append(flag)
                break
            if len(flags) == DAILY_COUNT:
                break
    return sorted(({k: v for k, v in f.items() if v is not None} for f in flags), key=lambda f: f["asset"])


def build_flag_directory(built):
    """Every collectable flag for the Flag Locker: one entry per bundled image (the most
    mainstream place that uses it), and the images in each pack for completing a pack."""
    flags = {}
    packs = {}
    for pack_id in sorted(built):
        for region in built[pack_id]["regions"]:
            asset = region["flag"].get("asset")
            if not asset or region.get("excludeFromQuiz"):
                continue
            packs.setdefault(pack_id, []).append(asset)
            entry = {"a": asset, "n": region["name"], "p": pack_id, "r": region["id"],
                     "s": region.get("niche", 100), "k": region.get("nicheRank", 0)}
            if asset not in flags or entry["s"] < flags[asset]["s"]:
                flags[asset] = entry
    ordered = sorted(flags.values(), key=lambda f: (f["k"] or 10**6, f["a"]))
    return {"flags": ordered, "packs": {k: sorted(set(v)) for k, v in packs.items()}, "homes": flag_homes(built)}


def build_catalog(built, nicheness, ranked_flags, report, flag_sources, renames=None):
    with open(os.path.join(HERE, "catalog.json"), encoding="utf-8") as f:
        catalog = json.load(f)
    catalog["rankedFlags"] = ranked_flags
    for section in catalog["sections"]:
        for entry in section["packs"]:
            found = pack_niche(nicheness, entry["id"])
            if found:
                entry["niche"] = found[0]
                entry["level"] = level_for(found[0])
            elif "title" in entry:
                report.append(f"[{entry['id']}] coming-soon pack not in nicheness.json")
            pack = built.get(entry["id"])
            if pack:
                entry["title"] = pack["title"]
                entry["subtitle"] = pack.get("subtitle")
                entry["country"] = pack.get("country")
                entry["regionCount"] = len(pack["regions"])
                entry["available"] = True
                if pack.get("hasMap") is False:
                    entry["hasMap"] = False
            else:
                entry["available"] = False
            # A pack's icon: catalog.json's "icon" (a bundled flag, or {asset, url} for one drawn
            # just for the icon), else the flag of its country.
            icon = entry.pop("icon", None)
            if isinstance(icon, str):
                icon = FLAG_ALIASES.get(icon, icon)
            if isinstance(icon, dict):
                flag_sources[icon["asset"]] = icon["url"]
                icon = icon["asset"]
            if icon and not os.path.exists(os.path.join(OUT_FLAGS, icon + ".png")):
                if entry["available"]:
                    report.append(f"[{entry['id']}] catalog icon {icon} has no image")
                icon = None
            country_flag = icon or flag_for_country(built, entry.get("country"))
            if country_flag:
                entry["countryFlag"] = country_flag
            for k in [k for k, v in entry.items() if v is None]:
                del entry[k]
    return catalog


def write_app_indexes(pack_ids):
    """Writes the require() tables the Expo app loads packs and flag images through."""
    os.makedirs(OUT_INDEX, exist_ok=True)
    header = "// Generated by tools/build_packs.py. Do not edit.\n/* eslint-disable */\n"
    with open(os.path.join(OUT_INDEX, "packs.ts"), "w", encoding="utf-8") as f:
        f.write(header + "import type { PackData } from '../types';\n\n")
        f.write("export const packLoaders: Record<string, () => PackData> = {\n")
        for pack_id in sorted(pack_ids):
            f.write(f"  '{pack_id}': () => require('../../../assets/packs/{pack_id}.json'),\n")
        f.write("};\n")
    flags = []
    for folder in sorted(os.listdir(OUT_FLAGS)):
        directory = os.path.join(OUT_FLAGS, folder)
        if os.path.isdir(directory):
            flags += [f"{folder}/{name[:-4]}" for name in sorted(os.listdir(directory)) if name.endswith(".png")]
    with open(os.path.join(OUT_INDEX, "flags.ts"), "w", encoding="utf-8") as f:
        f.write(header + "\n/** Bundled flag images by asset name, as Metro asset IDs. */\n")
        f.write("export const flagImages: Record<string, number> = {\n")
        for asset in flags:
            f.write(f"  '{asset}': require('../../../assets/flags/{asset}.png'),\n")
        f.write("};\n")


def main(argv):
    if not os.path.exists(MAPSHAPER):
        sys.exit("mapshaper not found: run `npm install` in tools/ first")
    os.makedirs(OUT_PACKS, exist_ok=True)
    wanted = {a for a in argv if not a.startswith("--")}
    report = []
    notes = []
    built = {}
    # Bundled flag path ("Folder/Name") -> source URL, for rasterize_flags.mjs. Each pack's
    # share is saved alongside the cache so packs skipped this run keep their flags.
    flag_sources = {}
    sources_dir = os.path.join(CACHE, "flag-sources")
    os.makedirs(sources_dir, exist_ok=True)

    nicheness = load_nicheness()
    rebuilt = set()
    for filename in sorted(os.listdir(MANIFESTS)):
        if not filename.endswith(".json"):
            continue
        with open(os.path.join(MANIFESTS, filename), encoding="utf-8") as f:
            manifest = json.load(f)
        pack_path = os.path.join(OUT_PACKS, manifest["id"] + ".json")
        sources_path = os.path.join(sources_dir, manifest["id"] + ".json")
        if wanted and manifest["id"] not in wanted:
            if os.path.exists(pack_path):
                with open(pack_path, encoding="utf-8") as f:
                    built[manifest["id"]] = json.load(f)
                if os.path.exists(sources_path):
                    with open(sources_path, encoding="utf-8") as f:
                        flag_sources.update(json.load(f))
                else:
                    report.append(f"[{manifest['id']}] rebuild this pack to record its flag sources")
            continue
        print(f"building {manifest['id']}")
        pack_sources = {}
        pack = build_pack(manifest, report, notes, pack_sources, nicheness)
        for path, url in pack_sources.items():
            if flag_sources.get(path, url) != url:
                report.append(f"[{manifest['id']}] flag name {path} is used for two different flags")
        flag_sources.update(pack_sources)
        with open(sources_path, "w", encoding="utf-8") as f:
            json.dump(pack_sources, f, indent=1)
        built[manifest["id"]] = pack
        rebuilt.add(manifest["id"])
        print(f"  {len(pack['regions'])} regions")

    renames = dedupe_flags(built, flag_sources, report)
    # Ranks span every pack, so packs not rebuilt this run are rewritten with new ranks too.
    niche_index = rank_niche(built)
    for pack_id, pack in built.items():
        pack_path = os.path.join(OUT_PACKS, pack_id + ".json")
        with open(pack_path, "w", encoding="utf-8") as f:
            json.dump(pack, f, ensure_ascii=False, separators=(",", ":"))
        if pack_id in rebuilt:
            print(f"wrote {pack_id}: {os.path.getsize(pack_path) // 1024} KB")
    if not wanted:
        # Packs whose manifest was removed (e.g. a country moved to SKIP).
        generated = {"basemap", "catalog", "flag-of-the-day", "niche", "flag-directory", "flag-colours", "flag-shapes", "flag-tones"}
        for filename in os.listdir(OUT_PACKS):
            name, ext = os.path.splitext(filename)
            if ext == ".json" and name not in built and name not in generated:
                os.remove(os.path.join(OUT_PACKS, filename))
                print(f"removed {filename} (no manifest)")

    with open(os.path.join(OUT_PACKS, "niche.json"), "w", encoding="utf-8") as f:
        json.dump(niche_index, f, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(OUT_PACKS, "basemap.json"), "w", encoding="utf-8") as f:
        json.dump(build_basemap(), f, separators=(",", ":"))

    with open(os.path.join(OUT_PACKS, "flag-directory.json"), "w", encoding="utf-8") as f:
        json.dump(build_flag_directory(built), f, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(OUT_PACKS, "flag-of-the-day.json"), "w", encoding="utf-8") as f:
        json.dump(build_flag_of_the_day(built), f, ensure_ascii=False, separators=(",", ":"))

    with open(os.path.join(OUT_PACKS, "catalog.json"), "w", encoding="utf-8") as f:
        json.dump(build_catalog(built, nicheness, niche_index["total"], report, flag_sources, renames), f, ensure_ascii=False, indent=1)

    write_app_indexes(built)

    with open(os.path.join(HERE, "flags_needed.txt"), "w", encoding="utf-8") as f:
        f.write("".join(f"{url}\t{path}\n" for path, url in sorted(flag_sources.items())))

    if notes:
        print(f"\n{len(notes)} notes (marker-only regions, Wikidata flag fallbacks); see --verbose")
        if "--verbose" in sys.argv:
            for line in notes:
                print("  - " + line)
    print("\nGap report:" if report else "\nNo gaps found.")
    for line in report:
        print("  - " + line)
    if report:
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1:])
