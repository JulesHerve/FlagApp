# Setup guide: run Flag Hunter from Xcode

Flag Hunter is a React Native (Expo) app in the `flaggapp/` folder. You don't edit an Xcode
project by hand: one command (`npx expo prebuild`) generates a normal Xcode project from the
code, including the four home-screen widgets. You then open it in Xcode and press
Run, for the iPhone Simulator or your own iPhone. No Expo Go needed.

| You want to… | Needs |
| --- | --- |
| Run it in the iPhone Simulator | A Mac with Xcode. Free. |
| Run it on your own iPhone | The same, a USB cable and a free Apple account. The app expires after 7 days; run it from Xcode again. |
| Sign in with Apple, TestFlight, the App Store, other people's phones | The **Apple Developer Program**, US$99/year (part 6). |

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
git checkout claude/kind-shannon-b7ysvq         # version 1.2, until it's merged
cd flaggapp
npm install
cp .env.example .env                            # settings; see the comments inside
npx expo prebuild --platform ios --clean        # creates ios/ and installs the pods
open ios/FlagHunter.xcworkspace
```

- Always open the **`.xcworkspace`**, never the `.xcodeproj`.
- `.env` starts with `EXPO_PUBLIC_APPLE_SIGN_IN=off`, which leaves out Sign in with Apple so a
  free account can sign the app. Keep it until you join the Apple Developer Program (part 6).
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
so the Daily Streak widget can read your streak, and Favourite Flags your favourites. Automatic signing registers it for you. If
Xcode shows a signing error about App Groups, add `EXPO_PUBLIC_APP_GROUP=off` to
`flaggapp/.env` and prebuild again: everything else works, and the streak widget asks you to
open the app instead.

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

**Flag Facts** is the third, small or medium: a flag with its name. Tap it for a fact, tap again
for another flag. Press and hold it → **Edit Widget** to choose a category. Use a Release build to
see all the flags; a Debug build only has Flag of the Day's 365.

**Favourite Flags** is the fourth, small or medium: Flag of the Day's look with a thin line around
the edge (yellow, or black on pale flags), showing only your favourites, a new one every ten minutes. iOS decides exactly when a
widget redraws, so a change can come a little late. It needs the app group too, and a Release build.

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

## 6. Do I need the Apple Developer Program?

**Not to build and try the app.** The Simulator, your own iPhone and the widgets all work with a
free Apple account.

**Yes, US$99/year, for**: Sign in with Apple (Apple only gives it to paid accounts), TestFlight
and the App Store, and installing on other people's phones. Join at
<https://developer.apple.com/programs/enroll/>.

Once you've joined, to let everyone sign in with their Apple ID:

1. Delete the line `EXPO_PUBLIC_APPLE_SIGN_IN=off` from `flaggapp/.env`.
2. `npx expo prebuild --platform ios --clean`, open the workspace, and choose your paid team
   in Signing for both targets (part 3). The Sign in with Apple capability is added for you.
3. In Firebase → Authentication → Sign-in method → **Apple**: enable it (part 7 sets up
   Firebase). For account deletion to revoke Apple's token (an App Store requirement): at
   <https://developer.apple.com/account> → Keys → **+** → *Sign in with Apple*, download the
   `.p8`, and enter your Team ID, the Key ID and the key in the Apple provider's settings.
4. **Sign in with Apple** on the app's first page (sign out first if you're signed in).

## 7. Sign-in, sync and Social (Firebase)

From 1.2 everyone has to sign in to use the app. A build without these keys can't offer sign-in, so
it opens without an account, and the account screen and the Social tab say sign-in isn't set up.
**Never release a build without them.**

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
   (and **Apple**, part 6).
5. **Build → Firestore Database → Create database** (production mode), then paste
   `firestore.rules` from this repo into the **Rules** tab and **Publish**. **Do this again
   whenever the file changes.** Social (new in 1.2) shows errors, and doesn't save your display name, until the 1.2 rules are published;
   the new rules still work for people on older versions of the app.
6. Build and run again from Xcode (the keys are read when the app's code is bundled).

Check: the app opens on the sign-in page. Create an account with email, add flags to your favourites,
then sign in on another device or the Simulator: the favourites and progress appear there too.

## 8. Test the app

Work through this on an iPhone, with a **Release** build or TestFlight. ★ marks what's new in 1.2.

**First launch**

- [ ] ★ Nothing opens without an account: a new install starts on the sign-in page, with **Sign in with
      Apple** and email. A widget tap leads there too.
- [ ] ★ Signed in, close the app fully and open it in aeroplane mode: it opens as usual.
- [ ] ★ *Sign out* and *Delete account* both lead back to the sign-in page.
- [ ] The welcome screen: **Skip** works, and so does picking a few niches and **Hoist my feed**.
- [ ] ★ **Updating from the version you have now**: install 1.2 over it without deleting it,
      and sign in if it asks. Favourites, streak and progress are all still there.

**Today**

- [ ] ★ On all five tabs the title is level with the buttons, in a yellow bar that also fills the area
      behind the clock (black with yellow text in dark mode).
- [ ] The flag of the day, *Add to favourites* and share.
- [ ] ★ The daily challenge: play **Normal**, then **Hard** (every answer typed). Each gets a ✓ and
      says *Come back tomorrow!*; the streak goes up by one, not two.
- [ ] ★ After a right answer the quiz waits for you to go on.
- [ ] *From your niches*, *Edit* and *See all*. The trophy opens **You**; the person opens
      **Account & settings**.
- [ ] ★ This week's leaderboard is there once you're signed in and have a display name.

**Learn**

- [ ] ★ The search box is always there, and the eight kinds of flag fill the page without scrolling
      (search results do scroll).
- [ ] Search for "ohio" and "brittany" (flags) and "japan" (a pack).
- [ ] ★ **Nothing is locked**: open a pack of every kind, such as Japan — Prefectures, a signal
      flag pack and Royal & Presidential Standards. No prices and no *Unlock* anywhere.
- [ ] In a pack: the map, Flashcards, each game mode, the 60-second sprint, *Reset progress*,
      sorting the flags, and a long press on the pack in the list.
- [ ] A flag's page: depth, proportions (Ohio is 8:13), tinctures, lookalikes, map.

**Atlas**

- [ ] **Countries / Regions / Cities & towns**: drag, pinch, tap a place, open full screen.
- [ ] A flag you've answered right a few times colours in. *Share map* works.

**Favourites**

- [ ] Add and remove flags; your depth, *Unfold*, search, the depth filter, *Rarest flags you
      know*, and share.

**★ Social** (two accounts, on two devices or an iPhone and the Simulator)

- [ ] It asks for a display name.
- [ ] Spin the wheel for a name: it slows to a stop on the name shown at the top, *Spin again*
      gives new names, and *Use this name* saves it.
- [ ] Add the second account by its friend code; accept on the other device.
- [ ] Open the friend's profile → **Challenge to a duel**. Both play the same ten flags, and both
      see the same result.
- [ ] Learn a flag (right twice in a row): the leaderboard goes up on both devices, under
      *Everyone* and *Friends*.
- [ ] ★ Start a league with a name you type (a rude word is refused), join it with its code from the other account, then leave it.
- [ ] *Remove friend*: the profile and duels go from both devices.

**You, and Account & settings**

- [ ] Streak, stats, achievements, your niches; Light and Dark.
- [ ] ★ *Language*: go through French, Spanish, German and Portuguese. The screen changes on the
      spot; look at every tab, a quiz to its results, and the widgets. *Same as this device*
      goes back to the iPhone's language.
- [ ] *Daily reminder*: turn it on for a few minutes from now, and it arrives.
- [ ] Sign in with Apple, with Google (if set up) and with email; sign out; *Sync now*.
- [ ] ★ There's no *Restore purchases* or *Go deeper* row any more.
- [ ] *Privacy Policy*, *Terms of Use* and *Support* open. The policy should be dated 29 December
      2026; an older date means the 1.2 branch isn't merged yet.
- [ ] *Delete account* on the second account: it disappears from the first one's friends.

**Widgets** (part 4)

- [ ] Flag of the Day (small and medium): the same flag as Today; tapping opens its page. ★ Do it
      with the app fully closed too: ✕ goes to Today.
- [ ] Daily Streak (small and medium): turns to *Done* after a round.
- [ ] ★ Favourite Flags, **small** and **medium**: a thin line around the edge, only your favourites, and
      another one after ten minutes. Add and remove a favourite in the app: the widget follows.
      Tapping opens that flag. With no favourites it asks you to add some.
- [ ] ★ Flag Facts, **small** and **medium**: tap for the fact, tap for the next flag. Go through
      ten or so and look for words cut off or a flag in the wrong place. *Edit Widget* → each
      category. Try it with a tinted Home Screen too (long press → Edit → Customise).

**The phone itself**

- [ ] Aeroplane mode: everything but Social still works.
- [ ] The smallest iPhone you can find (or an iPhone SE in the Simulator), and large text
      (Settings → Accessibility → Display & Text Size).

Automated checks, in `flaggapp/`: `npm test` (122 tests), `npm run typecheck`, `npm run lint`. The
Firestore rules have their own, in `tools/rules/` (`npm install && npm test`; needs Java).

## 9. Getting new versions of the code

```sh
cd ~/Developer/FlagApp/flaggapp
git stash                    # sets aside changes the prebuild made, which can block the pull
git pull
npm install
npx expo prebuild --platform ios --clean
open ios/FlagHunter.xcworkspace
```

Then redo signing (part 3) if your Team ID isn't in `.env`, and press ▶.

Never skip the prebuild: widgets, languages and other native parts only get into the app that way.

## 10. Content pipeline (optional)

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
in Xcode (part 9) to see the new packs.

## 11. The App Store

`docs/app-store/release-1.2-guide.pdf` goes through releasing 1.2 step by step. `docs/app-store.md`
has everything to paste: privacy answers, the listing copy and screenshots, review notes. Builds for the store can be made in Xcode (**Product → Archive**, then **Distribute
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
| The app opens without asking you to sign in, or the account screen says sign-in isn't set up | `.env` Firebase values missing; fill them in and build again. |
| Sync or Social says the server turned it down, or "permission denied", or a display name isn't saved | Firestore not created, or the latest `firestore.rules` not published (part 7). |
| Widget missing from the widget gallery | Run the app once first; then look under **Flag Hunter**. If only the newest one is missing, the app was built from an old `ios/` folder: do part 9, prebuild included, and check that `git pull` ended without an error. Still missing: delete the app and press ▶ again (sign in first if you want to keep your progress), or restart the iPhone, which keeps its own list of widgets. |
