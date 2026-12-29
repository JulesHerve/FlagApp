# Flag Hunter

![Flag Hunter](docs/linkedin/flag-hunter-dark.png)

**A flag-learning app for iPhone and Android.** React Native (Expo) · TypeScript · Firebase ·
SwiftUI widgets · a Python content pipeline.

A flag app for people who've moved past the famous ones: learn over 3,000 flags, from
countries of the world down to Japanese prefectures and Slovenian municipalities, plus
pirate flags, royal and presidential standards, empires, micronations, signal flags and
flags of peoples. Keep your favourites and a daily streak, and play with friends: a weekly
leaderboard, duels and private leagues. It's completely free: no ads and nothing to unlock.
Every flag is ranked by its depth: how niche it is.

**Design**: the *Flag Hunter* identity: the Planet Earth flag in Or for the mark, one accent (Or
`#FFD21E`) with Sable `#141312`, Paper, White and three greys, and Bricolage Grotesque
throughout (see *Design system* below). Flags are shown as catalogue specimens with a notched depth tag. Today's specimen, the share image and
the widget put the flag on a *colour field*: its own main colour, with white or ink text.

**On iPhone the frame is native**, following Apple's Human Interface Guidelines: the system
tab bar (it shrinks while you scroll down), navigation bars on the pages you open from
a tab, ✕ and ✓ buttons in sheets, and
long-press previews with a menu on packs. Built with Xcode 26 or later, these are drawn in
**Liquid Glass**, as are the controls that float over content (the map's zoom buttons, the
quiz's top bar, via `expo-glass-effect`), and on iOS 26 the app's own buttons, filter chips
and the round share button (prominent ones tinted Or). Content itself (cards, flags, answer
buttons) keeps the Flag Hunter look and Bricolage everywhere. Each tab's first page starts with the same yellow bar
(Sable with yellow text in dark mode): title and buttons on one line, and Learn's search box
(`TabScreen` in `src/components/TabTitle.tsx`). Android and the web keep the custom tab bar. The switch is `src/lib/nativeChrome.ts`; the pieces are `src/app/(tabs)/_layout.tsx`
(tab bar), `src/components/navigation.ts` (bars), `src/components/SheetButtons.tsx` and
`src/components/Glass.tsx`.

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
open ios/FlagHunter.xcworkspace     # set your Team for both targets, then press Run
```

## What's in the app

<!-- packs:start -->
**120 packs and 3,689 flags** (3,516 distinct ranked flags), built from open data by the pipeline in `tools/`. Flag images live in one folder per pack under `flaggapp/assets/flags/`. Packs marked *no map* are quizzed without the Find on Map mode. Packs planned but not built yet are listed in [docs/planned-packs.md](docs/planned-packs.md).

<details><summary><b>Current National: 4 packs, 259 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Countries of the World | 195 | Known | `Countries` |
| Territories & Special Regions | 45 | Regional | `Countries`, `Territories` |
| Partially Recognised & De Facto States | 5 | Regional | `Disputed`, `PartiallyRecognised` |
| Antarctic Flags *(no map)* | 14 | Deep cut | `Antarctic`, `ArgentinaProvinces` … |

*Coming soon:* Crown Dependencies & SARs, Autonomous Regions.

</details>

<details><summary><b>Subnational — Europe: 40 packs, 1,121 flags</b></summary>

| Pack | Flags | Level | Flag folder |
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
| Moldova — Districts | 37 | Singular | `Breakaway`, `MoldovanDistricts` |
| Montenegro — Municipalities | 24 | Deep cut | `MontenegrinMunicipalities` |
| Netherlands — Provinces | 15 | Niche | `DutchProvinces` |
| North Macedonia — Municipalities | 80 | Singular | `NorthMacedonianMunicipalities` |
| Norway — Counties | 15 | Niche | `NorwegianCounties` |
| Poland — Voivodeships | 16 | Niche | `PolishVoivodeships` |
| Portugal — Districts | 20 | Niche | `PortugueseDistricts` |
| Romania — Counties | 42 | Deep cut | `RomanianCounties` |
| Russia — Federal Subjects | 83 | Niche | `Peoples`, `RussianFederalSubjects` |
| San Marino — Castelli | 9 | Singular | `SanMarineseCastelli` |
| Slovakia — Regions | 8 | Deep cut | `SlovakRegions` |
| Slovenia — Municipalities | 212 | Singular | `SlovenianMunicipalities` |
| Spain — Autonomous Communities | 19 | Regional | `SpanishAutonomousCommunities` |
| Sweden — Counties | 21 | Niche | `SwedishCounties` |
| Switzerland — Cantons | 26 | Regional | `SwissCantons` |
| Ukraine — Oblasts | 27 | Niche | `UkrainianOblasts` |
| United Kingdom — Countries | 4 | Known | `UKCountries` |
| Bosnia and Herzegovina — Entities & Cantons *(no map)* | 12 | Deep cut | `BosniaCantons`, `Breakaway` |
| Latvia — Municipalities *(no map)* | 43 | Singular | `LatviaMunicipalities` |
| Serbia — Cities & Municipalities *(no map)* | 41 | Deep cut | `SerbiaCities` |
| United Kingdom — Counties *(no map)* | 60 | Niche | `UKCounties` |
| Channel Islands Parishes *(no map)* | 21 | Deep cut | `ChannelIslands`, `Territories` |

*Coming soon:* Bulgaria — Provinces, Cyprus — Districts, Greece — Regions, Iceland — Regions, Luxembourg — Cantons.

</details>

<details><summary><b>Subnational — North America: 10 packs, 203 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Canada — Provinces & Territories | 13 | Regional | `CanadianProvinces` |
| Costa Rica — Provinces | 7 | Deep cut | `CostaRicaProvinces`, `EcuadorProvinces` |
| El Salvador — Departments | 14 | Deep cut | `ElSalvadorDepartments` |
| Guatemala — Departments | 22 | Deep cut | `GuatemalaDepartments` |
| Honduras — Departments | 18 | Deep cut | `HondurasDepartments` |
| Mexico — States | 32 | Niche | `MexicoStates` |
| Nicaragua — Departments & Autonomous Regions | 17 | Deep cut | `NicaraguaDepartments` |
| Panama — Provinces & Indigenous Regions | 14 | Deep cut | `ColombiaDepartments`, `PanamaProvinces` |
| Trinidad and Tobago — Regions & Boroughs | 15 | Deep cut | `TrinidadAndTobagoRegions` |
| United States — States | 51 | Known | `USStates` |

*Coming soon:* US — City Flags.

</details>

<details><summary><b>Subnational — South America: 11 packs, 229 flags</b></summary>

| Pack | Flags | Level | Flag folder |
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

<details><summary><b>Subnational — Asia: 15 packs, 384 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Bahrain — Governorates | 4 | Deep cut | `BahrainGovernorates` |
| Georgia — Regions & Autonomous Republics | 12 | Deep cut | `Disputed`, `GeorgiaRegions` |
| Indonesia — Provinces | 38 | Niche | `IndonesiaProvinces` |
| Japan — Prefectures | 47 | Regional | `JapanesePrefectures` |
| Kyrgyzstan — Regions | 8 | Deep cut | `KyrgyzstanRegions` |
| Malaysia — States & Federal Territories | 16 | Niche | `MalaysiaStates` |
| Mongolia — Provinces | 22 | Deep cut | `MongoliaProvinces` |
| Myanmar — Regions & States | 14 | Deep cut | `MyanmarRegions` |
| Pakistan — Provinces & Territories | 7 | Niche | `PakistanProvinces` |
| Philippines — Provinces | 84 | Deep cut | `PhilippinesProvinces` |
| South Korea — Provinces & Cities | 17 | Niche | `SouthKoreaProvinces` |
| Sri Lanka — Provinces | 9 | Deep cut | `SriLankaProvinces` |
| Taiwan — Counties & Cities | 22 | Deep cut | `TaiwanCounties` |
| Thailand — Provinces | 77 | Deep cut | `ThailandProvinces` |
| United Arab Emirates — Emirates | 7 | Niche | `UnitedArabEmiratesEmirates` |

*Coming soon:* India — Subdivisions, China — Subdivisions, Turkey — Subdivisions, Iraq — Subdivisions, Vietnam — Subdivisions, Iran — Subdivisions.

</details>

<details><summary><b>Subnational — Africa: 12 packs, 224 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Cabo Verde — Municipalities | 22 | Singular | `CaboVerdeMunicipalities` |
| Comoros — Islands | 3 | Deep cut | `ComorosIslands` |
| Egypt — Governorates | 27 | Deep cut | `EgyptGovernorates` |
| Ethiopia — Regional States & Administrations | 14 | Deep cut | `EthiopiaRegionalStates` |
| Gabon — Provinces | 9 | Deep cut | `GabonProvinces` |
| Liberia — Counties | 15 | Deep cut | `LiberiaCounties` |
| Nigeria — States | 37 | Deep cut | `NigeriaStates` |
| Somalia — Regions | 13 | Deep cut | `SomaliaRegions` |
| South Africa — Provinces | 9 | Niche | `SouthAfricaProvinces` |
| South Sudan — States | 10 | Deep cut | `SouthSudanStates` |
| Sudan — States | 18 | Deep cut | `SudanStates` |
| Kenya — Counties *(no map)* | 47 | Deep cut | `KenyaCounties` |

*Coming soon:* Ghana — Subdivisions.

</details>

<details><summary><b>Subnational — Oceania: 7 packs, 69 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Australia — States & Territories | 8 | Regional | `AustraliaStates` |
| Federated States of Micronesia — States | 4 | Deep cut | `FederatedStatesOfMicronesiaStates` |
| Palau — States | 16 | Singular | `PalauStates` |
| Papua New Guinea — Provinces | 22 | Deep cut | `PapuaNewGuineaProvinces` |
| Solomon Islands — Provinces | 10 | Singular | `SolomonIslandsProvinces` |
| Vanuatu — Provinces | 6 | Deep cut | `VanuatuProvinces` |
| Wallis and Futuna — Kingdoms | 3 | Singular | `WallisAndFutunaKingdoms` |

</details>

<details><summary><b>Historical: 9 packs, 621 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Former Countries | 18 | Regional | `Countries`, `FormerCountries` … |
| Empires & Kingdoms *(no map)* | 146 | Niche | `Empires`, `HistoricalFlags` … |
| Historical Flags *(no map)* | 32 | Niche | `Empires`, `HistoricalFlags` … |
| Extinct States *(no map)* | 180 | Deep cut | `Breakaway`, `Colonial` … |
| Soviet & Yugoslav Republics *(no map)* | 22 | Niche | `SovietRepublics` |
| Japan — Han Domains *(no map)* | 29 | Singular | `HanDomains` |
| Holy Roman Empire States *(no map)* | 43 | Deep cut | `AustrianStates`, `Countries` … |
| Indian Princely States *(no map)* | 82 | Singular | `Empires`, `PrincelyStates` |
| Colonial & Imperial Flags *(no map)* | 69 | Niche | `Colonial`, `Empires` |

</details>

<details><summary><b>Peoples & Disputed Lands: 3 packs, 126 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Flags of Peoples *(no map)* | 50 | Niche | `Breakaway`, `Disputed` … |
| Disputed Territories *(no map)* | 26 | Regional | `Disputed`, `FrenchRegions` … |
| Breakaway Regions *(no map)* | 50 | Deep cut | `BosniaCantons`, `Breakaway` … |

</details>

<details><summary><b>Organisations & International: 4 packs, 209 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| International Bodies *(no map)* | 41 | Regional | `International` |
| Maritime Signal Flags *(no map)* | 41 | Niche | `SignalFlags` |
| Naval Ensigns *(no map)* | 68 | Niche | `Military`, `NavalEnsigns` |
| Military Flags *(no map)* | 59 | Niche | `Military` |

</details>

<details><summary><b>Heads of State: 3 packs, 184 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Royal Standards *(no map)* | 42 | Deep cut | `RoyalStandards` |
| Presidential Standards *(no map)* | 111 | Deep cut | `PresidentialStandards` |
| Former Presidential Standards *(no map)* | 31 | Deep cut | `FormerPresidentialStandards` |

</details>

<details><summary><b>Bonus: 2 packs, 60 flags</b></summary>

| Pack | Flags | Level | Flag folder |
| --- | --- | --- | --- |
| Micronations *(no map)* | 24 | Singular | `Antarctic`, `Micronations` |
| Pirate Flags *(no map)* | 36 | Niche | `Pirates` |

</details>
<!-- packs:end -->

**Depth** (nicheness) is the app's theme: every flag is ranked from the most famous to the most obscure.

- **Scores and ranks.** Each flag has a nicheness score from 0 (everyone has seen it) to
  100 (almost nobody has) and a rank among all distinct flags, from #1 (China) to the most
  obscure Slovenian municipality. A pack's score is set editorially in
  `tools/nicheness.json`. Within a pack, each flag moves up or down by how prominent its
  place is (Natural Earth label rank, population and area, plus the manifest's
  famous/obscure lists). Individual flags can be pinned there too (e.g. Texas).
- **Five levels**: Known (0–19), Regional (20–39), Niche (40–59), Deep cut (60–79) and
  Singular (80+). Each level has a heraldic accent colour; tags are sable, or gules for Deep cut and Singular.
- **Where it shows**:
  - depth tags ("REGIONAL · 41") on every flag card and specimen;
  - the Atlas's *How deep?* filter, and *Group by depth* for packs;
  - each flag's page (depth, rank, a five-step depth bar);
  - flashcards, and a sort-by-nicheness option on pack pages;
  - "your nichest answer" after each quiz;
  - your depth on Favourites.
- **Your depth** (You tab): flags you know at each level, the most niche flag you know,
  and a title from *Flag Curious* to *Singular*.
- **The daily challenge follows your level**: ten flags from across every pack, around your
  *daily depth* (three just below it, four at it, three just beyond, at most two per pack).
  Depth starts at 15 (Known) and moves after each daily: up to 4.5 points deeper for a
  perfect round, shallower below 70%. The results group the flags by pack, with *Practise* for
  each.
- **Achievements** for knowing 10 flags at each level, one of the 100 most niche flags
  (*Rarest of the Rare*), and 50 Singular flags (*Hipster*).

**Tabs**: tapping the tab you're on goes back one page at a time (a pack → its kind of
flag → Learn), and on a tab's first page scrolls to the top.

- **Today**: your streak (a flame and day count, display only), the flag of the day
  on its colour field (the same for everyone, and always Niche or deeper: a year of flags
  taken in turn from every pack, regardless of your own level) with its depth, ladder and "more niche than
  X%", *Add to favourites* and share, then the daily challenge (its Play button first) with the streak panel under it (current and
  best streak, the last seven days, the next streak goal), then *From your niches* (eight
  flags a day from the kinds of flag you follow), with **this week's leaderboard** just above it
  (the top five and your place; sign in and pick a name to join). The person button opens Account & settings;
  the trophy button opens **You** (streak, achievements and stats).
- **Learn**: *Browse*: every kind of flag (Countries; States, counties &
  towns; Islands; Historical; Peoples & disputed lands; Organisations & militaries; Heads of
  state; Bonus, with micronations, pirate flags and Antarctic flags), with three of its flags,
  its pack count, and a line along the divider showing how much of it you've learned. Each
  kind opens as its own page (with a back button in the bar) listing its packs in
  alphabetical order. Search (the
  system search bar on iPhone) finds flags and packs. Islands lists dependencies and their
  parts; island countries' divisions (Malta, Comoros, Palau…) are with other countries'.
- **A pack**: its level (just the word) beside your New / Learning / Familiar / Mastered
  counts, one *Learn* button (Flashcards or a game mode, then the length), notes, its flags
  (sort by name, nicheness or progress; tap the chosen sort again to flip it between
  ascending and descending), *Reset progress* and sources. Long-press a pack in a list (iPhone)
  for a preview and Play.
- **Atlas**: maps coloured by the flags you've learned, at three zoom levels: **Countries**
  (the world), **Regions** (a country's states, provinces or counties) and **Cities & towns**.
  Drag, pinch and tap places right on the page (the page holds still while a finger is on the
  map); a corner button opens the map full screen. Below each map: *Share map*, the flags you
  know (fanned out, unfolding like Favourites) and a button to learn the pack.
- **Favourites**: the flags you've added with *Add to favourites*: your depth on an Or card
  (counting up), the first six fanned out, *Unfold* for all of them (each on its own colour
  field; search, filter by depth), *Rarest flags you know* (the least-known
  flags you've got to Familiar or Mastered, from your answers) and progress by depth.
- **Social** (needs an account; `src/services/social.ts`, rules in `firestore.rules`):
  - **Display name**, from a wheel you spin (`src/components/NameWheel.tsx`, as often as you
    like). It picks from approved names (an adjective and a flag word, "Crimson Pennant"), so
    nothing rude reaches the leaderboard. The word
    lists are in `src/lib/social.ts` and `firestore.rules`, which refuses any other name; a test
    keeps them the same.
  - **Weekly leaderboard**: flags learned this week (a flag counts the first time it becomes
    Familiar, right twice in a row; each flag once whichever packs it's in). Weeks run Monday
    to Sunday in UTC. Everyone, or just your friends: the top 10, then you if you're further
    down.
  - **Friends** by friend code (8 characters, no 0/O or 1/I); requests have to be accepted.
  - **Duels**: challenge a friend from their profile in Name the Flag, Pick the Flag or Type
    the Name. Both play the same ten flags, from the countries, islands, micronations and pirate
    packs (picked from a shared seed);
    most right wins, the faster round breaks a tie. Your turn, waiting and results are listed
    on Social.
  - **Private leagues** of up to 30 players: a weekly board of their own, joined with a
    6-character code. The founder types its name (2 to 30 characters, checked for rude words by
    `src/lib/rudeWords.ts`); leaving closes the league.
  - **Profile, for friends only**: streak and best streak, flags learned this week, favourite
    region (the pack you know best beyond the countries), mastery counts, three rarest badges
    and a **flag passport** with a stamp for every pack where you know five flags (or all of a
    smaller one).
  - Scores are written by the app itself, so the rules check their shape and range (names
    from the lists, at most 5,000 a week, one go per duel) but can't prove them; a Cloud
    Function would be needed for that.
- **You** (from the trophy button on Today): the streak panel first, then your niches, Account &
  settings, your depth as a learner, stats and achievements.

**Home-screen widgets** (SwiftUI/WidgetKit, `flaggapp/targets/widget`), small and wide:

- *Daily Streak*: your streak on Or with *Done* / *Not yet* for today; the wide one adds the
  last seven days, the next streak goal ("2 days to On Fire") and *Practise today*. The app
  shares the days you practised through an app group (`src/services/widgets.ts`, via
  `ExtensionStorage` from @bacons/apple-targets) and the widget works out the streak itself,
  so it turns to *Not yet* at midnight without the app being opened.
- *Flag of the Day*, on the flag's colour field. Small: the flag, its depth ladder and its
  name. Wide: the flag and name, plus the depth number, level tag, ladder and "More niche
  than X%". It shows the same flag as Today: `tools/widget_data.mjs` exports the app's own
  daily order, the flag images and each flag's colours, and a test checks the two agree
  every day. Tapping it opens that flag in the app.
- *Favourite Flags*: Flag of the Day's card with a thin line around the edge, for the flags in
  your favourites, a new one every ten minutes. They come in a mixed order that shows them all
  before any comes back (`FavouriteOrder.swift`). The app shares the newest 1,000 through the app
  group whenever they change; the pictures come from the app's bundle, as for Flag Facts.
- *Flag Facts*: the flag across the top, running to the widget's edges, with its name and what
  it's of on the flag's main colour; in the wide one, side by side. Tap it and it turns over: the
  name, a small flag, and a fact about it. Tap again for another flag; there's a new one every
  day too. Long-press → *Edit Widget* picks a category (countries, historical, pirates and
  micronations…). `FactLayout.swift` works out where everything goes and how large the words can
  be. Every flag has a fact, kept in `tools/flag-facts.json`: correct one there and run `npm run
  widget`. The pictures are read from the app's own bundle, so they aren't stored twice; a build
  that loads from the dev server only has Flag of the Day's 365.

**Languages**: English, French, Spanish, German and Portuguese (Brazil): every screen, quiz,
achievement and message, flag and place names, the notes and the widgets with their facts. The
app follows the phone's language; **You → Account & settings → Language** changes it on the spot.
Typed answers count in the app's language and in English. Display names stay in English,
because `firestore.rules` only accepts names from its lists.

- The English text is the key: `t('Next')`, or `msg('Next')` for text outside a function.
  Translations are in `flaggapp/src/i18n/ui/<language>.json`; a missing one shows in English,
  and `npm test` lists it.
- Names, pack titles and notes are in `src/i18n/places/`, and the widgets' words and facts in
  `flaggapp/targets/widget/assets/words-<language>.json`. Don't edit those: change
  `tools/languages/` and run `npm run languages` in `tools/`.
- The translations were written by Claude and haven't been checked by native speakers.

**Onboarding**: *Pick your niche* on first launch: cities & towns, counties & shires,
islands, states & provinces, countries, lost countries, micronations, signal flags, royal &
presidential standards, organisations & militaries, pirate flags, peoples & disputed lands,
and more. Change them any time from Today or You.

**Colour fields**: flag lists (Favourites, a pack's flags, *From your niches*, search) show each
flag on its own colour field too (`ColourTile`). `tools/flag_signatures.mjs` works out every flag's main colour (its
biggest colour, skipping white and grey; darkened until white text reads clearly, or ink
text on light colours) into `flag-tones.json` (`src/lib/flagTone.ts`).

**Haptics** (`src/lib/haptics.ts`): a light tap on buttons, a tick on chips and toggles,
success and error buzzes on right and wrong answers, and a success buzz on *Add to favourites*.

**Motion** (Reanimated, all off with Reduce Motion): right answers pulse and wrong ones
shake, a flag's page fades in, and your depth counts up.

**Design system** (`src/theme.ts`): one accent, **Or** (#FFD21E: the main action, selection
and the active tab), with **Sable** (#141312: text, the dark hero card, depth), Paper, White, a
hairline and three greys. Flag colour fields are the only other colour. Bricolage Grotesque
throughout: Display 700, Heading 700, Body 400 and sentence-case Eyebrow labels 600. The depth
tags run Known (Grey 300), Regional (Grey 500), Niche (Or), Deep cut (Grey 700) and Singular
(Sable with Or). Mastery is New (dark), Learning (grey), Familiar (white) and Mastered (Or) on
the Atlas's dark map. Answers: right is Or with a Sable edge and a tick, wrong is Sable with a
cross, so they never rely on colour alone. A custom tab bar puts an Or pill behind the active
tab. Tags grow with Dynamic Type. **Appearance**: System, Light or Dark, under Account &
settings.

**Brand**: the mark is the brand artwork
[`flaggapp/assets/brand/flag-hunter-flag.svg`](flaggapp/assets/brand/flag-hunter-flag.svg): the
International Flag of Planet Earth on a 480 × 320 pixel grid, fine enough to read as smooth,
flying in Or with its woven rings in Sable. `npm run icons` in `tools/` renders it to the app
icons (on a Sable tile, the flag 82% of the tile wide), the splash screens, the favicon and
the in-app mark (`brand-mark.png`, and `brand-mark-inverse.png` with the colours swapped, used
by `BrandMark`). The tinted icon is a light grey flag with dark rings on black, so it reads in
Tinted and Clear home screens, and Android's themed icon cuts the rings out of a one-colour
flag. *Licence check still to do*: Wikimedia Commons lists the Flag of Planet Earth as public
domain, but the flag project's own licence (IFOPE, Feb 2021, sections 1 to 3) allows it only
to represent planet Earth, not as a logo or trademark, and says the emblem and its colours may
not be changed, so this needs sorting, or written permission, before launch.

**Tinted and Clear home screens**: there iOS draws widgets without their background, in one
tint. The widgets keep each flag in its real colours (`widgetAccentedRenderingMode`), and
switch filled tags, the flame badge and the week's ticks to outlines so they stay readable
(`targets/widget/Rendering.swift`).

**Flag pages** show the flag as a specimen with its catalogue number, kind and place
("State flag · United States"), depth, proportions ("8:13", from the bundled image), rank,
its tinctures (main colours in heraldic terms: Gules, Argent, Azure …), the flags it's
easily confused with (closest colour and layout matches) and your progress. Buttons at the
bottom open every pack the flag is in, above *Add to favourites*. Flags open as sheets that
fade in; opening a lookalike stacks another on top.

**Flag frames**: flags sit in a thin white border with a soft shadow, so even a white flag
stands out on a white card. Flags that aren't rectangles (swallowtails, pennants, Nepal's
or Ohio's) get a border in their own shape instead of a white box (`isShapedFlag`, from
`tools/flag_cutouts.py`).

**One flag, many packs**: a flag that's in several packs (the Holy Roman Empire in Empires
and in Extinct States) is one image, and learning or favouriting it in one pack counts in
all of them. Stats and lists count it once.

**Game modes**

- After each answer the quiz waits on it (the name, *Add to favourites*, *Next*); only the
  60-second sprint moves on by itself after a right answer.
- **Name the Flag**: multiple choice, flag → name
- **Pick the Flag**: multiple choice, name → flag
- **Type the Name**: free text, forgiving accents, punctuation, "St/Saint" and small
  typos (but naming a *different* region, e.g. "Austria" for "Australia", is wrong)
- **Find on Map**: see a flag, tap its region. Tiny countries get tappable markers. (Not
  in packs without a map, such as signal flags or royal standards.)
- The whole name, typed out, is accepted at once; shorter forms count when you press Check,
  so a keyboard suggestion can never answer for you.
- A pack's *Learn* button opens one menu: Flashcards or a game mode, then 10 / 20 / all
  questions, a 60-second sprint, and repeating mistakes (it starts on all the flags, with
  repeating mistakes off)

**Learning**: SM-2 spaced repetition. Each answer updates that flag's review schedule;
quizzes ask due flags first, then new ones (easiest first). The Atlas's maps are coloured by
mastery (New → Learning → Familiar → Mastered) using a colour-blind-safe scale. A flag is
only Mastered once its name has been typed correctly (Type the Name) since its last wrong
answer; known only from multiple choice, it stays Familiar.

**Favourites**: *Add to favourites* on any flag (Today, its page, quizzes and flashcards);
the Favourites tab keeps them together.

**Accounts**: Sign in with Apple, Google, or email/password (with password reset and
account deletion). Everyone needs an account: without one the
app opens on `src/app/sign-in.tsx` and goes no further. Once signed in it also opens offline. A build
without Firebase keys has no sign-in, so it opens without one.

**Maps**: drawn by the app as SVG (no map service), in an "atlas" look with no place
names to give answers away, over Natural Earth's 1:50m land (the same scale as the country
shapes, so coasts line up), cropped to the area around each pack. Maps live in the Atlas tab (and the Find on Map
game). Pinch to zoom, drag to pan (the map is drawn half a screen beyond
each edge, so nothing is blank while you drag), tap a region; a drag never counts as a tap. Places too small to tap get a dot until you zoom in.

**Flashcards** (*Learn* → Flashcards on any pack): see the flag, flip the card, and grade yourself
Again / Hard / Good / Easy. Grades feed the same spaced-repetition schedule as quizzes.

**Daily challenge, streaks and reminders**: ten flags a day at your level (it gets harder
as you get better), from a rotating game mode. **Hard** is a second round each day, 20
points deeper and always typed; it keeps your streak but doesn't change your level. Any practice counts towards the daily streak. An optional
reminder (You → Account & settings → Reminders) fires at a time you pick, and skips days you've already
practised.

**Achievements and sharing**: 33 achievements (first quiz, streaks, packs completed, sprint
scores, favourites, …), flown as bunting under You → Achievements: one line of
pennants per group, coloured in when earned and filling up as you get closer. A new one
opens as its own full-screen page with confetti, how many you've earned, what's next in its
group, and *Share this badge* (three 4:5 images: Pennant, Bunting and Medal). *Share* renders your mastery map as an image; any flag can be shared as one of four 4:5
images (Specimen, on the flag's colour field; Poster; Catalogue; Rarity), and your favourites as
their own set (Depth; Favourites; The rarest flags I know).

**Sync**: when signed in, favourites, review progress, quiz history and achievements sync
through Firestore and merge with what's already on the device. Rules are in
`firestore.rules`, tested in the Firestore emulator by `tools/rules` (`npm install && npm
test` there; needs Java). To try sign-in and Social without a Firebase project, set
`EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` (see `.env.example`) and run `npx firebase
emulators:start --only auth,firestore` from the repo's root (`firebase.json`).

**Price**: free. Every pack is open to everyone, with no in-app purchases and no ads. (Up to 1.1,
packs were sold in two unlocks; that code is in the git history.)

**App Store paperwork**: `docs/app-store.md` (setup checklist, price, privacy label,
review notes, listing copy, screenshots), `docs/app-store/release-1.2-guide.pdf` (step by step from
Xcode to the App Store) and `docs/privacy-policy.md`.

## Running the app

Full steps, a testing checklist and troubleshooting are in
[docs/setup-guide.md](docs/setup-guide.md). In short:

| What | How |
| --- | --- |
| Run in the Simulator or on your iPhone | `npx expo prebuild --platform ios --clean`, open `ios/FlagHunter.xcworkspace` in Xcode, set the Team, press Run |
| Turn on sign-in and sync | Fill in the Firebase keys in `flaggapp/.env` |
| Sign in with Apple | Apple Developer Program; remove `EXPO_PUBLIC_APPLE_SIGN_IN=off` from `.env` and prebuild again |
| Checks | `npm test` (122 tests; `tools/rules` tests the Firestore rules), `npm run typecheck`, `npm run lint` |
| App Store | Xcode → Product → Archive, or `npx eas-cli@latest build --platform ios --profile production` (see [docs/app-store.md](docs/app-store.md)) |

A free Apple account is enough for the Simulator, your own iPhone (apps last 7 days) and the
widgets. Sign in with Apple, TestFlight and the App Store need the paid
Apple Developer Program.

## Content pipeline (`tools/`)

Packs are generated from open data, not hand-drawn:

- **One image per flag.** A flag in several packs (the Holy Roman Empire in Empires and Extinct
  States) is drawn once: `build_packs.py` merges copies that are the same file, the same
  source, or the same name and look, and remembers the merges in `tools/flag-aliases.json`.
  `flag-directory.json` lists the places that share a flag (`homes`), so knowing it, or
  favouriting it, in one pack counts in the others.
- **Shaped flags.** `flag_cutouts.py` lists the flags that aren't rectangles (swallowtails,
  pennants); the app draws their white border in the flag's own shape.
- **Coming soon.** Packs not built yet stay in `tools/catalog.json` (and the planned-packs list)
  but the app doesn't show them.

```sh
cd tools
npm install                 # mapshaper (geometry) + sharp (SVG → PNG)
python3 generate_world_manifests.py   # regenerate the per-country subnational manifests
python3 build_packs.py      # all packs, or e.g. `python3 build_packs.py jp-prefectures`
npm run flags               # (or `node rasterize_flags.mjs --missing && npm run signatures` for just the new ones)
                            # download + render the flags in flags_needed.txt (removes unused ones),
                            # then write their colour signatures and proportions
npm run icons               # redraw the app icons and splash screens from the brand mark
python3 build_packs.py      # re-run so the gap report sees the new flags
npm run widget              # the widgets' flags, order, colours and facts
npm run languages           # names, notes and widget facts in the other languages
python3 readme_packs.py     # refresh the pack tables in this README
```

`npm run everything` does all of that (and downloads any missing flags for the packs
without a map, see below) in one go.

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
presidential standards, peoples, empires…) are curated lists in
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
before release.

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
  targets/widget/         the four home-screen widgets (SwiftUI/WidgetKit) and their flag data
  assets/packs/           pack JSON, catalog, nicheness index (generated by tools/)
  assets/flags/           2,197 bundled flag PNGs, one folder per pack (generated by tools/)
  src/app/                screens (Expo Router): tabs (Today, Learn, Atlas, Favourites, Social), You,
                          onboarding, pack and section pages, quiz, flashcards,
                          flag pages, share
  src/components/         map (SVG with pinch/pan/tap), flag images, specimens and depth
                          tags, brand mark, UI kit
  src/lib/                app logic with no UI: answer matching, spaced repetition, quizzes,
                          daily challenge, streaks, achievements, nicheness, map geometry,
                          favourites and depth, the Atlas's zoom levels, specimens
                          (tinctures, proportions, lookalikes, places), niches
  src/services/           Firebase sign-in and sync, Social, reminders, remote flags
  src/i18n/               the app's languages: t(), and the translations
  src/state/              saved progress (zustand + AsyncStorage) and shared hooks
  src/data/               pack loading; generated/ holds the asset import tables
docs/                     setup guide (Xcode), App Store guide and screenshots, privacy policy
tools/                    content pipeline (manifests, build_packs.py, rasterize_flags.mjs,
                          flag_signatures.mjs, widget_data.mjs, make_icons.mjs, build_languages.py with
                          languages/); rules/ tests firestore.rules in the emulator
firestore.rules           Firestore security rules for synced data and Social
firebase.json             Firebase CLI config: the rules, and the emulators for development
```

The first version of the app was written in SwiftUI; it was replaced by this Expo app and
remains in the git history (commit `42e38f4`).

## Next steps

- **Coming-soon packs**: the remaining historical packs (Soviet and Yugoslav republics,
  Japanese han, Holy Roman Empire states, Indian princely states, colonial flags) and the
  subnational packs marked *Coming soon* need a flag source and, for most, boundaries.
- **Flags still missing**: [docs/missing-flags.md](docs/missing-flags.md) lists the places in the
  packs that still have no flag, and what was found when looking.
- **Flag licences**: most flags are public domain, but some Commons files (coats of arms,
  logos of organisations) carry other licences; check them before launch.
- **Fictional flags** (films, TV, books): most are owned by their studios (Star Wars is
  Lucasfilm's, Gotham City is DC's, Wadiya is Paramount's), and Apple rejects apps that use
  others' intellectual property without permission (guideline 5.2). Only public-domain or
  licensed ones could be added.
- **Polish**: localisation, an iPad layout, more accessibility work on the map modes.

## Licence

**Proprietary: all rights reserved.** The code is public so you can read it and report
problems, but you may not copy, reuse or redistribute it. See [LICENSE](LICENSE).
Found a bug or have an idea? [Open an issue](../../issues/new/choose). Pull requests aren't
accepted.

## Data & licences

- Boundaries: [Natural Earth](https://www.naturalearthdata.com), public domain.
- Country/territory flags: hampusborgos/country-flags (public domain, from Wikimedia Commons).
- Subdivision flags: amckenna41/iso3166-flags (MIT-licensed collection of Wikimedia Commons
  files; licences vary per file), plus a few from Wikimedia Commons via Wikidata.
- Font: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), SIL Open
  Font License 1.1.
- Disputed territories follow Natural Earth's de facto boundaries; showing a territory or
  flag is not an endorsement of any claim.
