# Google Play submission guide

Everything needed to put Flag Hunter on Google Play. The Android app lives on the `android`
branch; the iPhone version stays as it is on the main branch (see [app-store.md](app-store.md)).
The app is built in the cloud with EAS, so you don't need Android Studio. Items marked
**(you)** need your Google Play Console account or a decision from you. Run the commands in
the `flaggapp/` folder.

## What's different on Android

The app is the same code as on iPhone; on this branch it also has:

- **Home-screen widgets**: Flag of the Day and Daily Streak (`src/widgets/`), drawn by the
  app itself in the background and refreshed every half hour and whenever you practise.
  Long-press the home screen → Widgets → Flag Hunter.
- **Google Play Billing** for the Uncommon and Niche packs (same product IDs as iPhone).
- **Sign in with Google or email**. Sign in with Apple is iPhone-only and hidden on Android.
- A **Daily reminder** notification channel, and Android 13's notification permission prompt.
- The **back button** in a quiz ends the round and shows the results, like the ✕ button.
- Wording that says "Android app" and "Google Account" instead of "iPhone" and "Apple Account".
- Its own **terms of use** ([terms-of-use.md](terms-of-use.md)), as Google Play has no standard
  licence like Apple's.

## 1. Accounts and setup

- [ ] **(you)** Create a [Google Play Console](https://play.google.com/console) developer
      account (one-off US$25). A new *personal* account must run a **closed test with at least
      12 testers for 14 days** before it can publish to production; plan for that.
- [ ] **(you)** Play Console → **Create app**: name "Flag Hunter", default language English (UK),
      App, Free (with in-app purchases).
- [ ] **(you)** Package name: `com.julesherve.flagapp` (`android.package` in `app.json`). It can
      never change once the first build is uploaded, so change it now if you want another.
- [ ] **(you)** Give EAS the same keys as your `.env` (see app-store.md §1), for the "production"
      and "preview" environments.
- [ ] **(you)** Google sign-in on Android: in Google Cloud console → Credentials, add an
      **Android** OAuth client for package `com.julesherve.flagapp` with the **SHA-1** of your
      app signing key (Play Console → Test and release → App integrity → App signing), and one for
      the EAS upload key (`npx eas-cli@latest credentials -p android`). The app still uses the
      *web* client ID in `.env`; the Android clients just have to exist.

## 2. In-app products

Play Console → **Monetize with Play → Products → One-time products → Create**, three times.
Use exactly these IDs (the app asks Google Play for them):

| Product ID | Name | Suggested price | Description |
| --- | --- | --- | --- |
| `com.julesherve.flagapp.uncommon` | Uncommon | US$2.99 | Regional and Niche packs: territories, famous states and provinces, and flags from history. |
| `com.julesherve.flagapp.niche` | Niche | US$5.99 | Deep cut and Singular packs, down to municipalities and micro-states. Includes Uncommon. |
| `com.julesherve.flagapp.niche.upgrade` | Niche (upgrade) | US$2.99 | Niche for people who already own Uncommon, for the difference in price. |

Products can only be created after the first build with billing has been uploaded to a test
track (step 6), so do that first. Purchases are acknowledged by the app as soon as they go
through; unacknowledged purchases are refunded by Google after three days. To test, add your
Google account under **Settings → License testing**: test purchases then cost nothing.

## 3. App content (Policy → App content)

- **Privacy policy**: host the `docs/` folder with GitHub Pages (repo Settings → Pages → Branch
  `main`, folder `/docs`) and enter `https://julesherve.github.io/flagapp/privacy-policy`.
  The same URLs are in `flaggapp/src/lib/links.ts`.
- **Ads**: No, the app has no ads.
- **App access**: All functionality is available without special access (sign-in is optional).
- **Content rating**: fill in the IARC questionnaire: category *Reference, News, or
  Educational*; answer **No** to violence, sexuality, language, controlled substances,
  gambling and user interaction (there is no chat or user-generated content). Expect
  **Everyone / PEGI 3**.
- **Target audience**: 13 and over (choosing under-13 brings in the Families policy). The app
  is still fine for children to use.
- **News app**: No. **Government app**: No. **Financial features**: None.
- **Health**: None. **Data safety**: see below.
- **Account deletion**: the app lets people create accounts, so Google asks for a web link
  too: `https://julesherve.github.io/flagapp/delete-account` ([delete-account.md](delete-account.md)).

### Data safety form

- Does the app collect or share user data? **Yes, collects** (only when someone signs in). Shared with third parties: **No**
  (Firebase is a service provider acting for you, which doesn't count as sharing).
- Is all data encrypted in transit? **Yes**. Can users request deletion? **Yes**.
- Data types (each: *Collected*, not shared, **optional** (only with an account), purpose
  **App functionality** and **Account management**):
  - Personal info → **Name**, **Email address**, **User IDs**
  - App activity → **Other user-generated content** / **In-app actions** (quiz results,
    progress, favourites, achievements)
- Not collected: location, contacts, photos, audio, files, financial info (Google Play
  handles payments), health, messages, browsing history, device IDs, crash logs, diagnostics.

## 4. Store listing (Grow users → Store presence → Main store listing)

**App name** (30 max): Flag Hunter: Flag Atlas

**Short description** (80 max): Learn 3,600+ flags, from France to Slovenian villages. How deep can you go?

**Full description** (4,000 max):

> Want to absolutely flag-mog your friends?
>
> Anyone can name France. Flag Hunter takes you past the famous flags, through more than
> 3,600 of them ranked from "everyone knows it" to "almost nobody has seen it": US states and
> Japanese prefectures, Swiss cantons and Brazilian states, Kenyan counties and Japanese
> feudal domains, all the way down to Slovenian municipalities and Maltese local councils.
>
> LEARN ANY FLAG
> • Countries, states and provinces, counties, cities and towns, islands and lost countries
> • Flashcards with spaced repetition that bring back the flags you're about to forget
> • Five ways to play: name the flag, pick the flag, type the name, hunt it tile by tile, or find it on the map
> • 60-second sprints, and answers that forgive accents and typos
>
> WATCH THE MAP FILL IN
> • Your Atlas colours every flag you know, from the world map down to a country's regions and towns
>
> GO DEEPER
> • Every flag has a depth: Known, Regional, Niche, Deep cut or Singular
> • Collect your favourite flags and find your own depth
> • A daily challenge at your level that gets harder as you get better
> • Streaks, achievements, and a flag of the day, with home-screen widgets for both
>
> EVERY FLAG IS A SPECIMEN
> • Its proportions, its tinctures (the heraldic names of its colours), and the flags it gets mistaken for
>
> Known packs, the daily challenge and the flag of the day are free. Unlock deeper levels one
> at a time, or everything at once. No subscription, no ads.
>
> Sign in with Google to keep your favourites and progress in sync across your devices (optional).

**Category**: Education. **Tags**: Trivia, Geography (pick from Google's list).
**Contact email**: required, and shown publicly. **Website**: the GitHub Pages URL (optional).

**Graphics**, ready in `docs/play-store/screenshots/`:

- App icon (512 × 512): `icon-512.png`
- Feature graphic (1024 × 500): `feature-graphic.png`
- Phone screenshots (1080 × 1920), in this order:
  1. `01-flag-mog.png`: "Want to absolutely flag-mog your friends?" over Today
  2. `02-learn.png`: "Learn any flag. From anywhere." over Learn
  3. `03-atlas.png`: "Watch the map fill in." over the Atlas
  4. `04-specimen.png`: "Every flag is a specimen." over Ohio's page
  5. `05-favourites.png`: "Collect them. Go deeper." over Favourites
  6. `06-play.png`: "Five ways to play." over a quiz

The screens were rendered from the app's web build with sample progress
(see the README for how). Tablet screenshots are optional; the app is phone-first.

## 5. Signing

EAS creates and keeps the **upload key** on the first build. Google Play holds the **app
signing key** (Play App Signing, on by default for new apps). Nothing to set up by hand.
Back up the upload key once with `npx eas-cli@latest credentials -p android → Download`.

## 6. Build and release

```sh
cd flaggapp
git checkout android
npx eas-cli@latest build --platform android --profile preview      # an APK to install on your phone
npx eas-cli@latest build --platform android --profile production   # the AAB for Google Play
```

The first production build has to be uploaded by hand: Play Console → **Test and release →
Testing → Internal testing → Create new release**, and upload the `.aab` from the EAS build
page. After that, uploads can be automated:

1. Google Cloud console → create a **service account** with a JSON key; in Play Console →
   **Users and permissions**, invite its email with release permissions.
2. Save the key as `flaggapp/google-play-service-account.json` (it's git-ignored; never commit it).
3. `npx eas-cli@latest submit --platform android --latest` uploads to the internal track as a
   draft (`eas.json` → `submit.production.android`).

Then:

- [ ] Internal testing on a phone: sign in with Google and with email, sync between two
      devices, buy and restore with a licence tester, delete an account, add both widgets,
      turn on the daily reminder (and allow notifications), use the back button in a quiz.
- [ ] Closed testing with 12+ testers for 14 days (new personal accounts only).
- [ ] Promote to **Production**, choose countries, and send for review.

The version shown to people is `version` in `app.json`; the Play version code is counted up by
EAS (`autoIncrement`, with `appVersionSource: remote`).

## Building on your own computer (optional)

With Android Studio installed (it brings the SDK and Java):

```sh
cd flaggapp
npx expo prebuild --platform android --clean
npx expo run:android --variant release   # on a connected phone or emulator
```
