#!/usr/bin/env python3
"""Lists the flags that aren't plain rectangles (swallowtails, pennants, round or cut-out
shapes): images with transparent areas. The app draws their white border in the flag's own
shape instead of as a box. Writes flaggapp/assets/packs/flag-cutouts.json. Run after
`npm run flags` (part of `npm run signatures`)."""
import json
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FLAGS = os.path.join(HERE, "..", "flaggapp", "assets", "flags")
OUT = os.path.join(HERE, "..", "flaggapp", "assets", "packs", "flag-cutouts.json")

# A flag counts as shaped when over 1% of its box is see-through.
THRESHOLD = 0.01


def is_cutout(path):
    image = Image.open(path)
    if image.mode not in ("RGBA", "LA", "P"):
        return False
    alpha = image.convert("RGBA").getchannel("A").resize((96, 64))
    clear = sum(1 for value in alpha.tobytes() if value < 128)
    return clear / (96 * 64) > THRESHOLD


def main():
    cutouts = []
    for folder in sorted(os.listdir(FLAGS)):
        directory = os.path.join(FLAGS, folder)
        if not os.path.isdir(directory):
            continue
        for name in sorted(os.listdir(directory)):
            if name.endswith(".png") and is_cutout(os.path.join(directory, name)):
                cutouts.append(f"{folder}/{name[:-4]}")
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(cutouts, f, separators=(",", ":"))
    print(f"{len(cutouts)} shaped flags")


if __name__ == "__main__":
    main()
