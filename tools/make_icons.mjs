// Draws the Niche Standard app icons and splash images into flaggapp/assets/images/. The
// icon is "Rings over the pixel map": the seven rings in black pixels (the same pixels as
// BrandMark, from flaggapp/src/lib/mark.ts) over a full-height pixel world map in a deeper
// yellow, on Or. Run with `npm run icons`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { markPixels } from "../flaggapp/src/lib/mark.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = (name) => path.join(here, "..", "flaggapp", "assets", "images", name);

const OR = "#FFD21E";
const OR_DEEP = "#F2BF00";
const SABLE = "#141312";

/** The board: rings on 56 × 56 pixels, centred on a 68-pixel-wide icon. */
const BOARD = 68;
const RING_GRID = 56;
const rings = markPixels(RING_GRID).map(([x, y]) => [x + (BOARD - RING_GRID) / 2, y + (BOARD - RING_GRID) / 2]);

/** Land pixels: the basemap stretched to the full board (longitude across, 84°N to 58°S down). */
async function landPixels() {
  const basemap = JSON.parse(fs.readFileSync(path.join(here, "..", "flaggapp", "assets", "packs", "basemap.json"), "utf8"));
  const scale = 8;
  const size = BOARD * scale;
  const project = (lon, lat) => [((lon + 180) / 360) * size, ((84 - lat) / 142) * size];
  let d = "";
  for (const polygon of basemap.polygons) {
    for (const ring of polygon) {
      for (let i = 0; i < ring.length; i += 2) {
        const [x, y] = project(ring[i], ring[i + 1]);
        d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      d += "Z";
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><path d="${d}" fill="#000" fill-rule="evenodd"/></svg>`;
  const { data } = await sharp(Buffer.from(svg)).resize(BOARD, BOARD, { kernel: "cubic" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixels = [];
  for (let y = 0; y < BOARD; y++) {
    for (let x = 0; x < BOARD; x++) if (data[(y * BOARD + x) * 4 + 3] > 110) pixels.push([x, y]);
  }
  return pixels;
}

const land = await landPixels();

/** The icon on a 1024 canvas: background, map pixels, ring pixels, each optional. */
function svg({ background = null, map = null, ink, scale = 1, radius = 0, gap = 0.08 }) {
  const size = 1024;
  const cell = (size * scale) / BOARD;
  const offset = (size - size * scale) / 2;
  // A hairline gap between pixels, so they read as tiles.
  const rect = ([x, y], fill) =>
    `<rect x="${(offset + x * cell + cell * gap / 2).toFixed(2)}" y="${(offset + y * cell + cell * gap / 2).toFixed(2)}" width="${(cell * (1 - gap)).toFixed(2)}" height="${(cell * (1 - gap)).toFixed(2)}" fill="${fill}"/>`;
  const bg = background ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : "";
  const mapLayer = map ? land.map((p) => rect(p, map)).join("") : "";
  const ringLayer = rings.map((p) => rect(p, ink)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}${mapLayer}${ringLayer}</svg>`;
}

async function render(name, options, size = 1024) {
  await sharp(Buffer.from(svg(options))).resize(size, size).png().toFile(out(name));
  console.log("wrote", name);
}

// iOS: light (Or with the deeper-yellow map), dark (Sable with a dim map and Or rings) and
// tinted (grey rings, recoloured by iOS).
await render("icon.png", { background: OR, map: OR_DEEP, ink: SABLE });
await render("icon-dark.png", { background: SABLE, map: "#2A2826", ink: OR });
await render("icon-tinted.png", { ink: "#D0D0D0", map: "#3A3A3A" });
// Android adaptive icon: the rings inside the 66% safe zone, on an Or background colour.
await render("android-icon-foreground.png", { ink: SABLE, scale: 0.62 });
await render("android-icon-monochrome.png", { ink: "#FFFFFF", scale: 0.62 });
// Splash screens (light and dark) and the web favicon.
await render("splash-icon.png", { ink: SABLE, scale: 0.9 }, 512);
await render("splash-icon-dark.png", { ink: OR, scale: 0.9 }, 512);
await render("favicon.png", { background: OR, map: OR_DEEP, ink: SABLE, radius: 220 }, 96);

