# App Store submission guide

Everything needed to put Flag Hunter on the App Store (Google Play works the same way with
`--platform android`). The app is built in the cloud with EAS, so no Mac is needed. Items
marked **(you)** need your Apple Developer account or a decision from you. Run the commands
in the `flaggapp/` folder.

## 1. Accounts and setup

- [ ] **(you)** Join the Apple Developer Program. EAS asks for your Apple ID on the first build
      and creates the certificates and provisioning profiles for you.
- [ ] **(you)** Pick a final bundle ID if `com.julesherve.flagapp` isn't yours: change
      `ios.bundleIdentifier` and `android.package` in `flaggapp/app.json`.
- [ ] **(you)** Firebase: set up sign-in as described in `docs/setup-guide.md`, then
      **Firestore Database → Create database** (production mode) and paste `firestore.rules` into **Rules**.
      Paste and publish it again whenever that file changes: 1.2's Social tab needs the new one.
- [ ] **(you)** Give EAS the same keys as your `.env`: `npx eas-cli@latest env:create` for each
      `EXPO_PUBLIC_…` value (environment "production", and "development"/"preview" for those builds).
- [ ] **(you)** App Store Connect → **My Apps → +** to create the app with the same bundle ID
      (or let `eas submit` create it).

## 2. Price: completely free

From 1.2 the app is free, with every pack open to everyone, no in-app purchases and no ads. The
code has no store in it any more, so the rest is in App Store Connect:

1. **Pricing and Availability → Price Schedule**: the price is **US$0.00 (Free)**. It already was
   if the app was only ever sold through its in-app purchases.
2. **The 1.2 version page → In-App Purchases and Subscriptions**: remove all three products, so
   none is reviewed with 1.2.
3. **Monetization → In-App Purchases**: for each of `com.julesherve.flagapp.uncommon`,
   `com.julesherve.flagapp.niche` and `com.julesherve.flagapp.niche.upgrade`, open it →
   **Availability** → remove it from sale everywhere. If a version that sells them is on the App
   Store, do this on the day 1.2 goes live. Then nobody pays for something about to be free, and
   the store page stops saying "In-App Purchases".

Don't delete the products: a deleted product ID can never be used again, and you may want one
some day. Anyone who bought Uncommon or Niche keeps everything they had, because everything is
now open. Refunds, if anyone asks, are Apple's: <https://reportaproblem.apple.com>.

## 3. App Privacy ("nutrition label")

Matches `ios.privacyManifests` in `flaggapp/app.json`. In App Store Connect → **App Privacy**:

- **Do you or your third-party partners collect data from this app?** Yes
- Data types (all *Linked to the user*, **not** used for tracking, purpose **App Functionality**):
  - Contact Info → **Email Address**
  - Contact Info → **Name**
  - Identifiers → **User ID**
  - User Content → **Gameplay Content** (progress, quiz results, favourites; with Social:
    display name, weekly score, leagues, duels and the profile friends see)
  - Contacts → **Contacts** (**new in 1.2**: Apple counts a "social graph" here, which is the
    list of friends you've added. The app never reads the phone's address book.)
- And one more, **not linked** to the user, not used for tracking, purpose **App Functionality**
  (only once crash reports are switched on with `EXPO_PUBLIC_SENTRY_DSN`):
  - Diagnostics → **Crash Data**
- Everything else is **not collected**: no Purchases, Location, Browsing or Search History, Device
  ID, Advertising Data, or Messages (Social has no chat).
- Press **Publish** when you're done: the answers are separate from the version, and don't go
  live with it.
- Privacy policy URL: `https://github.com/JulesHerve/FlagApp/blob/claude/youthful-feynman-80ds96/docs/privacy-policy.md`
  (the same as `AppLinks.privacyPolicy` in `flaggapp/src/lib/links.ts`). Put it in App Store
  Connect → App Privacy → Privacy Policy URL, and in the TestFlight test information. The link
  shows the file on the `claude/youthful-feynman-80ds96` branch, so the 1.2 policy has to be
  merged there before release.

## 4. Review requirements already handled in the app

- Sign in with Apple is offered alongside Google sign-in (Guideline 4.8).
- **Not covered: 5.1.1(v).** From 1.2 the app needs an account. Apple says an app without
  "significant account-based features" must let people use it without signing in, so this could be
  rejected. The review notes explain what the account is for. If Apple still refuses, sign-in has to
  become optional again (`useSignedIn` in `flaggapp/src/services/auth.ts` decides).
- In-app account deletion, which also deletes synced data and revokes the Sign in with Apple
  token (5.1.1(v)).
- User-generated content (1.2): display names come from a wheel of approved names, which the server
  checks. The only thing players type is a private league's name (30 characters), which the app
  checks for rude words and only people who join with its code can see. There is no chat.
- Privacy manifest (`ios.privacyManifests` in `app.json`); `ios.config.usesNonExemptEncryption: false` (export compliance).
- Terms of use link: Apple's standard EULA (`AppLinks.termsOfUse`).
- Disputed territories are labelled neutrally with notes.

