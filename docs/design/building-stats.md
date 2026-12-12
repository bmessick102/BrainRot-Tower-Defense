# Building stats reference

For agents adding a building, a perk tree or a feature that shows building numbers. It lists the stats every
building category shares, where each number comes from, and what to update so a new building shows the same stats
as the others. Written for v0.18.0. If the code disagrees with this sheet, the code is right: fix the sheet.

## Where stats are shown

| Place | Code | What it shows |
| --- | --- | --- |
| Upgrade window bars | src/logic/perkStats.js `upgradeBars`, drawn by src/objects/UpgradeWindow.js `upgradeContent` | The category's standard stats, now and at the next level, out of the top level; at most 5 (`trimBars` drops unchanged ones first) |
| Upgrade window facts | src/objects/UpgradeWindow.js (Blind spot, Damage type, Targets, hero reach and ability uses, Drop the Beat) | Plain rows under the bars; never repeat a bar |
| Research window bars | src/logic/perkStats.js `perkBars` / `masteryBars`, drawn by src/objects/PerkConfirmWindow.js | The same standard stats, now and with the perk, out of the top level with the whole path, then the perk's own number; up to 6 |
| Shop "i" window | src/objects/BuildingInfoWindow.js `openBuildingInfo` | "Build a Cannon?": the standard stats at the level it's built at (with the village's perks and Overdrive), what it takes of its capacity, how many are built, the type's facts, and a Build button |
| Info panel Stats tab | `UIScene.drawInfoStats`, through `infoBars` (src/objects/UpgradeWindow.js) | The standard stats at its level with the next level's gain, Hit points live (lost health darker); `statNotes` lines under them never repeat a bar |
| A visited village's card | src/scenes/VisitHudScene.js `showBuilding`, through `infoBars` / `infoFacts` | The standard stats at its level, then the Upgrade window's facts |
| How to Play building page | src/scenes/HowToPlayScene.js `showBuilding` (`buildingBars`, `buildingFacts`) | The window's look: name and picture on the grass tile, the standard stats at Level 1 or the top level, following the Level buttons, then Type, Targets, unlock hall, capacity, size and the fixed facts no bar shows |
| How to Play enemy page | src/scenes/HowToPlayScene.js `showEnemy` (`enemyBars`, `enemyFacts`) | Not a building, but the same look: Hit points, Damage, Attacks every, Damage per second, Speed, Attack range, then Type: Ground or Air, Role, Space, Bounty |
| Merge window | src/objects/MergeWindow.js | Hit points and damage before and after merging |
| Bar icons | `statIconFor(label, type)` in src/objects/UpgradeWindow.js | Picks the icon from the label text, so reuse existing labels |

`infoStatBars(gs, b, { nextLevel, live, count })` in src/logic/perkStats.js is the one list every info page reads
(`infoBars` adds the icons); `infoFacts(scene, b)` in UpgradeWindow.js is the facts under them.

## Categories

`statCategory(type)` in src/logic/perkStats.js:

| Category | Types |
| --- | --- |
| `defense` | `DEFENSE_TYPES` in src/logic/buildings.js: cannon, archer, mortar, flock, firework, mousetrap, wizard, spear, multiTurret, ksi, ra, catapult; any type not listed below falls here |
| `hero` | `HERO_TYPES`: altar (Brisket King), queenAltar (Hatsune Queen), mageAltar (Locklair Mage), caseoAltar (Captain Case-O) |
| `economy` | `ECONOMY_STAT_TYPES`: mine, storage, house, dj, shakeCollector, shakeStorage |
| `village` | `VILLAGE_STAT_TYPES`: townHall, rvlab, fuelStation, bell |

Walls have levels but no perks and no Research bars.

## Standard stats per category

Every building in a category shows these, in this order, in both the Upgrade and Research windows, whether the
level or perk changes them or not. A stat that gives no number for a type is left out. Labels are player text:
keep them exactly as written so icons and tests match. `standardStats(gs, type)` holds them.

### Defense

