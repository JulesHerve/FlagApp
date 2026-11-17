# Planned packs

Packs that are planned and listed in the catalogue (they show as *Coming soon* in Learn) but
aren't in the app yet, by section, with what's holding each one back. Generated from
`flaggapp/assets/packs/catalog.json`; the full list of packs in the app is in
[flag-categories.md](flag-categories.md).

**15 packs** planned.


## Current National

- **Crown Dependencies & SARs** (`crown-dependencies`): Their flags are already in Territories & Special Regions; a separate pack needs its own map and manifest.
- **Autonomous Regions** (`autonomous-regions`): Their flags are already in Territories & Special Regions; a separate pack needs its own map and manifest.

## Subnational — Europe

- **Bulgaria — Provinces** (`bg-provinces`): Bulgaria's provinces have no flag source yet
- **Cyprus — Districts** (`cy-districts`): Cypriot districts have no official flags
- **Greece — Regions** (`gr-regions`): Greek regions have no official flags
- **Iceland — Regions** (`is-regions`): Icelandic regions have no flags; town flags carry their names
- **Luxembourg — Cantons** (`lu-cantons`): Luxembourg's cantons have no official flags

## Subnational — North America

- **US — City Flags** (`us-cities`): Needs a curated list of city flags (and a decision on which cities count).

## Subnational — Asia

- **India — Subdivisions** (`in-subdivisions`): Indian states have no official flags
- **China — Subdivisions** (`cn-subdivisions`): Chinese provinces have no official flags
- **Turkey — Subdivisions** (`tr-subdivisions`): Turkish provinces have no official flags
- **Iraq — Subdivisions** (`iq-subdivisions`): Iraqi governorates use logos with writing, not flags
- **Vietnam — Subdivisions** (`vn-subdivisions`): Vietnamese provinces have no official flags
- **Iran — Subdivisions** (`ir-subdivisions`): Iranian provinces have no official flags

## Subnational — Africa

- **Ghana — Subdivisions** (`gh-subdivisions`): Ghana's regions have no official flags

## Searched but not possible yet

These were searched for in November 2026 (Wikidata, Wikimedia Commons and the amckenna41/iso3166-flags set):

- **Bulgaria**: no flag source for its 28 provinces; most have only coats of arms.
- **Cyprus, Greece, Luxembourg**: districts, regions and cantons have no official flags (Wikidata has two for Greece and one for Luxembourg).
- **Iceland**: regions have no flags, and its town flags spell out the town's name, which would give quiz answers away.
- **India, China, Turkey, Vietnam, Iran**: states and provinces have no official flags (India: only Karnataka's unofficial one).
- **Iraq**: governorates use logos with writing rather than flags.
- **Ghana**: its regions have no official flags (Wikidata has five, for the pre-2019 regions).

## Left out of packs that were built

- **United Kingdom — Counties**: 33 counties (most of Scotland, Northern Ireland's six and four Welsh ones) have only proposed flags, not adopted ones.
- **Holy Roman Empire States**: 8 states with no flag on Wikidata (Salzburg, Tyrol, Styria, Oldenburg, Anhalt, Nuremberg, Brunswick-Wolfenbüttel, Nassau); Lübeck and Trier left out as their flags match Bohemia's and Genoa's.
- **Soviet & Yugoslav Republics**: SR Montenegro and SAP Kosovo used the same flag as SR Serbia; the Czech and Slovak Socialist Republics had no flags of their own; SAP Vojvodina has no flag source.
- **Indian Princely States**: Kota (only a photo) and Kolhapur (same as Indore's).
- **Bosnia and Herzegovina**: Canton 10 has no flag on Wikidata or Commons.
- **Kenya — Counties**: all 47 are in the pack, but 15 whose flags show the county's name are left out of quizzes.

## Not planned

- **Flags by Design** (10 packs: tricolours, crosses, stars, stripes and so on): removed from the app.
- **Fictional flags** (films, books, games): left out, as those flags belong to their owners.

To add one: write its manifest in `tools/manifests/` (or a curated list in `tools/harvest/`), mark it
available in `tools/catalog.json`, then run `npm run everything` in `tools/` (see the README).
