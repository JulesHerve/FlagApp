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

/** The mark on a 1024 canvas, at `scale` of its width, over an optional background. */
function svg({ ring, flag, background = null, scale = 0.72, radius = 0 }) {
  const size = 1024;
  const markSize = size * scale;
  // The mark's shapes span roughly 8–91 on its 100 grid; centre that box.
  const unit = markSize / 83;
  const offset = (size - markSize) / 2 - 8.5 * unit;
  const bg = background ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${bg}
  <g transform="translate(${offset} ${offset}) scale(${unit})">
    <circle cx="42" cy="42" r="29" stroke="${ring}" stroke-width="9" fill="none"/>
    <line x1="63" y1="63" x2="85" y2="85" stroke="${ring}" stroke-width="11" stroke-linecap="round"/>
    <rect x="25" y="22" width="4.5" height="60" rx="2.25" fill="${flag}"/>
    <path d="M29.5 25H58L50.5 36.5L58 48H29.5Z" fill="${flag}"/>
  </g>
</svg>`;
}

async function render(name, options, size = 1024) {
  await sharp(Buffer.from(svg(options))).resize(size, size).png().toFile(out(name));
  console.log("wrote", name);
}

// iOS: light, dark (on the system's own dark backdrop) and tinted (grey, recoloured by iOS).
await render("icon.png", { ring: GULES, flag: SABLE, background: ARGENT });
await render("icon-dark.png", { ring: GULES_LIGHT, flag: ARGENT });
await render("icon-tinted.png", { ring: "#FFFFFF", flag: "#B8B8B8" });
// Android adaptive icon: the mark inside the 66% safe zone, on an argent background colour.
await render("android-icon-foreground.png", { ring: GULES, flag: SABLE, scale: 0.5 });
await render("android-icon-monochrome.png", { ring: "#FFFFFF", flag: "#FFFFFF", scale: 0.5 });
// Splash screens (light and dark) and the web favicon.
await render("splash-icon.png", { ring: GULES, flag: SABLE, scale: 0.9 }, 512);
await render("splash-icon-dark.png", { ring: GULES_LIGHT, flag: ARGENT, scale: 0.9 }, 512);
await render("favicon.png", { ring: GULES, flag: SABLE, background: ARGENT, radius: 220 }, 96);
