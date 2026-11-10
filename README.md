# Niche Standard

A flag app for people who've moved past the famous ones: learn flags on a map, from
countries of the world down to Japanese prefectures, overseas territories and Slovenian
municipalities, and spot real flags in the wild to collect on your shelf. Every flag is
ranked by its depth: how niche it is.

**Design**: the *Niche Standard* identity. A flag under a magnifying glass for the mark,
colours named for heraldic tinctures (Gules `#D4371C`, Sable `#121316`, Argent `#ECEDEF`,
Field `#E3E5E9`, Blush `#FBE4DE`), and three typefaces: Bricolage Grotesque for display,
Instrument Sans for the interface and Azeret Mono for catalogue numbers and tags. Flags are
shown as catalogue specimens, on a pole with a notched depth tag.

It's a React Native app built with [Expo](https://expo.dev) in [`flaggapp/`](flaggapp), with
a native WidgetKit home-screen widget in [`flaggapp/targets/widget`](flaggapp/targets/widget).
`npx expo prebuild` generates the Xcode project, which you open and run in Xcode like any iOS
app (Simulator or iPhone). Sign-in and sync use Firebase (Apple, Google, email).

**Quick start on a Mac** (full steps, signing and troubleshooting:
[docs/setup-guide.md](docs/setup-guide.md)):

```sh
cd flaggapp
npm install
cp .env.example .env
npx expo prebuild --platform ios --clean
open ios/NicheStandard.xcworkspace     # set your Team for both targets, then press Run
```

## What's in the app

<!-- packs:start -->
**Map packs**: 94 packs and 2,224 flags to learn, built from open data by the
pipeline in `tools/`. Flag images live in one folder per pack under `flaggapp/assets/flags/`.

**Current National**

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Countries of the World | 195 | Known | `Countries` |
| Territories & Special Regions | 42 | Regional | `Territories` |
| Partially Recognised & De Facto States | 5 | Regional | `PartiallyRecognised` |

*Coming soon:* Crown Dependencies & SARs, Autonomous Regions, Antarctic Flags.

<details><summary><b>Subnational — Europe: 35 packs, 920 regions</b></summary>

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Albania — Counties | 12 | Deep cut | `AlbanianCounties` |
| Andorra — Parishes | 7 | Deep cut | `AndorranParishes` |
| Austria — States | 9 | Niche | `AustrianStates` |
| Belarus — Regions | 7 | Niche | `BelarusianRegions` |
| Belgium — Provinces | 11 | Niche | `BelgianProvinces` |
| Croatia — Counties | 21 | Deep cut | `CroatianCounties` |
| Czechia — Regions | 14 | Niche | `CzechRegions` |
| Denmark — Regions | 5 | Niche | `DanishRegions` |
| Estonia — Counties | 15 | Deep cut | `EstonianCounties` |
| Finland — Regions | 18 | Niche | `FinnishRegions` |
| France — Regions | 18 | Regional | `FrenchRegions` |
| Germany — States | 16 | Regional | `GermanStates` |
| Hungary — Counties | 20 | Niche | `HungarianCounties` |
| Ireland — Provinces | 4 | Regional | `IrishProvinces` |
| Italy — Regions | 20 | Regional | `ItalianRegions` |
| Liechtenstein — Municipalities | 11 | Singular | `LiechtensteinMunicipalities` |
| Lithuania — Counties | 10 | Deep cut | `LithuanianCounties` |
| Malta — Local Councils | 68 | Singular | `MalteseLocalCouncils` |
| Moldova — Districts | 36 | Singular | `MoldovanDistricts` |
| Montenegro — Municipalities | 21 | Deep cut | `MontenegrinMunicipalities` |
| Netherlands — Provinces | 15 | Niche | `DutchProvinces` |
| North Macedonia — Municipalities | 80 | Singular | `NorthMacedonianMunicipalities` |
| Norway — Counties | 15 | Niche | `NorwegianCounties` |
| Poland — Voivodeships | 16 | Niche | `PolishVoivodeships` |
| Portugal — Districts | 20 | Niche | `PortugueseDistricts` |
| Romania — Counties | 42 | Deep cut | `RomanianCounties` |
| Russia — Federal Subjects | 83 | Niche | `RussianFederalSubjects` |
| San Marino — Castelli | 9 | Singular | `SanMarineseCastelli` |
| Slovakia — Regions | 8 | Deep cut | `SlovakRegions` |
| Slovenia — Municipalities | 192 | Singular | `SlovenianMunicipalities` |
| Spain — Autonomous Communities | 19 | Regional | `SpanishAutonomousCommunities` |
| Sweden — Counties | 21 | Niche | `SwedishCounties` |
| Switzerland — Cantons | 26 | Regional | `SwissCantons` |
| Ukraine — Oblasts | 27 | Niche | `UkrainianOblasts` |
| United Kingdom — Countries | 4 | Known | `UKCountries` |