## 5. Listing copy

**Name** (30 characters max): Flag Hunter: Flag Atlas

**Subtitle** (30 max): Flags past the famous ones

**Promotional text** (170 max): Every flag is now free: 3,600+ of them, from France to Slovenian
villages. New: add friends, duel them and race up the weekly leaderboard.

**Description:**

> How deep does your flag knowledge go?
>
> Anyone can name France. Flag Hunter takes you past the famous flags, through more than
> 3,500 of them ranked from "everyone knows it" to "almost nobody has seen it": US states and
> Japanese prefectures, Swiss cantons and Brazilian states, all the way down to Slovenian
> municipalities and Maltese local councils.
>
> LEARN ANY FLAG
> • Countries, states and provinces, counties, cities and towns, islands and lost countries
> • Flashcards with spaced repetition that bring back the flags you're about to forget
> • Four ways to play: name the flag, pick the flag, type the name, or find it on the map
> • 60-second sprints, and answers that forgive accents and typos
>
> WATCH THE MAP FILL IN
> • Your Atlas colours every flag you know, from the world map down to a country's regions
>   and towns
>
> PLAY WITH FRIENDS
> • Add friends with a code and challenge them to duels: the same ten flags, most right wins
> • Climb the weekly leaderboard, or start a private league with your own group
> • Fill your flag passport with a stamp for every pack you get to know
>
> GO DEEPER
> • Every flag has a depth: Known, Regional, Niche, Deep cut or Singular
> • Collect your favourite flags and find your own depth
> • A daily challenge at your level that gets harder as you get better, and a Hard one where
>   you type every answer
> • Streaks, achievements and a flag of the day
>
> ON YOUR HOME SCREEN
> • Four widgets: the flag of the day, your favourite flags, your streak, and Flag Facts (tap a
>   flag, learn something)
>
> EVERY FLAG IS A SPECIMEN
> • Its proportions, its tinctures (the heraldic names of its colours), and the flags it
>   gets mistaken for
>
> Completely free: every flag, every pack, every way to play. No ads, no subscription, nothing
> to unlock.
>
> In English, French, Spanish, German and Portuguese.
>
> You need a free account: sign in with Apple, Google or email. It lets you play with friends and
> keeps your progress in sync across your devices.

**What's New in This Version** (1.2):

> Everything is free. All 3,600+ flags and every pack are now open to everyone, with nothing to
> unlock.
>
> You now need a free account to play. Sign in with Apple, Google or email, and the progress you
> already have comes with you.
>
> • Social: add friends with a code, challenge them to duels, start a private league and climb
>   the weekly leaderboard
> • Flag Facts: a new widget with a flag a day. Tap it for a fact
> • Favourite Flags: a new widget with the flags you love, a new one every ten minutes
> • A Hard daily challenge, where you type every answer
> • Now in French, Spanish, German and Portuguese too
> • Every flag now sits on its own colours, across Today, Learn and Favourites
> • Smoother map zooming and lots of tidying up

**Languages**: the store page lists the app's five languages by itself, from the build. The page's
own text can stay English; to translate it, add a language next to the version number and fill
in that language's description, keywords and screenshots.

**Keywords** (100 max, no spaces after commas):
flags,flag quiz,vexillology,geography,countries,states,map quiz,learn flags,trivia,flag game

**Category:** Education (secondary: Trivia)

**Age rating:** 4+ (no objectionable content). Answer "None" to all content questions. In the
questions about features: no messaging or chat, no advertising, no web browsing. If it asks about
user-generated content: players can't write or post anything; they only pick names from a list.

**Support URL:** https://github.com/julesherve/flagapp/issues (or your own site)

## 6. Screenshots

Ready to upload, in `docs/app-store/screenshots/` (6.9" iPhone, 1320 × 2868, which App Store
Connect scales down for smaller iPhones):

1. `01-today.png`: "How deep does your flag knowledge go?" over Today
2. `02-learn.png`: "Learn any flag. From anywhere." over Learn
3. `03-atlas.png`: "Watch the map fill in." over the Atlas
4. `04-friends.png`: "Play with your friends." over the leaderboard and duels (**new in 1.2**)
5. `05-specimen.png`: "Every flag is a specimen." over Ohio's page
6. `06-play.png`: "Four ways to play." over a quiz
7. `07-favourites.png`: "Collect them. Go deeper." over Favourites

All seven were redrawn for 1.2, so replace every old one. They don't say the app is free: Apple
doesn't allow prices in screenshots (guideline 2.3.7); the description does.

The app is iPhone-only (`ios.supportsTablet: false`), so no iPad screenshots are needed; iPads
run it in iPhone mode. The screens were rendered from the app's web build with sample
progress and made-up players; to use captures from the Simulator instead, press ⌘S in the Simulator (an iPhone
17 Pro Max screenshot is 1320 × 2868).

