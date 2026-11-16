#!/usr/bin/env python3
"""Rewrites the pack tables in README.md (between <!-- packs:start --> and <!-- packs:end -->)
from the built catalog, so the README always lists what the app ships. Run after
build_packs.py: python3 readme_packs.py"""

import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
PACKS = os.path.join(HERE, "..", "flaggapp", "assets", "packs")
README = os.path.join(HERE, "..", "README.md")
LEVELS = {1: "Known", 2: "Regional", 3: "Niche", 4: "Deep cut", 5: "Singular"}


def main():
    with open(os.path.join(PACKS, "catalog.json"), encoding="utf-8") as f:
        catalog = json.load(f)
    available = [e for s in catalog["sections"] for e in s["packs"] if e.get("available")]
    total = sum(e.get("regionCount", 0) for e in available)
    out = [f"**{len(available)} packs and {total:,} flags** ({catalog.get('rankedFlags', 0):,} distinct ranked flags), "
           "built from open data by the pipeline in `tools/`. Flag images live in one folder per pack under "
           "`flaggapp/assets/flags/`. Packs marked *no map* are quizzed without the Find on Map mode. "
           "Packs planned but not built yet are listed in [docs/planned-packs.md](docs/planned-packs.md).", ""]
    for section in catalog["sections"]:
        built = [e for e in section["packs"] if e.get("available")]
        soon = [e.get("title", e["id"]) for e in section["packs"] if not e.get("available")]
        flags = sum(e.get("regionCount", 0) for e in built)
        summary = f"{section['title']}: {len(built)} pack{'s' if len(built) != 1 else ''}, {flags:,} flags" if built else f"{section['title']}: coming soon"
        out += [f"<details><summary><b>{summary}</b></summary>", ""]
        if built:
            out += ["| Pack | Flags | Level | Flag folder |", "| --- | --- | --- | --- |"]
            for e in built:
                with open(os.path.join(PACKS, e["id"] + ".json"), encoding="utf-8") as f:
                    pack = json.load(f)
                folders = sorted({r["flag"]["asset"].split("/")[0] for r in pack["regions"] if r.get("flag", {}).get("asset")})
                folder = ", ".join(f"`{x}`" for x in folders[:2]) + (" …" if len(folders) > 2 else "")
                title = e["title"] + (" *(no map)*" if e.get("hasMap") is False else "")
                out.append(f"| {title} | {e.get('regionCount', 0)} | {LEVELS.get(e.get('level'), '')} | {folder} |")
            out.append("")
        if soon:
            out += [f"*Coming soon:* {', '.join(soon)}.", ""]
        out += ["</details>", ""]
    with open(README, encoding="utf-8") as f:
        text = f.read()
    text = re.sub(r"<!-- packs:start -->.*<!-- packs:end -->", "<!-- packs:start -->\n" + "\n".join(out).rstrip() + "\n<!-- packs:end -->",
                  text, flags=re.S)
    with open(README, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"README: {len(available)} packs, {total} flags")


if __name__ == "__main__":
    main()
