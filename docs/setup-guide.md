# Setup and testing guide

From a fresh Mac to a tested build, in order. Each part works on its own: you can stop
after part 4 and have a fully working app (guest mode, test purchases), then add sign-in
and sync later.

| Part | Needs |
| --- | --- |
| 1–4: build, unit tests, test the app | A Mac, Xcode, a free Apple ID |
| 5: sign-in and sync | A Google account (Firebase, free tier is enough) |
| 6: real device, Sign in with Apple | Apple Developer Program (US$99/year) |
| 7: content pipeline | Only if you want to change packs or flags |
| 8: TestFlight and App Store | Apple Developer Program |

---

## 1. Install the tools

1. Install **Xcode 16 or later** from the Mac App Store and open it once so it installs its
   components (including an iOS simulator).
2. Install [Homebrew](https://brew.sh) if you don't have it, then:

   ```sh
   brew install xcodegen
   ```

## 2. Get the code and open it

```sh
git clone https://github.com/julesherve/flagapp.git FlagApp
cd FlagApp
git checkout claude/youthful-feynman-80ds96   # until this branch is merged
xcodegen generate                             # creates FlagApp.xcodeproj from project.yml
open FlagApp.xcodeproj
```

Run `xcodegen generate` again whenever files are added or removed, or `project.yml` changes.
The `.xcodeproj` isn't committed, so don't edit project settings in Xcode that you want to
keep: put them in `project.yml`.

### Signing

1. In `project.yml`, set `DEVELOPMENT_TEAM` to your team ID (Xcode → Settings → Accounts →
   your Apple ID → the team's ID, or the Apple Developer website → Membership), then run
   `xcodegen generate` again.
2. **Free Apple ID only (no paid developer account)?** A free "Personal Team" can't use the
   Sign in with Apple capability, so the build fails at signing. For now, delete these lines
   from `project.yml` and regenerate:

   ```yaml
       entitlements:
         path: FlagApp/FlagApp.entitlements
         properties:
           com.apple.developer.applesignin:
             - Default
   ```

   Put them back once you join the Developer Program (part 6).
3. If Xcode says the bundle ID `com.julesherve.flagapp` is taken, change `bundleIdPrefix` and
   the three `PRODUCT_BUNDLE_IDENTIFIER`s in `project.yml` to something of your own.

## 3. First build and unit tests

1. Pick the **FlagApp** scheme and an iPhone simulator (e.g. iPhone 16) in the toolbar.
2. **Product → Build** (⌘B). The first build downloads Firebase and GoogleSignIn through
   Swift Package Manager, which takes a few minutes.
3. **Expect some compile errors on this first build**: the code was written without a Mac
   and has never been compiled. They should be small (a missing import, a type mismatch).
   Fix them in Xcode, or paste the error list into a Claude session and ask for fixes.
4. When it builds, run the unit tests: **Product → Test** (⌘U). There are 43 tests covering
   answer matching, spaced repetition, question picking, the quiz flow, pack data, daily
   challenges, streaks and achievements. All should pass.

## 4. Test the app in the simulator

Run with **Product → Run** (⌘R). Without Firebase the app runs in guest mode; everything
below works without an account.

### Learn tab and packs

- [ ] Switch **Browse by** to *Nicheness*: packs are grouped Mainstream → Ultra Niche, each
      level with its price or "Unlocked".

- [ ] Scroll the Learn tab: *Today* (Daily Challenge, Flag of the Day), then the sections
      (Current National, Subnational by continent, Historical, …).
- [ ] Search for "Japan" in the search bar: the matching packs appear.
- [ ] Open **Countries of the World**: the map is coloured by mastery (grey = new); tapping a
      country shows its flag and details. Tiny countries have tap markers.
- [ ] Open a few new packs, e.g. **Brazil — States**, **Philippines — Provinces**,
      **Former Countries**. Check the map draws, the flags look right and the notes show.
- [ ] *Coming soon* packs are greyed out and can't be opened.

### Game modes

Open a pack → *Play*. For each mode play a short round:

- [ ] **Name the Flag** (choose the name)
- [ ] **Pick the Flag** (choose the flag)
- [ ] **Type the Name**: try "cote d'ivoire" without accents, "St Lucia", and a typo;
      they should be accepted. "Austria" for Australia should not.
- [ ] **Find on Map**: tap the right region.
- [ ] Options: 10 / 20 / all questions, *Sprint* (60 seconds), *Repeat mistakes*,
      *Favourites only*.
- [ ] Results screen shows the score; star a flag from it.

### Study (flashcards)

- [ ] Pack page → **Study → Flashcards**. Tap the card to flip it, grade with
      Again / Hard / Good / Easy, finish the session.
- [ ] Back on the pack page, the map colours change for the flags you graded.

### Favourites

- [ ] Star flags in a few packs; the **Favourites** tab groups them by pack.
- [ ] *Practise* on a group starts a quiz with only those flags.

### Daily challenge and streaks

- [ ] The card shows today's level and pack: Mainstream on Monday, climbing to Ultra Niche
      on Friday, Niche on Saturday, Off the Beaten Track on Sunday. It's free even when that
      level is locked.
- [ ] Learn tab → **Play today's challenge**. Afterwards the card says "Done" with your score
      and the streak flame shows 1.
- [ ] To test the next day: quit the simulator app, change the **Mac's** date
      (System Settings → General → Date & Time, turn off "Set automatically") to tomorrow,
      relaunch. A new challenge appears and the streak continues after you play.
      Skip two days to see the streak reset. Set the date back afterwards.

### Nicheness

- [ ] Open any flag: its detail sheet shows its level, its score out of 100 and its rank
      among all flags (e.g. "#2,150 of 2,201").
- [ ] Pack page → sort the flags by *Nicheness*.
- [ ] After a quiz, the results show "Your nichest answer".
- [ ] **Progress** tab → *Your nicheness*: your title (Flag Curious → Ultra Nicher), flags
      known per level, and the most niche flag you know.

### Progress and achievements

- [ ] **Progress** tab: current/longest streak, the last 7 days, stats, achievements.
- [ ] After your first quiz, *First Flag* is unlocked with today's date.
- [ ] Pack page → **⋯ → Share mastery map**: an image of the map appears, and the share
      sheet opens (save it to Photos to check it).

### Reminders

- [ ] **Account → Reminders → Daily reminder** on; allow notifications when asked.
- [ ] Set the time to 2 minutes from now *on a day you haven't practised*, then go to the
      home screen (⇧⌘H). The notification should arrive.
- [ ] If you've already practised today, no reminder should arrive today.

### Flag of the Day widget

- [ ] On the simulator home screen, long-press an empty area → **Edit → Add Widget** →
      search "FlagApp" → add **Flag of the Day** (small and medium).
- [ ] The flag matches the *Flag of the Day* card in the app.
- [ ] Tap the widget: the app opens on that flag's detail sheet.
- [ ] Lock Screen versions: lock (⌘L), long-press the Lock Screen → *Customize*.

### Purchases (local StoreKit testing)

The FlagApp scheme uses `FlagApp/StoreKit/FlagApp.storekit`, so purchases work in the
simulator with no App Store Connect setup and no real money.

- [ ] Packs above the Mainstream level show a lock in the list. Free ones: Countries of the
      World, United Kingdom — Countries, United States — States.
- [ ] Open a locked pack (e.g. Japan — Prefectures) and tap Play or Flashcards: the paywall
      ladder appears with that pack's level highlighted.
- [ ] Buy that level (confirm the test purchase): the sheet closes and only that level's
      packs unlock. Other levels stay locked.
- [ ] Buy **Everything**: every lock disappears.
- [ ] **Debug → StoreKit → Manage Transactions…** in Xcode: select the purchase and
      *Refund* it. The packs lock again.
- [ ] **Account → Restore Purchases** works (after deleting and reinstalling the app).

If no products show, check **Product → Scheme → Edit Scheme → Run → Options → StoreKit
Configuration** is set to `FlagApp.storekit`.

### Accessibility quick check

- [ ] Settings app → Accessibility → Display & Text Size → Larger Text: the screens still
      fit.
- [ ] Xcode → **Open Developer Tool → Accessibility Inspector** on a few screens.

## 5. Sign-in and sync (Firebase)

### 5.1 Create the Firebase project

1. Go to <https://console.firebase.google.com> → **Add project** (Google Analytics is not
   needed).
2. **Add app → iOS**. Bundle ID: `com.julesherve.flagapp` (or yours from step 2).
3. Download **GoogleService-Info.plist** and put it in the `FlagApp/` folder (next to
   `PrivacyInfo.xcprivacy`). It's git-ignored, so it won't be committed. Skip the rest of
   Firebase's setup wizard: the SDK is already added.

### 5.2 Turn on the sign-in methods

Firebase → **Build → Authentication → Get started → Sign-in method**:

1. **Email/Password**: enable.
2. **Google**: enable, pick a support email, save. Then **download
   GoogleService-Info.plist again** (it now contains the Google client IDs) and replace
   the old one.
3. Open the plist, copy the value of `REVERSED_CLIENT_ID` (it looks like
   `com.googleusercontent.apps.1234-abc`) into `GOOGLE_REVERSED_CLIENT_ID` in
   `project.yml`.
4. **Apple** (needs the paid Developer Program):
   - Enable it in Firebase.
   - On <https://developer.apple.com/account> → *Certificates, IDs & Profiles* → *Keys* →
     **+**, tick **Sign in with Apple**, configure it with your app's App ID, and download
     the `.p8` key.
   - Back in Firebase's Apple provider, under *OAuth code flow configuration*, enter your
     **Team ID**, the **Key ID** and the contents of the `.p8` file. This is what lets
     account deletion revoke the Apple token (an App Store requirement).
5. Run `xcodegen generate`.

### 5.3 Create the database

1. Firebase → **Build → Firestore Database → Create database**, production mode, pick a
   location near your users (it can't be changed later).
2. **Rules** tab: replace the contents with `firestore.rules` from this repo → **Publish**.

### 5.4 Test sign-in and sync

- [ ] **Account** tab now shows the sign-in buttons (not "Sign-in isn't set up yet").
- [ ] **Email**: create an account, sign out, sign in again, try *Forgot password*
      (the reset email arrives).
- [ ] **Google**: sign in with a Google account; you return to the app signed in.
- [ ] **Apple** (simulator signed in to an Apple ID, or a real device): sign in.
- [ ] **Sync**: as a guest, star some flags and play a quiz. Sign in: they're uploaded
      (check Firestore → Data → `users/<uid>/favorites`, `reviews`, `results`,
      `achievements`).
- [ ] Run a second simulator (e.g. iPad), sign in with the same account: favourites,
      progress and achievements appear. Star a flag on one, then relaunch the app on the
      other: it appears.
- [ ] Unstar on one device while the other is offline, then reconnect: it stays unstarred.
- [ ] **Delete account** (Account tab): the account disappears from Firebase →
      Authentication and its `users/<uid>` data is removed. Progress on the device stays.

## 6. Real device

1. Join the [Apple Developer Program](https://developer.apple.com/programs/), set
   `DEVELOPMENT_TEAM`, and restore the Sign in with Apple entitlement if you removed it.
2. Connect your iPhone, enable **Developer Mode** on it (Settings → Privacy & Security),
   select it in Xcode and run.
3. Re-run the checklist in part 4, especially: map performance in big packs (Slovenia, 192
   municipalities; North Macedonia, 80), notifications, widgets, and Sign in with Apple.
4. **Sandbox purchases** on a device need the in-app purchase set up in App Store Connect
   (see `docs/app-store.md`, section 2) and a sandbox tester (App Store Connect → Users and
   Access → Sandbox). On the device: Settings → App Store → Sandbox Account.

## 7. Content pipeline (optional)

Only needed to add or change packs and flags. Needs Python 3 and Node.js
(`brew install node`).

```sh
cd tools
npm install
python3 generate_world_manifests.py   # per-country subnational manifests
python3 build_packs.py                # pack JSON + gap report
npm run flags                         # download + render flags
python3 build_packs.py                # should end with "No gaps found."
```

`npm run flags` also prints pairs of near-identical flags from different places: check each
is genuinely the same design. Then rebuild in Xcode.

## 8. TestFlight and the App Store

Follow `docs/app-store.md` step by step. In short:

1. Create the app and the five in-app purchases (four levels and Everything) in App Store
   Connect.
2. Publish the privacy policy (`docs/privacy-policy.md`, e.g. with GitHub Pages: repo
   Settings → Pages → branch `main`, folder `/docs`). Make sure the URL opens, and that it
   matches `AppLinks.privacyPolicy` in `FlagApp/Store/PaywallView.swift`.
3. In Xcode: choose **Any iOS Device**, **Product → Archive**, then **Distribute App →
   App Store Connect**.
4. In App Store Connect → **TestFlight**, add yourself (and friends) as testers and test
   the build on real devices, including a sandbox purchase.
5. Fill in the listing, privacy answers and screenshots, attach the in-app purchase to the
   version, and submit for review.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "No such module 'FirebaseAuth'" | **File → Packages → Reset Package Caches**, then build again. |
| Signing error mentioning Sign in with Apple | Free account: remove the entitlement (part 2). Paid: set `DEVELOPMENT_TEAM`. |
| Account tab says sign-in isn't set up | `GoogleService-Info.plist` isn't in `FlagApp/`, or you didn't run `xcodegen generate` after adding it. |
| Google sign-in opens then fails to return | `GOOGLE_REVERSED_CLIENT_ID` in `project.yml` doesn't match the plist; fix and regenerate. |
| Sync does nothing / permission errors in the console | Firestore database not created, or `firestore.rules` not published. |
| Paywall shows no price | The scheme's StoreKit configuration isn't set (part 4, Purchases). |
| Widget doesn't appear in the gallery | Run the app once, then restart the simulator. |
| A flag or name looks wrong | Fix it in the pack's manifest (`tools/manifests/`) with an override, then rebuild (part 7). |
