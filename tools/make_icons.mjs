// Draws the Flag Hunter app icons, splash images and in-app mark into flaggapp/assets/images/
// from the brand artwork, flaggapp/assets/brand/flag-hunter-flag.svg: the flag of Planet Earth
// on a 480 × 320 pixel grid, in Or with its rings in Sable (and three in-between shades that
// soften the rings' edges). The artwork is placed for a 1024 icon: the flag 82% of the tile
// wide, centred. Variants recolour it: each shade is a mix of the flag and ring colours.
// Run with `npm run icons`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const images = (name) => path.join(here, "..", "flaggapp", "assets", "images", name);
const artwork = fs.readFileSync(path.join(here, "..", "flaggapp", "assets", "brand", "flag-hunter-flag.svg"), "utf8");

const OR = "#FFD21E";
const SABLE = "#141312";

// The artwork's own coordinates: a 1024 canvas, with the flag in this box.
const viewBox = artwork.match(/viewBox="([^"]+)"/)[1].trim().split(/\s+/).map(Number); // x, y, w, h
const body = artwork
  .slice(artwork.indexOf(">", artwork.indexOf("<svg")) + 1, artwork.lastIndexOf("</svg>"))
  .replace(/<title[^>]*>[\s\S]*?<\/title>/, "");

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
/** How far a shade lies from Or (0) to Sable (1). */
const shade = (fill) => (rgb(OR)[0] - rgb(fill)[0]) / (rgb(OR)[0] - rgb(SABLE)[0]);
const mix = (a, b, t) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));

/** The artwork with Or → `flag` and Sable → `ring`. */
function recolour(flag, ring) {
  return body.replace(/fill="(#[0-9A-Fa-f]{6})"/g, (_, fill) => `fill="${mix(flag, ring, Math.min(1, Math.max(0, shade(fill))))}"`);
}

/** One colour, with the rings cut out: the artwork in white and black, used as a mask. */
function cutOut(colour) {
  return `<defs><mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">${recolour("#FFFFFF", "#000000")}</mask></defs><rect width="1024" height="1024" fill="${colour}" mask="url(#cut)"/>`;
}

/**
 * A square image: an optional background tile, and the flag `scale` × its size in the artwork
 * (1 = 82% of the canvas wide), centred.
 */
function iconSvg({ background = null, radius = 0, flag = OR, ring = SABLE, scale = 1 }) {
  const size = 1024;
  const bg = background ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : "";
  const t = `translate(${size / 2} ${size / 2}) scale(${scale}) translate(${-size / 2} ${-size / 2})`;
  const mark = ring === null ? cutOut(flag) : recolour(flag, ring);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}<g transform="${t}">${mark}</g></svg>`;
}

/** Just the flag, cropped to the artwork's box, for the in-app mark. */
function markSvg(flag, ring) {
  const [x, y, w, h] = viewBox;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${recolour(flag, ring)}</svg>`;
}

async function render(name, svg, width, height = width) {
  await sharp(Buffer.from(svg), { density: 144 }).resize(width, height).png().toFile(images(name));
  console.log("wrote", name);
}

// iOS light and dark: the artwork on Sable. Tinted: iOS recolours by brightness, so the flag is
// a light grey with dark rings on black, which keeps the rings readable in every tint (and in
// Clear, which is built from the same image).
await render("icon.png", iconSvg({ background: SABLE }), 1024);
await render("icon-dark.png", iconSvg({ background: SABLE }), 1024);
await render("icon-tinted.png", iconSvg({ background: "#000000", flag: "#D9D9D9", ring: "#1A1A1A" }), 1024);
// Android adaptive icon: the flag, corners included, inside the 66% safe circle, on a Sable
// background colour. The monochrome (themed) icon is one colour, so its rings are cut out
// (`ring: null`).
await render("android-icon-foreground.png", iconSvg({ scale: 0.6 }), 1024);
await render("android-icon-monochrome.png", iconSvg({ scale: 0.6, flag: "#FFFFFF", ring: null }), 1024);
// Splash screens (on Sable) and the web favicon.
await render("splash-icon.png", iconSvg({ scale: 1.1 }), 512);
await render("splash-icon-dark.png", iconSvg({ scale: 1.1 }), 512);
await render("favicon.png", iconSvg({ background: SABLE, radius: 220 }), 96);
// The in-app mark (BrandMark): the flag alone, and with its colours swapped for use on Or.
const [, , w, h] = viewBox;
await render("brand-mark.png", markSvg(OR, SABLE), w, h);
await render("brand-mark-inverse.png", markSvg(SABLE, OR), w, h);
