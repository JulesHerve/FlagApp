# Setup guide: run Flag Hunter from Xcode

Flag Hunter is a React Native (Expo) app in the `flaggapp/` folder. You don't edit an Xcode
project by hand: one command (`npx expo prebuild`) generates a normal Xcode project from the
code, including the **Flag of the Day** home-screen widget. You then open it in Xcode and press
Run, for the iPhone Simulator or your own iPhone. No Expo Go needed.

| You want to… | Needs |
| --- | --- |
| Run it in the iPhone Simulator | A Mac with Xcode. Free. |
| Run it on your own iPhone | The same, a USB cable and a free Apple account. The app expires after 7 days; run it from Xcode again. |
| Test purchases | Nothing more: the StoreKit test file in this repo (part 6). |
| Sign in with Apple, TestFlight, the App Store, sandbox purchases, other people's phones | The **Apple Developer Program**, US$99/year (part 7). |

---

## 1. Install the tools (once)

1. **Xcode**: install it from the Mac App Store (it's large). Open it once, accept the
   licence, and when it asks which platforms to install, tick **iOS**. (Later: Xcode →
   Settings → Components.) Use Xcode 26 or later: the tab bar, navigation bars and buttons
   are drawn in Liquid Glass only when the app is built with the iOS 26 SDK (or newer) and
   run on iOS 26 or later; on older iPhones they fall back to the standard iOS look.
2. **Homebrew**, a tool installer. Open **Terminal** (⌘-Space, type Terminal) and paste:

   ```sh
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```

   At the end it prints **Next steps** with two or three commands that start with `echo` or
   `eval`: copy and run them, so `brew` works in new Terminal windows.
3. **Node.js, CocoaPods and Git**:

   ```sh
   brew install node cocoapods git
   ```

4. **Your Apple ID in Xcode**: Xcode → Settings → **Accounts** → **+** → Apple ID, and sign
   in. A free account appears as *Your Name (Personal Team)*.

## 2. Get the code and generate the Xcode project

Keep the project **out of iCloud Drive**. If *Desktop & Documents* sync is on (System Settings →
your name → iCloud → Drive), iCloud copies folders inside `~/Documents` as "Pods 2", "ios 2" and
so on and keeps half-downloaded files, which breaks `prebuild --clean` with errors like
`ENOTEMPTY: directory not empty`. A `Developer` folder in your home folder isn't synced:

```sh
mkdir -p ~/Developer
cd ~/Developer
git clone https://github.com/JulesHerve/FlagApp.git
cd FlagApp
git checkout claude/youthful-feynman-80ds96     # until this branch is merged
cd flaggapp
npm install
cp .env.example .env                            # settings; see the comments inside
npx expo prebuild --platform ios --clean        # creates ios/ and installs the pods
open ios/FlagHunter.xcworkspace
```

- Always open the **`.xcworkspace`**, never the `.xcodeproj`.
- `.env` starts with `EXPO_PUBLIC_APPLE_SIGN_IN=off`, which leaves out Sign in with Apple so a
  free account can sign the app. Keep it until you join the Apple Developer Program (part 7).
- The `ios/` folder is generated: don't commit or hand-edit it. To change native settings,
  edit `app.json` (or `targets/widget/` for the widget) and run the prebuild command again.

## 3. Signing (once per generated project)

In Xcode's left sidebar, click the blue **FlagHunter** project at the top. Then, for each
of the two targets in the list (**FlagHunter**, the app, and **FlagOfTheDay**, the widget):

1. Open the **Signing & Capabilities** tab.
2. Tick **Automatically manage signing**.
3. **Team**: choose *Your Name (Personal Team)* (or your paid team).

**Skip this step for good**: put your Team ID in `flaggapp/.env` as `APPLE_TEAM_ID=…` and
every prebuild fills the Team in for both targets. (It also silences the warning
`Expo config is missing required ios.appleTeamId`, which is only a warning: prebuild still
works without it.) Your Team ID is 10 letters and digits: in Xcode, **Settings → Accounts**,
select your Apple ID and the team; or in **Keychain Access**, search "Apple Development" and
read the code in brackets at the end of the certificate's name.

**App Groups**: the app and the widgets share an app group (`group.com.julesherve.flaghunter`, set in `app.config.ts` and `targets/widget/DailyStreak.swift`)
so the Daily Streak widget can read your streak. Automatic signing registers it for you. If
Xcode shows a signing error about App Groups, add `EXPO_PUBLIC_APP_GROUP=off` to
`flaggapp/.env` and prebuild again: everything else works, and the streak widget asks you to
open the app instead.

The lines `config values: horizonAppId …, pinnedStore …, amazonAppStoreKey …, vega …,
onside …` that prebuild prints come from the payments plugin (expo-iap) listing its
settings. They're normal and need nothing from you.

If Xcode says the bundle identifier isn't available (someone else registered
`com.julesherve.flagapp`), change `ios.bundleIdentifier` in `flaggapp/app.json` to something
unique, like `com.yourname.flaghunter`, and run `npx expo prebuild --platform ios --clean`
again. The widget's identifier follows automatically.

