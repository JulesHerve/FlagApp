// Writes the Flag of the Day widget's data (flaggapp/targets/widget): the flags in the order
// the app shows them, and the list of images to bundle. The order comes from the app's own
// shuffle, so the widget and the app always agree; the widget only picks today's place in it.
// Also writes the Flag Facts widget's flags and facts, from flag-facts.json.
// Run after build_packs.py (npm run widget). Needs Node 22.6+ for TypeScript imports.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { seededRandom, shuffled } from "../flaggapp/src/lib/random.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, "..", "flaggapp");
const target = path.join(app, "targets", "widget");
const daily = JSON.parse(fs.readFileSync(path.join(app, "assets", "packs", "flag-of-the-day.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(app, "assets", "packs", "catalog.json"), "utf8"));
const tones = JSON.parse(fs.readFileSync(path.join(app, "assets", "packs", "flag-tones.json"), "utf8"));
const totalRanked = catalog.rankedFlags ?? 1;
const titles = Object.fromEntries(catalog.sections.flatMap((s) => s.packs.map((p) => [p.id, p.title])));

// Must match flagOfTheDay in flaggapp/src/lib/daily.ts.
const order = shuffled([...daily].sort((a, b) => (a.asset < b.asset ? -1 : 1)), seededRandom(0xf1a6n));
const LEVELS = ["Known", "Regional", "Niche", "Deep cut", "Singular"];
const imageName = (asset) => "flag_" + asset.replace(/[^A-Za-z0-9]/g, "_");

const flags = order.map((flag) => {
  const [country, kind] = (titles[flag.packID] ?? flag.packTitle).split(" — ");
  const depth = Math.round(flag.niche ?? 0);
  return {
    name: flag.name,
    image: imageName(flag.asset),
    place: kind ? country : flag.packID === "world-countries" ? "Country" : (titles[flag.packID] ?? flag.packTitle),
    depth,
    level: LEVELS[Math.min(4, Math.floor(depth / 20))],
    rank: flag.nicheRank ?? 0,
    // Share of ranked flags less niche than this one, for "More niche than 98%".
    percentile: flag.nicheRank ? Math.min(99, Math.max(1, Math.round((flag.nicheRank / totalRanked) * 100))) : 0,
    // The colour field behind the flag and the text on it (src/lib/flagTone.ts).
    background: (tones[flag.asset] ?? "121316w").slice(0, 6),
    inkText: (tones[flag.asset] ?? "w").endsWith("i"),
    packID: flag.packID,
    regionID: flag.regionID,
  };
});
const images = Object.fromEntries(order.map((flag) => [imageName(flag.asset), `../../assets/flags/${flag.asset}.png`]));
for (const file of Object.values(images)) {
  if (!fs.existsSync(path.join(target, file))) throw new Error(`missing flag image ${file}`);
}

fs.mkdirSync(path.join(target, "assets"), { recursive: true });
fs.writeFileSync(path.join(target, "assets", "flags.json"), JSON.stringify({ flags }));
fs.writeFileSync(path.join(target, "images.json"), JSON.stringify(images, null, 1) + "\n");
console.log(`wrote the widget's ${flags.length} flags`);

// Flag Facts: [name, picture, main colour, shape, group, fact, what it is of], already in a mixed
// order. The colour and proportions come from the app's own data instead, so they match its cards.
const CATEGORIES = ["", "countries", "regions", "historical", "peoples", "organisations", "heads", "pirates"];
const source = JSON.parse(fs.readFileSync(path.join(here, "flag-facts.json"), "utf8")).flags;
const cutouts = new Set(JSON.parse(fs.readFileSync(path.join(app, "assets", "packs", "flag-cutouts.json"), "utf8")));
const shapes = JSON.parse(fs.readFileSync(path.join(app, "assets", "packs", "flag-shapes.json"), "utf8"));
/** Whether ink or white text stands out more on a colour (WCAG contrast). */
const readsInInk = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (light + 0.05) / 0.0565 > 1.05 / (light + 0.05); // 0.0565: ink, #141312
};
/**
 * How much of a flag's height can go, shared between top and bottom, without losing anything but
 * plain field: rows that all match the edge's, on a flag whose sides are one colour from top to
 * bottom (so stripes keep their widths). Up to 15%; most flags have none.
 */
const spareHeight = async (asset) => {
  const { data, info } = await sharp(path.join(app, "assets", "flags", `${asset}.png`)).flatten({ background: "#7F7F7F" }).resize(60, 100, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3);
  const same = (a, b) => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i]))) <= 12;
  const columns = [...Array(info.width).keys()];
  for (const x of [1, info.width - 2]) {
    for (let y = 1; y < info.height - 1; y++) if (!same(at(x, y), at(x, 1))) return 0;
  }
  // From the second row in, as the outermost can be blended with nothing.
  const plain = (from, step) => {
    let rows = 0;
    while (rows < 20 && columns.every((x) => same(at(x, from + step * rows), at(x, from)))) rows++;
    return rows;
  };
  // Leaves a little of the plain field around whatever comes next.
  const spare = Math.min(plain(1, 1), plain(info.height - 2, -1)) - 4;
  return Math.max(0, Math.min(0.15, (2 * spare) / info.height));
};
const facts = await Promise.all(source.map(async ([name, asset, , , group, fact, of]) => {
  if (!fs.existsSync(path.join(app, "assets", "flags", `${asset}.png`))) throw new Error(`missing flag image ${asset}`);
  if (!CATEGORIES[group]) throw new Error(`${asset}: unknown group ${group}`);
  const background = (tones[asset] ?? "121316w").slice(0, 6);
  return { name, asset, of, fact, category: CATEGORIES[group], background, inkText: readsInInk(background), shaped: cutouts.has(asset), ratio: Math.round((shapes[asset][0] / shapes[asset][1]) * 1000) / 1000, spare: cutouts.has(asset) ? 0 : await spareHeight(asset) };
}));
fs.writeFileSync(path.join(target, "assets", "facts.json"), JSON.stringify({ flags: facts }));
console.log(`wrote ${facts.length} flag facts`);
