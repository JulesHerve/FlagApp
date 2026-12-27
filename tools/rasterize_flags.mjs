// Downloads the flags listed in flags_needed.txt (written by build_packs.py) and
// renders them to PNGs in flaggapp/assets/flags/<Folder>/<PlaceName>.png,
// e.g. Flags/Countries/AntiguaAndBarbuda.png. PNGs no longer listed are removed.
//
// Sources:
//   - https://github.com/hampusborgos/country-flags (country and territory flags)
//   - https://github.com/amckenna41/iso3166-flags (subdivision flags)
//   - https://github.com/fonttools/region-flags (replacements where the above are wrong)
//   - tools/flags/*.svg (hand-checked replacements where no collection has the flag)
// The collections gather flags from Wikimedia Commons. Inputs may be SVG, PNG or JPEG.
//
// --missing draws only the flags that have no PNG yet, so adding a few doesn't download them
// all. Delete a PNG first if its source has changed.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const here = path.dirname(new URL(import.meta.url).pathname);
const outDir = path.join(here, "..", "flaggapp", "assets", "flags");
const cacheDir = path.join(here, ".cache", "flag-files");
const width = 480;
const onlyMissing = process.argv.includes("--missing");

// Each line: "<source URL>\t<Folder/PlaceName>".
const flags = (await fs.readFile(path.join(here, "flags_needed.txt"), "utf8"))
  .split("\n").map((s) => s.trim()).filter(Boolean)
  .map((line) => line.split("\t"));

await fs.mkdir(cacheDir, { recursive: true });

async function download(url) {
  // Local replacements live in tools/flags and are referenced relative to tools/.
  if (!/^https?:/.test(url)) return path.join(here, url);
  const ext = path.extname(new URL(url).pathname) || ".bin";
  const file = path.join(cacheDir, crypto.createHash("sha1").update(url).digest("hex") + ext);
  try {
    await fs.access(file);
    return file;
  } catch {}
  for (let attempt = 1; ; attempt++) {
    try {
      // Wikimedia asks for a descriptive User-Agent (harvest_flags.py fills the cache first).
      const res = await fetch(url, { headers: { "User-Agent": "FlagHunterFlagBuilder/1.0 (https://github.com/julesherve/flagapp)" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
      return file;
    } catch (err) {
      if (attempt >= 4) throw err;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
  }
}

const drawn = new Set();

async function render([url, name]) {
  if (onlyMissing) {
    const existing = path.join(outDir, `${name}.png`);
    try {
      await fs.access(existing);
      return existing;
    } catch {}
  }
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
  drawn.add(output);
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

// Collections sometimes substitute the parent country's flag for a territory or region
// (e.g. the French tricolour for Saint Pierre and Miquelon). List near-identical flags
// that belong to different places so each pair can be checked by eye.
const thumbs = [];
for (const file of written) {
  const pixels = await sharp(file).flatten({ background: "#ffffff" })
    .resize(24, 16, { fit: "fill" }).removeAlpha().raw().toBuffer();
  thumbs.push([path.relative(outDir, file).replace(/\.png$/, ""), pixels, drawn.has(file)]);
}
const similar = [];
for (let i = 0; i < thumbs.length; i++) {
  for (let j = i + 1; j < thumbs.length; j++) {
    if (onlyMissing && !thumbs[i][2] && !thumbs[j][2]) continue;
    let d = 0;
    for (let k = 0; k < thumbs[i][1].length; k++) d += Math.abs(thumbs[i][1][k] - thumbs[j][1][k]);
    if (d / thumbs[i][1].length < 3) similar.push(`${thumbs[i][0]} ~ ${thumbs[j][0]}`);
  }
}

console.log(`rendered ${drawn.size} flags; ${written.size}/${flags.length} are in ${outDir}`);
if (similar.length) {
  console.log(`\n${similar.length} pairs of near-identical flags (check each is really the same design):`);
  for (const pair of similar) console.log("  " + pair);
}
if (failed.length) console.log("failed (nothing pruned):\n  " + failed.join("\n  "));