## 4. Run it in the iPhone Simulator

1. **Product → Scheme → Edit Scheme… → Run → Info → Build Configuration: Release**, then
   **Close**. (A Release build has the app's code inside it, so it runs on its own. For a
   Debug build, start the dev server first with `npx expo start` in Terminal; it gives you
   instant reloads while editing.)
2. In the toolbar at the top, make sure the scheme says **FlagHunter**, and choose a
   simulator next to it, e.g. **iPhone 17**.
3. Press **▶** (⌘R). The first build takes several minutes; later ones are faster.

**The widget**: run the app once (so iOS knows about it), then go to the home screen
(⌘⇧H in the Simulator). Press and hold an empty spot → **Edit** (top left) → **Add Widget** →
search **Flag Hunter** → **Flag of the Day** → pick small or medium → **Add Widget**. It
shows the same flag as Today in the app; tapping it opens that flag's page.

**Daily Streak** is the second widget (swipe across in the widget gallery): your streak on
red, with *Done* or *Not yet* for today; the wide one adds the last seven days, how far to
the next streak goal and *Practise today*. Play anything in the app and it updates.

**Flag Facts** is the third (small only): tap the flag for a fact, tap again for another flag.
Press and hold it → **Edit Widget** to choose a category. Use a Release build to see all the
flags; a Debug build only has Flag of the Day's 365.

To work on the widget itself: in Xcode's scheme menu (next to ▶) choose **FlagOfTheDay**,
press ▶, and pick the app when asked; the widget appears on the home screen. Or open
`expo:targets/widget/FlagOfTheDay.swift` in Xcode's sidebar and show the preview with
**Editor → Canvas** (⌥⌘↩). To see tomorrow's flag, change the Simulator's date: Settings →
General → Date & Time.

## 5. Run it on your iPhone

1. Plug the iPhone into the Mac, unlock it and tap **Trust** if asked.
2. Turn on **Developer Mode**: iPhone Settings → Privacy & Security → **Developer Mode** → On,
   then restart the phone. (The option appears after the phone has been connected to Xcode.)
3. In Xcode's toolbar, choose your iPhone instead of a simulator and press **▶**.
4. The first time, iOS blocks the app as an "Untrusted Developer": on the iPhone, Settings →
   General → **VPN & Device Management** → your Apple ID → **Trust**. Then open the app.

With a free account the app stops opening after 7 days; connect the phone and press ▶ again.
A free account can have 3 such apps on a phone at once.

## 6. Test purchases (no developer account needed)

The repo has a StoreKit test file with the three purchases, Uncommon, Niche and the Niche
upgrade for Uncommon owners
(`flaggapp/store/FlagHunter.storekit`).
Xcode uses it instead of the App Store, so nothing is charged:

1. In Xcode: **File → Add Files to "FlagHunter"…**, choose
   `flaggapp/store/FlagHunter.storekit`. Untick **Copy items if needed**, untick every
   target, and click **Add**.
2. **Product → Scheme → Edit Scheme… → Run → Options → StoreKit Configuration**: choose
   **FlagHunter.storekit**.
3. Run the app. Open a locked pack (e.g. Japan — Prefectures) → **Unlock**: the paywall shows
   Free, Uncommon and Niche; buy one and a test payment sheet appears; confirm it and the
   tier unlocks. Buy Uncommon first and Niche then shows *Upgrade for $2.99* instead of $5.99.
4. To try again: **Debug → StoreKit → Manage Transactions…**, select the purchase and delete it.
   Purchases you haven't deleted come back by themselves when the app starts (and from
   You → Account & settings → Restore purchases).

This works in the Simulator and on your iPhone when run from Xcode. Redo steps 1–2 after a
`prebuild --clean`, which recreates the project.

Real (sandbox) purchases, which talk to Apple's servers, need the Apple Developer Program and
the products set up in App Store Connect (`docs/app-store.md`, section 2): then add a sandbox
tester (App Store Connect → Users and Access → Sandbox) and sign in with it on the iPhone
(Settings → Developer → Sandbox Apple Account).

## 7. Do I need the Apple Developer Program?

**Not to build and try the app.** The Simulator, your own iPhone, the widget and test
purchases all work with a free Apple account.

**Yes, US$99/year, for**: Sign in with Apple (Apple only gives it to paid accounts), TestFlight
and the App Store, sandbox purchases, and installing on other people's phones. Join at
<https://developer.apple.com/programs/enroll/>.

Once you've joined, to let everyone sign in with their Apple ID:

1. Delete the line `EXPO_PUBLIC_APPLE_SIGN_IN=off` from `flaggapp/.env`.
2. `npx expo prebuild --platform ios --clean`, open the workspace, and choose your paid team
   in Signing for both targets (part 3). The Sign in with Apple capability is added for you.
3. In Firebase → Authentication → Sign-in method → **Apple**: enable it (part 8 sets up
   Firebase). For account deletion to revoke Apple's token (an App Store requirement): at
   <https://developer.apple.com/account> → Keys → **+** → *Sign in with Apple*, download the
   `.p8`, and enter your Team ID, the Key ID and the key in the Apple provider's settings.
4. **You → Account & settings → Sign in with Apple** in the app.

## 8. Sign-in and sync (Firebase)

Without this, the account screen says sign-in isn't set up; everything else works.

1. <https://console.firebase.google.com> → **Add project** (Google Analytics isn't needed).
2. In the project, **Add app → Web** (the `</>` icon). Any nickname; no hosting.
3. Copy the values Firebase shows into `flaggapp/.env`:

   ```sh
   EXPO_PUBLIC_FIREBASE_API_KEY=…        # apiKey
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=…    # authDomain
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=…     # projectId
   EXPO_PUBLIC_FIREBASE_APP_ID=…         # appId
   ```

4. **Build → Authentication → Get started → Sign-in method**: enable **Email/Password**
   (and **Apple**, part 7).
5. **Build → Firestore Database → Create database** (production mode), then paste
   `firestore.rules` from this repo into the **Rules** tab and **Publish**.
