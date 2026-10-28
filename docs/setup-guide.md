# Setup and testing guide

Niche Standard is an Expo (React Native) app in the `flaggapp/` folder, linked to the Expo
project [flagapp/flaggapp](https://expo.dev/accounts/flagapp/projects/flaggapp). It runs in a
**development build** (your own build of the app, made by EAS in the cloud) in the iOS
Simulator or on a phone, or in **Expo Go**, and EAS builds it for the App Store.

| Part | What you get | Needs |
| --- | --- | --- |
| 1–3 | The app running in the iOS Simulator or on your phone, everything but real payments and Apple/Google sign-in | A computer with Node.js; for the Simulator, a Mac with Xcode; or the Expo Go app |
| 4 | Email sign-in and sync | A Google account (Firebase, free tier is enough) |
| 5 | Real purchases, Apple and Google sign-in | A development build (EAS) and, for iOS, the Apple Developer Program |
| 6 | Changing packs and flags | Python 3 |
| 7 | TestFlight and the App Store | Apple Developer Program |

---

## 1. Install the tools

1. **Node.js 20 or later**: <https://nodejs.org> (the LTS installer), or `brew install node` on a Mac.
2. **Expo Go** on your phone: [App Store](https://apps.apple.com/app/expo-go/id982107779) or
   [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent). Keep it
   up to date: Expo Go only runs the newest Expo SDK (this app uses SDK 58).
3. **Git**, to download the code.

## 2. Get the code and run it

```sh
git clone https://github.com/julesherve/flagapp.git
cd flagapp
git checkout claude/youthful-feynman-80ds96   # until this branch is merged
cd flaggapp
npm install
```

### 2a. In the iOS Simulator (development build)

Needs a Mac with **Xcode** from the Mac App Store (open it once so it installs the iOS
Simulator). The `development` profile in `eas.json` builds for the Simulator
(`"ios": { "simulator": true }`), so no Apple Developer account is needed.

```sh
npx eas-cli@latest login                                        # your Expo account (once)
npx eas-cli@latest build --platform ios --profile development   # ~10–20 minutes in the cloud
```

When the build finishes, the CLI asks **"Install and run the iOS build on a simulator?"**:
answer **Y**. It downloads the build, boots a Simulator and installs Niche Standard. Then:

```sh
npx expo start      # then press i to open it in the Simulator
```

You only rebuild when native settings change (new native libraries or `app.json` plugins);
code changes reload instantly. To install the same build again later:
`npx eas-cli@latest build:run --platform ios --latest`.

The Simulator has **no camera**: the Spot tab shows a black viewfinder. Use *Choose from
photos* instead (drag a flag picture onto the Simulator window to add it to its Photos).

### 2b. On your phone

With `expo-dev-client` installed, `npx expo start` opens in development-build mode. To use
**Expo Go** instead, press **s** in the terminal (or run `npx expo start --go`). A QR code
appears.

- **iPhone**: open the Camera app, point it at the QR code and tap the banner.
- **Android**: open Expo Go and tap **Scan QR code**.

For a development build on a real iPhone, see part 5.

The phone and computer must be on the same Wi-Fi. If the app doesn't connect (office or
school networks often block it), stop the server and run `npx expo start --tunnel`.

Other useful keys in the terminal: **r** reloads the app, **i** opens the iOS Simulator,
**w** opens it in a web browser, **j** opens the debugger.

The project is already connected to your Expo account (the project ID is in `app.json`), so
you don't need to run `eas init`. Log in once with `npx eas-cli@latest login` before using
EAS builds (part 5).

## 3. Test the app

Everything below works with no account, in the development build or Expo Go.

### First launch and Today

- [ ] **Pick your niche** appears: three niches are ticked; tap chips to change them
      (Micronations, Signal flags and Royal standards are *soon*). **Hoist my feed** opens the
      app; **Skip** keeps the defaults.
- [ ] **Today** shows the date, *Today's specimen* (the flag on a pole with its catalogue
      number and depth tag), *Spot it* and a star, the daily challenge, and *From your
      niches* (eight flags from your niches; *Edit* changes them).

### Atlas and packs

