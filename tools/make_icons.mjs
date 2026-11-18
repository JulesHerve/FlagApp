// Draws the Flag Hunter app icons and splash images into flaggapp/assets/images/: a flag
// flying in Or with the woven rings of the International Flag of Planet Earth in Sable, on a
// Sable tile. The shapes come from flaggapp/src/lib/mark.ts, the same as BrandMark in the app.
// Run with `npm run icons`.
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { emblemSvg, flagPath, MARK_H, MARK_W, markSvg } from "../flaggapp/src/lib/mark.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = (name) => path.join(here, "..", "flaggapp", "assets", "images", name);

const OR = "#FFD21E";
const SABLE = "#141312";

/**
 * The mark on a 1024 canvas: the flag `scale` of the canvas wide, centred, over an optional
 * background. `cutRings` punches the rings out of the flag instead of drawing them (for
 * one-colour icons, where the rings must show as gaps).
 */
function svg({ background = null, flagColour, ringColour, scale = 0.78, radius = 0, cutRings = false }) {
  const size = 1024;
  const unit = (size * scale) / MARK_W;
  const bg = background ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : "";
  let mark = markSvg(flagColour, ringColour);
  if (cutRings) {
    // A mask: the flag in white, the rings in black (cut out), the weave's gaps in white.
    const mask = `<mask id="cut" maskUnits="userSpaceOnUse" x="-600" y="-400" width="${MARK_W}" height="${MARK_H}"><path d="${flagPath()}" fill="#fff"/>${emblemSvg("#000", "#fff", "m")}</mask>`;
    mark = `<defs>${mask}</defs><rect x="-600" y="-400" width="${MARK_W}" height="${MARK_H}" fill="${flagColour}" mask="url(#cut)"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}<g transform="translate(${size / 2} ${size / 2}) scale(${unit})">${mark}</g></svg>`;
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
// The monochrome (themed) icon is one colour, so its rings are cut out of the flag.
await render("android-icon-foreground.png", { flagColour: OR, ringColour: SABLE, scale: 0.6 });
await render("android-icon-monochrome.png", { flagColour: "#FFFFFF", ringColour: "#000000", scale: 0.6, cutRings: true });
// Splash screens (on Sable) and the web favicon.
await render("splash-icon.png", { flagColour: OR, ringColour: SABLE, scale: 0.9 }, 512);
await render("splash-icon-dark.png", { flagColour: OR, ringColour: SABLE, scale: 0.9 }, 512);
await render("favicon.png", { background: SABLE, flagColour: OR, ringColour: SABLE, radius: 220 }, 96);
