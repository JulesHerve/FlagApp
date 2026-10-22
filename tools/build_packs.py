#!/usr/bin/env python3
"""Build FlagApp map packs from manifests.

Pipeline:
  1. Download Natural Earth sources into tools/.cache (once).
  2. For each manifest in tools/manifests, select the features it lists.
  3. Drop tiny islands and simplify the geometry with mapshaper.
  4. Write a compact pack JSON into FlagApp/Resources/Packs.
  5. Write catalog.json (the browsable taxonomy, including "coming soon" packs).
  6. Print a gap report: missing features, missing flags, marker-only regions.

Usage:
  cd tools && npm install && python3 build_packs.py [pack-id ...]
"""

import json
import math
import os
import re
import subprocess
import sys
import unicodedata
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, ".cache")
MANIFESTS = os.path.join(HERE, "manifests")
OUT_PACKS = os.path.join(ROOT, "FlagApp", "Resources", "Packs")
OUT_FLAGS = os.path.join(ROOT, "FlagApp", "Resources", "Flags")
MAPSHAPER = os.path.join(HERE, "node_modules", ".bin", "mapshaper")

NE_BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson"

ATTRIBUTION_NE = "Boundaries: Natural Earth (public domain)"
ATTRIBUTION_FLAGS_BUNDLED = "Flags: hampusborgos/country-flags, from Wikimedia Commons (public domain)"
ATTRIBUTION_FLAGS_COMMONS = "Flags: Wikimedia Commons via Wikidata (licences vary per file)"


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
    words = re.split(r"[^A-Za-z0-9]+", ascii_fold(name))
    return "".join(w[0].upper() + w[1:] for w in words if w)


# Bundled flag asset name -> source code in hampusborgos/country-flags.
BUNDLED_FLAGS = {}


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
# Build


def simplify(features, manifest, workdir):
    src = os.path.join(workdir, manifest["id"] + ".in.geojson")
    dst = os.path.join(workdir, manifest["id"] + ".out.geojson")
    with open(src, "w", encoding="utf-8") as f:
        json.dump({"type": "FeatureCollection", "features": features}, f)
    cmd = [MAPSHAPER, "-i", src]
    if manifest.get("minIslandKm2"):
        cmd += ["-filter-islands", f"min-area={manifest['minIslandKm2']}km2"]
    cmd += ["-simplify", manifest.get("simplify", "10%"), "keep-shapes",
            "-o", dst, "format=geojson", f"precision={10 ** -manifest.get('precision', 3)}"]
    subprocess.run(cmd, check=True, capture_output=True)
    with open(dst, encoding="utf-8") as f:
        out = json.load(f)["features"]
    return {feat["properties"]["_rid"]: feat.get("geometry") for feat in out}