*Coming soon:* Bosnia and Herzegovina — Entities & Cantons, Bulgaria — Provinces, Cyprus — Districts, Greece — Regions, Iceland — Regions, Latvia — Municipalities, Luxembourg — Cantons, Serbia — Districts, United Kingdom — Counties.

</details>

<details><summary><b>Subnational — North America: 10 packs, 202 regions</b></summary>

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Canada — Provinces & Territories | 13 | Regional | `CanadianProvinces` |
| Costa Rica — Provinces | 7 | Deep cut | `CostaRicaProvinces` |
| El Salvador — Departments | 14 | Deep cut | `ElSalvadorDepartments` |
| Guatemala — Departments | 22 | Deep cut | `GuatemalaDepartments` |
| Honduras — Departments | 18 | Deep cut | `HondurasDepartments` |
| Mexico — States | 32 | Niche | `MexicoStates` |
| Nicaragua — Departments & Autonomous Regions | 17 | Deep cut | `NicaraguaDepartments` |
| Panama — Provinces & Indigenous Regions | 12 | Deep cut | `PanamaProvinces` |
| Trinidad and Tobago — Regions & Boroughs | 16 | Deep cut | `TrinidadAndTobagoRegions` |
| United States — States | 51 | Known | `USStates` |

*Coming soon:* US — City Flags.

</details>

<details><summary><b>Subnational — South America: 11 packs, 229 regions</b></summary>

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Argentina — Provinces | 24 | Niche | `ArgentinaProvinces` |
| Bolivia — Departments | 9 | Niche | `BoliviaDepartments` |
| Brazil — States | 27 | Regional | `BrazilStates` |
| Chile — Regions | 16 | Niche | `ChileRegions` |
| Colombia — Departments | 32 | Niche | `ColombiaDepartments` |
| Ecuador — Provinces | 24 | Deep cut | `EcuadorProvinces` |
| Guyana — Regions | 10 | Deep cut | `GuyanaRegions` |
| Paraguay — Departments | 18 | Deep cut | `ParaguayDepartments` |
| Peru — Regions | 25 | Niche | `PeruRegions` |
| Uruguay — Departments | 19 | Deep cut | `UruguayDepartments` |
| Venezuela — States | 25 | Niche | `VenezuelaStates` |

</details>

<details><summary><b>Subnational — Asia: 15 packs, 374 regions</b></summary>

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Bahrain — Governorates | 4 | Deep cut | `BahrainGovernorates` |
| Georgia — Regions & Autonomous Republics | 12 | Deep cut | `GeorgiaRegions` |
| Indonesia — Provinces | 33 | Niche | `IndonesiaProvinces` |
| Japan — Prefectures | 47 | Regional | `JapanesePrefectures` |
| Kyrgyzstan — Regions | 8 | Deep cut | `KyrgyzstanRegions` |
| Malaysia — States & Federal Territories | 16 | Niche | `MalaysiaStates` |
| Mongolia — Provinces | 22 | Deep cut | `MongoliaProvinces` |
| Myanmar — Regions & States | 14 | Deep cut | `MyanmarRegions` |
| Pakistan — Provinces & Territories | 7 | Niche | `PakistanProvinces` |
| Philippines — Provinces | 80 | Deep cut | `PhilippinesProvinces` |
| South Korea — Provinces & Cities | 17 | Niche | `SouthKoreaProvinces` |
| Sri Lanka — Provinces | 9 | Deep cut | `SriLankaProvinces` |
| Taiwan — Counties & Cities | 21 | Deep cut | `TaiwanCounties` |
| Thailand — Provinces | 77 | Deep cut | `ThailandProvinces` |
| United Arab Emirates — Emirates | 7 | Niche | `UnitedArabEmiratesEmirates` |

