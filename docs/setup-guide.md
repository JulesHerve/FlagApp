# Setup and testing guide

FlagApp is an Expo (React Native) app in the `flaggapp/` folder, linked to the Expo project
[flagapp/flaggapp](https://expo.dev/accounts/flagapp/projects/flaggapp). You don't need a Mac:
it runs on your phone in **Expo Go**, and EAS builds it in the cloud for the App Store.

| Part | What you get | Needs |
| --- | --- | --- |
| 1–3 | The app running on your phone, everything but real payments and Apple/Google sign-in | A computer with Node.js, the Expo Go app |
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
npx expo start
```

A QR code appears in the terminal.

- **iPhone**: open the Camera app, point it at the QR code and tap the banner.
- **Android**: open Expo Go and tap **Scan QR code**.

The phone and computer must be on the same Wi-Fi. If the app doesn't connect (office or
school networks often block it), stop the server and run `npx expo start --tunnel`.

Other useful keys in the terminal: **r** reloads the app, **w** opens it in a web browser,
**j** opens the debugger.

The project is already connected to your Expo account (the project ID is in `app.json`), so
you don't need to run `eas init`. Log in once with `npx eas-cli@latest login` before using
EAS builds (part 5).

## 3. Test the app in Expo Go

Everything below works in Expo Go with no account.

### Learn tab and packs

- [ ] The Learn tab shows *Today* (Daily Challenge, Flag of the Day), then the packs.
- [ ] Search for "Japan": the matching packs appear.
- [ ] Switch **Browse by** to *Nicheness*: packs are grouped Mainstream → Ultra Niche, each
      level with its price, "Free" or a checkmark.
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
- [ ] Star flags (on cards, in quiz feedback or on a flag's page); the **Favourites** tab
      groups them by pack, and *Practise* quizzes just those.
- [ ] A flag's page shows its nicheness (level, score, and rank among all 2,201 flags), your
      progress, and where it is on the map.

### Daily challenge, streaks and reminders

- [ ] **Play today's challenge**. Afterwards the card says "Done" and the streak shows 1.
- [ ] The level climbs through the week: Mainstream on Monday up to Ultra Niche on Friday,
      Niche on Saturday, Off the Beaten Track on Sunday. It's free even when the level is locked.
- [ ] To test another day, change the phone's date (Settings → General → Date & Time) and reopen the app.
- [ ] **Account → Reminders → Daily reminder**, allow notifications, set the time a few
      minutes ahead (the − / + buttons move it by 15 minutes) and leave the app. The reminder
      arrives unless you've already practised today.

### Progress, achievements and sharing

- [ ] **Progress**: your nicheness title (Flag Curious → Ultra Nicher), flags known per
      level, streaks, stats, 34 achievements and recent activity.
- [ ] An achievement banner appears when you earn one (e.g. after your first quiz).
- [ ] Pack → **Share mastery map**: an image of the map; *Share* opens the share sheet.

### Flag Locker

Expo Go can use the camera and photo library, so this all works without a development build.
Find a flag to photograph (a real one, or one on a computer screen), or save a flag picture
to your photos.

- [ ] **Locker** tab → **Take a photo**: allow camera access, photograph the flag and crop
      the photo to just the flag (the crop box is 3:2).
- [ ] *Which flag is it?* shows the closest colour matches. A well-cropped photo of a simple
      flag (France, Germany, Japan) usually has it in the first row; if not, type its name in
      *Search all flags*.
- [ ] Pick the flag: the card shows its Flagdex number and rarity. Turn on **Add where I
      found it** (allow location) and tap **Add to my locker**: *Gotcha!* and the **Gotcha!**
      achievement banner.
- [ ] **See it in my locker** opens the catch: photo, rarity, date and place. **Delete
      catch** removes it after asking.
- [ ] The Locker tab shows your count, rarity bars, recent catches and the Flagdex. Open a
      pack: caught flags are in colour with a rarity border, the rest faded with a "?";
      tapping an uncaught flag opens its details so you can learn it.
- [ ] A flag's detail sheet has a **Flag Locker** section: *Catch this flag*, or how many
      times you've caught it.
- [ ] **Choose from photos** works the same with a photo from your library.
- [ ] Signed in on two devices: catches appear on both, without the photo on the other
      device (photos never leave the phone that took them).

### Purchases (test store)

In Expo Go there is no App Store, so the app uses a **test store**. It's labelled on the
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
npm test            # 57 unit tests: answers, spaced repetition, quizzes, daily challenge,
                    # achievements, nicheness, map hit-testing, Flag Locker colour matching
                    # and collection, catch sync, and every bundled pack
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
**development build** is your own version of Expo Go with it included. EAS builds it in the cloud.

1. Install the dev client and log in:

   ```sh
   npx expo install expo-dev-client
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
   npx eas-cli@latest device:create                                  # register your iPhone (once)
   npx eas-cli@latest build --profile development --platform ios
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
| Reminders never arrive | Notifications are turned off for Expo Go / FlagApp in the phone's Settings. |
| A flag or name looks wrong | Fix the pack's manifest in `tools/manifests/` and rebuild (part 6). |
