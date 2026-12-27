#!/usr/bin/env python3
"""Turns the curated flag lists in tools/harvest/*.json into pack manifests, finding each
flag's file on Wikimedia Commons and downloading it into the rasterizer's cache.

Each list names its flags by English Wikipedia article ("wiki"), Wikidata item ("qid") or
Commons file ("file"), or points at a local SVG ("local", relative to tools/). For articles
and items, the flag is read from Wikidata: the item's flag image (P41), or another property
named by "prop" (P18 image, P94 coat of arms). Where an item lists several flags, "pick" (a
substring of the file name) chooses one; otherwise the preferred or current one is used.

    python3 harvest_flags.py                 # every list
    python3 harvest_flags.py pirate-flags    # one list
    python3 harvest_flags.py _fixes          # flags for map-pack places that had none

Then build as usual: python3 build_packs.py && npm run flags && python3 build_packs.py.

Wikimedia rate-limits shared networks hard, so every request is cached under
.cache/harvest, made slowly, and retried with long back-offs. Re-running is cheap.
"""

import hashlib
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
LISTS = os.path.join(HERE, "harvest")
MANIFESTS = os.path.join(HERE, "manifests")
CACHE = os.path.join(HERE, ".cache", "harvest")
FLAG_FILES = os.path.join(HERE, ".cache", "flag-files")
USER_AGENT = "FlagHunterFlagBuilder/1.0 (https://github.com/julesherve/flagapp)"
# Seconds between requests to each host.
PACE = {"www.wikidata.org": 1.0, "en.wikipedia.org": 3.0, "commons.wikimedia.org": 3.0, "upload.wikimedia.org": 1.5}
# Files on an item that are never the flag we want.
SKIP_FILES = re.compile(r"fictitious|fictional|proposed|proposal|variant|unofficial version", re.I)

# Flags of regimes and movements built on hatred are never bundled, even when a source
# list (e.g. Wikipedia's list of flags by design) includes them.
HATE = re.compile(r"confederate|integralist|nazi|swastika|ustaše|iron guard|arrow cross|fascis|ku klux|"
                  r"islamic state of iraq|\bisis\b|slavic union|interahamwe", re.I)

_last = {}


def _wait(host):
    gap = PACE.get(host, 1.0) - (time.time() - _last.get(host, 0))
    if gap > 0:
        time.sleep(gap)
    _last[host] = time.time()


def fetch(url, binary=False, tries=40):
    """GET with caching (JSON only), pacing and patient retries on 429 and 5xx."""
    key = hashlib.sha1(url.encode()).hexdigest()
    cached = os.path.join(CACHE, key + ".json")
    if not binary and os.path.exists(cached):
        with open(cached, encoding="utf-8") as f:
            return json.load(f)
    host = urllib.parse.urlparse(url).netloc
    long_waits = 0
    for attempt in range(tries):
        _wait(host)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read()
            if binary:
                return body
            data = json.loads(body)
            os.makedirs(CACHE, exist_ok=True)
            with open(cached, "w", encoding="utf-8") as f:
                json.dump(data, f)
            return data
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504):
                return None  # missing file, or a thumbnail Wikimedia won't make
            retry_after = e.headers.get("Retry-After")
            if retry_after and retry_after.isdigit():
                delay = int(retry_after) + 2
                long_waits += delay >= 300
                if binary and long_waits > 0:
                    print(f"    giving up on {url} for now", flush=True)
                    return None
                print(f"    {host} asks to wait {delay}s", flush=True)
                time.sleep(delay)
                continue
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
            pass
        delay = min(600, 30 * (attempt + 1))
        print(f"    {host} busy, retrying in {delay}s", flush=True)
        time.sleep(delay)
    raise RuntimeError(f"gave up on {url}")


# Wikimedia asks bulk clients to use thumbnails at its standard sizes rather than original
# files (https://w.wiki/GHai). 500px suits the app, which shows flags 480px wide.
THUMB_WIDTH = 500


def commons_url(filename, thumb=True, width=None):
    """The upload.wikimedia.org URL of a Commons file (by default its 500px PNG thumbnail),
    without an API call."""
    name = filename.replace(" ", "_")
    name = name[0].upper() + name[1:]
    digest = hashlib.md5(name.encode("utf-8")).hexdigest()
    path = f"{digest[0]}/{digest[:2]}/{urllib.parse.quote(name)}"
    if not thumb:
        return f"https://upload.wikimedia.org/wikipedia/commons/{path}"
    suffix = ".png" if name.lower().endswith(".svg") else ""
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{path}/{width or THUMB_WIDTH}px-{urllib.parse.quote(name)}{suffix}"