- [ ] **Atlas** shows every flag in two columns with depth tags. *How deep?* chips filter to
      a level and deeper; search finds "ohio", "brittany" or "france".
- [ ] Switch to **Packs**: grouped by category, or by depth (Known → Singular), each level
      with its price, "Free" or a checkmark. Search for "Japan".
- [ ] Open **Countries of the World**. The map is coloured by mastery (grey = new). Pinch to
      zoom, drag to pan, or use the + / − / reset buttons. Tap a country to see its flag.
      Tiny countries have tappable dots.
- [ ] Open a few other packs, e.g. **United States — States**, **Former Countries**,
      **Slovenia — Municipalities**. Locked packs can be browsed, and show *Unlock …*.

### Game modes

Open a pack, then choose a mode under *Play*:

- [ ] **Name the Flag** and **Pick the Flag** (multiple choice).
- [ ] **Type the Name**: "cote d'ivoire" without accents, "St Lucia" and small typos are
      accepted; "Austria" for Australia is not. Try *Hint* and *Give up*.
- [ ] **Find on Map**: tap the region. After a wrong tap the map zooms to the right one.
- [ ] Options: 10 / 20 / all questions, *60-second sprint*, *Repeat mistakes*, *Favourites only*.
- [ ] Results show the score, "Your nichest answer" and the flags to review.

### Flashcards, favourites, flag details

