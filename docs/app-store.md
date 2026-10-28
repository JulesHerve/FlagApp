# App Store submission guide

Everything needed to put Niche Standard on the App Store (Google Play works the same way with
`--platform android`). The app is built in the cloud with EAS, so no Mac is needed. Items
marked **(you)** need your Apple Developer account or a decision from you. Run the commands
in the `flaggapp/` folder.

## 1. Accounts and setup

- [ ] **(you)** Join the Apple Developer Program. EAS asks for your Apple ID on the first build
      and creates the certificates and provisioning profiles for you.
- [ ] **(you)** Pick a final bundle ID if `com.julesherve.flagapp` isn't yours: change
      `ios.bundleIdentifier` and `android.package` in `flaggapp/app.json`, and the product IDs
      (`com.julesherve.flagapp.level2` … `level5` and `allpacks`) in `src/services/purchases.ts`.
- [ ] **(you)** Firebase: set up sign-in as described in `docs/setup-guide.md`, then
      **Firestore Database → Create database** (production mode) and paste `firestore.rules` into **Rules**.
- [ ] **(you)** Give EAS the same keys as your `.env`: `npx eas-cli@latest env:create` for each
      `EXPO_PUBLIC_…` value (environment "production", and "development"/"preview" for those builds).
- [ ] **(you)** App Store Connect → **My Apps → +** to create the app with the same bundle ID
      (or let `eas submit` create it).

## 2. In-app purchases

Packs are sold by **depth level**: the deeper the level, the more niche its flags and the
higher its price. Known packs (Countries of the World, UK countries, US states), the
daily challenge and the flag of the day are free.

App Store Connect → your app → **Monetization → In-App Purchases → +**, five times. All are
**Non-Consumable** with **Family Sharing** on:

| Product ID | Reference / display name | Suggested price | Description |
| --- | --- | --- | --- |
| `com.julesherve.flagapp.level2` | Regional | US$1.99 | Territories, famous states and flags from history. |
| `com.julesherve.flagapp.level3` | Niche | US$2.99 | Provinces and regions most people couldn't name. |
| `com.julesherve.flagapp.level4` | Deep cut | US$3.99 | Deep cuts for true flag fans. |
| `com.julesherve.flagapp.level5` | Singular | US$4.99 | Municipalities and micro-states. Almost nobody knows these. |
| `com.julesherve.flagapp.allpacks` | Everything | US$9.99 | Every depth level, plus every pack added later. |

Each level is a separate purchase (owning Singular doesn't unlock Niche); "Everything"
costs less than buying all four. Change the prices freely; the app shows whatever App Store
Connect returns. Which packs are in which level is set in `tools/nicheness.json`.

Review screenshot for each: the paywall ladder (You → Account & settings → Go deeper: unlock levels).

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
  - Usage Data / User Content → **Gameplay Content** (progress, quiz results, favourites,
    which flags are on the Shelf)
- Not collected: **Photos** and **Location**. Shelf photos and the optional place name
  are kept on the device and never uploaded, so they are not "collected" in Apple's sense.
  The camera, photo library and location permission strings are set by the `expo-camera`,
  `expo-image-picker` and `expo-location` plugins in `app.json`.
- Privacy policy URL: host `docs/privacy-policy.md` (e.g. GitHub Pages: Settings → Pages → `docs/`)
  and put the URL in App Store Connect and in `AppLinks.privacyPolicy` (`flaggapp/src/lib/links.ts`).

## 4. Review requirements already handled in the app

- Sign in with Apple is offered alongside Google sign-in (Guideline 4.8).
- Sign-in is optional; the app works fully without an account (5.1.1).
- In-app account deletion, which also deletes synced data and revokes the Sign in with Apple
  token (5.1.1(v)).
- **Restore Purchases** button (Account tab and paywall) (3.1.1).
- Privacy manifest (`ios.privacyManifests` in `app.json`); `ios.config.usesNonExemptEncryption: false` (export compliance).
- Terms of use link: Apple's standard EULA (`AppLinks.termsOfUse`).
- Disputed territories are labelled neutrally with notes.
- Camera, photo library and location are asked for only when used (taking a photo,
  choosing one, or turning on *Add where I found it*), each with a purpose string (5.1.1).
  Location is when-in-use only, with reduced accuracy by default.

## 5. Listing copy (draft)

**Name:** Niche Standard: Flag Atlas (30 characters max)

**Subtitle:** Flags past the famous ones

**Promotional text:** A daily challenge that gets more niche every day of the week. How deep can you go?

**Description:**

> How deep can you go?
>
> Niche Standard ranks more than 2,000 flags from the most famous to the most obscure, and
> takes you down the ladder: from the countries everyone knows, through territories,
> states and provinces, to Slovenian municipalities and Maltese local councils that almost
> nobody has seen. Every flag is a catalogue specimen with its depth, proportions and
> tinctures.
>
> • Pick your niches (cities, islands, lost countries …) for a daily feed of flags
> • Five levels of depth, from Known to Singular
> • A daily challenge that climbs the ladder through the week, up to Niche Friday
> • Find out your own depth, and the most obscure flag you know
> • Four game modes: name the flag, pick the flag, type the name, or find it on the map
> • Flashcards with spaced repetition that bring back the flags you're about to forget
> • A daily challenge, streaks and achievements
> • Watch each map fill in as you master it, and share it
> • A new specimen every day
> • Spot flags in the wild with your camera and collect them on your shelf
> • Favourites, 60-second sprints, and typo-tolerant answers
> • Sign in to sync progress across devices (optional)
>
> Known packs and the daily challenge are free. Unlock deeper levels one at a time,
> or everything at once: no subscription.

**Keywords:** flags,flag quiz,geography,countries,vexillology,capitals,map,states,learn,trivia

**Category:** Education (secondary: Trivia)

**Age rating:** 4+ (no objectionable content). Answer "None" to all content questions.

**Support URL:** https://github.com/julesherve/flagapp/issues (or your own site)

## 6. Screenshots

Required: 6.9" iPhone (1320 × 2868) and, since the app supports iPad, 13" iPad (2064 × 2752).
Suggested set:

1. Today: today's specimen and the daily challenge
2. The Atlas filtered to *Deep cut*
3. A flag's page (e.g. Ohio) with its depth, ratio and tinctures
4. Spot: the camera with a *SPOTTED?* sheet
5. The Shelf with your depth and a few flags
6. A pack map coloured by mastery, or "Find on Map" mid-quiz
7. *Pick your niche*

Take them on a device (side button + volume up) or in a simulator, from a preview build.

## 7. Review notes

> Sign-in is optional; all features can be reviewed without an account. Packs are sold in
> five levels of depth. To test the in-app purchases, open any locked pack (e.g. "Japan —
> Prefectures", in the Regional level) and tap "Unlock Regional", or use You → Account &
> settings → Go deeper: unlock levels. Each level is a separate non-consumable purchase;
> "Everything" unlocks all of them. The Spot tab uses the camera to photograph flags you see;
> any flag picture (e.g. on a screen) works. Photos stay on the device.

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
- [ ] Attach the five in-app purchases to the version, fill in the listing, and submit for review.

The version number is `version` in `app.json`; build numbers are counted up by EAS
(`autoIncrement` in `eas.json`).
