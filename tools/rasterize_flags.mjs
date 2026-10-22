// Downloads the SVG flags listed in flags_needed.txt (written by build_packs.py)
// and renders them to PNGs in FlagApp/Resources/Flags, named after the place
// (e.g. "ag" is saved as AntiguaAndBarbuda.png).
//
// Source: https://github.com/hampusborgos/country-flags (public domain flags
// from Wikimedia Commons, drawn at their real aspect ratios).
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const here = path.dirname(new URL(import.meta.url).pathname);
const outDir = path.join(here, "..", "FlagApp", "Resources", "Flags");
const cacheDir = path.join(here, ".cache", "svg");
const base = "https://raw.githubusercontent.com/hampusborgos/country-flags/main/svg";
const width = 480;

// Each line: "<source code>\t<file name>".
const flags = (await fs.readFile(path.join(here, "flags_needed.txt"), "utf8"))
  .split("\n").map((s) => s.trim()).filter(Boolean)
  .map((line) => line.split("\t"));

await fs.mkdir(outDir, { recursive: true });
await fs.mkdir(cacheDir, { recursive: true });

const failed = [];
for (const [code, name] of flags) {
  const svgPath = path.join(cacheDir, `${code}.svg`);
  try {
    await fs.access(svgPath);
  } catch {
    const res = await fetch(`${base}/${code}.svg`);
    if (!res.ok) { failed.push(`${code} (HTTP ${res.status})`); continue; }
    await fs.writeFile(svgPath, Buffer.from(await res.arrayBuffer()));
  }
  try {
    // Pick a render density that lands near the target width, so huge SVGs
    // don't blow the pixel limit and tiny ones aren't upscaled blurrily.
    const meta = await sharp(svgPath, { limitInputPixels: false }).metadata();
    const density = Math.min(2400, Math.max(1, (72 * width * 2) / (meta.width || width)));
    await sharp(svgPath, { density, limitInputPixels: false })
      .resize({ width })
      .png({ compressionLevel: 9, palette: true, quality: 95 })
      .toFile(path.join(outDir, `${name}.png`));
  } catch (err) {
    failed.push(`${code} (${err.message})`);
  }
}

console.log(`rendered ${flags.length - failed.length}/${flags.length} flags to ${outDir}`);
if (failed.length) console.log("failed:\n  " + failed.join("\n  "));