| Label | Unit | Source |
| --- | --- | --- |
| Hit points | | `maxHp(b)` (level `hp`, perks `hpPct`, merge `hpMult`, Overdrive) |
| Damage | | level `damage` x `towerDamageMult(b)` x `mergeShotMult(b)` |
| Attack speed | / s | `1 / towerFireInterval(b)` (type `fireInterval`, perks `fireRatePct`, merge `fireIntervalMult`) |
| Range | tiles | `towerRange(b)` (type or level `range`, perks `rangeAdd`, merge `rangeAdd`) |

Extra per type: catapult Pool damage (/ s, level `poolDps` x `towerDamageMult`), ksi Chill (%, level `slow`).

Exceptions, because these defenses don't fire shots:

| Type | Instead |
| --- | --- |
| mousetrap (`trap: true`) | Damage, Hold time (s), Trap radius (tiles), from `trapStatsFor(b)` |
| flock (`support: true`) | Marked damage bonus (%) from `flockMarkBonus(b)`, then Range; no Damage or Attack speed |
| ra (`beam: true`) | Beam damage per second (level `dps` x `towerDamageMult`), no Attack speed |

### Hero

The first four come from `heroStatsFor(altar)` in src/logic/heroes.js, which picks `heroStats`, `queenStats`,
`mageStats` or `caseoStats`. They are the hero's numbers, not the altar's. Then the hero's ability, from
`heroAbilityProgress(altar)` (src/logic/heroAbilityLevels.js `PROGRESSION`: Feast healing, Encore Cloak duration,
Arcane Aegis duration, Zero-G duration), and for the Locklair Mage Sanctuary healing (HP/s, `heal`).

| Label | Unit | Field |
| --- | --- | --- |
| Hit points | | `maxHp` (level `heroHp`) |
| Damage | | `damage` (level `heroDamage`) |
| Attack speed | / s | `1 / attackInterval` |
| Range | tiles | `attackRange` |
| the ability's label | its unit | `heroAbilityProgress(b).value` |

### Economy and village

Hit points first (`maxHp(b)`; the hall puts its capacities before it), then the building's own numbers:

| Type | Own stats (label, unit) | Source |
| --- | --- | --- |
| mine | Bitcoin production (/ min), Bitcoin capacity | `mineProduction(gs, b) * 60`, `mineStockCap(b)` |
| storage | Bitcoin capacity | `storageCapacity(b, gs)` |
| house | Gnomes, Gnome mining speed (%), Gnome repair speed (%) | level `gnomes` + `gnomesAdd`; `gnomeStats(level)` out of Level 1's, x `gnomeMinePct` / `gnomeRepairPct` |
| dj | Range (tiles), Drop the Beat attack speed (%), Drop the Beat time (s), Gnome speed boost (%) | `djStats(b)` |
| shakeCollector | Shake production (/ min), Shake capacity | `collectorProduction(b, gs) * 60`, `collectorStockCap(b)` |
| shakeStorage | Shake capacity | `shakeStorageCapacity(level, b, gs)` |
| townHall | Bitcoin capacity, Shake capacity, then Hit points, Bitcoin income (/ s), Shake income (/ min) | level `capacity`, `shakeCapacity`; `hallIncomeRate(level, hall)`, `hallShakeRate(level, hall) * 60` |
| rvlab | Perk tiers unlocked, Mastery tiers unlocked | `labMaxTier(level)`, `masteryLabLevels()` at or under its level |
| fuelStation | Spells unlocked, Spell strength (%), Spell slots | spells whose `level` it reached; `levelPower(level)` x perks `spellPowerPct`; `spellSlots(gs)` |
| bell | Pulse radius (tiles), Pulses per minute, Ring boost (x), Ring time (s) | `bellStats(b)` |

### Shared extras