*Coming soon:* India — Subdivisions, China — Subdivisions, Turkey — Subdivisions, Iraq — Subdivisions, Vietnam — Subdivisions, Iran — Subdivisions.

</details>

<details><summary><b>Subnational — Africa: 12 packs, 173 regions</b></summary>

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Cabo Verde — Municipalities | 22 | Singular | `CaboVerdeMunicipalities` |
| Comoros — Islands | 3 | Deep cut | `ComorosIslands` |
| Egypt — Governorates | 27 | Deep cut | `EgyptGovernorates` |
| Ethiopia — Regional States & Administrations | 11 | Deep cut | `EthiopiaRegionalStates` |
| Gabon — Provinces | 9 | Deep cut | `GabonProvinces` |
| Liberia — Counties | 13 | Deep cut | `LiberiaCounties` |
| Nigeria — States | 37 | Deep cut | `NigeriaStates` |
| Saint Helena, Ascension and Tristan da Cunha — Parts | 3 | Deep cut | `SaintHelenaParts` |
| Somalia — Regions | 13 | Deep cut | `SomaliaRegions` |
| South Africa — Provinces | 9 | Niche | `SouthAfricaProvinces` |
| South Sudan — States | 10 | Deep cut | `SouthSudanStates` |
| Sudan — States | 16 | Deep cut | `SudanStates` |

*Coming soon:* Kenya — Subdivisions, Ghana — Subdivisions.

</details>

<details><summary><b>Subnational — Oceania: 7 packs, 66 regions</b></summary>

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Australia — States & Territories | 8 | Regional | `AustraliaStates` |
| Federated States of Micronesia — States | 4 | Deep cut | `FederatedStatesOfMicronesiaStates` |
| Palau — States | 16 | Singular | `PalauStates` |
| Papua New Guinea — Provinces | 20 | Deep cut | `PapuaNewGuineaProvinces` |
| Solomon Islands — Provinces | 9 | Singular | `SolomonIslandsProvinces` |
| Vanuatu — Provinces | 6 | Deep cut | `VanuatuProvinces` |
| Wallis and Futuna — Kingdoms | 3 | Singular | `WallisAndFutunaKingdoms` |

</details>

<details><summary><b>Historical: 1 pack, 18 regions</b></summary>

| Pack | Regions | Level | Flag folder |
| --- | --- | --- | --- |
| Former Countries | 18 | Regional | `FormerCountries` |

*Coming soon:* Soviet & Yugoslav Republics, Japan — Han Domains, Holy Roman Empire States, Indian Princely States, Colonial & Imperial Flags.

</details>

<details><summary><b>Organisations & International: coming soon</b></summary>

*Coming soon:* International Bodies, Maritime Signal Flags, Naval Ensigns.

</details>

<details><summary><b>Heads of State: coming soon</b></summary>

*Coming soon:* Royal Standards, Presidential Standards.

</details>

<details><summary><b>Bonus: coming soon</b></summary>

*Coming soon:* Micronations, Fictional Flags.

</details>
<!-- packs:end -->

**Depth** (nicheness) is the app's theme: every flag is ranked from the most famous to the most obscure.

- **Scores and ranks.** Each flag has a nicheness score from 0 (everyone has seen it) to
  100 (almost nobody has) and a rank among all 2,201 distinct flags, from #1 (China) to
  the most obscure Slovenian municipality. A pack's score is set editorially in
  `tools/nicheness.json`. Within a pack, each flag moves up or down by how prominent its
  place is (Natural Earth label rank, population and area, plus the manifest's
  famous/obscure lists). Individual flags can be pinned there too (e.g. Texas).
- **Five levels**: Known (0–19), Regional (20–39), Niche (40–59), Deep cut (60–79) and
  Singular (80+). A pack's level decides which purchase unlocks it. Each level has a
  heraldic accent colour; tags are sable, or gules for Deep cut and Singular.
- **Where it shows**:
  - depth tags ("REGIONAL · 41") on every flag card and specimen;
  - the Atlas's *How deep?* filter, and *Group by depth* for packs;
  - each flag's page (depth, rank, a five-step depth bar);
  - flashcards, and a sort-by-nicheness option on pack pages;
  - "your nichest answer" after each quiz;
  - your depth on the Shelf.