def fetch_file(filename):
    """Downloads a Commons file's thumbnail (or the original, for a raster image narrower than
    the thumbnail size, which Wikimedia won't upscale). Returns its URL, or None."""
    known = _known_files.get(filename.replace("_", " "), filename)
    if known is None:
        return None
    filename = known
    urls = [commons_url(filename)]
    if not filename.lower().endswith(".svg"):
        # Smaller standard sizes first; the original last (Wikimedia limits originals hardest).
        urls += [commons_url(filename, width=w) for w in (330, 250)] + [commons_url(filename, thumb=False)]
    cached = next((u for u in urls if os.path.exists(cache_path(u))), None)
    if cached:
        return cached
    for url in urls:
        if download(url):
            return url
    return None


def cache_path(url):
    # Matches rasterize_flags.mjs: sha1 of the URL plus the path's extension.
    ext = os.path.splitext(urllib.parse.urlparse(url).path)[1] or ".bin"
    return os.path.join(FLAG_FILES, hashlib.sha1(url.encode()).hexdigest() + ext)


def looks_like_image(body):
    head = body[:600].lstrip()
    return (head.startswith(b"<?xml") and b"<svg" in body[:4000]) or head.startswith(b"<svg") \
        or head.startswith(b"<!--") and b"<svg" in body[:4000] or head.startswith(b"\x89PNG") \
        or head.startswith(b"\xff\xd8") or head.startswith(b"<!DOCTYPE svg") or head.startswith(b"GIF8")


def download(url):
    path = cache_path(url)
    if os.path.exists(path):
        return True
    body = fetch(url, binary=True)
    if not body or not looks_like_image(body):
        return False
    os.makedirs(FLAG_FILES, exist_ok=True)
    with open(path, "wb") as f:
        f.write(body)
    return True