6. Build and run again from Xcode (the keys are read when the app's code is bundled).

Check: create an account with email (You → Account & settings), add flags to your shelf,
then sign in on another device or the Simulator: the shelf and progress appear there too.

## 9. Test the app

- [ ] **Pick your niche** on first launch; **Hoist my feed** opens Today.
- [ ] **Today**: the flag of the day as a specimen, **Add to shelf**, share, *From your niches*
      (*See all* opens Learn) and the daily challenge. The person button opens **You**.
- [ ] **Learn**: search ("ohio", "brittany"), category chips (Countries, States & provinces,
      Counties, Cities & towns, Islands, Historical), *Continue learning*, and every pack.
      A pack has its map, flashcards and five game modes.
- [ ] **Atlas**: **Countries / Regions / Cities & towns**; under Regions and Cities pick a
      country. The map colours what you know (learned = Familiar or Mastered), with the
      flags you know below it.
- [ ] **A flag's page**: depth, ratio (Ohio is 8:13), rank, tinctures, lookalikes, progress,
      map, and **Add to shelf**.
- [ ] **Shelf**: your depth, collected flags (new ones tagged), progress by depth; share.
- [ ] **You**: depth title, streaks, stats, achievements, your niches, Account & settings,
      reminders, purchases.
- [ ] **Widgets** on the home screen (part 4): Flag of the Day, Daily Streak and Flag Facts.

Automated checks, in `flaggapp/`: `npm test` (102 tests), `npm run typecheck`, `npm run lint`.

## 10. Getting new versions of the code

```sh
cd ~/Developer/FlagApp/flaggapp
git pull
npm install
npx expo prebuild --platform ios --clean
open ios/FlagHunter.xcworkspace
```

Then redo signing (part 3) and the StoreKit file (part 6), and press ▶.

## 11. Content pipeline (optional)

Only to add or change packs and flags. Needs Python 3 (`brew install python`).

```sh
cd tools
npm install
python3 build_packs.py      # pack JSON + gap report
npm run flags               # download + render flags, colour signatures and proportions
python3 build_packs.py      # should end with "No gaps found."
npm run widget              # the widget's flag list (after the packs or flag of the day change)
npm run icons               # redraw the app icons from the brand mark
```

### Downloading the rest of the new flags

The packs without a map (pirate flags, empires, peoples and so on) are
lists in `tools/harvest/`; their images come from Wikimedia Commons. Wikimedia throttles
shared cloud networks hard, so some packs may still show as "coming soon" in the app and
`docs/flag-categories.md` says which. A home connection fetches them all in about 30–40
minutes:

```sh
cd ~/Developer/FlagApp/tools
git pull
npm install
npm run everything          # download any missing flags, build the packs, render the images
cd ..
git add -A
git commit -m "Download the remaining flags"
git push
```

`npm run everything` is safe to run again: anything already downloaded is skipped, and it
prints each flag it couldn't find (those are simply left out of their pack). Then rebuild
in Xcode (part 10) to see the new packs.

## 12. The App Store

See `docs/app-store.md`: products, privacy answers, the listing copy and screenshots, review
notes. Builds for the store can be made in Xcode (**Product → Archive**, then **Distribute
App**) or in the cloud with EAS (`npx eas-cli@latest build --platform ios --profile production`).

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `pod: command not found` during prebuild | `brew install cocoapods`, then run the prebuild command again. |
| "Signing for FlagHunter requires a development team" | Part 3, for **both** targets. |
| "Personal development teams do not support the Sign in with Apple capability" | `.env` must have `EXPO_PUBLIC_APPLE_SIGN_IN=off`; then prebuild with `--clean` again. |
| "Failed to register bundle identifier" | Change `ios.bundleIdentifier` in `app.json` (part 3) and prebuild again. |
| Red screen "No script URL provided" / "Could not connect to development server" | You ran a Debug build without the dev server: set Build Configuration to **Release** (part 4), or run `npx expo start` first. |
| `Command PhaseScriptExecution failed` mentioning node | Xcode can't find Node. In `flaggapp/ios/.xcode.env.local` put `export NODE_BINARY=$(command -v node)`, or run `which node` and use that path. |
| "Untrusted Developer" on the iPhone | Settings → General → VPN & Device Management → Trust (part 5). |
| The app stopped opening after a week | Free accounts sign for 7 days: run it from Xcode again. |
| Paywall shows no prices | The StoreKit file isn't selected in the scheme (part 6). |
| Account screen says sign-in isn't set up | `.env` Firebase values missing; fill them in and build again. |
| Sync says "permission denied" | Firestore not created, or `firestore.rules` not published. |
| Widget missing from the widget gallery | Run the app once first; then look under **Flag Hunter**. |