## 7. Review notes

Paste this into **App Review Information → Notes** (fill in the demo account), and upload the
screen recording with the **Attachment** button below it. Apple's first rejection (Guideline 2.1,
"Information Needed") asked for exactly these six things.

```text
PURPOSE AND AUDIENCE
Flag Hunter helps people learn flags, from the famous ones (countries) to rarely seen ones (US states, Japanese prefectures, Swiss cantons, municipalities, historical flags). Every flag has a "depth", from Known to Singular. It is for anyone curious about geography, flags and trivia (students, travellers, quiz fans). It gives a structured way to learn beyond the flags everyone knows, with flashcards that use spaced repetition, quizzes, and a map that fills in as you learn. No ads, no analytics, no tracking.

HOW TO USE IT
1. Open the app, sign in with the demo account below, and pick any interests on the welcome screen.
2. Today: today's flag, the daily challenge (10 flags) and your streak.
3. Learn: pick a category, open a pack, tap Start and choose a game mode (name the flag, pick the flag, type the name, or find it on the map).
4. Atlas: the map of the flags you know. Favourites: tap "Add to favourites" on any flag.
5. Social: the weekly leaderboard, friends added by friend code, duels and private leagues. The demo account already has a display name and a friend to duel.
6. Widgets: Flag of the Day, Favourite Flags (needs a favourite or two), Daily Streak and Flag Facts can be added from the Home Screen.

PRICE
Completely free: every pack is open to everyone. There are no in-app purchases, no subscriptions and no ads. (Earlier versions sold two unlocks; 1.2 removes them.)

ACCOUNT (required)
The app opens on a sign-in page: Sign in with Apple, Google or email. The account is what the app is built around: every answer counts towards a weekly leaderboard shared by all players, friends, duels, private leagues and friend profiles all belong to it, and favourites, progress, streaks and achievements sync between devices. Account deletion: Account & settings > Delete account (deletes the account and all synced data).
Demo account: email DEMO_EMAIL / password DEMO_PASSWORD.

USER-GENERATED CONTENT
Minimal. Display names come from a wheel the player spins, which picks from 2,304 approved names (for example "Crimson Pennant") and the server refuses anything else. The only text a player can type is the name of a private league (up to 30 characters). The app refuses names with offensive words, only people who join with the league's 6-character code can see the name, and they can leave at any time. There is no chat. Friends are added only by exchanging an 8-character friend code, and requests must be accepted. Removing a friend (on their profile) ends their access to your profile and your duels at once. Profiles show only game stats and are visible only to friends; the leaderboard shows display names and scores.

EXTERNAL SERVICES
- Firebase Authentication and Cloud Firestore (Google): sign-in, syncing and Social.
- Sign in with Apple and Google Sign-In.
- Wikimedia Commons and Wikidata: a few flag images that are not bundled are loaded on first view, then cached.
- Flag images and map boundaries (Natural Earth) are otherwise bundled in the app. Credits: You > Account & settings > Data sources & licences.

REGIONS
The app works the same in every region: same content and features, in English, free everywhere.

REGULATED INDUSTRY / THIRD-PARTY MATERIAL
Not a regulated industry. Flags and maps come from public-domain or open-licence sources (Wikimedia Commons, Natural Earth), credited in the app. Disputed territories are shown neutrally, following Natural Earth.

SCREEN RECORDING (attached)
Recorded on an iPhone: launch the app, creating an account (Sign in with Apple), welcome screen, Today, a Learn quiz, Atlas, Favourites, Social (display name, leaderboard, a duel), then deleting the account.
```

**The recording** (Control Centre → Screen Recording on the iPhone, with the TestFlight build)
should begin at launching the app and show, in this order: sign in with Apple → welcome screen → Today → Learn → open a
pack → play a quiz → Atlas → Favourites →
Social → spin the wheel for a display name → leaderboard → a duel → Account & settings → Delete account. A
few minutes is enough.

**The demo account** needs a friend for the reviewer to see Social working: make a second
account, give both a display name, add one from the other with its friend code and accept.

## 8. Build and submit

The full walk-through for this version is `docs/app-store/release-1.2-guide.pdf` (Xcode, TestFlight,
then the App Store). In short, with EAS:

```sh
cd flaggapp
npx eas-cli@latest build --platform ios --profile production   # builds in the cloud
npx eas-cli@latest submit --platform ios --latest              # uploads to App Store Connect
```

Then, in App Store Connect:

- [ ] TestFlight on a device: sign in with each provider, sync between two devices, play a
      duel between two accounts, delete an account, turn on the daily reminder.
- [ ] Check flag licences: country flags are public domain; some subdivision flags on
      Wikimedia Commons have other licences (see README → Data & licences).
- [ ] Check no in-app purchases are attached to the version, fill in the listing, and submit for review.

The version number is `version` in `app.json`; build numbers are counted up by EAS
(`autoIncrement` in `eas.json`).
