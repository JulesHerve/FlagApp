# Missing flags

Places that belong in the packs the app already has, but still have no flag there. Packs that
don't exist yet are in [planned-packs.md](planned-packs.md).

First made on 27 December 2026 by comparing every country pack with the ISO 3166-2 list of that
country's divisions, and each hand-made pack with its own list. **64 of the flags it found
missing have since been added**; what's below is what's left. For each I looked in
[amckenna41/iso3166-flags](https://github.com/amckenna41/iso3166-flags), the collection most packs
use, and then on Wikimedia Commons by name and by category.

## No flag found

They may not have one at all.

| Pack | Places | What there is |
| --- | --- | --- |
| Somalia — Regions | Awdal, Sanaag, Sool, Togdheer, Woqooyi Galbeed | Not in the pack. Somaliland claims them; only some of its towns have flags |
| Honduras — Departments | Bay Islands, Intibucá, Valle | Nothing |
| Honduras — Departments | Atlántida, Cortés | Only files that look made up |
| Honduras — Departments | Choluteca, El Paraíso | Only the flags of the towns with those names |
| Nigeria — States | Taraba | The collection has Nigeria's own flag |
| Montenegro — Municipalities | Zeta | Not in the pack. "Flag of Zeta" on Commons is a medieval banner |
| Pakistan — Provinces & Territories | Islamabad Capital Territory | Only a proposal |
| Panama — Provinces & Indigenous Regions | Panamá | Nothing for the province, only for its cities |
| Philippines — Provinces | Metro Manila | Nothing |
| Bosnia and Herzegovina — Cantons | Canton 10 | Its flag was ruled unconstitutional; no file found |
| Channel Islands | Guernsey parishes: Castel, St Andrew, St Martin, St Sampson, St Saviour, Vale | Nothing |

## Has a flag, but no usable picture

| Pack | Place | What there is |
| --- | --- | --- |
| Cabo Verde — Municipalities | Boa Vista | Only a photo of it. It would have to be redrawn |
| Ethiopia — Regional States | South Ethiopia | First raised in August 2023: green, light blue and red with a yellow triangle. No file found |

## UK historic counties with no registered flag (32)

The pack only shows flags in the Flag Institute's UK Flag Registry. Some of these have proposals on
Commons (Carmarthenshire, Montgomeryshire, Radnorshire, Argyll, Dunbartonshire, Armagh), but a
proposal isn't the county's flag. More are registered every so often, so check the registry now and then.

- **Wales**: Carmarthenshire, Denbighshire, Montgomeryshire, Radnorshire
- **Scotland**: Argyll, Ayrshire, Bute, Clackmannanshire, Cromartyshire, Dumfriesshire,
  Dunbartonshire, Fife, Inverness-shire, Kincardineshire, Kinross-shire, Lanarkshire, Midlothian,
  Nairnshire, Peeblesshire, Perthshire, Renfrewshire, Ross-shire, Roxburghshire, Selkirkshire,
  West Lothian, Wigtownshire
- **Northern Ireland**: Antrim, Armagh, Down, Fermanagh, Londonderry, Tyrone

## Left out on purpose: the same flag as another in the pack

| Pack | Place | Same as |
| --- | --- | --- |
| Kyrgyzstan — Regions | Osh, the city | Osh, the region, which is shown with the city's flag. No flag of the region's own was found |
| Soviet & Yugoslav Republics | SAP Vojvodina | SR Serbia |
| Holy Roman Empire States | Lübeck, Trier | Others in the pack |

## On the map with a flag, but never quizzed (23)

These only need work if you find a better flag.

| Pack | Flags | Why |
| --- | --- | --- |
| Kenya — Counties | Bomet, Elgeyo-Marakwet, Garissa, Homa Bay, Kirinyaga, Kisii, Kisumu, Kwale, Laikipia, Makueni, Marsabit, Murang'a, Nandi, Nyandarua, Trans Nzoia | The county's name is written on the flag |
| United Arab Emirates — Emirates | Ajman, Ras Al Khaimah | Same flags as Dubai and Sharjah |
| Nigeria — States | Adamawa, Zamfara | Both plain green |
| Liechtenstein — Municipalities | Gamprin | Same flag as Balzers |
| Indian Princely States | Kolhapur | Nearly the same as Indore |
| Territories & Special Regions | Saint Martin | Shows the French flag; the local one is missing |
| Former Countries | French Territory of the Afars and the Issas | Used the French flag |

## Worth checking

- **Serbia — Cities & Municipalities** has only 41 flags out of about 145 cities and municipalities.
- Some of the flags added are the place's seal on a plain field (Dinagat Islands, West Kordofan,
  Lienchiang, the two Maguindanaos, Naso Tjër Di). They match what the collection has, but could be a logo.

## Adding one

Put it in the pack's manifest in `tools/manifests/` (a place newer than the map data goes in
`extras`, with a `point`), or in `tools/harvest/` for the hand-made packs. Then run
`npm run everything` in `tools/`. Every new flag also needs a fact in `tools/flag-facts.json`: a test
fails until it has one.
