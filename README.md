# FlagApp

An iOS app for learning flags on a map — from countries of the world down to niche
packs like Japanese prefectures, overseas territories and partially recognised states.

Built with SwiftUI, MapKit and SwiftData (iOS 17+). Sign-in uses Firebase Authentication
(Apple, Google, email).

## What's in the app

<!-- packs:start -->
**Map packs**: 94 packs and 2,224 flags to learn, built from open data by the
pipeline in `tools/`. Flag images live in one folder per pack under `FlagApp/Resources/Flags/`.

**Current National**

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Countries of the World | 195 | `Countries` |
| Territories & Special Regions | 42 | `Territories` |
| Partially Recognised & De Facto States | 5 | `PartiallyRecognised` |

*Coming soon:* Crown Dependencies & SARs, Autonomous Regions, Antarctic Flags.

<details><summary><b>Subnational — Europe: 35 packs, 920 regions</b></summary>

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Albania — Counties | 12 | `AlbanianCounties` |
| Andorra — Parishes | 7 | `AndorranParishes` |
| Austria — States | 9 | `AustrianStates` |
| Belarus — Regions | 7 | `BelarusianRegions` |
| Belgium — Provinces | 11 | `BelgianProvinces` |
| Croatia — Counties | 21 | `CroatianCounties` |
| Czechia — Regions | 14 | `CzechRegions` |
| Denmark — Regions | 5 | `DanishRegions` |
| Estonia — Counties | 15 | `EstonianCounties` |
| Finland — Regions | 18 | `FinnishRegions` |
| France — Regions | 18 | `FrenchRegions` |
| Germany — States | 16 | `GermanStates` |
| Hungary — Counties | 20 | `HungarianCounties` |
| Ireland — Provinces | 4 | `IrishProvinces` |
| Italy — Regions | 20 | `ItalianRegions` |
| Liechtenstein — Municipalities | 11 | `LiechtensteinMunicipalities` |
| Lithuania — Counties | 10 | `LithuanianCounties` |
| Malta — Local Councils | 68 | `MalteseLocalCouncils` |
| Moldova — Districts | 36 | `MoldovanDistricts` |
| Montenegro — Municipalities | 21 | `MontenegrinMunicipalities` |
| Netherlands — Provinces | 15 | `DutchProvinces` |
| North Macedonia — Municipalities | 80 | `NorthMacedonianMunicipalities` |
| Norway — Counties | 15 | `NorwegianCounties` |
| Poland — Voivodeships | 16 | `PolishVoivodeships` |
| Portugal — Districts | 20 | `PortugueseDistricts` |
| Romania — Counties | 42 | `RomanianCounties` |
| Russia — Federal Subjects | 83 | `RussianFederalSubjects` |
| San Marino — Castelli | 9 | `SanMarineseCastelli` |
| Slovakia — Regions | 8 | `SlovakRegions` |
| Slovenia — Municipalities | 192 | `SlovenianMunicipalities` |
| Spain — Autonomous Communities | 19 | `SpanishAutonomousCommunities` |
| Sweden — Counties | 21 | `SwedishCounties` |
| Switzerland — Cantons | 26 | `SwissCantons` |
| Ukraine — Oblasts | 27 | `UkrainianOblasts` |
| United Kingdom — Countries | 4 | `UKCountries` |

*Coming soon:* Bosnia and Herzegovina — Entities & Cantons, Bulgaria — Provinces, Cyprus — Districts, Greece — Regions, Iceland — Regions, Latvia — Municipalities, Luxembourg — Cantons, Serbia — Districts, United Kingdom — Counties.

</details>

<details><summary><b>Subnational — North America: 10 packs, 202 regions</b></summary>

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Canada — Provinces & Territories | 13 | `CanadianProvinces` |
| Costa Rica — Provinces | 7 | `CostaRicaProvinces` |
| El Salvador — Departments | 14 | `ElSalvadorDepartments` |
| Guatemala — Departments | 22 | `GuatemalaDepartments` |
| Honduras — Departments | 18 | `HondurasDepartments` |
| Mexico — States | 32 | `MexicoStates` |
| Nicaragua — Departments & Autonomous Regions | 17 | `NicaraguaDepartments` |
| Panama — Provinces & Indigenous Regions | 12 | `PanamaProvinces` |
| Trinidad and Tobago — Regions & Boroughs | 16 | `TrinidadAndTobagoRegions` |
| United States — States | 51 | `USStates` |

*Coming soon:* US — City Flags.

</details>

<details><summary><b>Subnational — South America: 11 packs, 229 regions</b></summary>

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Argentina — Provinces | 24 | `ArgentinaProvinces` |
| Bolivia — Departments | 9 | `BoliviaDepartments` |
| Brazil — States | 27 | `BrazilStates` |
| Chile — Regions | 16 | `ChileRegions` |
| Colombia — Departments | 32 | `ColombiaDepartments` |
| Ecuador — Provinces | 24 | `EcuadorProvinces` |
| Guyana — Regions | 10 | `GuyanaRegions` |
| Paraguay — Departments | 18 | `ParaguayDepartments` |
| Peru — Regions | 25 | `PeruRegions` |
| Uruguay — Departments | 19 | `UruguayDepartments` |
| Venezuela — States | 25 | `VenezuelaStates` |