def build_pack(manifest, report, notes):
    admin0 = is_admin0(manifest["source"])
    source = load_source(manifest["source"])
    precision = manifest.get("precision", 3)

    if "regions" in manifest:
        keys = manifest["regions"]
    else:
        keys = sorted(p["properties"]["iso_3166_2"] for p in source
                      if p["properties"].get("iso_a2") == manifest["country_filter"])

    by_key = {}
    for feat in source:
        props = feat["properties"]
        if not admin0 and props.get("iso_a2") != manifest.get("country_filter"):
            continue
        if admin0 and props.get("TYPE") == "Dependency" and props.get("ISO_A2_EH") == "AU":
            continue  # Australian Indian Ocean / Ashmore share the AU code
        for k in feature_key_candidates(props, admin0):
            if k and k not in by_key:
                by_key[k] = feat

    selected = []
    for key in keys:
        feat = by_key.get(key)
        if feat is None:
            report.append(f"[{manifest['id']}] no boundary feature for {key}")
            continue
        props = dict(feat["properties"])
        props["_rid"] = key
        selected.append({"type": "Feature", "properties": props, "geometry": feat["geometry"]})

    workdir = os.path.join(CACHE, "work")
    os.makedirs(workdir, exist_ok=True)
    simplified = simplify(selected, manifest, workdir)

    overrides = manifest.get("overrides", {})
    marker_km2 = manifest.get("markerKm2", 0)
    regions = []

    def make_region(key, props, original_geometry):
        o = overrides.get(key, {})
        rid = o.get("id", key)
        if props:
            name, candidates = default_names(props, admin0)
        else:
            name, candidates = key, []
        name = o.get("name", name)
        aliases = unique_aliases(name, o.get("aliases", []) + candidates)

        geometry = simplified.get(key)
        polygons = polygons_of(geometry)
        full_area = area_km2(polygons_of(original_geometry)) if original_geometry else 0.0

        if props:
            ne_label = ([props.get("LABEL_Y"), props.get("LABEL_X")] if admin0
                        else [props.get("latitude"), props.get("longitude")])
            ne_label = ne_label if None not in ne_label else None
        else:
            ne_label = None
        label = label_point(polygons, o.get("point") or ne_label)
        if polygons and not (label and point_in_polygons(label[1], label[0], polygons)):
            report.append(f"[{manifest['id']}] label point for {rid} is outside its shape")

        if "flag" in o:
            flag = o["flag"]
        elif manifest["flags"] == "bundled":
            flag = {"asset": asset_name(name)}
            source_code = o.get("flagCode", key).lower()
            if BUNDLED_FLAGS.get(flag["asset"], source_code) != source_code:
                report.append(f"[{manifest['id']}] flag name {flag['asset']} is used for two different flags")
            BUNDLED_FLAGS[flag["asset"]] = source_code
        else:
            qid = props.get("wikidataid") or props.get("WIKIDATAID") if props else None
            flag = {"wikidata": qid} if qid else None
        if flag is None:
            report.append(f"[{manifest['id']}] no flag source for {rid}")
            flag = {}
        if "asset" in flag and not os.path.exists(os.path.join(OUT_FLAGS, flag["asset"] + ".png")):
            report.append(f"[{manifest['id']}] bundled flag missing: {flag['asset']}.png (run `npm run flags`)")

        region = {
            "id": rid,
            "name": name,
            "difficulty": o.get("difficulty", difficulty_for(key, props, admin0, manifest)),
            "flag": flag,
            "label": [round(label[0], 3), round(label[1], 3)] if label else None,
            "polygons": [[flatten_ring(r, precision) for r in poly] for poly in polygons],
        }
        if aliases:
            region["aliases"] = aliases
        local_field = manifest.get("localNameField")
        if local_field and props and props.get(local_field):
            region["localName"] = props[local_field]
        qid = (props.get("WIKIDATAID") if admin0 else props.get("wikidataid")) if props else None
        if qid:
            region["wikidata"] = qid
        if o.get("note"):
            region["note"] = o["note"]
        if not polygons or full_area < marker_km2:
            region["marker"] = True
        if not polygons:
            notes.append(f"[{manifest['id']}] {rid} is marker-only (no polygon at this scale)")
        return region

    for feat in selected:
        key = feat["properties"]["_rid"]
        regions.append(make_region(key, feat["properties"], feat["geometry"]))

    for extra in manifest.get("extras", []):
        key = extra["id"]
        overrides.setdefault(key, {}).update(extra)
        regions.append(make_region(key, None, None))

    regions.sort(key=lambda r: ascii_fold(r["name"]).lower())

    pack = {
        "id": manifest["id"],
        "version": manifest.get("version", 1),
        "title": manifest["title"],
        "subtitle": manifest.get("subtitle"),
        "category": manifest["category"],
        "group": manifest.get("group"),
        "country": manifest.get("country"),
        "camera": manifest.get("camera") or camera_for(regions),
        "ignoredWords": manifest.get("ignoredWords", []),
        "disputedNote": manifest.get("disputedNote"),
        "attribution": [ATTRIBUTION_NE,
                        ATTRIBUTION_FLAGS_BUNDLED if manifest["flags"] == "bundled" else ATTRIBUTION_FLAGS_COMMONS],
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
    """Coarse world land outlines drawn beneath every pack for geographic context."""
    features = load_source("ne_110m_land")
    polygons = []
    for feat in features:
        for poly in polygons_of(feat["geometry"]):
            # Skip Antarctica: it wraps the whole globe and breaks Mercator rendering.
            if poly and ring_area_km2(poly[0]) > 2000 and max(p[1] for p in poly[0]) > -60:
                polygons.append([flatten_ring(poly[0], 2)])
    return {"attribution": ATTRIBUTION_NE, "polygons": polygons}


def flag_for_country(built, iso):
    """The bundled flag asset of a country in the world pack, for catalog icons."""
    world = built.get("world-countries")
    if not iso or not world:
        return None
    region = next((r for r in world["regions"] if r["id"] == iso), None)
    return region["flag"].get("asset") if region else None


def build_catalog(built):
    with open(os.path.join(HERE, "catalog.json"), encoding="utf-8") as f:
        catalog = json.load(f)
    for section in catalog["sections"]:
        for entry in section["packs"]:
            pack = built.get(entry["id"])
            if pack:
                entry["title"] = pack["title"]
                entry["subtitle"] = pack.get("subtitle")
                entry["country"] = pack.get("country")
                entry["regionCount"] = len(pack["regions"])
                entry["available"] = True
            else:
                entry["available"] = False
            country_flag = flag_for_country(built, entry.get("country"))
            if country_flag:
                entry["countryFlag"] = country_flag
            for k in [k for k, v in entry.items() if v is None]:
                del entry[k]
    return catalog


def main(argv):
    if not os.path.exists(MAPSHAPER):
        sys.exit("mapshaper not found: run `npm install` in tools/ first")
    os.makedirs(OUT_PACKS, exist_ok=True)
    wanted = {a for a in argv if not a.startswith("--")}
    report = []
    notes = []
    built = {}

    for filename in sorted(os.listdir(MANIFESTS)):
        if not filename.endswith(".json"):
            continue
        with open(os.path.join(MANIFESTS, filename), encoding="utf-8") as f:
            manifest = json.load(f)
        pack_path = os.path.join(OUT_PACKS, manifest["id"] + ".json")
        if wanted and manifest["id"] not in wanted:
            if os.path.exists(pack_path):
                with open(pack_path, encoding="utf-8") as f:
                    built[manifest["id"]] = json.load(f)
            continue
        print(f"building {manifest['id']}")
        pack = build_pack(manifest, report, notes)
        with open(pack_path, "w", encoding="utf-8") as f:
            json.dump(pack, f, ensure_ascii=False, separators=(",", ":"))
        built[manifest["id"]] = pack
        print(f"  {len(pack['regions'])} regions, {os.path.getsize(pack_path) // 1024} KB")

    with open(os.path.join(OUT_PACKS, "basemap.json"), "w", encoding="utf-8") as f:
        json.dump(build_basemap(), f, separators=(",", ":"))

    with open(os.path.join(OUT_PACKS, "catalog.json"), "w", encoding="utf-8") as f:
        json.dump(build_catalog(built), f, ensure_ascii=False, indent=1)

    # Packs skipped this run still reference bundled flags; their region IDs are the codes.
    for pack in built.values():
        for r in pack["regions"]:
            if "asset" in r["flag"]:
                BUNDLED_FLAGS.setdefault(r["flag"]["asset"], r["id"].lower())
    with open(os.path.join(HERE, "flags_needed.txt"), "w", encoding="utf-8") as f:
        f.write("".join(f"{code}\t{name}\n" for name, code in sorted(BUNDLED_FLAGS.items())))

    if notes:
        print(f"\n{len(notes)} regions are marker-only (too small for a polygon); see --verbose")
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
