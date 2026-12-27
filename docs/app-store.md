# App Store submission guide

Everything needed to put Flag Hunter on the App Store (Google Play works the same way with
`--platform android`). The app is built in the cloud with EAS, so no Mac is needed. Items
marked **(you)** need your Apple Developer account or a decision from you. Run the commands
in the `flaggapp/` folder.

## 1. Accounts and setup

- [ ] **(you)** Join the Apple Developer Program. EAS asks for your Apple ID on the first build
      and creates the certificates and provisioning profiles for you.
- [ ] **(you)** Pick a final bundle ID if `com.julesherve.flagapp` isn't yours: change
      `ios.bundleIdentifier` and `android.package` in `flaggapp/app.json`, and the product IDs
      (`com.julesherve.flagapp.uncommon`, `com.julesherve.flagapp.niche` and `com.julesherve.flagapp.niche.upgrade`) in `src/services/purchases.ts`
      and `store/FlagHunter.storekit`.
- [ ] **(you)** Firebase: set up sign-in as described in `docs/setup-guide.md`, then
      **Firestore Database → Create database** (production mode) and paste `firestore.rules` into **Rules**.
- [ ] **(you)** Give EAS the same keys as your `.env`: `npx eas-cli@latest env:create` for each
      `EXPO_PUBLIC_…` value (environment "production", and "development"/"preview" for those builds).
- [ ] **(you)** App Store Connect → **My Apps → +** to create the app with the same bundle ID
      (or let `eas submit` create it).

## 2. In-app purchases

Packs are sold in three tiers, by kind of flag. **Free**: countries, islands, micronations and
pirate flags (17 packs, 478 flags), plus the daily challenge and the flag of the day.
**Uncommon**: states and provinces, counties, cities and towns, and historical flags (94 packs,
2,637 flags). **Niche**: peoples and disputed lands, militaries and organisations, signal flags
and royal and presidential standards (10 packs, 517 flags), and everything in Uncommon. **Uncommon** and **Niche** are one-off
purchases; Niche includes everything in Uncommon.

App Store Connect → your app → **Monetization → In-App Purchases → +**, three times. All
are **Non-Consumable** with **Family Sharing** on. The upgrade is only offered in the app to
people who already own Uncommon (Apple can't change one product's price per customer, so a
separate, cheaper product is the standard way to charge only the difference):

| Product ID | Reference / display name | Suggested price | Description |
| --- | --- | --- | --- |
| `com.julesherve.flagapp.uncommon` | Uncommon | US$2.99 | States, counties, towns and historical flags. |
| `com.julesherve.flagapp.niche` | Niche | US$5.99 | Peoples, militaries, standards. Includes Uncommon. |
| `com.julesherve.flagapp.niche.upgrade` | Niche (upgrade) | US$2.99 | Niche for Uncommon owners, for the difference. |