</details>

<details><summary><b>Subnational — Asia: 15 packs, 374 regions</b></summary>

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Bahrain — Governorates | 4 | `BahrainGovernorates` |
| Georgia — Regions & Autonomous Republics | 12 | `GeorgiaRegions` |
| Indonesia — Provinces | 33 | `IndonesiaProvinces` |
| Japan — Prefectures | 47 | `JapanesePrefectures` |
| Kyrgyzstan — Regions | 8 | `KyrgyzstanRegions` |
| Malaysia — States & Federal Territories | 16 | `MalaysiaStates` |
| Mongolia — Provinces | 22 | `MongoliaProvinces` |
| Myanmar — Regions & States | 14 | `MyanmarRegions` |
| Pakistan — Provinces & Territories | 7 | `PakistanProvinces` |
| Philippines — Provinces | 80 | `PhilippinesProvinces` |
| South Korea — Provinces & Cities | 17 | `SouthKoreaProvinces` |
| Sri Lanka — Provinces | 9 | `SriLankaProvinces` |
| Taiwan — Counties & Cities | 21 | `TaiwanCounties` |
| Thailand — Provinces | 77 | `ThailandProvinces` |
| United Arab Emirates — Emirates | 7 | `UnitedArabEmiratesEmirates` |

*Coming soon:* India — Subdivisions, China — Subdivisions, Turkey — Subdivisions, Iraq — Subdivisions, Vietnam — Subdivisions, Iran — Subdivisions.

</details>

<details><summary><b>Subnational — Africa: 12 packs, 173 regions</b></summary>

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Cabo Verde — Municipalities | 22 | `CaboVerdeMunicipalities` |
| Comoros — Islands | 3 | `ComorosIslands` |
| Egypt — Governorates | 27 | `EgyptGovernorates` |
| Ethiopia — Regional States & Administrations | 11 | `EthiopiaRegionalStates` |
| Gabon — Provinces | 9 | `GabonProvinces` |
| Liberia — Counties | 13 | `LiberiaCounties` |
| Nigeria — States | 37 | `NigeriaStates` |
| Saint Helena, Ascension and Tristan da Cunha — Parts | 3 | `SaintHelenaParts` |
| Somalia — Regions | 13 | `SomaliaRegions` |
| South Africa — Provinces | 9 | `SouthAfricaProvinces` |
| South Sudan — States | 10 | `SouthSudanStates` |
| Sudan — States | 16 | `SudanStates` |

*Coming soon:* Kenya — Subdivisions, Ghana — Subdivisions.

</details>

<details><summary><b>Subnational — Oceania: 7 packs, 66 regions</b></summary>

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Australia — States & Territories | 8 | `AustraliaStates` |
| Federated States of Micronesia — States | 4 | `FederatedStatesOfMicronesiaStates` |
| Palau — States | 16 | `PalauStates` |
| Papua New Guinea — Provinces | 20 | `PapuaNewGuineaProvinces` |
| Solomon Islands — Provinces | 9 | `SolomonIslandsProvinces` |
| Vanuatu — Provinces | 6 | `VanuatuProvinces` |
| Wallis and Futuna — Kingdoms | 3 | `WallisAndFutunaKingdoms` |

</details>

<details><summary><b>Historical: 1 pack, 18 regions</b></summary>

| Pack | Regions | Flag folder |
| --- | --- | --- |
| Former Countries | 18 | `FormerCountries` |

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

**Favourites**: star any flag (in grids, detail sheets, quiz feedback or results). The
Favourites tab groups them by pack with a *Practise* button for each.

**Accounts**: Sign in with Apple, Google, or email/password (with password reset and
account deletion). Signing in is optional; the whole app works as a guest.

**Map style**: an "atlas" look. The Apple base map is covered so its place names
can't give answers away, with a coarse land layer underneath for context.

**Flashcards** (*Study* on any pack): see the flag, flip the card, and grade yourself
Again / Hard / Good / Easy. Grades feed the same spaced-repetition schedule as quizzes.

**Daily challenge, streaks and reminders**: ten flags a day, the same for everyone,
from a rotating game mode. Any practice counts towards the daily streak. An optional
reminder (Account → Reminders) fires at a time you pick, and skips days you've already
practised.

**Achievements and sharing**: 23 badges (first quiz, streaks, packs completed, sprint
scores, …) on the Progress tab. *Share* renders your mastery map as an image.

**Flag of the Day**: a widget (small and medium home screen, and two Lock Screen sizes) plus a card on the Learn
tab. Tapping it opens that flag in the app.

**Sync**: when signed in, favourites, review progress, quiz history and achievements sync
through Firestore and merge with what's already on the device. Rules are in
`firestore.rules`.

**Payments**: StoreKit 2, one non-consumable purchase (`com.julesherve.flagapp.allpacks`)
unlocks every pack. Free packs: Countries of the World, Territories & Special Regions and
United States — States. The daily challenge, flag of the
day and favourites work for everyone. A local `FlagApp.storekit` file makes purchases
testable in the simulator.

