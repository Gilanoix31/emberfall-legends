# Emberfall Legends — design notes

This is the internal map of the game: the systems, the formulas behind them, and the reasons
they are tuned the way they are. It is meant for anyone changing balance or adding content.

## 1. Technology

- **One page, no framework.** `index.html` loads classic `<script>` files in dependency
  order; every module attaches to a single `window.RL` namespace and uses an IIFE. There is
  no build step, bundler or transpiler for the web code, so the same files run from a static
  server and from `file:///android_asset/www/`.
- **Two rendering surfaces.** The lobby and menus are DOM/CSS. The board and combat are
  `<canvas>`; every creature, item, icon and ember is drawn procedurally in
  `js/core/render.js` and the view code. No image assets ship in the APK.
- **Audio is synthesised.** `js/core/audio.js` builds short envelopes and noise bursts with
  WebAudio, plus a very sparse ambient pad. Audio starts only after the first gesture
  (mobile autoplay rules).
- **Android host.** `android/src/com/antigem/emberfall/MainActivity.java` is a single
  `WebView` with DOM storage, no network permission, immersive mode, display-cutout insets,
  a back-button bridge (`window.emberfallBack`) and save flushing on pause
  (`window.emberfallPause`).

## 2. Run structure

`RL.Run.start(profile, {mode, stageId|seed, power})` builds a path of `tiles`.
Tile types: `enemy`, `elite`, `chest`, `shop`, `shrine`, `rest`, `event`, `relic`, `boss`.
Story stages use fixed tile counts (22–36) and a stage modifier; endless floors generate a
new seed per floor and add an elite to boss fights from floor 10.

Movement is a d6 roll (`Run.rollSteps`), with dice-min and extra-step mods from relics. A
tile is resolved once; the run ends at the final tile (boss or elite Guardian) or on death.

Non-boss story stages end on a **Guardian**: a local enemy promoted to elite, renamed, and
scaled `power + 0.6`. This keeps every stage's finale distinct without reusing a chapter boss.

### Enemy scaling (`RL.makeUnit`)

```
power p          = run power (stage power, or floor-derived in endless)
HP               = base.hp  × (1 + (p-1) × 0.50) × (elite ? 1.50 : 1)
Attack           = base.atk × (1 + (p-1) × 0.42) × (elite ? 1.15 : 1) × (boss ? 1.15 : 1)
Defense          = base.def × (1 + (p-1) × 0.10) × (elite ? 1.20 : 1)
Speed / crit     = base values (crit 5%, crit damage +50%)
```

Boss fights use `stage.bossPower`, so the chapter boss is a step above its stage. In endless,
`power = floor + 0.6 × account level` roughly, and bosses rotate through all six definitions.

### Combat (`js/game/combat.js`)

- Real-time simulation at a fixed 1/30 s step. `speed` (1×/2×/3×) multiplies the step.
- Attack interval: `max(0.70 s, 2.45 / (1 + speed × 0.030))`, divided by
  `(1 + attack-speed bonus)`. The floor stops late-game haste from becoming a blur.
- Damage: `atk × multiplier × crit × situational mods`.
  Armor: `damage × max(0.30, 100 / (100 + defense × 0.8))`. The 30% floor means armor is
  always useful but never immunity.
- Dodge, thorns, shields, burn/venom damage-over-time, chill (attack slow), stun, execute,
  enrage, summon, drain and lifesteal are all state, not cutscenes.
- Hero skill and potions are player-timed; pets and mounts add passive bonuses and a pet
  auto-attack.
- The simulation is deterministic per seed apart from combat crit/dodge rolls, and the tests
  can run it headlessly in jsdom.

## 3. Loot and rarity

Rarity weights (see `js/data/rarity.js`):

```
Common 5600 · Uncommon 2500 · Rare 1150 · Epic 420 · Legendary 105 · Mythic 15 · Primal 1
```

`rollRarity` multiplies each weight by `1 + luck × 0.021 × i² + depth × 0.0022 × i²`, so luck
and endless depth improve the top tiers with diminishing returns. Items roll 1–7 distinct
affixes depending on rarity; duplicate affixes are forbidden. Salvage values rise steeply
(10 → 3,200 Essence) to make Mythic duplicates feel meaningful.

The gacha is separate and published in the UI:

```
44 / 29 / 17 / 6.6 / 2.1 / 0.45 / 0.05 percent
pity: Legendary at 80 pulls, Mythic at 300; 10-pull floor is Rare+
banners: Emberforge Cache (90 gems, 810 for 10)
         Wildbond Cache (120 gems, 1,080 for 10; heroes 5.5%, pets 9.5%, Essence 3%)
```

## 4. Economy

| Source | Gold | Gems | Other |
|---|---:|---:|---|
| Stage clear | 120 + power × 45 | 30 + power × 6 | XP, shards on boss stages |
| Boss stage | + | 120–400 first-clear bonus | Ember Shards |
| Endless floor | run gold | 12 + floor × 3 (+40 every 5th) | shards scale with floor |
| Chests / events | variable | 10 + power × 0.8 | gear, keys |
| Daily quests | 3,000–6,000 | 60–120 | — |
| Achievements | — | 80–3,000 | — |

Sinks: gear shop (Gold, re-roll Gold), heroes (Gold/Gems), talents (Gold), pets (Gold/Gems),
mounts (Gold/Gems), cosmetics (Gold/Gems), Ember Blessings (Shards). No real-money path
exists anywhere in the code.

The intended pace: a new player clears chapter I in a handful of runs, can afford a first
10-pull after roughly 6–10 stages, and reaches Legendary pity within a week of casual play.
Endless shards make failed runs pay toward permanent power.

## 5. Progression

- **Account level** comes from XP; each level raises base stats and unlocks story chapters.
- **Gear** is the main power spike: item level follows the content, rarity adds a multiplier
  (×1.00 → ×3.15) and affixes add flat/percentage stats.
- **Talents** are a 5-branch, 30-node tree paid with Gold; Essence respecs.
- **Heroes** have base kits and ascension from duplicates.
- **Pets / mounts** give passive bonuses and a visual companion; a pet also attacks.
- **Cosmetics** change hero colors, dice skins, board trails and titles.
- **Ember Blessings** are permanent endless upgrades bought with shards.

## 6. Save

`localStorage` key `emberfall.save.v1`, with an in-memory fallback if storage is blocked.
Schema (`RL.Save.defaults`) covers currencies, gear + inventory, talents, heroes and
ascension, pets, mounts, cosmetics, story clears/stars, endless best and runs, gacha pity and
totals, quests, achievements, stats, settings and play time. Export/import is plain JSON
base64. The Android host flushes the save on pause; a process death cannot lose a completed
fight.

## 7. Performance and accessibility

- Canvas backing stores are capped at DPR 2 (game) and 1.5 (background); the background has
  only 34 particles and pauses when the tab is hidden.
- Animations are short and GPU-friendly (transforms/opacity); "Reduce motion" removes shake
  and most transients; "Fast dice" triples roll-animation speed.
- Buttons are ≥ 44 px tall, focusable, and labelled; modals trap the back button.
- Text uses system fonts with a serif display face, so no font download is needed.
- The APK contains no native libraries, so it installs on any ABI.

## 8. Content pipeline

Items, heroes, enemies, relics, pets, mounts, cosmetics, chapters and quests are data tables
in `js/data/`. Adding a stage is a `stage()` entry; adding an enemy is a row with a base stat
line and a trait. The tests import the same tables, so new content is covered automatically.
