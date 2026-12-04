#!/usr/bin/env python3
"""Lists the flags that aren't plain rectangles (swallowtails, pennants, round or cut-out
shapes): images with transparent areas. The app draws their white border in the flag's own
shape instead of as a box. Writes flaggapp/assets/packs/flag-cutouts.json. Run after
`npm run flags` (part of `npm run signatures`)."""
import json
import os

from PIL import Image, ImageDraw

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


def _is_white(pixel):
    return pixel[3] > 200 and min(pixel[:3]) > 232


def has_painted_background(path):
    """True for a pennant or swallowtail drawn on an opaque white box instead of a
    transparent one: the white touching the border is one background, every row of the
    flag runs solid from the hoist, and the rows end at different points that slope
    smoothly towards the fly (stripes end all-or-nothing, so they don't count)."""
    image = Image.open(path).convert("RGBA")
    image.thumbnail((160, 160))
    width, height = image.size
    pixels = image.load()
    seen = set()
    stack = [(x, y) for x in range(width) for y in (0, height - 1)]
    stack += [(x, y) for y in range(height) for x in (0, width - 1)]
    while stack:
        x, y = stack.pop()
        if (x, y) in seen or not (0 <= x < width and 0 <= y < height) or not _is_white(pixels[x, y]):
            continue
        seen.add((x, y))
        stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    if len(seen) / (width * height) < 0.08:
        return False
    solid = 0
    ends = []
    for y in range(height):
        body = [x for x in range(width) if (x, y) not in seen]
        if not body:
            ends.append(0)
            solid += 1
            continue
        ends.append((body[-1] + 1) / width)
        if body[0] <= 1 and len(body) == body[-1] + 1:
            solid += 1
    if solid / height < 0.9 or max(ends) < 0.85:
        return False
    edge = max(2, height // 10)
    if max(min(ends[:edge]), min(ends[-edge:])) > 0.1:
        return False
    partial = sum(1 for end in ends if 0.04 < end < 0.96) / height
    jumps = sum(1 for a, b in zip(ends, ends[1:]) if abs(a - b) > 0.15)
    return partial > 0.8 and jumps == 0


def clear_background(path):
    """Makes the painted white around a shaped flag see-through."""
    image = Image.open(path).convert("RGBA")
    width, height = image.size
    for seed in [(0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1), (width - 1, height // 2)]:
        if _is_white(image.getpixel(seed)):
            ImageDraw.floodfill(image, seed, (255, 255, 255, 0), thresh=40)
    image.save(path, optimize=True)


def main():
    cutouts = []
    for folder in sorted(os.listdir(FLAGS)):
        directory = os.path.join(FLAGS, folder)
        if not os.path.isdir(directory):
            continue
        for name in sorted(os.listdir(directory)):
            path = os.path.join(directory, name)
            if name.endswith(".png") and not is_cutout(path) and has_painted_background(path):
                clear_background(path)
                print(f"cleared the painted background of {folder}/{name[:-4]}")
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