- [ ] Pack → **Flashcards**: tap the card to flip it, grade Again / Hard / Good / Easy.
- [ ] Star flags (on cards, in quiz feedback or on a flag's page); **You → Favourites**
      groups them by pack, and *Practise* quizzes just those.
- [ ] A flag's page (e.g. Ohio) shows the specimen, "State flag · United States", depth,
      ratio (8:13) and rank, its tinctures (Gules, Argent, Azure), flags it's easily confused
      with, your progress, your shelf, the map, and a *Spot it* button.

### Daily challenge, streaks and reminders

- [ ] **Play today's challenge**. Afterwards the card says "Done" and the streak shows 1.
- [ ] The level climbs through the week: Known on Monday up to Singular on Friday, Niche on
      Saturday, Regional on Sunday. It's free even when the level is locked.
- [ ] To test another day, change the phone's date (Settings → General → Date & Time) and reopen the app.
- [ ] **You → Account & settings → Reminders → Daily reminder**, allow notifications, set the time a few
      minutes ahead (the − / + buttons move it by 15 minutes) and leave the app. The reminder
      arrives unless you've already practised today.

### You, achievements and sharing

- [ ] **You**: links to Favourites, your niches and Account & settings, then your depth title
      (Flag Curious → Singular), flags known per level, streaks, stats, 34 achievements and
      recent activity.
- [ ] An achievement banner appears when you earn one (e.g. after your first quiz).
- [ ] Pack → **Share mastery map**: an image of the map; *Share* opens the share sheet.

### Spot and the Shelf

The camera needs a real phone (the Simulator has none; use *Choose from photos* there). Find
a flag to photograph (a real one, or one on a computer screen), or save a flag picture to
your photos.

- [ ] **Spot** tab: allow camera access. Fit the flag inside the white corners and tap the
      shutter. The sheet suggests a flag (*SPOTTED?*) with its depth; a simple flag (France,
      Germany, Japan) filling the frame is usually right.
- [ ] **Add to shelf**: *NEW ON YOUR SHELF* and the **Gotcha!** achievement banner. **See it
      on your shelf** opens it: photo, depth, date. **Remove from shelf** asks first.
- [ ] **Not it** opens *Which flag is it?* with more colour matches and *Search all flags*.
      There, **Add where I found it** (allow location) saves the town with it.
- [ ] The torch button toggles the light; the photo button picks from your library.
- [ ] **Shelf**: your depth (the average of your deepest finds) with the next level, your
      niches, the flags you've spotted (new ones tagged), progress by depth and the Flagdex.
      Open a pack: spotted flags in colour, the rest faded with a "?".
- [ ] A flag's page: **Spot it** opens the camera flow for that flag; the *Shelf* section says
      how many times you've spotted it.
- [ ] Signed in on two devices: spotted flags appear on both, without the photo on the other
      device (photos never leave the phone that took them).

### Purchases (test store)

Until real purchases are set up (part 5), the app uses a **test store**. It's labelled on the
paywall, and unlocking costs nothing.

- [ ] Open a locked pack and tap *Play* or *Flashcards*: the paywall opens with that pack's
      level highlighted.
- [ ] Unlock a level: only that level's packs unlock. Unlock **Everything**: all locks go.
- [ ] **Account → Purchases → Reset test purchases** locks everything again.

### Accessibility

- [ ] Turn on larger text (Settings → Accessibility → Display & Text Size) and VoiceOver /
      TalkBack, and check the main screens still read and fit well.

### Automated checks

In `flaggapp/`:

```sh
npm test            # 67 unit tests: answers, spaced repetition, quizzes, daily challenge,
                    # achievements, nicheness, map hit-testing, colour matching, the shelf,
                    # specimens (ratios, tinctures, lookalikes), niches, the viewfinder crop,
                    # catch sync, and every bundled pack
npm run typecheck
npm run lint
```

## 4. Sign-in and sync (Firebase)

Without this, the Account tab says sign-in isn't set up and everything else still works.

### 4.1 Create the Firebase project

1. Go to <https://console.firebase.google.com> → **Add project** (Google Analytics isn't needed).
2. In the project, **Add app → Web** (the `</>` icon). Any nickname; no hosting.
3. Firebase shows a `firebaseConfig`. In `flaggapp/`, copy `.env.example` to `.env` and fill in:

   ```sh
   EXPO_PUBLIC_FIREBASE_API_KEY=…        # apiKey
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=…    # authDomain
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=…     # projectId
   EXPO_PUBLIC_FIREBASE_APP_ID=…         # appId
   ```

   `.env` is git-ignored. (These values are meant to be in the app; Firebase protects the data
   with the security rules below.)
4. **Build → Authentication → Get started → Sign-in method**: enable **Email/Password**.
   Enable **Google** and **Apple** too if you'll use them (part 5).
5. **Build → Firestore Database → Create database** (production mode, a location near your
   users), then paste `firestore.rules` from this repo into the **Rules** tab and **Publish**.
6. Restart the dev server so it picks up `.env`: `npx expo start --clear`.

### 4.2 Test sign-in and sync

- [ ] **Account**: create an account with email and password, sign out, sign in again, try
      *Forgot password?* (the email arrives).
- [ ] As a guest, star some flags and play a quiz; then sign in. Firestore → Data shows
      `users/<id>/favorites`, `reviews`, `results` and `achievements`.
- [ ] Sign in on a second phone (or press **w** for the web version): your favourites,
      progress and achievements appear. Remove a favourite on one; after reopening the other
      (or *Sync now*), it's gone there too.
- [ ] **Delete account**: the account disappears from Firebase → Authentication, and its data
      from Firestore. Progress on the device stays.

## 5. Development builds: real purchases, Apple and Google sign-in

Expo Go can't do these, because they need native code configured for this app. A
**development build** is your own version of Expo Go with it included. EAS builds it in the
cloud. `expo-dev-client` is already installed.

1. Log in:

   ```sh
   npx eas-cli@latest login
   ```

2. Give EAS the same keys as your `.env` (EAS doesn't read your `.env` file), once per value:

   ```sh
   npx eas-cli@latest env:create --environment development --name EXPO_PUBLIC_FIREBASE_API_KEY --value … --visibility plaintext
   ```

   Do the same for the other `EXPO_PUBLIC_…` values, and for the `preview` and `production`
   environments later. Or add them on expo.dev → your project → **Environment variables**.

3. **iPhone** (needs the Apple Developer Program, US$99/year):

   ```sh
   npx eas-cli@latest device:create                                         # register your iPhone (once)
   npx eas-cli@latest build --profile development-device --platform ios     # the development profile builds for the Simulator
   ```

   EAS asks for your Apple ID and sets up certificates. When the build finishes, open the link
   on your iPhone to install it. Turn on **Developer Mode** if asked (Settings → Privacy & Security).

   **Android**: `npx eas-cli@latest build --profile development --platform android`, then
   install the APK from the link.

4. Run `npx expo start` and open the app with the development build instead of Expo Go.
   Rebuild only when native settings change (new native libraries, `app.json` plugins);
   code changes reload instantly as before.

### Sign in with Apple

- [ ] In Firebase → Authentication → **Apple**: enable it. For account deletion to revoke
      Apple's token (an App Store requirement), create a key at
      <https://developer.apple.com/account> → *Keys* → **+** → *Sign in with Apple*, download the
      `.p8`, and enter your **Team ID**, the **Key ID** and the key in the Apple provider's
      *OAuth code flow configuration*.
- [ ] In the development build: **Account → Sign in with Apple**.

(It can't work in Expo Go: Apple issues the sign-in token to Expo Go's bundle ID, not yours.)

### Google sign-in

1. In Firebase → Authentication → **Google**: enable it.
2. In <https://console.cloud.google.com> (same project) → **APIs & Services → Credentials**:
   - copy the **Web client** ID (auto-created by Firebase) into `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`;
   - **Create credentials → OAuth client ID → iOS**, bundle ID `com.julesherve.flagapp`, and
     copy its client ID into `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`;
   - for Android: **OAuth client ID → Android**, package `com.julesherve.flagapp`, with the
     SHA-1 from `npx eas-cli@latest credentials -p android`.
3. Add both values to `.env` and to EAS (step 2 above), then rebuild the development build
   (`app.config.ts` adds Google's native setup when the iOS client ID is present).

### Real purchases

1. Create the five in-app purchases in App Store Connect (see `docs/app-store.md`, section 2).
2. App Store Connect → **Users and Access → Sandbox → Testers**: add a tester with a new email.
3. On the iPhone: Settings → App Store → **Sandbox Account**: sign in with the tester.
4. In the development build, unlock a level: the real App Store sheet appears, and nothing is
   charged in the sandbox. Delete and reinstall the app, then **Restore Purchases** brings it back.

## 6. Content pipeline (optional)

Only needed to add or change packs and flags. Needs Python 3 and Node.js.

```sh
cd tools
npm install
python3 generate_world_manifests.py   # per-country subnational manifests
python3 build_packs.py                # pack JSON + gap report
npm run flags                         # download + render flags
python3 build_packs.py                # should end with "No gaps found."
```

The pipeline writes the packs to `flaggapp/assets/packs/`, the flags to
`flaggapp/assets/flags/`, and the import tables the app uses to
`flaggapp/src/data/generated/`. Run `npm test` in `flaggapp/` afterwards: it checks every pack.

## 7. TestFlight and the App Store

Follow `docs/app-store.md`. In short:

```sh
cd flaggapp
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --latest
```

Then test the build in TestFlight, fill in the listing and privacy answers, attach the in-app
purchases and submit for review. Publish `docs/privacy-policy.md` first (e.g. GitHub Pages),
and make sure its address matches `AppLinks.privacyPolicy` in `flaggapp/src/lib/links.ts`.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| The QR code doesn't open the app, or it hangs on "Downloading" | Same Wi-Fi on both? Otherwise `npx expo start --tunnel`. |
| "Project is incompatible with this version of Expo Go" | Update Expo Go from the App Store / Play Store. |
| Account tab says sign-in isn't set up | `.env` missing or incomplete; then restart with `npx expo start --clear`. |
| Sign-in works, sync says "permission denied" | Firestore not created, or `firestore.rules` not published. |
| No Google or Apple button | Expected in Expo Go; use a development build (part 5). |
| Paywall says "Test store" | Expected in Expo Go and on the web; real purchases need a development build. |
| Reminders never arrive | Notifications are turned off for Expo Go / Niche Standard in the phone's Settings. |
| `npx expo start` shows "development build" but you use Expo Go | Press **s** to switch to Expo Go, or run `npx expo start --go`. |
| Spot shows a black screen in the Simulator | Expected: the Simulator has no camera. Use *Choose from photos*. |
| A flag or name looks wrong | Fix the pack's manifest in `tools/manifests/` and rebuild (part 6). |
