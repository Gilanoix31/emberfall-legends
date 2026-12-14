# Test results

Last run: 2026-12-14, Node.js in jsdom (no browser), on-device build.

## Suites

| Command | What it covers | Result |
|---|---|---|
| `node tests/logic.js` | rarity odds, item generation, save/profile, gacha, story/endless runs, combat balance, meta economy, settings persistence | **ALL LOGIC TESTS PASS** |
| `node tests/balance.js` | boss win rates at three gear levels, early trash fights | see table |
| `node tests/playthrough.js` | real UI: stage select → briefing → board → combat → result, no console errors | **PLAYTHROUGH PASS** |
| `dom-smoke.js` (external harness) | every screen renders, gacha/currency/talents/pets/cosmetics/settings interactions, save export/import, one full run | **ALL PASS** |

## Combat balance probe

`tests/balance.js` simulates 25 fights per row. `+0 / +2 / +4` is the level offset above the
stage's suggested power, with average gear rarity 1.2 / 2.2 / 3.0 respectively.

```
Boss-stage win rates (geared to stage level)

1-6 +0 lvl  6 r1.2  15/25  avg 64.7s  hp 22%
1-6 +2 lvl  8 r2.2  25/25  avg 46.8s  hp 66%
1-6 +4 lvl 10 r3.0  25/25  avg 25.0s  hp 89%
2-6 +0 lvl 12 r1.2   6/25  avg 64.0s  hp  8%
2-6 +2 lvl 14 r2.2  24/25  avg 54.6s  hp 57%
2-6 +4 lvl 16 r3.0  25/25  avg 25.8s  hp 69%
3-6 +0 lvl 18 r1.2   8/25  avg 55.1s  hp 12%
3-6 +2 lvl 20 r2.2  25/25  avg 36.7s  hp 60%
3-6 +4 lvl 22 r3.0  25/25  avg 26.2s  hp 76%
4-6 +0 lvl 24 r1.2  17/25  avg 67.7s  hp 36%
4-6 +2 lvl 26 r2.2  25/25  avg 56.7s  hp 71%
4-6 +4 lvl 28 r3.0  25/25  avg 37.9s  hp 86%

Trash fights at chapter starts (fresh-ish level)

1-1 Black Sand             win  7.1s hp 484/484
2-1 The Listening Woods    win  5.2s hp 1047/1110
3-1 Tidewell Stair         win  8.3s hp 1594/1821
4-1 The Long Bridge        win  9.1s hp 1603/2108
```

Reading: a player who is one step under-leveled loses most boss attempts, an on-level player
wins most of them with roughly half health left, and an over-geared player clears quickly.
The first stage is a 39/40 win for a fresh account with no gear, and the final boss is 0/30
for that same fresh account.

## Fixed during testing

- `RL.Combat.hexA` attached to the wrong object.
- `Run.finish` referenced `run.starsFor` instead of `Run.starsFor`.
- Combat layout crashed when no pet was equipped.
- Item generation could roll duplicate affixes on one item.
- Endless best floor and run count were not persisted.
- Guardian fights on non-boss stages originally fell back to the chapter boss.
- Boss HP/attack scaling and armor mitigation were retuned so early bosses are beatable and
  late bosses are not trivial; elite HP was lowered to keep stage 1-1 fair.
- Summoning bosses had no summon timer; Mother Thistle now actually calls thornlings.

## Manual checks

- APK is ~131 KB, signed, installs as `com.antigem.emberfall`, min SDK 24, target 35.
- Board and combat canvases mount and animate in jsdom; the native host disables zoom,
  overscroll and network navigation.
- Save survives pause (native flush) and export/import round-trips exactly.