- **Your depth** (You tab): flags you know at each level, the most niche flag you know,
  and a title from *Flag Curious* to *Singular*.
- **The daily challenge climbs the ladder**: Known on Monday, then one level deeper each
  day up to Singular on "Niche Friday", Niche on Saturday and Regional on Sunday. It's free
  whatever the level, as a daily taste of the deeper packs.
- **Achievements** for knowing 10 flags at each level, one of the 100 most niche flags
  (*Rarest of the Rare*), and 50 Singular flags (*Hipster*).

**Tabs**

- **Today**: the flag of the day as a specimen (the same for everyone), with *Add to shelf*
  and share, *From your niches* (eight flags a day from the kinds of flag you follow) and
  the daily challenge. The person button opens **You**.
- **Learn**: every pack, by kind of place (Countries, States & provinces, Counties & shires,
  Cities & towns, Islands, Historical) or grouped by category or depth; search across flags
  and packs; *Continue learning*. Each pack has its map, flashcards and four game modes.
- **Atlas**: maps coloured by the flags you've learned, at three zoom levels: **Countries**
  (the world), **Regions** (a country's states, provinces or counties) and **Cities & towns**,
  with the flags you know below each map.
- **Shelf**: the flags you've collected with *Add to shelf* (new ones tagged), your depth,
  and progress by depth.
- **You** (from the person button): your depth as a learner, streaks, stats, achievements,
  recent activity, your niches, and Account & settings.

**Home-screen widget**: *Flag of the Day*, small and medium, in SwiftUI/WidgetKit
(`flaggapp/targets/widget`). It shows the same flag as Today: `tools/widget_data.mjs` exports
the app's own daily order and the flag images, and a test checks the two agree every day.
Tapping it opens that flag in the app.

**Onboarding**: *Pick your niche* on first launch: cities & towns, counties & shires,
islands, states & provinces, countries, lost countries (micronations, signal flags and royal
standards are shown as coming soon). Change them any time from Today or You.

**Flag pages** show the flag as a specimen with its catalogue number, kind and place
("State flag · United States"), depth, proportions ("8:13", from the bundled image), rank,
its tinctures (main colours in heraldic terms: Gules, Argent, Azure …), the flags it's
easily confused with (closest colour and layout matches), your progress, and
the map.

**Game modes**

- **Name the Flag**: multiple choice, flag → name
- **Pick the Flag**: multiple choice, name → flag
- **Type the Name**: free text, forgiving accents, punctuation, "St/Saint" and small
  typos (but naming a *different* region, e.g. "Austria" for "Australia", is wrong)
- **Find on Map**: see a flag, tap its region. Tiny countries get tappable markers.
- Options: 10 / 20 / all questions, 60-second sprint, repeat mistakes, favourites only

**Learning**: SM-2 spaced repetition. Each answer updates that flag's review schedule;
quizzes ask due flags first, then new ones (easiest first). Pack maps are coloured by
mastery (New → Learning → Familiar → Mastered) using a colour-blind-safe scale.

**The Shelf**: *Add to shelf* on any flag (Today, its page, quizzes and flashcards) collects
it; *Shelf only* in quiz options practises just those. (Stored and synced as favourites.)

**Accounts**: Sign in with Apple, Google, or email/password (with password reset and
account deletion). Signing in is optional; the whole app works as a guest.

**Maps**: drawn by the app as SVG (no map service), in an "atlas" look with no place
names to give answers away and a coarse land layer for context. Pinch to zoom, drag to pan,
tap a region. Places too small to tap get a dot until you zoom in.

**Flashcards** (*Study* on any pack): see the flag, flip the card, and grade yourself
Again / Hard / Good / Easy. Grades feed the same spaced-repetition schedule as quizzes.

**Daily challenge, streaks and reminders**: ten flags a day, the same for everyone,
from a rotating game mode. Any practice counts towards the daily streak. An optional
reminder (You → Account & settings → Reminders) fires at a time you pick, and skips days you've already
practised.

**Achievements and sharing**: 34 badges (first quiz, streaks, packs completed, sprint
scores, flags on your shelf, …) under You. *Share* renders your mastery map as an image.

**Sync**: when signed in, the shelf, review progress, quiz history and achievements sync
through Firestore and merge with what's already on the device. Rules are in
`firestore.rules`.

**Payments**: in-app purchases through [expo-iap](https://github.com/hyochan/expo-iap)
(StoreKit 2), in three tiers: **Free** (Known packs), **Uncommon** (`com.julesherve.flagapp.uncommon`:
Regional and Niche packs) and **Niche** (`com.julesherve.flagapp.niche`: Deep cut and Singular
packs, and everything in Uncommon). The daily challenge, the flag of the day and the shelf
are free. In Xcode, `flaggapp/store/NicheStandard.storekit` tests purchases with no charge and
no developer account; on the web, a clearly labelled test store unlocks tiers for free.

**App Store paperwork**: `docs/app-store.md` (setup checklist, in-app purchase, privacy
label, review notes, listing copy, screenshots) and `docs/privacy-policy.md`.

## Running the app

Full steps, a testing checklist and troubleshooting are in
[docs/setup-guide.md](docs/setup-guide.md). In short:

| What | How |
| --- | --- |
| Run in the Simulator or on your iPhone | `npx expo prebuild --platform ios --clean`, open `ios/NicheStandard.xcworkspace` in Xcode, set the Team, press Run |
| Test purchases | Add `store/NicheStandard.storekit` to the Xcode scheme (setup guide, part 6) |
| Turn on sign-in and sync | Fill in the Firebase keys in `flaggapp/.env` |
| Sign in with Apple | Apple Developer Program; remove `EXPO_PUBLIC_APPLE_SIGN_IN=off` from `.env` and prebuild again |
| Checks | `npm test` (69 tests), `npm run typecheck`, `npm run lint` |
| App Store | Xcode → Product → Archive, or `npx eas-cli@latest build --platform ios --profile production` (see [docs/app-store.md](docs/app-store.md)) |

A free Apple account is enough for the Simulator, your own iPhone (apps last 7 days), the
widget and test purchases. Sign in with Apple, TestFlight and the App Store need the paid
Apple Developer Program.

## Content pipeline (`tools/`)

Packs are generated from open data, not hand-drawn:

```sh
cd tools
npm install                 # mapshaper (geometry) + sharp (SVG → PNG)
python3 generate_world_manifests.py   # regenerate the per-country subnational manifests
python3 build_packs.py      # all packs, or e.g. `python3 build_packs.py jp-prefectures`
npm run flags               # download + render the flags in flags_needed.txt (removes unused ones),
                            # then write their colour signatures and proportions
npm run icons               # redraw the app icons and splash screens from the brand mark
python3 build_packs.py      # re-run so the gap report sees the new flags
```

`build_packs.py`:

1. downloads Natural Earth boundaries (public domain) into `tools/.cache/`,
2. selects the regions listed in each `tools/manifests/*.json`,
3. drops tiny islands and simplifies shapes with mapshaper,
4. picks a label point guaranteed to be inside each region (used for markers),
5. scores every flag's nicheness from `tools/nicheness.json` and ranks all flags,
6. writes compact JSON to `flaggapp/assets/packs/` plus `catalog.json`, `basemap.json`
   and `niche.json` (every flag's score and rank, for stats), removes packs whose manifest
   is gone, and writes the import tables in `flaggapp/src/data/generated/` (Metro can only
   bundle files the app `require()`s by name),
7. prints a **gap report** (missing boundary, missing flag, label outside shape) and exits
   non-zero if anything needs fixing.

### Worldwide subnational packs

`generate_world_manifests.py` compares Natural Earth's admin-1 codes for every country with
the subdivision flags in amckenna41/iso3166-flags. When at least 60% of a country's regions
have a flag, it writes `tools/manifests/<cc>-<units>.json` (marked `"generated": true`) and
puts the pack in the catalogue section for its continent. Corrections found while reviewing
the flags live in its `ADJUSTMENTS` table (renamed codes, merged units, broken images,
pack notes). `SKIP` and `COMING_SOON` list countries whose boundaries or flags don't
line up yet. Hand-written manifests are never overwritten.

### Historical packs

`former-countries.json` uses `"source": "composite"`: each region is assembled from today's
country boundaries (e.g. Czechoslovakia = CZ + SK), or given a marker `point` where the
former state overlaps a current one. Flags come from the ISO 3166-3 folder of
amckenna41/iso3166-flags.

### Packs without a map (`tools/harvest/`)

Packs of flags that don't belong on a map (pirate flags, signal flags, royal and
presidential standards, peoples, empires, flags by design…) are curated lists in
`tools/harvest/*.json`. `harvest_flags.py` turns each list into a manifest with
`"source": "none"` (no map; the "find on map" quiz is skipped) and downloads the flags:

```sh
cd tools
python3 harvest_flags.py                 # every list (or name some: pirate-flags empires)
python3 build_packs.py && npm run flags && python3 build_packs.py
```

Each list item names its flag by Wikipedia article (`wiki`, read through Wikidata's flag
image, P41, or another `prop`), Wikidata item (`qid`), Commons file (`file`, or several
guesses in `files`), or reuses a flag the app already has (`asset`). A place that already
has a flag in a map pack (matched by Wikidata ID) reuses that image. Files come from
Wikimedia Commons as 500px thumbnails, as Wikimedia asks of bulk clients; everything is
cached in `tools/.cache/`, so a re-run only fetches what's new. Wikimedia rate-limits
shared networks (like cloud build machines) heavily; on a home connection a full run
takes a few minutes. The script prints each flag it couldn't find, so its list entry can
be fixed or dropped.

### Adding a pack

Create `tools/manifests/<id>.json`, add `{ "id": "<id>" }` to the right section in
`tools/catalog.json`, and give the pack a nicheness score in `tools/nicheness.json` (the
gap report reminds you). For example, German states:

```json
{
  "id": "de-states",
  "title": "Germany — States",
  "subtitle": "16 Länder",
  "category": "subnational",
  "country": "DE",
  "source": "ne_10m_admin_1_states_provinces",
  "country_filter": "DE",
  "simplify": "6%",
  "minIslandKm2": 100,
  "precision": 3,
  "markerKm2": 2000,
  "flags": "wikidata",
  "ignoredWords": ["state", "land"],
  "famous": ["DE-BY", "DE-BE", "DE-HH"],
  "overrides": { "DE-BY": { "aliases": ["Bavaria", "Bayern"] } }
}
```

| Field | Meaning |
| --- | --- |
| `source` | Natural Earth layer (`ne_50m_admin_0_countries`, `ne_10m_admin_1_states_provinces`, …) |
| `folder` | Folder for this pack's flag images, e.g. `GermanStates` |
| `regions` / `country_filter` | Explicit ISO codes (or Wikidata IDs), or every admin-1 region of a country |
| `codeMap`, `groupBy` + `groupMap` | Rename outdated Natural Earth codes, or merge finer units into the level you want (e.g. Italian provinces → regions) |
| `absorbTypes`, `reassign`, `extraCodes`, `exclude` | Fix-ups for Natural Earth quirks (see `select_admin1` in `build_packs.py`) |
| `matchNames` | Match flags by name when codes have changed |
| `simplify`, `minIslandKm2`, `precision` | Geometry size vs. detail |
| `markerKm2` | Regions smaller than this also get a tappable marker |
| `flags` | `bundled` (country flags), `subdivision` (subdivision flags, Wikidata as fallback) or `wikidata` |
| `famous` / `obscure` | Difficulty tags (default: medium) |
| `overrides` | Per-region `name`, `aliases`, `note`, `flag`, `difficulty`, `id` |
| `extras` | Regions with no polygon at this scale, given as a `point` |
| `ignoredWords` | Words the typing mode ignores, e.g. "Prefecture" |

**Flags** are bundled as PNGs in one folder per pack, named after the place in
PascalCase: `Flags/Countries/AntiguaAndBarbuda.png`, `Flags/GermanStates/Bavaria.png`,
`Flags/JapanesePrefectures/Tokyo.png`. The pipeline reports an error if two different flags
would get the same name, and `flags_needed.txt` maps each source URL to its file.

- Countries and territories: [hampusborgos/country-flags](https://github.com/hampusborgos/country-flags)
  (public domain, real aspect ratios).
- Subdivisions: [amckenna41/iso3166-flags](https://github.com/amckenna41/iso3166-flags),
  matched by ISO 3166-2 code.
- Anything missing from both falls back to Wikidata: the app looks up the region's
  current *flag image* (P41), downloads it from Wikimedia Commons and caches it. That's
  currently 7 Norwegian counties (created in the 2024 reform) plus Somaliland and
  Northern Cyprus.

Both collections come from Wikimedia Commons, where licences vary by file, so check them
before shipping a paid pack.

**Checking flags.** Every bundled flag was reviewed by eye on labelled contact sheets and
cross-checked against [fonttools/region-flags](https://github.com/fonttools/region-flags)
and [lipis/flag-icons](https://github.com/lipis/flag-icons). Collections sometimes put the
parent country's flag on a territory, so `npm run flags` also lists near-identical flags that
belong to different places. Corrections live in the manifests as per-region overrides:

| Override | Use |
| --- | --- |
| `flagUrl` | Take the flag from another collection, or from a hand-made SVG in `tools/flags/` |
| `excludeFromQuiz` | Region officially uses another place's flag (e.g. Saint Martin → France) |
| `note` | Shown on the region's detail sheet, e.g. "the local flag is shown" |
| `flagNote` (pack) | Caveat for a whole pack, e.g. divisions with no official flags |

## Project layout

```
flaggapp/                 the Expo app
  app.json, app.config.ts app config (bundle ID, plugins, privacy manifest, EAS project)
  eas.json                EAS build profiles (preview, production)
  .env.example            settings to copy into .env (Apple sign-in switch, Firebase, Google)
  plugins/                config plugin that drops Sign in with Apple for free Apple accounts
  targets/widget/         Flag of the Day widget (SwiftUI/WidgetKit) and its flag data
  store/                  StoreKit test file for trying purchases in Xcode
  assets/packs/           pack JSON, catalog, nicheness index (generated by tools/)
  assets/flags/           2,197 bundled flag PNGs, one folder per pack (generated by tools/)
  src/app/                screens (Expo Router): tabs (Today, Learn, Atlas, Shelf), You,
                          onboarding, pack and section pages, quiz, flashcards, paywall,
                          flag pages, share
  src/components/         map (SVG with pinch/pan/tap), flag images, specimens and depth
                          tags, brand mark, UI kit
  src/lib/                app logic with no UI: answer matching, spaced repetition, quizzes,
                          daily challenge, streaks, achievements, nicheness, map geometry,
                          the shelf and depth, the Atlas's zoom levels, specimens
                          (tinctures, proportions, lookalikes, places), niches
  src/services/           Firebase sign-in and sync, purchases, reminders, remote flags
  src/state/              saved progress (zustand + AsyncStorage) and shared hooks
  src/data/               pack loading; generated/ holds the asset import tables
docs/                     setup guide (Xcode), App Store guide and screenshots, privacy policy
tools/                    content pipeline (manifests, build_packs.py, rasterize_flags.mjs,
                          flag_signatures.mjs, widget_data.mjs, make_icons.mjs)
firestore.rules           Firestore security rules for synced data
```

The first version of the app was written in SwiftUI; it was replaced by this Expo app and
remains in the git history (commit `42e38f4`).

## Next steps

- **Historical packs**: Soviet & Yugoslav Republics and Empires & Kingdoms are planned; their
  flags come from Wikimedia Commons, which needs a machine that Wikimedia doesn't rate-limit
  (run `npm run flags` in `tools/` after adding the manifests).
- **Coming-soon packs**: the remaining historical packs (Soviet and Yugoslav republics,
  Japanese han, Holy Roman Empire states, …) need a flag source and, for most, historical
  boundaries. Countries listed as *Coming soon* in the subnational sections need either
  updated boundaries or flags.
- **Flag licences**: check the Wikimedia Commons licence of each subdivision flag before
  shipping the paid packs.
- **Fictional flags** (films, TV, books): most are owned by their studios (Star Wars is
  Lucasfilm's, Gotham City is DC's, Wadiya is Paramount's), and Apple rejects apps that use
  others' intellectual property without permission (guideline 5.2). Only public-domain or
  licensed ones could be added.
- **Polish**: localisation, an iPad layout, more accessibility work on the map modes.

## Data & licences

- Boundaries: [Natural Earth](https://www.naturalearthdata.com), public domain.
- Country/territory flags: hampusborgos/country-flags (public domain, from Wikimedia Commons).
- Subdivision flags: amckenna41/iso3166-flags (MIT-licensed collection of Wikimedia Commons
  files; licences vary per file), plus a few from Wikimedia Commons via Wikidata.
- Disputed territories follow Natural Earth's de facto boundaries; showing a territory or
  flag is not an endorsement of any claim.