**App Store paperwork**: `docs/app-store.md` (setup checklist, in-app purchase, privacy
label, review notes, listing copy, screenshots) and `docs/privacy-policy.md`.

## Getting started

For a full walkthrough (build, testing checklist, Firebase, purchases, TestFlight) see
[docs/setup-guide.md](docs/setup-guide.md).

Requirements: a Mac with Xcode 16 or later, and [XcodeGen](https://github.com/yonaskolb/XcodeGen).

```sh
brew install xcodegen
xcodegen generate        # creates FlagApp.xcodeproj from project.yml
open FlagApp.xcodeproj
```

In Xcode, select the **FlagApp** target → *Signing & Capabilities* → choose your team
(or set `DEVELOPMENT_TEAM` in `project.yml`), then run on a simulator or device.
Swift Package Manager will fetch Firebase and GoogleSignIn on first build.

Re-run `xcodegen generate` whenever you add or remove files.

> **Heads-up:** this first version was written without access to a Mac, so it hasn't
> been compiled yet. Expect a few small build errors on first open; they should be
> quick to fix. The non-UI logic (answer matching, spaced repetition, question picking,
> quiz flow, pack data) is covered by unit tests in `FlagAppTests/` (⌘U).

## Setting up sign-in (Firebase)

The app runs without this; the Account tab will say sign-in isn't set up yet.

1. Create a project at <https://console.firebase.google.com> and add an **iOS app** with
   bundle ID `com.julesherve.flagapp` (or whatever you set in `project.yml`).
2. Download `GoogleService-Info.plist` and put it in `FlagApp/` (it's git-ignored).
3. In Firebase → *Authentication* → *Sign-in method*, enable:
   - **Email/Password**
   - **Google**
   - **Apple** (also needs the *Sign in with Apple* capability, which requires a paid
     Apple Developer account; the entitlement is already in `project.yml`)
4. Copy `REVERSED_CLIENT_ID` from the plist into `GOOGLE_REVERSED_CLIENT_ID` in
   `project.yml` (Google redirects back to the app through this URL scheme).
5. Run `xcodegen generate` again.

## Content pipeline (`tools/`)

Packs are generated from open data, not hand-drawn:

```sh
cd tools
npm install                 # mapshaper (geometry) + sharp (SVG → PNG)
python3 generate_world_manifests.py   # regenerate the per-country subnational manifests
python3 build_packs.py      # all packs, or e.g. `python3 build_packs.py jp-prefectures`
npm run flags               # download + render the flags in flags_needed.txt (removes unused ones)
python3 build_packs.py      # re-run so the gap report sees the new flags
```

`build_packs.py`:

1. downloads Natural Earth boundaries (public domain) into `tools/.cache/`,
2. selects the regions listed in each `tools/manifests/*.json`,
3. drops tiny islands and simplifies shapes with mapshaper,
4. picks a label point guaranteed to be inside each region (used for markers),
5. writes compact JSON to `FlagApp/Resources/Packs/` plus `catalog.json` and `basemap.json`,
6. prints a **gap report** (missing boundary, missing flag, label outside shape) and exits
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

### Adding a pack

Create `tools/manifests/<id>.json` and add `{ "id": "<id>" }` to the right section in
`tools/catalog.json`. For example, German states:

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
FlagApp/
  App/          app entry point and tab bar
  Auth/         Firebase auth service (Apple, Google, email)
  Learning/     game modes, quiz session, answer matching, spaced repetition
  Models/       pack/region data and SwiftData models
  Services/     pack loading, map geometry, flag images, sync, reminders, activity
  Store/        StoreKit 2 purchases and paywall
  Views/        Packs, Today, Quiz, Study, Map, Progress, Favourites, Account
  Resources/    Packs/*.json, Flags/*.png, asset catalogue
FlagWidget/     Flag of the Day widget extension
Shared/         code shared by the app and the widget
FlagAppTests/   unit tests
docs/           App Store guide and privacy policy
tools/          content pipeline (manifests, build_packs.py, rasterize_flags.mjs)
project.yml     XcodeGen project definition
```

## Next steps

- **Compile and test on a Mac** (see the heads-up above).
- **Coming-soon packs**: the remaining historical packs (Soviet and Yugoslav republics,
  Japanese han, Holy Roman Empire states, …) need a flag source and, for most, historical
  boundaries. Countries listed as *Coming soon* in the subnational sections need either
  updated boundaries or flags.
- **Flag licences**: check the Wikimedia Commons licence of each subdivision flag before
  shipping the paid packs.
- **Polish**: localisation, an iPad layout, more accessibility work on the map modes.

## Data & licences

- Boundaries: [Natural Earth](https://www.naturalearthdata.com), public domain.
- Country/territory flags: hampusborgos/country-flags (public domain, from Wikimedia Commons).
- Subdivision flags: amckenna41/iso3166-flags (MIT-licensed collection of Wikimedia Commons
  files; licences vary per file), plus a few from Wikimedia Commons via Wikidata.
- Disputed territories follow Natural Earth's de facto boundaries; showing a territory or
  flag is not an endorsement of any claim.
