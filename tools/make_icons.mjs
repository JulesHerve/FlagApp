// Draws the Niche Standard app icons and splash images from the brand mark (a flag under a
// magnifying glass; the same shapes as BrandMark in flaggapp/src/components/Brand.tsx) into
// flaggapp/assets/images/. Run with `npm run icons`.
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = (name) => path.join(here, "..", "flaggapp", "assets", "images", name);

const GULES = "#D4371C";
const GULES_LIGHT = "#E5502F";
const SABLE = "#121316";
const ARGENT = "#ECEDEF";

/** The mark on a 1024 canvas, at `scale` of its width, over an optional background. The
 * flag and its pole sit inside the lens, which is filled (`lens`) on the app icon. */
function svg({ ring, flag, lens = "none", background = null, scale = 0.76, radius = 0 }) {
  const size = 1024;
  const markSize = size * scale;
  // The mark's shapes span roughly 8–87 on its 100 grid; centre that box.
  const unit = markSize / 79;
  const offset = (size - markSize) / 2 - 8 * unit;
  const bg = background ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${bg}
  <g transform="translate(${offset} ${offset}) scale(${unit})">
    <line x1="62" y1="62" x2="82.5" y2="82.5" stroke="${ring}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="41" cy="41" r="29" stroke="${ring}" stroke-width="8" fill="${lens}"/>
    <rect x="25.5" y="21" width="4" height="41" rx="2" fill="${flag}"/>
    <path d="M29.5 23.5H57.5L50 33.5L57.5 43.5H29.5Z" fill="${flag}"/>
  </g>
</svg>`;
}

async function render(name, options, size = 1024) {
  await sharp(Buffer.from(svg(options))).resize(size, size).png().toFile(out(name));
  console.log("wrote", name);
}

// iOS: light, dark (on the system's own dark backdrop) and tinted (grey, recoloured by iOS).
await render("icon.png", { ring: GULES, flag: SABLE, lens: "#FFFFFF", background: ARGENT });
await render("icon-dark.png", { ring: GULES_LIGHT, flag: ARGENT, lens: "#1E1F23" });
await render("icon-tinted.png", { ring: "#FFFFFF", flag: "#B8B8B8" });
// Android adaptive icon: the mark inside the 66% safe zone, on an argent background colour.
await render("android-icon-foreground.png", { ring: GULES, flag: SABLE, scale: 0.5 });
await render("android-icon-monochrome.png", { ring: "#FFFFFF", flag: "#FFFFFF", scale: 0.5 });
// Splash screens (light and dark) and the web favicon.
await render("splash-icon.png", { ring: GULES, flag: SABLE, lens: "#FFFFFF", scale: 0.9 }, 512);
await render("splash-icon-dark.png", { ring: GULES_LIGHT, flag: ARGENT, scale: 0.9 }, 512);
await render("favicon.png", { ring: GULES, flag: SABLE, lens: "#FFFFFF", background: ARGENT, radius: 220 }, 96);
