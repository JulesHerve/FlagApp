# App Store submission guide

Everything needed to put FlagApp on the App Store. Items marked **(you)** need your
Apple Developer account or a decision from you.

## 1. Accounts and setup

- [ ] **(you)** Join the Apple Developer Program and set your team in Xcode (or `DEVELOPMENT_TEAM` in `project.yml`).
- [ ] **(you)** Pick a final bundle ID if `com.julesherve.flagapp` isn't yours, and update `project.yml`
      (app, widget `.widget` and tests `.tests`) and the product IDs (`com.julesherve.flagapp.level2`
      … `level5` and `allpacks`) in `StoreService.swift` and `FlagApp/StoreKit/FlagApp.storekit`.
- [ ] **(you)** Firebase: set up sign-in as described in the README, then **Firestore Database → Create database**
      (production mode) and paste `firestore.rules` into **Rules**.
- [ ] **(you)** App Store Connect → **My Apps → +** to create the app with the same bundle ID.

## 2. In-app purchases

Packs are sold by **nicheness level**: the deeper the level, the more niche its flags and the
higher its price. Mainstream packs (Countries of the World, UK countries, US states), the
daily challenge and the flag of the day are free.

App Store Connect → your app → **Monetization → In-App Purchases → +**, five times. All are
**Non-Consumable** with **Family Sharing** on:

| Product ID | Reference / display name | Suggested price | Description |
| --- | --- | --- | --- |
| `com.julesherve.flagapp.level2` | Off the Beaten Track | US$1.99 | Territories, famous states and flags from history. |
| `com.julesherve.flagapp.level3` | Niche | US$2.99 | Provinces and regions most people couldn't name. |
| `com.julesherve.flagapp.level4` | Very Niche | US$3.99 | Deep cuts for true flag fans. |
| `com.julesherve.flagapp.level5` | Ultra Niche | US$4.99 | Municipalities and micro-states. Almost nobody knows these. |
| `com.julesherve.flagapp.allpacks` | Everything | US$9.99 | Every nicheness level, plus every pack added later. |

Each level is a separate purchase (owning Ultra Niche doesn't unlock Niche); "Everything"
costs less than buying all four. Change the prices freely; the app shows whatever App Store
Connect returns. Which packs are in which level is set in `tools/nicheness.json`.

Review screenshot for each: the paywall ladder (Account → Go deeper: unlock levels).

Submit the purchase together with the first app version.

Testing: the Run scheme uses `FlagApp/StoreKit/FlagApp.storekit`, so purchases work in the
simulator with no App Store Connect setup. **Debug → StoreKit → Manage Transactions** lets
you refund or delete them to test locking again.

## 3. App Privacy ("nutrition label")

Matches `FlagApp/PrivacyInfo.xcprivacy`. In App Store Connect → **App Privacy**:

- **Do you or your third-party partners collect data from this app?** Yes
- Data types (all *Linked to the user*, **not** used for tracking, purpose **App Functionality**):
  - Contact Info → **Email Address**
  - Contact Info → **Name**
  - Identifiers → **User ID**
  - Usage Data / User Content → **Gameplay Content** (progress, quiz results, favourites)
- Privacy policy URL: host `docs/privacy-policy.md` (e.g. GitHub Pages: Settings → Pages → `docs/`)
  and put the URL in App Store Connect and in `AppLinks.privacyPolicy`.

## 4. Review requirements already handled in the app

- Sign in with Apple is offered alongside Google sign-in (Guideline 4.8).
- Sign-in is optional; the app works fully without an account (5.1.1).
- In-app account deletion, which also deletes synced data and revokes the Sign in with Apple
  token (5.1.1(v)).
- **Restore Purchases** button (Account tab and paywall) (3.1.1).
- Privacy manifest (`PrivacyInfo.xcprivacy`); `ITSAppUsesNonExemptEncryption = NO` (export compliance).
- Terms of use link: Apple's standard EULA (`AppLinks.termsOfUse`).
- Disputed territories are labelled neutrally with notes.

## 5. Listing copy (draft)

**Name:** FlagApp: Flags of the World (30 characters max)

**Subtitle:** From famous flags to ultra niche

**Promotional text:** A daily challenge that gets more niche every day of the week. How deep can you go?

**Description:**

> How niche can you go?
>
> FlagApp ranks more than 2,000 flags from the most famous to the most obscure, and
> takes you down the ladder: from the countries everyone knows, through territories,
> states and provinces, to Slovenian municipalities and Maltese local councils that almost
> nobody has seen. Every flag shows exactly how niche it is.
>
> • Five levels of nicheness, from Mainstream to Ultra Niche
> • A daily challenge that climbs the ladder through the week, up to Niche Friday
> • Find out your own nicheness, and the most obscure flag you know
> • Four game modes: name the flag, pick the flag, type the name, or find it on the map
> • Flashcards with spaced repetition that bring back the flags you're about to forget
> • A daily challenge, streaks and achievements
> • Watch each map fill in as you master it, and share it
> • Flag of the Day widget for your Home Screen and Lock Screen
> • Favourites, 60-second sprints, and typo-tolerant answers
> • Sign in to sync progress across devices (optional)
>
> Mainstream packs and the daily challenge are free. Unlock deeper levels one at a time,
> or everything at once: no subscription.

**Keywords:** flags,flag quiz,geography,countries,vexillology,capitals,map,states,learn,trivia

**Category:** Education (secondary: Trivia)

**Age rating:** 4+ (no objectionable content). Answer "None" to all content questions.

**Support URL:** https://github.com/julesherve/flagapp/issues (or your own site)

## 6. Screenshots

Required: 6.9" iPhone (1320 × 2868) and, since the app supports iPad, 13" iPad (2064 × 2752).
Suggested set:

1. Learn tab with the daily challenge and flag of the day
2. A pack map coloured by mastery (e.g. Japan)
3. "Find on Map" mid-quiz
4. Flashcards, card flipped
5. "Your nicheness" on the Progress tab, or the paywall ladder
6. Home Screen with the Flag of the Day widget

Capture them in the simulator with **File → Save Screen** (⌘S).

## 7. Review notes

> Sign-in is optional; all features can be reviewed without an account. Packs are sold in
> five levels of "nicheness". To test the in-app purchases, open any locked pack (e.g.
> "Japan — Prefectures", in the Off the Beaten Track level) and tap "Unlock Off the Beaten
> Track", or use Account → Go deeper: unlock levels. Each level is a separate non-consumable
> purchase; "Everything" unlocks all of them.

## 8. Before you submit

- [ ] Build and run on a device; fix any compile errors (the code hasn't been built yet).
- [ ] Run the unit tests (⌘U).
- [ ] Bump `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` in `project.yml`.
- [ ] **Product → Archive**, then **Distribute App → App Store Connect**.
- [ ] TestFlight on a device: sign in with each provider, sync between two devices, buy and
      restore, delete an account, add the widget.
- [ ] Check flag licences: country flags are public domain; some subdivision flags on
      Wikimedia Commons have other licences (see README → Data & licences).
