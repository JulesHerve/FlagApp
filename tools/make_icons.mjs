// Draws the Flag Hunter app icons and splash images into flaggapp/assets/images/. The icon is
// 8.6, "Pixel flag": the flag of Planet Earth rebuilt in pixels (60 × 40), flown in Or with its
// rings in Sable, on a Sable tile. The pixels come from flaggapp/src/lib/mark.ts, the same as
// BrandMark in the app. Run with `npm run icons`.
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { FLAG_H, FLAG_W, flagMarkPixels, pixelPath } from "../flaggapp/src/lib/mark.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = (name) => path.join(here, "..", "flaggapp", "assets", "images", name);

const OR = "#FFD21E";
const SABLE = "#141312";

const { flag, rings } = flagMarkPixels();

/**
 * The mark on a 1024 canvas: the flag `scale` of the canvas wide, centred, over an optional
 * background. Rings are drawn over the flag in `ringColour`.
 */
function svg({ background = null, flagColour, ringColour, scale = 0.8, radius = 0 }) {
  const size = 1024;
  const cell = (size * scale) / FLAG_W;
  const left = (size - FLAG_W * cell) / 2;
  const top = (size - FLAG_H * cell) / 2;
  // Whole runs of pixels as single shapes, drawn crisp, so there are no seams between them.
  const bg = background ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}<g transform="translate(${left} ${top}) scale(${cell})" shape-rendering="crispEdges"><path d="${pixelPath(flag)}" fill="${flagColour}"/><path d="${pixelPath(rings)}" fill="${ringColour}"/></g></svg>`;
}

async function render(name, options, size = 1024) {
  await sharp(Buffer.from(svg(options))).resize(size, size).png().toFile(out(name));
  console.log("wrote", name);
}

// iOS light and dark: Or flag, Sable rings, on Sable. Tinted: iOS recolours by brightness, so
// the flag is a light grey with dark rings on black, which keeps the rings readable in every
// tint (and in Clear, which is built from the same image).
await render("icon.png", { background: SABLE, flagColour: OR, ringColour: SABLE });
await render("icon-dark.png", { background: SABLE, flagColour: OR, ringColour: SABLE });
await render("icon-tinted.png", { background: "#000000", flagColour: "#D9D9D9", ringColour: "#1A1A1A" });
// Android adaptive icon: the flag inside the 66% safe zone, on a Sable background colour.
await render("android-icon-foreground.png", { flagColour: OR, ringColour: SABLE, scale: 0.58 });
await render("android-icon-monochrome.png", { flagColour: "#FFFFFF", ringColour: "#00000000", scale: 0.58 });
// Splash screens (on Sable) and the web favicon.
await render("splash-icon.png", { flagColour: OR, ringColour: SABLE, scale: 0.9 }, 512);
await render("splash-icon-dark.png", { flagColour: OR, ringColour: SABLE, scale: 0.9 }, 512);
await render("favicon.png", { background: SABLE, flagColour: OR, ringColour: SABLE, radius: 220 }, 96);