def entities(ids=None, titles=None):
    """Wikidata items by ID or by English Wikipedia title, 50 at a time."""
    found = {}
    keys = ids or titles
    for i in range(0, len(keys), 50):
        chunk = keys[i:i + 50]
        params = {"action": "wbgetentities", "format": "json", "props": "claims|sitelinks",
                  "sitefilter": "enwiki"}
        if ids:
            params["ids"] = "|".join(chunk)
        else:
            params.update(sites="enwiki", titles="|".join(chunk))
        data = fetch("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode(params))
        for qid, entity in (data or {}).get("entities", {}).items():
            if qid.startswith("-"):
                continue
            title = entity.get("sitelinks", {}).get("enwiki", {}).get("title")
            found[qid] = entity
            if title:
                found[title] = entity
    return found


def resolve_redirects(titles):
    """Wikipedia titles to their redirect targets (for titles Wikidata didn't know)."""
    out = {}
    for i in range(0, len(titles), 50):
        chunk = titles[i:i + 50]
        url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(
            {"action": "query", "format": "json", "redirects": 1, "titles": "|".join(chunk),
             "prop": "pageprops", "ppprop": "wikibase_item"})
        data = fetch(url) or {}
        q = data.get("query", {})
        mapping = {t: t for t in chunk}
        for n in q.get("normalized", []):
            for k, v in mapping.items():
                if v == n["from"]:
                    mapping[k] = n["to"]
        for r in q.get("redirects", []):
            for k, v in mapping.items():
                if v == r["from"]:
                    mapping[k] = r["to"]
        qids = {p["title"]: p.get("pageprops", {}).get("wikibase_item") for p in q.get("pages", {}).values()}
        for k, v in mapping.items():
            if qids.get(v):
                out[k] = qids[v]
    return out


def choose_file(entity, prop, pick):
    claims = [c for c in entity.get("claims", {}).get(prop, [])
              if c["mainsnak"].get("datavalue") and c.get("rank") != "deprecated"]
    files = [(c, c["mainsnak"]["datavalue"]["value"]) for c in claims]
    if pick:
        files = [(c, f) for c, f in files if pick.lower() in f.lower()]
        return files[0][1] if files else None
    files = [(c, f) for c, f in files if not SKIP_FILES.search(f)] or files
    if not files:
        return None
    preferred = [f for c, f in files if c.get("rank") == "preferred"]
    current = [f for c, f in files if "P582" not in c.get("qualifiers", {})]
    return (preferred or current or [files[-1][1]])[0]


def slug(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").upper()


_known_files = {}


def check_files(names):
    """Asks Commons which of these files exist (50 per request), following renames, so
    guesses that don't exist cost no downloads. Fills _known_files: name -> current name
    or None."""
    todo = sorted({n.replace("_", " ") for n in names} - set(_known_files))
    for i in range(0, len(todo), 50):
        chunk = todo[i:i + 50]
        url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
            {"action": "query", "format": "json", "redirects": 1, "prop": "imageinfo", "iiprop": "size",
             "titles": "|".join("File:" + n for n in chunk)})
        data = fetch(url)
        if not data or "query" not in data:
            continue  # couldn't check: try the downloads anyway
        q = data["query"]
        target = {}
        for key in ("normalized", "redirects"):
            for n in q.get(key, []):
                target[n["from"]] = n["to"]
        pages = {p["title"]: p for p in q.get("pages", {}).values()}
        for n in chunk:
            t = "File:" + n
            while t in target:
                t = target[t]
            page = pages.get(t)
            ok = page is not None and "missing" not in page and page.get("imageinfo")
            _known_files[n] = t[len("File:"):] if ok else None


_existing = None


def existing_flags():
    """Wikidata ID -> bundled flag asset, from packs built from Natural Earth (not these lists),
    so a place that already has a flag in the app reuses it instead of downloading another."""
    global _existing
    if _existing is None:
        _existing = {}
        packs = os.path.join(HERE, "..", "flaggapp", "assets", "packs")
        listed = {n[:-5] for n in os.listdir(LISTS) if n.endswith(".json")}
        for name in sorted(os.listdir(packs)):
            if not name.endswith(".json") or name[:-5] in listed:
                continue
            with open(os.path.join(packs, name), encoding="utf-8") as f:
                pack = json.load(f)
            for region in pack.get("regions", []) if isinstance(pack, dict) else []:
                asset = (region.get("flag") or {}).get("asset")
                if asset and region.get("wikidata") and not region.get("excludeFromQuiz"):
                    _existing.setdefault(region["wikidata"], asset)
    return _existing


def harvest(path):
    with open(path, encoding="utf-8") as f:
        spec = json.load(f)
    items = spec["items"]
    print(f"{spec['id']}: {len(items)} flags")
    by_title = entities(titles=sorted({i["wiki"] for i in items if "wiki" in i}))
    missing = sorted({i["wiki"] for i in items if "wiki" in i and i["wiki"] not in by_title})
    redirect_qids = resolve_redirects(missing) if missing else {}
    wanted_ids = sorted({i["qid"] for i in items if "qid" in i} | set(redirect_qids.values()))
    by_id = entities(ids=wanted_ids) if wanted_ids else {}

    # Every candidate file this list could use, checked against Commons in bulk first.
    guesses = [f for i in items for f in ([i["file"]] if i.get("file") else []) + i.get("files", [])]
    for i in items:
        entity = by_title.get(i.get("wiki")) or by_id.get(i.get("qid")) or by_id.get(redirect_qids.get(i.get("wiki")))
        if entity:
            props = i.get("prop", spec.get("prop", "P41"))
            for p in (props if isinstance(props, list) else [props]):
                found = choose_file(entity, p, i.get("pick"))
                if found:
                    guesses.append(found)
    check_files(guesses)

    regions, problems, seen = [], [], set()
    for item in items:
        if HATE.search(json.dumps(item, ensure_ascii=False)):
            problems.append(f"{item['name']}: left out (a symbol of hate)")
            continue
        name = item["name"]
        url = None
        if "asset" in item:
            # A flag already bundled for another pack: reuse its image.
            url = None
        elif "local" in item:
            url = item["local"]
        elif "url" in item:
            url = item["url"]
        else:
            # Candidate files, best first: an explicit file, Wikidata's, then guesses ("files").
            candidates = [item["file"]] if item.get("file") else []
            why = None
            entity = None
            if not candidates and ("wiki" in item or "qid" in item):
                entity = by_title.get(item.get("wiki")) or by_id.get(item.get("qid")) \
                    or by_id.get(redirect_qids.get(item.get("wiki")))
            if entity and entity["id"] in existing_flags() and not item.get("pick"):
                item = {**item, "asset": existing_flags()[entity["id"]]}
            elif not candidates and ("wiki" in item or "qid" in item):
                prop = item.get("prop", spec.get("prop", "P41"))
                props = prop if isinstance(prop, list) else [prop]
                found = next((f for f in (choose_file(entity, p, item.get("pick")) for p in props) if f), None) \
                    if entity else None
                if found:
                    candidates.append(found)
                else:
                    why = f"{entity['id']} has no {prop} file" if entity else \
                        f"no Wikidata item for {item.get('wiki') or item.get('qid')}"
            candidates += item.get("files", [])
            url = None if "asset" in item else next((u for u in map(fetch_file, candidates) if u), None)
            if not url and "asset" not in item:
                problems.append(f"{name}: " + (why or f"couldn't download any of {candidates}"))
                continue
        rid = item.get("id") or slug(name)
        if rid in seen:
            problems.append(f"{name}: duplicate id {rid}")
            continue
        seen.add(rid)
        region = {"id": rid, "name": name, "difficulty": item.get("difficulty", 2)}
        if url:
            region["flagUrl"] = url
        else:
            region["flag"] = {"asset": item["asset"]}
        for key in ("aliases", "note", "point", "excludeFromQuiz"):
            if key in item:
                region[key] = item[key]
        regions.append(region)

    manifest = {k: v for k, v in spec.items() if k not in ("items", "prop")}
    manifest.setdefault("source", "none")
    manifest.setdefault("flags", "custom")
    manifest["regions"] = regions
    with open(os.path.join(MANIFESTS, spec["id"] + ".json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"  wrote {len(regions)} flags")
    for p in problems:
        print("  ! " + p)
    return problems


def harvest_fixes(path):
    """_fixes.json: flags for places in map packs that have none. Each patch names a manifest
    and either an override `key` (its flag) or an `extra` region to add, plus how to find
    the flag (wiki / qid / files, as in the lists). Writes flagUrl into that manifest."""
    with open(path, encoding="utf-8") as f:
        patches = json.load(f)["patches"]
    print(f"fixes: {len(patches)} flags")
    by_title = entities(titles=sorted({p["wiki"] for p in patches if "wiki" in p}))
    by_id = entities(ids=sorted({p["qid"] for p in patches if "qid" in p}))
    names = {}
    for p in patches:
        entity = by_title.get(p.get("wiki")) or by_id.get(p.get("qid"))
        found = choose_file(entity, "P41", None) if entity else None
        names[id(p)] = ([found] if found else []) + p.get("files", [])
    check_files([n for v in names.values() for n in v])
    problems = []
    for p in patches:
        url = next((u for u in map(fetch_file, names[id(p)]) if u), None)
        label = p.get("key") or p["extra"]["id"]
        if not url:
            problems.append(f"{p['manifest']}/{label}: no flag found")
            continue
        mpath = os.path.join(MANIFESTS, p["manifest"] + ".json")
        with open(mpath, encoding="utf-8") as f:
            manifest = json.load(f)
        if "extra" in p:
            extras = [e for e in manifest.get("extras", []) if e["id"] != p["extra"]["id"]]
            manifest["extras"] = extras + [{**p["extra"], "flagUrl": url}]
        else:
            o = manifest.setdefault("overrides", {}).setdefault(p["key"], {})
            o["flagUrl"] = url
            o.pop("excludeFromQuiz", None)
            if p.get("excludeFromQuiz"):
                o["excludeFromQuiz"] = True
            if p.get("note"):
                o["note"] = p["note"]
            elif "no flag" in o.get("note", "").lower() or "tricolour" in o.get("note", ""):
                o.pop("note", None)
        with open(mpath, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2, ensure_ascii=False)
            f.write("\n")
    print(f"  patched {len(patches) - len(problems)} manifests' flags")
    for line in problems:
        print("  ! " + line)
    return problems


def main(argv):
    names = argv or sorted(n[:-5] for n in os.listdir(LISTS) if n.endswith(".json"))
    problems = 0
    for name in names:
        path = os.path.join(LISTS, name + ".json")
        problems += len(harvest_fixes(path) if name == "_fixes" else harvest(path))
    print(f"\n{problems} problems")


if __name__ == "__main__":
    main(sys.argv[1:])
