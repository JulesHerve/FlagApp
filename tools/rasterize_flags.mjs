// Downloads the flags listed in flags_needed.txt (written by build_packs.py) and
// renders them to PNGs in FlagApp/Resources/Flags/<Folder>/<PlaceName>.png,
// e.g. Flags/Countries/AntiguaAndBarbuda.png. PNGs no longer listed are removed.
//
// Sources:
//   - https://github.com/hampusborgos/country-flags (country and territory flags)
//   - https://github.com/amckenna41/iso3166-flags (subdivision flags)
// Both collect flags from Wikimedia Commons. Inputs may be SVG, PNG or JPEG.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const here = path.dirname(new URL(import.meta.url).pathname);
const outDir = path.join(here, "..", "FlagApp", "Resources", "Flags");
const cacheDir = path.join(here, ".cache", "flag-files");
const width = 480;

// Each line: "<source URL>\t<Folder/PlaceName>".
const flags = (await fs.readFile(path.join(here, "flags_needed.txt"), "utf8"))
  .split("\n").map((s) => s.trim()).filter(Boolean)
  .map((line) => line.split("\t"));

await fs.mkdir(cacheDir, { recursive: true });

async function download(url) {
  const ext = path.extname(new URL(url).pathname) || ".bin";
  const file = path.join(cacheDir, crypto.createHash("sha1").update(url).digest("hex") + ext);
  try {
    await fs.access(file);
    return file;
  } catch {}
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
      return file;
    } catch (err) {
      if (attempt >= 4) throw err;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
}

async function render([url, name]) {
  const source = await download(url);
  const output = path.join(outDir, `${name}.png`);
  await fs.mkdir(path.dirname(output), { recursive: true });
  const isSvg = source.endsWith(".svg");
  // For SVGs, pick a render density that lands near the target width, so huge SVGs
  // don't blow the pixel limit and tiny ones aren't upscaled blurrily.
  const meta = await sharp(source, { limitInputPixels: false }).metadata();
  const density = Math.min(2400, Math.max(1, (72 * width * 2) / (meta.width || width)));
  await sharp(source, { limitInputPixels: false, ...(isSvg ? { density } : {}) })
    .resize({ width, withoutEnlargement: !isSvg })
    .png({ compressionLevel: 9, palette: true, quality: 95 })
    .toFile(output);
  return output;
}

const failed = [];
const written = new Set();
const queue = [...flags];
await Promise.all(Array.from({ length: 8 }, async () => {
  while (queue.length) {
    const flag = queue.shift();
    try {
      written.add(await render(flag));
    } catch (err) {
      failed.push(`${flag[1]} <- ${flag[0]} (${err.message})`);
    }
  }
}));

// Remove PNGs (and folders) that are no longer referenced by any pack.
async function prune(dir) {
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await prune(full);
      if ((await fs.readdir(full)).length === 0) await fs.rmdir(full);
    } else if (entry.name.endsWith(".png") && !written.has(full) && !failed.length) {
      await fs.unlink(full);
    }
  }
}
await prune(outDir);

console.log(`rendered ${written.size}/${flags.length} flags to ${outDir}`);
if (failed.length) console.log("failed (nothing pruned):\n  " + failed.join("\n  "));