- **Damage taken** (%, lower is better): added in any category only when the perk changes armor (`armor`, hero
  `armor` or the King's `heroArmor`).
- **The perk's own number** (Research only): one more bar, from `OWN_STATS` (below). Numbers that only perks change
  live there, not in the standard sets: RV Lab price cuts, Fuel Station spell radius and time, DJ Smaller meter.

## How the numbers combine

- **Level stats**: `levelStats(type, level)` reads `typeConfig(type).levels[level - 1]`. Defenses are in
  `CONFIG.defenses[type]`; every other type is a top-level `CONFIG` entry (src/config.js).
- **Perks**: `abilityFx(b)` merges the building's picks with `mergeFx`. Keys ending in `Pct` or `Add` add up across
  tiers; every other key keeps its largest value.
- **Mastery**: `masteryFxOf(b)` for a merged building (`b.merged`, `b.mastery` = tiers it has). Every key keeps its
  largest value.
- **Merging**: `CONFIG.merges[type]`: `hpMult`, `damageMult`, `fireIntervalMult`, `rangeAdd`, plus an ability and a
  5-tier `mastery` track. `mergeDpsMult` / `mergeShotMult` in src/logic/buildings.js apply them.
- **Overdrive** (late game): `overdriveMult(b)` in src/logic/overdrive.js multiplies defense damage and hit points (and the heroes' through their
  stat functions).
- **Village-wide boosts** such as the Village Bell's ring (`bellBoost`) and Vault Annex capacity (`villageCapMult`) are
  already inside the economy functions above. Use those functions instead of reading level fields directly.

## Perk effect keys and their own-number labels

Perk tiers are in src/abilityConfig.js (`ABILITIES`, `ECONOMY_ABILITIES`), Mastery tiers in `CONFIG.merges[type].mastery`.
Each tier has `fx`, an object of effect keys. Naming conventions:

| Suffix | Meaning | Combines |
| --- | --- | --- |
| `...Pct` | percent, already x100 (25 = +25%) | added |
| `...Add` | flat amount added to a base stat | added |
| `...Every` | a timer: every N shots or seconds | largest |
| `...Seconds` | how long something lasts | largest |
| `...Mult` | times the damage | largest |
| other | a fraction (0.4 = 40%), a count, or 1 for an on/off switch | largest |

`OWN_STATS` in src/logic/perkStats.js maps a key to `[label, kind, 'cut'?]`. Kinds: `pct` (shown as is, %), `frac`
(x100, %), `tiles`, `s`, `n` (a count), `x` (multiplier). `'cut'` marks a key that lowers something, such as
`brewCostPct: -15`; its bar reads as a positive cut ("Cheaper brews 15%"). The Research window shows the first key
of the tier with a label whose value the tier changes. Switches, timers and keys that mean little alone have no
label, so those tiers show only the standard bars.

## Adding a building or a perk: checklist

1. **Config**: give every level `cost` and `hp`, plus the category's fields: defenses `damage` (or `dps` for a beam)
   and a type-level `fireInterval` and `range`; heroes `heroHp` and `heroDamage`; economy buildings the numbers they
   make or hold (`production`, `stockCap`, `capacity`...).
2. **Category**: a defense goes in `DEFENSE_TYPES`; a hero in `HERO_TYPES` with a `heroStatsFor` branch returning
   `maxHp`, `damage`, `attackInterval`, `attackRange`; an economy or village building in `ECONOMY_STAT_TYPES` or
   `VILLAGE_STAT_TYPES` with a `case` in `standardStats` for its own numbers.
3. **Stat functions**: read numbers through one function per stat that applies level, perks, merge and boosts (like
   `mineProduction`), and use it in the game logic and `standardStats` alike, so every screen agrees.
   `standardStats` feeds every page in the table above.
4. **Notes**: a line for the info panel goes in `UIScene.statNotes`, never repeating a bar. A new bar label may need an
   icon rule in `statIconFor`.
5. **Perks**: name new `fx` keys with the suffixes above. Add an `OWN_STATS` label for any key with a number a player
   cares about. tests/v018-perkStats.test.js fails if a label names a key no tier uses, has parentheses or says
   "gold", and checks every tier's bars are finite and include the category's standard stats.
6. **Player text**: labels follow README "Writing player text": short, no parentheses, Bitcoin and Shakes (never gold
   or Burgers).
7. **Check**: `npm test`, then open the Upgrade and Research windows, the shop's "i", the info panel's Stats tab and
   How to Play for the new type on desktop and at 844x390 and confirm the bars fit. Upgrade shows up to five bars and Research six; with more, a stat that doesn't change is
   dropped first. Keep a category's standard set to five or fewer so Upgrade never drops one that grows.
