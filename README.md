# Emberfall Legends

A complete, original, **100% offline** board-and-dice roguelike RPG for Android.

Emberfall Legends takes the pick-a-tile, roll-the-dice run structure of mobile roguelikes
and builds its own dark-fantasy world on top of it: a burnt coast, a listening forest, a
sunken vault and a citadel of the last flame. Every hero, monster, item, sound and pixel is
made for this game — nothing is copied from another title.

<p align="center"><img src="docs/icon.png" alt="Emberfall Legends icon" width="160"></p>

**Download:** grab `emberfall-legends-1.0.apk` from the
[Releases](https://github.com/Gilanoix31/emberfall-legends/releases) page and install it on any
Android 7.0 (API 24) or newer phone.

No ads. No in-app purchases. No accounts. No network permission. Just the game.

---

## At a glance

| | |
|---|---|
| **Genre** | Board-and-dice roguelike RPG |
| **Modes** | 4 story chapters (24 stages) + endless descent |
| **Heroes** | 6 heroes (Seren free, 5 unlockable) with unique skills |
| **Loot** | 7 rarity tiers, 6 gear slots, random affixes |
| **Meta** | 5 talent branches / 30 nodes, 51 relics, 10 pets, 6 mounts, 48 cosmetics |
| **Economy** | Gold, Gems, Essence, Ember Shards, Keys — all earned in game |
| **Gacha** | 2 banners, published odds, visible pity, no paid currency |
| **Size** | ~130 KB APK, no native libraries |
| **Privacy** | Offline, no tracking, save stored on the device only |

## How a run works

1. Pick a story stage or start an endless descent.
2. The board is a winding path of tiles: **battles**, **elites**, **treasure**, **shops**,
   **shrines**, **rests**, **events**, **relics** and a final **boss** or **guardian**.
3. Roll the dice to move. Where you land decides what happens next.
4. Combat is real-time with automatic attacks; you time the hero **skill** and drink
   **potions** to survive. Damage, crits, dodge, burn, chill, venom, shields and summons are
   all simulated, not scripted.
5. Clear the final tile for gold, gems, XP, Ember Shards, loot and stars. Non-boss stages end
   on an elite **Guardian** instead of recycling a chapter boss.
6. Death ends the run, but story clears, account XP, best endless floor and shards remain.

**Improvements over the reference loop**

- Transparent gacha: odds are listed in the UI, a 10-pull guarantees Rare or better, and
  Legendary / Mythic pity counters are shown.
- Endless mode with permanent **Ember Blessings** bought with Ember Shards, so a failed
  descent still moves your account forward.
- Star ratings and first-clear rewards for every story stage.
- Distinct affixes per item (no duplicate rolls on one item) and automatic salvage of
  duplicate commons.
- Guardian encounters on non-boss stages, a soft armor curve so armor never nullifies
  damage, and a slower late-game attack-speed curve.
- Fair, fully earnable economy: every currency, hero, pet, mount and cosmetic can be
  obtained by playing, including the Primal tier.
- Respectful performance: device-pixel-ratio caps, a hidden-tab pause, and a "Fast dice"
  setting for grinding.

## Story

| Chapter | Stages | Places |
|---|---|---|
| I — Ashen Shore | 1-1 … 1-6 | Black Sand · Wreck of the Pale Gull · Cinder Pools · The Salt Chapel · Ashen Gate · The Charred Warden |
| II — Hollow Pine | 2-1 … 2-6 | The Listening Woods · Rootway · Hollow Market · The Green Chapel · Thistle Gate · Mother Thistle |
| III — The Sunken Vault | 3-1 … 3-6 | Tidewell Stair · The Counting Room · Drowned Barracks · The Gilded Hall · Throne Approach · The Drowned King |
| IV — Emberfall Citadel | 4-1 … 4-6 | The Long Bridge · Cinder Bazaar · The Furnace Road · Hall of Wardens · The Last Door · Emberfall Avatar |

Six bosses exist in the game: four guard the story chapters — **The Charred Warden**, **Mother
Thistle**, **The Drowned King** and the **Emberfall Avatar** — while the **Hollow Star** and
the **Twin Cinders** join the endless rotation. Every stage also has its own run modifier —
fog, hordes, ember rain, dry canteens, blood moons and more.

The endless descent generates floors forever, scaling enemies, mixing modifiers and dropping
more Ember Shards the deeper you go.

## Heroes

| Hero | Role | Skill |
|---|---|---|
| **Seren** — The Ashen Warden | Bulwark | Aegis Bash: 220% hit, stun and shield |
| **Kael** — Emberblade | Berserker | Cinder Cleave: 150% to all foes, burn |
| **Lyra** — Frostweaver | Arcanist | Glacial Nova: freeze all, 120% each |
| **Vex** — Nightshade | Assassin | Umbral Strike: 380%, always crits, executes |
| **Solenne** — Dawnpriest | Oracle | Radiant Mend: heal 32% and scorch all |
| **Bram** — Wildcaller | Ranger | Volley: three arrows and a pet haste |

Heroes are unlocked with Gold, Gems or story progress and can be ascended with duplicates.

## Rarity and drop rates

Base loot weights (before luck and depth scaling):

| Rarity | Weight | Base chance | Affixes | Salvage |
|---|---:|---:|---:|---:|
| Common | 5600 | 57.20% | 1 | 10 |
| Uncommon | 2500 | 25.53% | 2 | 24 |
| Rare | 1150 | 11.75% | 3 | 55 |
| Epic | 420 | 4.29% | 4 | 135 |
| Legendary | 105 | 1.07% | 5 | 380 |
| Mythic | 15 | 0.153% | 6 | 1,100 |
| Primal | 1 | 0.0102% | 7 | 3,200 |

Luck (from gear, pets, relics and blessings) and endless depth push the curve toward the top
tiers with diminishing returns. Gacha rates are separate and shown in-game:

`Common 44% · Uncommon 29% · Rare 17% · Epic 6.6% · Legendary 2.1% · Mythic 0.45% · Primal 0.05%`

Pity: Legendary guaranteed by pull 80, Mythic by pull 300; a 10-pull always contains at least
one Rare-or-better result (gear, hero or pet).

## Currencies

| Currency | Earned from | Spent on |
|---|---|---|
| **Gold** | every run, chests, quests, salvage | gear shop, heroes, mounts, cosmetics |
| **Gems** | run clears, chests, quests, achievements | gacha, pets, mounts, cosmetics |
| **Essence** | salvaging gear, duplicate heroes | talent respec, forge re-rolls |
| **Ember Shards** | endless floors, boss clears | permanent Ember Blessings |
| **Keys** | quests, achievements | treasure chests |

There is no way to buy any of these with real money. The shop is a gold/gem sink, not a
cash shop.

## Controls

- **Tap a tile** to inspect it, **Roll** to move.
- Hover/long-press gear for its full stat card.
- Combat buttons: **Skill** and **Potion**; speed and auto-cast live in Settings.
- Android **Back** returns through screens and asks twice before leaving.

## Settings

Settings cover music, SFX, haptics, battle speed, reduced motion, fast dice, auto-salvage of
duplicate commons, save export/import (JSON) and a full progress reset.

## Build from source

The game is plain HTML/CSS/JavaScript. The Android host is a single Java `WebView` activity
with the web build copied into `assets/www`. There is **no Gradle dependency** — the build
script calls the Android SDK tools directly, so it also works on a phone with Termux.

Requirements on `PATH`: `aapt`, `javac` (JDK 8+), `d8`, `zipalign`, `apksigner`, `keytool`,
plus an `android.jar` (API 35 used here).

```sh
cd android
ANDROID_JAR=/path/to/platforms/android-35/android.jar ./build.sh
# -> android/emberfall-legends-1.0.apk
```

The first build creates `emberfall.keystore` next to the script if it does not exist
(password `android`). Keep that file if you want future builds to install as updates; it is
intentionally not committed.

Run it without building by serving the project root:

```sh
python3 -m http.server 8123
# open http://127.0.0.1:8123
```

Install the APK with `adb install -r android/emberfall-legends-1.0.apk` or tap it on the phone.

## Project layout

```
index.html            app shell and script order
css/style.css         dark-fantasy design system
js/core/              utils, RNG, save-backed settings, audio synth, canvas renderer
js/data/              rarity, items, heroes, enemies, relics, meta, story, gacha
js/game/              save schema, stats, loot, combat simulation, board/run logic
js/ui/                icon set, components, router, all screens
android/              manifest, WebView host, icon generator, build.sh
tests/                logic, balance and end-to-end playthrough tests (jsdom)
docs/                 design notes and test results
```

## Tests

The test suite drives the real game code in jsdom:

```sh
npm install jsdom        # only for tests
node tests/logic.js      # systems, economy, gacha, save, combat balance
node tests/balance.js    # difficulty curve probe at several gear levels
python3 -m http.server 8123 &   # playthrough drives the real page over HTTP
node tests/playthrough.js       # full UI run from stage select to result screen
```

`docs/TESTING.md` records the current results.

## Originality and assets

All code, names, writing, item art, creatures, interface icons, the launcher icon and the
soundtrack/SFX are original to this project and generated procedurally at runtime. No art,
audio, text or data files from *Rogue Legend* or any other game are included. The reference
title was used only to study the broad board-dice genre loop.

## License

MIT — see [LICENSE](LICENSE).