Change the prices freely; the app shows whatever App Store Connect returns. Which packs are in
which tier follows each pack's kind of flag (`packNiches` in `src/lib/niches.ts`) and `TIERS` in
`src/services/purchases.ts`. Descriptions are at most 55 characters (Apple's limit).

Review screenshot for each: the paywall (You → Account & settings → Go deeper: unlock more packs). For the upgrade, take it after buying Uncommon in a test build.

Submit the purchase together with the first app version.

Testing: in Expo Go (and on the web) the app uses a **test store** that unlocks levels for
free, clearly labelled, so the paywall can be tried without any setup. Real purchases need a
development or preview build (`eas build --profile development`) on a device signed in to a
**Sandbox** account (App Store Connect → Users and Access → Sandbox; on the iPhone:
Settings → App Store → Sandbox Account).

## 3. App Privacy ("nutrition label")

Matches `ios.privacyManifests` in `flaggapp/app.json`. In App Store Connect → **App Privacy**:

- **Do you or your third-party partners collect data from this app?** Yes
- Data types (all *Linked to the user*, **not** used for tracking, purpose **App Functionality**):
  - Contact Info → **Email Address**
  - Contact Info → **Name**
  - Identifiers → **User ID**
  - Usage Data / User Content → **Gameplay Content** (progress, quiz results, favourites; with
    Friends: display name, friend code, friends, weekly score, leagues, duels and the profile
    friends see)
- And one more, **not linked** to the user, not used for tracking, purpose **App Functionality**
  (only once crash reports are switched on with `EXPO_PUBLIC_SENTRY_DSN`):
  - Diagnostics → **Crash Data**
- Privacy policy URL: `https://github.com/JulesHerve/FlagApp/blob/claude/youthful-feynman-80ds96/docs/privacy-policy.md`
  (the same as `AppLinks.privacyPolicy` in `flaggapp/src/lib/links.ts`). Put it in App Store
  Connect → App Privacy → Privacy Policy URL, and in the TestFlight test information.

## 4. Review requirements already handled in the app

- Sign in with Apple is offered alongside Google sign-in (Guideline 4.8).
- Sign-in is optional; the app works fully without an account (5.1.1).
- In-app account deletion, which also deletes synced data and revokes the Sign in with Apple
  token (5.1.1(v)).
- **Restore purchases** row (You → Account & settings), and purchases restore automatically at launch (3.1.1).
- Privacy manifest (`ios.privacyManifests` in `app.json`); `ios.config.usesNonExemptEncryption: false` (export compliance).
- Terms of use link: Apple's standard EULA (`AppLinks.termsOfUse`).
- Disputed territories are labelled neutrally with notes.

## 5. Listing copy

**Name** (30 characters max): Flag Hunter: Flag Atlas

**Subtitle** (30 max): Flags past the famous ones

**Promotional text** (170 max): How deep does your flag knowledge go? Learn 3,600+ flags,
from France to Slovenian villages, and find out how deep you can really go.

**Description:**

> How deep does your flag knowledge go?
>
> Anyone can name France. Flag Hunter takes you past the famous flags, through more than
> 3,600 of them ranked from "everyone knows it" to "almost nobody has seen it": US states and
> Japanese prefectures, Swiss cantons and Brazilian states, all the way down to Slovenian
> municipalities and Maltese local councils.
>
> LEARN ANY FLAG
> • Countries, states and provinces, counties, cities and towns, islands and lost countries
> • Flashcards with spaced repetition that bring back the flags you're about to forget
> • Five ways to play: name the flag, pick the flag, type the name, hunt it tile by tile, or find it on the map
> • 60-second sprints, and answers that forgive accents and typos
>
> WATCH THE MAP FILL IN
> • Your Atlas colours every flag you know, from the world map down to a country's regions
>   and towns
>
> GO DEEPER
> • Every flag has a depth: Known, Regional, Niche, Deep cut or Singular
> • Collect your favourite flags and find your own depth
> • A daily challenge at your level that gets harder as you get better
> • Streaks, achievements, and a flag of the day, on your home screen too
>
> EVERY FLAG IS A SPECIMEN
> • Its proportions, its tinctures (the heraldic names of its colours), and the flags it
>   gets mistaken for
>
> Every country and every island are free, with micronations, pirate flags, the daily
> challenge and the flag of the day. Unlock states, towns and history, or everything at once.
> No subscription, no ads.
>
> Sign in with Apple to keep your favourites and progress in sync across your devices (optional).

**Keywords** (100 max, no spaces after commas):
flags,flag quiz,vexillology,geography,countries,states,map quiz,learn flags,trivia,flag game

**Category:** Education (secondary: Trivia)

**Age rating:** 4+ (no objectionable content). Answer "None" to all content questions.

**Support URL:** https://github.com/julesherve/flagapp/issues (or your own site)

## 6. Screenshots

Ready to upload, in `docs/app-store/screenshots/` (6.9" iPhone, 1320 × 2868, which App Store
Connect scales down for smaller iPhones):

1. `01-today.png`: "How deep does your flag knowledge go?" over Today
2. `02-learn.png`: "Learn any flag. From anywhere." over Learn
3. `03-atlas.png`: "Watch the map fill in." over the Atlas
4. `04-specimen.png`: "Every flag is a specimen." over Ohio's page
5. `05-favourites.png`: "Collect them. Go deeper." over Favourites
6. `06-play.png`: "Five ways to play." over a quiz

The app is iPhone-only (`ios.supportsTablet: false`), so no iPad screenshots are needed; iPads
run it in iPhone mode. The screens were rendered from the app's web build with sample
progress; to use captures from the Simulator instead, press ⌘S in the Simulator (an iPhone
17 Pro Max screenshot is 1320 × 2868).

## 7. Review notes

Paste this into **App Review Information → Notes** (fill in the demo account), and upload the
screen recording with the **Attachment** button below it. Apple's first rejection (Guideline 2.1,
"Information Needed") asked for exactly these six things.

