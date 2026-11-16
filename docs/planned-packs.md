# Planned packs

Packs that are planned and listed in the catalogue (they show as *Coming soon* in Learn) but
aren't in the app yet, by section, with what's holding each one back. Generated from
`flaggapp/assets/packs/catalog.json`; the full list of packs in the app is in
[flag-categories.md](flag-categories.md).

**25 packs** planned.


## Current National

- **Crown Dependencies & SARs** (`crown-dependencies`): Their flags are already in Territories & Special Regions; a separate pack needs its own map and manifest.
- **Autonomous Regions** (`autonomous-regions`): Their flags are already in Territories & Special Regions; a separate pack needs its own map and manifest.

## Subnational — Europe

- **Bosnia and Herzegovina — Entities & Cantons** (`ba-cantons`): Flags or boundaries not available yet
- **Bulgaria — Provinces** (`bg-provinces`): Flags or boundaries not available yet
- **Cyprus — Districts** (`cy-districts`): Flags or boundaries not available yet
- **Greece — Regions** (`gr-regions`): Flags or boundaries not available yet
- **Iceland — Regions** (`is-regions`): Flags or boundaries not available yet
- **Latvia — Municipalities** (`lv-municipalities`): Flags or boundaries not available yet
- **Luxembourg — Cantons** (`lu-cantons`): Flags or boundaries not available yet
- **Serbia — Districts** (`rs-districts`): Flags or boundaries not available yet
- **United Kingdom — Counties** (`gb-counties`): Flags or boundaries not available yet

## Subnational — North America

- **US — City Flags** (`us-cities`): Needs a curated list of city flags (and a decision on which cities count).

## Subnational — Asia

- **India — Subdivisions** (`in-subdivisions`): No flag source for Indian states yet
- **China — Subdivisions** (`cn-subdivisions`): Chinese provinces have no official flags
- **Turkey — Subdivisions** (`tr-subdivisions`): Turkish provinces have no official flags
- **Iraq — Subdivisions** (`iq-subdivisions`): Most Iraqi governorates have no flags
- **Vietnam — Subdivisions** (`vn-subdivisions`): No flag source for Vietnamese provinces yet
- **Iran — Subdivisions** (`ir-subdivisions`): Iranian provinces have no official flags

## Subnational — Africa

- **Kenya — Subdivisions** (`ke-subdivisions`): Natural Earth boundaries predate the 47 counties
- **Ghana — Subdivisions** (`gh-subdivisions`): Natural Earth boundaries predate the 2019 regions

## Historical

- **Soviet & Yugoslav Republics** (`soviet-republics`): Needs a curated list and historical boundaries (or to ship without a map).
- **Japan — Han Domains** (`jp-han`): Needs a curated list of han flags; most have no reliable source.
- **Holy Roman Empire States** (`hre-states`): Hundreds of states; needs a curated shortlist and sources.
- **Indian Princely States** (`princely-states`): Needs a curated list and checked sources.
- **Colonial & Imperial Flags** (`colonial`): Needs a curated list; overlaps with Empires and Former Countries.

## Not planned

- **Flags by Design** (10 packs: tricolours, crosses, stars, stripes and so on): removed from the app.
- **Fictional flags** (films, books, games): left out, as those flags belong to their owners.

To add one: write its manifest in `tools/manifests/` (or a curated list in `tools/harvest/`), mark it
available in `tools/catalog.json`, then run `npm run everything` in `tools/` (see the README).
