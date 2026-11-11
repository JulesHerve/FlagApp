// Computes a colour signature for every bundled flag, for suggesting matches to photos of
// flags and naming a flag's tinctures, and records each flag's size for its proportions.
// Writes flaggapp/assets/packs/flag-colours.json, flag-shapes.json and flag-tones.json. Run after
// rasterize_flags.mjs (npm run flags does both). Needs Node 22.6+ for TypeScript imports.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { encodeSignature, SAMPLE_HEIGHT, SAMPLE_WIDTH, signatureFromPixels } from "../flaggapp/src/lib/flagColours.ts";
import { encodeTone, toneFromPixels } from "../flaggapp/src/lib/flagTone.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const flagsDir = path.join(here, "..", "flaggapp", "assets", "flags");
const out = path.join(here, "..", "flaggapp", "assets", "packs", "flag-colours.json");
const shapesOut = path.join(here, "..", "flaggapp", "assets", "packs", "flag-shapes.json");
const tonesOut = path.join(here, "..", "flaggapp", "assets", "packs", "flag-tones.json");

const signatures = {};
/** asset → [width, height] of the bundled image, which keeps the flag's own proportions. */
const shapes = {};
/** asset → the flag's colour-field background and text colour (see src/lib/flagTone.ts). */
const tones = {};
for (const folder of fs.readdirSync(flagsDir).sort()) {
  const dir = path.join(flagsDir, folder);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith(".png")) continue;
    const image = sharp(path.join(dir, file));
    const { width, height } = await image.metadata();
    shapes[`${folder}/${file.slice(0, -4)}`] = [width, height];
    const { data } = await image
      .resize(SAMPLE_WIDTH, SAMPLE_HEIGHT, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    signatures[`${folder}/${file.slice(0, -4)}`] = encodeSignature(signatureFromPixels(data, SAMPLE_WIDTH, SAMPLE_HEIGHT));
    const big = await image.resize(120, 80, { fit: "fill" }).ensureAlpha().raw().toBuffer();
    tones[`${folder}/${file.slice(0, -4)}`] = encodeTone(toneFromPixels(big, 120, 80));
  }
}
fs.writeFileSync(out, JSON.stringify(signatures));
fs.writeFileSync(shapesOut, JSON.stringify(shapes));
fs.writeFileSync(tonesOut, JSON.stringify(tones));
console.log(`wrote colour signatures for ${Object.keys(signatures).length} flags`);
