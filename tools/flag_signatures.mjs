// Computes a colour signature for every bundled flag, for suggesting matches to photos in
// the Flag Locker. Writes flaggapp/assets/packs/flag-colours.json. Run after
// rasterize_flags.mjs (npm run flags does both). Needs Node 22.6+ for TypeScript imports.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { encodeSignature, SAMPLE_HEIGHT, SAMPLE_WIDTH, signatureFromPixels } from "../flaggapp/src/lib/flagColours.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const flagsDir = path.join(here, "..", "flaggapp", "assets", "flags");
const out = path.join(here, "..", "flaggapp", "assets", "packs", "flag-colours.json");

const signatures = {};
for (const folder of fs.readdirSync(flagsDir).sort()) {
  const dir = path.join(flagsDir, folder);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith(".png")) continue;
    const { data } = await sharp(path.join(dir, file))
      .resize(SAMPLE_WIDTH, SAMPLE_HEIGHT, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    signatures[`${folder}/${file.slice(0, -4)}`] = encodeSignature(signatureFromPixels(data, SAMPLE_WIDTH, SAMPLE_HEIGHT));
  }
}
fs.writeFileSync(out, JSON.stringify(signatures));
console.log(`wrote colour signatures for ${Object.keys(signatures).length} flags`);