```text
PURPOSE AND AUDIENCE
Flag Hunter helps people learn flags, from the famous ones (countries) to rarely seen ones (US states, Japanese prefectures, Swiss cantons, municipalities, historical flags). Every flag has a "depth", from Known to Singular. It is for anyone curious about geography, flags and trivia (students, travellers, quiz fans). It gives a structured way to learn beyond the flags everyone knows, with flashcards that use spaced repetition, quizzes, and a map that fills in as you learn. No ads, no analytics, no tracking.

HOW TO USE IT (no account needed)
1. Open the app and pick any interests on the welcome screen.
2. Today: today's flag, the daily challenge (10 flags) and your streak.
3. Learn: pick a category, open a pack, tap Start and choose a game mode (name the flag, pick the flag, type the name, hunt it tile by tile, or find it on the map).
4. Atlas: the map of the flags you know. Favourites: tap "Add to favourites" on any flag.
5. Friends (needs an account): the weekly leaderboard, friends added by friend code, duels and private leagues.
6. Widgets: Flag of the Day, Daily Streak and Flag Facts can be added from the Home Screen.

PAID FEATURES (three non-consumable in-app purchases)
Uncommon unlocks states and provinces, counties, cities and towns, and historical flags. Niche unlocks peoples and disputed lands, militaries and organisations, signal flags and royal standards, and includes Uncommon. Niche Upgrade is only offered to people who already own Uncommon. To see them: open any locked pack (for example "Japan — Prefectures") and tap Unlock, or tap the person button (top right) to open Account & settings > "Go deeper: unlock more packs". Free: countries, islands, micronations, pirate flags, the daily challenge and the flag of the day. Restore purchases is in Account & settings.

ACCOUNT (optional)
Sign in with Apple, Google or email, under You > Account & settings. It syncs favourites and progress between devices, and turns on the Friends tab. Account deletion: Account & settings > Delete account (deletes the account and all synced data).
Demo account: email DEMO_EMAIL / password DEMO_PASSWORD (the app works fully without signing in).

USER-GENERATED CONTENT
Minimal, and no free text anywhere. Display names and league names are built only from approved word lists (for example "Crimson Pennant"), and the server refuses anything else. Friends are added only by exchanging an 8-character friend code, and requests must be accepted. Removing a friend (on their profile) ends their access to your profile and your duels at once. Profiles show only game stats and are visible only to friends; the leaderboard shows display names and scores.

EXTERNAL SERVICES
- Firebase Authentication and Cloud Firestore (Google): sign-in, syncing and Friends, only when signed in.
- Sign in with Apple and Google Sign-In.
- App Store / StoreKit: in-app purchases.
- Wikimedia Commons and Wikidata: a few flag images that are not bundled are loaded on first view, then cached.
- Flag images and map boundaries (Natural Earth) are otherwise bundled in the app. Credits: You > Account & settings > Data sources & licences.

REGIONS
The app works the same in every region: same content and features, in English. Only the purchase prices differ, in local currency through the App Store.

REGULATED INDUSTRY / THIRD-PARTY MATERIAL
Not a regulated industry. Flags and maps come from public-domain or open-licence sources (Wikimedia Commons, Natural Earth), credited in the app. Disputed territories are shown neutrally, following Natural Earth.

SCREEN RECORDING (attached)
Recorded on an iPhone: launch the app, welcome screen, Today, a Learn quiz, Atlas, Favourites, creating an account (Sign in with Apple), the paywall and a purchase, then deleting the account.
```

**The recording** (Control Centre → Screen Recording on the iPhone, with the TestFlight build)
should begin at launching the app and show, in this order: welcome screen → Today → Learn → open a
pack → play a quiz → Atlas → Favourites → You → Account & settings → sign in with Apple → open
a locked pack → buy it (sandbox account) → Restore purchases → Delete account. A few minutes is
enough.

## 8. Build and submit

```sh
cd flaggapp
npx eas-cli@latest build --platform ios --profile production   # builds in the cloud
npx eas-cli@latest submit --platform ios --latest              # uploads to App Store Connect
```

Then, in App Store Connect:

- [ ] TestFlight on a device: sign in with each provider, sync between two devices, buy and
      restore with a Sandbox account, delete an account, turn on the daily reminder.
- [ ] Check flag licences: country flags are public domain; some subdivision flags on
      Wikimedia Commons have other licences (see README → Data & licences).
- [ ] Attach the three in-app purchases to the version, fill in the listing, and submit for review.

The version number is `version` in `app.json`; build numbers are counted up by EAS
(`autoIncrement` in `eas.json`).
