# FlagApp

An iOS app for learning flags on a map — from countries of the world down to niche
packs like Japanese prefectures, overseas territories and partially recognised states.

Built with SwiftUI, MapKit and SwiftData (iOS 17+). Sign-in uses Firebase Authentication
(Apple, Google, email).

## What's in this first version

**Map packs** (built from open data by the pipeline in `tools/`):

| Pack | Regions | Flags |
| --- | --- | --- |
| Countries of the World | 195 (UN members + observers) | bundled |
| Territories & Special Regions | 42 (BOTs, crown dependencies, SARs, …) | bundled |
| Partially Recognised & De Facto States | 5 | bundled + Wikidata |
| Japan — Prefectures | 47 | Wikidata → Commons |
| United States — States | 51 | Wikidata → Commons |
| Canada — Provinces & Territories | 13 | Wikidata → Commons |

Everything else in the taxonomy (historical, organisations, heads of state, bonus …) is
listed in the catalogue as *Coming soon* so the structure is there to fill in.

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

## Getting started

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
python3 build_packs.py      # all packs, or e.g. `python3 build_packs.py jp-prefectures`
npm run flags               # render bundled flags listed in flags_needed.txt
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
| `regions` / `country_filter` | Explicit ISO codes (or Wikidata IDs), or every admin-1 region of a country |
| `simplify`, `minIslandKm2`, `precision` | Geometry size vs. detail |
| `markerKm2` | Regions smaller than this also get a tappable marker |
| `flags` | `bundled` (PNG in the app) or `wikidata` (resolved at runtime and cached) |
| `famous` / `obscure` | Difficulty tags (default: medium) |
| `overrides` | Per-region `name`, `aliases`, `note`, `flag`, `difficulty`, `id` |
| `extras` | Regions with no polygon at this scale, given as a `point` |
| `ignoredWords` | Words the typing mode ignores, e.g. "Prefecture" |

**Flags.** Countries and territories are bundled from
[hampusborgos/country-flags](https://github.com/hampusborgos/country-flags) (public domain,
real aspect ratios). Bundled flag files are named after the place in PascalCase, from the
region's display name (`AntiguaAndBarbuda.png`, `CoteDIvoire.png`); the pipeline reports
an error if two different flags would get the same name. `flags_needed.txt` maps each
source code to its file name. Subnational flags use each region's Wikidata ID: the app looks up the
current *flag image* (P41), downloads a PNG thumbnail from Wikimedia Commons, and caches
both on disk. Licences on Commons vary, so check them before shipping a paid pack.

## Project layout

```
FlagApp/
  App/          app entry point and tab bar
  Auth/         Firebase auth service (Apple, Google, email)
  Learning/     game modes, quiz session, answer matching, spaced repetition
  Models/       pack/region data and SwiftData models
  Services/     pack loading, map geometry + hit-testing, flag image loading
  Views/        Packs, Quiz, Map, Favourites, Account, shared components
  Resources/    Packs/*.json, Flags/*.png, asset catalogue
FlagAppTests/   unit tests
tools/          content pipeline (manifests, build_packs.py, rasterize_flags.mjs)
project.yml     XcodeGen project definition
```

## Next steps

- **Sync per account**: store favourites and review progress in Firestore under the
  signed-in user's ID, so they follow the user across devices (currently on-device only).
- **More packs**: German states, Swiss cantons, Australian states, Brazilian and Indian
  states are each one manifest away. Historical and organisation packs need a source
  other than Natural Earth for boundaries (or no map, using quiz modes only).
- **Offline subnational flags**: add a pipeline step that downloads the Commons flags
  for a pack and bundles them, instead of fetching on first view.
- **Sign in with Apple token revocation** on account deletion (App Store guideline 5.1.1(v)).
- **Monetisation**: StoreKit 2 one-off unlock or per-pack purchases for niche packs.
- **Polish**: localisation, iPad layout, widgets/streak reminders, more accessibility
  work on the map modes.

## Data & licences

- Boundaries: [Natural Earth](https://www.naturalearthdata.com), public domain.
- Country/territory flags: hampusborgos/country-flags (public domain, from Wikimedia Commons).
- Subnational flags: Wikimedia Commons via Wikidata (licences vary per file).
- Disputed territories follow Natural Earth's de facto boundaries; showing a territory or
  flag is not an endorsement of any claim.
