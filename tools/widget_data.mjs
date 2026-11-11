// Writes the Flag of the Day widget's data (flaggapp/targets/widget): the flags in the order
// the app shows them, and the list of images to bundle. The order comes from the app's own
// shuffle, so the widget and the app always agree; the widget only picks today's place in it.
// Run after build_packs.py (npm run widget). Needs Node 22.6+ for TypeScript imports.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
