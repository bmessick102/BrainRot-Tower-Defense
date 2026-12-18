# Changelog

The version shows in the bottom-left corner of every screen (`package.json` `version` plus the commit). Details for everything below are in [README.md](README.md).

## 0.24.4

An Overdrive preview at the top Village Hall; Overdrive itself still opens with the wave 150 Final Siege (Brady). No
database change; saves need nothing.

### Changes

- **Overdrive preview** (Brady: keep wave 150, preview at VH20): overdrive.js `overdrivePreview(state)` is true when
  the Village Hall is at `maxLevel('townHall')` and `finaleBeaten` is false. AbilityWindow's Overdrive tab then draws
  in Overdrive blue instead of grey: the title "RV Lab · Overdrive · Preview", each level's bonus under its node, the
  bonus meter filled to the picked level, the building picture undimmed and a "Preview" tag. Its own notes; the
  Upgrade button stays off ("Beat the Final Siege first"). `overdriveTrack` / `overdriveOffer` still return null
  before the Final Siege, so nothing can be bought. Test: tests/v0244-overdrivePreview.test.js.

## 0.24.3

Steeper Mastery prices and the league card's text on tags (Brady). No database change; saves need nothing.

### Changes

- **League card text**: LeagueRow `addWavePill` (a dark `drawLabelPill` with a cream label and a gold number) for
  "Furthest wave N" in the How to Play Leagues tab and the Profile and for the two waves under the league bar.
  `addLeagueProgress` now ends the bar `icon + 4` px before each badge instead of running under them. The pill's
  graphics are created before its text: in a Modal every object shares one depth, so creation order stacks them (the
  Profile hid the text otherwise).

### Balance

- **Mastery prices** (Brady: Mastery tiers are like upgrades): `masteryPrices.costs` 1,800 / 3,000 / 4,500 / 6,300 /
  8,400 -> 2,000 / 4,000 / 6,500 / 9,000 / 12,000 Shakes (tier 5 = RV Lab Level 10's price, inside the VH13 cap);
  `MASTERY_GOLD_SHARES` 0.15 / 0.25 / 0.4 / 0.6 / 0.85 -> 0.15 / 0.3 / 0.6 / 1 / 1.6 of the merge fee (all five: 3.65x
  the fee, was 2.25x; a 115,200 merge 17,280 ... 184,320, the Diddypult 69,120 ... 737,280). Owned tiers stay. Tests:
  economy10, v019-masteryPaths.

## 0.24.2

Defense rebalance so the wave 150 Final Siege is beatable after v0.24.0's knockback weights (Brady), and a livelier
league card. No database change; saves need nothing.

### Changes

- **League card** (Brady: "more visually interesting"): LeagueRow `addLeagueShowcase` puts the badge on a deep tile in
  its league's color (`LEAGUE_DEEP`) with turning rays (`league_rays` canvas texture), a pulsing glow and a floating
  badge (no tweens on low quality). `addLeagueProgress` now has your league's badge at the bar's left end and the next
  one's, dimmed, at the right, a knob at your furthest wave and, with `tag`, a pill naming it (How to Play only). Used
  by the How to Play Leagues tab and the Profile; the "Through X" line is gone.

### Balance

- **Final Siege rebalance** (scripts/sim-maxed-base.mjs, live wave 150, 4 seeds: v0.24.1 1/4 on the legacy base;
  now 4/4 legacy, 2/4 value base). config.js: every defense's `hp` +15% at every level; Tower of Rah beam x1.5 more
  (x1.25 x1.2) and `range` 6 -> 6.5; Diddypult `damage` x1.3, `pool` radius 1.5 -> 2, slow 0.25 -> 0.4, pool burn
  x1.25; Cannon, Mortar, Gandolf and Firework `damage` +10%, KSI +15%. Tests updated: multiTurret (hp), spearThrower
  (Spear L1 now exactly 1.5x the Cannon), v024-levels (Rah L10 hp 2468, dps 142).

## 0.24.1

The RV Lab opens perks on Levels 1-5 and Mastery on 6-10, and the Leagues tab and Profile get the RV Lab look (Brady).
No database change; saves need nothing.

### Changes

- **RV Lab levels** (Brady): abilities.js `labLevelForTier(tier)` = tier and `labMaxTier(lab)` = min(5, lab), so Levels
  1-5 open perk tiers 1-5 of every tree (the lab's own included); `masteryPrices.labLevel` [6, 7, 8, 9, 10] opens the
  Mastery tiers (merge.js `masteryLabLevels`, `masteryTiersAtLab`), replacing v0.24.0's Village Hall 12-15, and Mastery no
  longer needs the finished perk path (`masteryPathFromTier` -> Infinity). A defense still uses a tier from its own
  building level. Owned perks and Mastery stay. RV Lab window, upgrade notes, stat bars, perk bar and How to Play follow.
- **Leagues tab and Profile** (Brady: like the RV Lab and building windows): uiDraw `drawBandCard` / `BAND_H` (a card
  with a colored header band) for every section; the league badge on a showcase tile; LeagueRow `addLeagueTrack` (every
  league on one straight track in the stat-bar look, a YOU pin at your exact spot by waves; replaces the v0.24.0
  ladder) and `addLeagueProgress` (one bar through your own league, its first wave to the next league's), both green in
  the building windows' stat-bar look; no
  waves-to-go text; the Profile's name on a band in its league's color with Prestige and Overdrive as pills, and its
  lifetime stats as fact rows; How to Play's league notes as icon tips.

## 0.24.0

Brady's v0.24 audit: perks by building level, Mastery by Village Hall, the 50% aura rule, enemy weights, spells on
heroes, new wall and spell prices, every defense at 5 or 10 levels, and a UI pass (perk chips, spell bar, wave HUD,
league ladder, Profile, skeleton loaders). The audit and every decision are in docs/design/v0.24.0-audit.md. No
database change. **Saves:** version 19 (`migrateV18`): Towers of Rah move up their stretched levels
(`RAH_V19`: 8 -> 10, a Great Pyramid stays merged at the top); a Fuel Station at Level 11 or 12 becomes Level 10 and
gets back the 6,000 / 7,500 Shakes those levels cost, even past the cap. The defense balance changes are
approved by Brady after the scripts/sim-defense-roles.mjs results (see Balance).

### New Features

- **Enemy weight**: every `CONFIG.enemies[kind]` has `knockResist` (0 light, 0.25 medium, 0.5 large, 0.75 heavy, 1 every
  boss). motion.js `shove()` applies it to one-off pushes and pulls (Cannon knockback, MultiTurret, DJ Bass Drop, the
  King's Whole Hog and Ground Pound, the Mega Cannon roll, Diddypult Pressure Cap, Village Bell and Hall stomp); the
  Harpoon drag and Sky Net pull are cut by it too. Gandolf's Blink and Case-O's Zero-G are not pushes and skip it.
  Tiredness (`e.knockTired`, `CONFIG.rules.knockFatigue` { perTile 1, decay 0.4, free 1, full 2 }) caps sustained
  pushing at 0.4 tiles/s, below the slowest pushable enemy. Replaces the Bell's `bigKinds` / `bigShare` (Thunder Bell is
  now `bellResistCap` 0.5) and the Mega Cannon's boss check. How to Play shows each enemy's Weight (facts cap 6 -> 9).

### Changes

- **Perks by building level** (defenses and traps): abilityConfig `perkLevelFor(type, tier)` = ceil((2T - 1) x top
  level / 10), so 1/3/5/7/9 on 10 levels and one a level on the Diddypult; `picksFor(research, type, level)` gives a
  building only those tiers (createBuilding, syncAbilityPicks, load). Research stays per type. Economy buildings,
  heroes, the Hall, lab and station unchanged. Older villages: a low-level defense loses higher tiers until upgraded; no
  research or Shakes lost. The upgrade window names the perk a level turns on; the RV Lab says "Level 5+ · 2 of 3 built".
- **Mastery**: `masteryPrices.townHall` [1, 12, 13, 14, 15] replaces `labLevel`; Tier 1 needs only a merged building,
  Tiers 2-5 the finished perk path (`pathFromTier` 2) and their Village Hall. merge.js `masteryHalls`,
  `masteryTiersAtHall`, `masteryPathFromTier`; `masteryLabLevels` removed. Owned tiers stay.
- **Overdrive**: overdrive.js `overdriveTreesReason` needs the perk path and, for merging types, the Mastery finished.
  Still bought per type for every copy at any level. Levels already bought stay. The Overdrive screen says so.
- **Aura coverage**: src/logic/coverage.js (`coverageShare`, `auraCovers`, `auraCoversFrom`; 4 x 4 samples a tile):
  a player's aura or spell reaches a building when at least `CONFIG.rules.auraCoverage` (0.5) of it is inside. Used by
  the DJ, Mage, Hall rally, King, Queen, Rage / Heal / Invisibility, Storage auras, F.L.O.C.K Commander (was center to
  center) and Firework Celebration (same). Walls, enemy effects on buildings and Cauterize keep "any part".
  GameScene `auraHighlight` tints what each aura or an aimed spell reaches; spell rings use the local ellipse.
- **Spells on heroes**: heroSpells.js; Rage, Heal and Invisibility mark walking heroes in the circle (by point) and the
  Mage's altar; `rageRate` / `rageDamage` in each hero module, `spellHidden` in heroes.js `fightableHeroes` / `hitHero`.
  Marks end when a hero goes down; HeroView shows rage, heal and hidden.
- **Levels**: Tower of Rah 8 -> 10 (stretched, same Level 10 as the old 8, capacity-curve prices 675 ... 345,600),
  Fuel Station 12 -> 10 (spells at 1/3/5/7/9/10, `powerPerStep` 0.144 so Level 10 is x1.72), Shake Storage 16 -> 20
  (Levels 17-20 at VH17-20, +17,280 Bitcoin, +1,200 capacity). assetPlan `ART_TIERS` for ra, fuelStation, shakeStorage.
- **UI**: StatusChip.js chips under RV Lab perks and Mastery tiers (uiDraw `drawLabelPill`); "Fully researched /
  mastered" on the gold ribbon; What's New tags as label pills (Balance amber 0xd9871e); hotbar on the shared tray with a
  color band per slot, card tooltips with the spell's numbers, used-up spells keep a grey slot until the wave ends
  (hotbar.js `state._hotbarSpells`), press-and-hold tooltips on touch; wave HUD: slate wave plate, play mark on Start
  Wave, rounded speed button; LeagueRow.js `addLeagueStairs` (columns rising from Bronze to WarLord, glows, a stat-bar
  progress line) in How to Play and the Profile; Profile cards on `drawCard`, three stat rows a page; Skeleton.js
  loaders in the Leaderboard, player card, search, Profile rank and Settings privacy switch.
- **Fuel Station**: "Pour out" is "Remove Item" and plays `sfx_sell` on `spellDiscarded`. Brady's brew sound replaces
  `sfx_spell_brewed`; the last tier of a perk path or Mastery plays Brady's `sfx_perk_final` (4 s, faded) instead of
  `sfx_ability_unlocked` + `sfx_achievement` (GameScene, asked of the tree).
- **Blade Tower**: `SPRITE_SCALE.boomerang` 0.64 -> 0.59, the Cyclone Glaive's `art.scale` 1.36 -> 1.25; the Glaive's
  ordinary throws use `proj_glaive` at 52 px.
- **Pinned enemies**: EnemyView `drawPin` shows `proj_spear` through the enemy instead of lines drawn in code.
- **Building panel perk bar** (src/objects/PerkBar.js `drawPerkBar`, replaces statChips `drawPerkChips` /
  `drawMasteryChips` in the Stats tab): RV Lab-style rows, a node per tier with a status chip (On, Lv N, Ready, VH N),
  the gold Mastery row on merged buildings, node tooltips (UIScene `showPerkTip`), the label block opens the RV Lab.

### Balance

- **Defenses** (Brady approved the sim-defense-roles.mjs proposal): Spear Thrower damage -20% (72 ... 537) and
  `pierce.max` 4 -> 3; Sniper Tower health -25% (541 ... 4,028); Tower of Rah `dps` +35% (27 ... 94) and `stages` at
  1.5 s / 4 s (was 2 / 5); Diddypult `damage` and `poolDps` +50%, `minRange` 6 -> 4; Locklair Tower damage +10%
  (12 ... 87); Barrage Bastion `damageMult` 2 -> 1.7; Litman Triple Mortar `triple.shellMult` 0.67 -> 0.8 and its
  Heavier Shells Mastery 0.75 -> 0.9. Solo sims after: Spear still first per capacity (167 vs 189 mixed, Level 10),
  Rah 14% -> 23% of a mixed wave, Diddypult barely moved alone (it needs walls in front). A maxed VH20 village
  (sim-maxed-base.mjs, now skipping types newer than its fixture) still clears waves 60 / 100 / 140 at full hall HP.
- **Walls**: per-wall prices 125 / 270 / 590 / 1,290 / 2,300 / 2,625 / 2,860 / 3,050 / 3,200 for Levels 2-10 (were 20 ...
  1,200), so a full set costs about 75% of the hall's biggest possible Bitcoin storage when the level opens
  (tests/v024-walls.test.js). Level 1 stays 10. A new Level 10 wall costs 16,320.
- **Brewing**: spells.js `brewCost` x `levelPower(Fuel Station level)`.

### Bug Fixes

- Mastery prices now turn red when they can't be paid. The Effects tab no longer says Rage hits every building.

### Tools

- scripts/sim-defense-roles.mjs: each defense alone at equal capacity against swarm, tank, air and mixed waves.

## 0.23.4

The Diddy Trebuchet's giant barrel gets Brady's picture. No database change; saves need nothing.

### Changes

- **Barrel picture**: `proj_barrel` (art-source/projectiles/proj_barrel.png, prepared to 128 px by a new `prepare-art`
  rule) replaces the barrel drawn in code, which stays in ProjectileView `ensureBarrelTexture` as the stand-in until the
  picture loads. `BARREL_WIDTH` 34 -> 44 px, since the picture's pink splash takes about a fifth of its width: the barrel
  itself stays about 35 px, roughly three oil jugs. Loaded up front with the other projectiles (src/assetManifest.js).

## 0.23.3

Sniper Tower and Blade Tower polish (Brady): one picture, shots from the barrel and the hand, shots easy to see. No
database change; saves need nothing.

### Changes

- **No mirroring**: `mirrorToward` removed from `CONFIG.defenses.sniper` and `CONFIG.merges.sniper.art`; the Sniper
  Tower and Railgun Spire keep one picture (BuildingView still supports the flag; no type uses it).
- **Muzzles**: `MERGED_MUZZLE` gets each Sniper picture's rifle mouth, measured on the trimmed webps
  (`bld_sniper_lv1` 0.726 / 0.428 ... `lv5` 0.682 / 0.442) and the Railgun Spire's barrel (0.676 / 0.439). New
  `RAIL_EYE` (BuildingView) keeps Rail Shot's laser and slug on the Spire's eye (0.572 / 0.837): `muzzlePoint(table)`,
  RailFx `ends`. The Blade Tower's hand points (v0.23.0) were re-checked on the webps.
- **Visible shots**: `CONFIG.projectiles.sniper.speed` 60 -> 30 tiles/s (still the fastest shot); ProjectileView
  `DISPLAY_WIDTH.sniper` 46 -> 104 (the bullet about 18 px), drawn from its tip (`setOrigin(0.95, 0.5)`) so it leaves
  the mouth, with `attachTracerGlow` (an ADD light, untinted at night). `boomerang` 30 -> 42, `glaive` 60 -> 72, each
  with two afterimages (`GHOST_STEP` 3 frames, alpha 0.38 / 0.18).
- RV Lab card: requests its level picture (`levelArtKey`) and redraws when it arrives, like the merged picture did.
- Shop card trait "Snipes · Ground & Air" for the Sniper Tower; BootScene stand-in looks for `sniper` and `boomerang`.
- Tests: tests/v0233-sniperBlade.test.js.

### Bug Fixes

- ProjectileView: rotating shots (arrows, rounds, fireballs, rockets, bolts) took their direction from their movement,
  so the first frame pointed right; it now points at the target's hit point.

## 0.23.2

A new app icon. No database change.

### Changes

- **App icon** (Brady's art): Tung Tung Tung Sahur close up with his bat on a blue background, master
  docs/branding/app_icon.png (1024), and just his face for the 32 px tab icon (docs/branding/app_icon_small.png).
  `npm run make-icons` rebuilt public/apple-touch-icon.png, icon-maskable-512.png, favicon-32.png, favicon-192.png and
  icon-512.png; index.html and the manifest are unchanged (same file names). The "Turn your phone" window shows the new
  apple-touch-icon. og-image.png (the link preview) still shows the logo. Home-screen installs may keep the old icon
  until re-added.

## 0.23.1

The perk path icon in the RV Lab, and a script that builds every app icon from one picture. No database change.

### Changes

- **Perk path icon** (Brady's art, `ui_stat_perkpath`, `PERK_PATH_ICON` in assetKeys.js): AbilityWindow's perk rows
  carry it as `mark` over their letter, as the Mastery rows carry `MASTERY_ICON`. How to Play's "Pick a path" tip shows
  it, so it takes `ui_stat_research`'s place on the tip sheet (tipSheetKeys.js; v0222-tipsheet test resolves it).
- **`npm run make-icons`** (scripts/make-icons.mjs): builds apple-touch-icon (180), icon-maskable-512, and the rounded
  favicon-32, favicon-192 and icon-512 (corner radius 22.5% of the side, the same as the v0.8.1 files) from
  docs/branding/app_icon.png; an optional docs/branding/app_icon_small.png is used for the 32 px icon. The icons
  themselves are unchanged until new art is added.

## 0.23.0

The Blade Tower, a new defense at Village Hall 16, and its merge, the Cyclone Glaive. No database change; older saves
need nothing (a new type only).

### New Features

- **Blade Tower** (type `boomerang`, players see "Blade Tower"; Brady's art; docs/design/v0.23.0-blade-tower.md):
  `CONFIG.defenses.boomerang`, ground and air, range 6.5, a throw every 2.2 s, `defaultPriority: 'last'`, opens at
  **Village Hall 16** (halls 15-20 had no new defense), 10 levels, 2 Defense Capacity, prices the weight-2 curve
  (450 ... 230,400 Bitcoin, like the Sniper Tower), HP 600-4,470, damage 40-300 (x1.25 a level). Last in the shop
  (`DEFENSE_TYPES`, `LISTED_BUILDINGS`).
  - src/logic/boomerang.js: `stepBladeTower` (from combat.js `stepDefenses`, like the MultiTurret's volleys) throws a
    tower projectile (`kind: 'boomerang'`, `p.boomerang`) stepped by `stepBoomerang` (from `stepTowerProjectile`). It
    flies an oval loop from the tower to `past` (1) tile beyond its target and back in `flight` (1.4) s, shorter throws
    quicker (down to 45%); `width` 1.2 across; reach `max(hitRadius 0.6, width / 2)` so the target is always hit both
    ways. Every enemy it passes is hit once out and once back, up to `perPass` (6) each way; no splash, not single
    (a spinning Ballerina is hit), not on Skibidi Toilets tunneling unseen.
  - Perk tree Glaive / Juggler / Guardian (abilityConfig.js): Sharp Edge, Wide Loop (`loopWidthPct`), Return Fire
    (`returnPct`), Long Haul / Razor Glaive (`passHits` 10 / 20); Quick Catch, Twin Throw / Hat Trick (`boomerangs` 2 / 3:
    the second loops the other side, the third goes to the next enemy by priority), Rebound (`bladeBounce` 2: a
    knockout bounces on once), Boomerang Storm (`rangStormEvery` 4, `rangStormCount` 8 in a ring); Bonk (`bonkStun` 0.3
    on the second hit, bosses slowed), Keen Eye (`seeInvisible`, `revealHidden`), Swat (`swatShots`: enemy shots in
    `state.projectiles` knocked down, not La Vaca's boulder or Big Yahu's missile, not bosses'), Disarm (`rattleOnHit`
    0.25 for 4 s, the Sniper's Rattled), Bodyguard (`guardRadius` 4: every `guardEvery` 1 s a shot at a building that
    close is knocked down). OWN_STATS labels in perkStats.js; the stat screen adds "Enemies hit per pass".
  - Art: `bld_boomerang_lv1..lv5` (a picture every 2 levels, `SPRITE_SCALE.boomerang` 0.64 and `TIER_GROWTH` 0.04,
    see Changes; the merge `art.scale` 1.36), `proj_boomerang`,
    `proj_glaive`, 25 perk icons (`ui_perksheet_boomerang`), `ui_ability_full_circle`, footprints in artFootprints.js;
    the icons defogged, trimmed and padded square with a 5% margin. Sound `sfx_boomerang_throw` (Brady's whoosh, first
    1.8 s kept: prepare-audio `CLIPS`), `FIRE_SFX.boomerang` / `glaive`.
  - Views: ProjectileView `syncSpinner` (the boomerang leaves Blade's hand, `MUZZLE.boomerang` 0.85, flies 30 px up,
    spins, comes back); src/objects/BladeFx.js (Rebound streaks, swat bursts, the Full Circle ring, the Bodyguard's
    boomerang circling the tower), wired in GameScene ("BONK!" float). Shop card trait "Sweeps · Ground & Air".
  - The Rattled effect page lists the Blade Tower's Disarm as a cause.
- **Cyclone Glaive** (`CONFIG.merges.boomerang`): two Level 10 Blade Towers, 230,400 Bitcoin + 4,500 Shakes, x2 HP and
  damage, +0.5 range. Full Circle: every `glaive.every` (8) s with an enemy in range, a `kind: 'glaive'` projectile
  circles the tower at `range - width / 2` for `lap` (1.2) s, hitting every enemy in the `width` (1.2) band once a lap
  for `mult` (2) x a hit, ground and air (`stepGlaive`, sweep by angle so no step skips anyone). Mastery A Tempest:
  `glaiveLaps` 2 / 3, `glaiveWidthMult` 2, `glaiveEveryCut` 2 (every 6 s), `glaiveSlow` 0.3 for 3 s, `glaiveMult` 4.
  Mastery B Seeker: after its laps the glaive bounces to the nearest enemy in range (never the one it just hit) for
  `bounceMult` (2) x a hit: `seekBounces` 3 / 5 / 8, `seekRampPct` 20 per bounce, `seekArmor` 2 on armored enemies,
  `seekKillBonus` (a knockout's bounce is free). Muzzle `MERGED_MUZZLE.bld_boomerang_merged`.

### Changes

- **Buildings grow with their level in every menu** (Brady: standardized for every building): new BuildingView
  `menuSizing(scene, key, level)` returns the top level's picture and this level's width as a share of it, from
  `plotWidthShare` and `TIER_GROWTH` as the village draws it. PurchasePreview `drawShowcaseTile` fits the top level's
  picture to its box (`fitWidthFor`, with the `TALL_ART` and 85% Sniper/Blade rules) and draws a lower level at that
  share, never past its own fit. Callers pass `level` in the picture: UpgradeWindow, BuildingInfoWindow, SellWindow,
  AbilityWindow (RV Lab card and perk sheet), UIScene info panel (cache key now includes the level), VisitHudScene,
  HowToPlayScene. Top levels, merged pictures, walls and hero altars are unchanged.
- **Blade Tower grows like the other towers**: `SPRITE_SCALE.boomerang` 0.67 -> 0.64, `TIER_GROWTH.boomerang` 0.02 ->
  0.04, so 95 -> 129 px tall at zoom 1 from Level 1 to 10 (+36%; Locklair +33%, Sniper +40%), Level 10's feet inside
  the tile; plain Blade pictures drawn at 85% in menus (`PLAIN_SNIPER_SHARE`) so the Cyclone Glaive reads bigger.
- combat.js exports `hitEffects` and `onTowerKill` (boomerang.js reuses them).
- Tests: tests/v023-blade.test.js; the type lists in capacity, catapult, merge, multiTurret, townHalls, v017-lategame,
  v017-overdriveLab and v022-sniper tests include the Blade Tower (the Diddypult is no longer the last unlock).
- **Blade's boomerang leaves his hand** (Brady): `MERGED_MUZZLE` gets each Blade Tower picture's boomerang, measured on
  the pictures (`bld_boomerang_lv1` 0.301 / 0.856 ... `lv5` 0.263 / 0.844), so it leaves and returns there, not at his
  head (`MUZZLE.boomerang` stays as the fallback).
- **New Cyclone Glaive picture** (Brady's "Blade Tower V3": a stone tower on a round base, Blade holding the glaive up
  at the top left); its size and glaive point re-measured.
- **Mastery icons** (Brady picked from two sets): Tempest `m1`-`m5` and Seeker `n1`, `n3`, `n5` are the new set (the
  glaive matches `ui_ability_full_circle`); Seeker `n2` (the clover) and `n4` (the armor plate) stay. Each trimmed and
  padded square with a 5% margin.
- **Selling has a sound**: Brady's `sfx_sell`. SellWindow (every sell, from the quick bar or the Info panel) and Edit
  Mode's Remove All already played `SFX.sell`, but the file never existed.
- README: the "Never attach a picture to an icon prompt" section is gone again (Brady: it made icons inconsistent).

### Bug Fixes

- **RV Lab padlock tooltip closed while hovered**: the window redraws on every Shakes or Bitcoin change, which rebuilt the
  padlock and dropped its tooltip. AbilityWindow `lockButton` keeps the hovered padlock in `m.lockHover` and shows its
  tooltip again at once when the redrawn padlock is still under the pointer.

## 0.22.6

The Sniper Tower racks its next round between shots. No save or database change.

### Changes

- **Sniper Tower reload sound** (Brady's clip, `sfx_sniper_reload`, 1.44 s, re-encoded at 128k): GameScene plays it
  `SNIPER_RELOAD.delay` (1 s) of game time after each `sniper` shot (`projectileFired`), divided by the wave speed since
  scene timers run in real time, cut to the time left before the next shot (`towerFireInterval`), skipped when that's
  under 0.4 s, and only while the tower stands and a wave is on. Volume 0.85.

## 0.22.5

Mine and Storage upgrades cost Shakes, clearing obstacles scales with the Village Hall, locked perk paths get a padlock
button with a tooltip, Overdrive shows on the badge, the Mage gets the ring badge, the Railgun Spire is resized, and the
loading picture no longer flashes behind the menu. No save or database change.

### Changes

- **Overdrive on the badge** (Brady): BuildingView `drawRing` shows `ui_overdrive` in the badge's middle (instead of the
  merge gear or the blue disc) once a building has Overdrive levels, with a pulsing additive `OVERDRIVE_GLOW` halo
  (`chipOdPulse`, stopped in `destroy`), and the level in electric blue (#e8f7ff, a #0b3f8f stroke, a blue glow shadow).
  The pill under the ring keeps the Overdrive level. The old "Overdrive N" tag never shows now.
- **Padlock button on locked paths** (Brady): AbilityWindow `lockButton` makes the one-path lock (perks and Mastery) a
  round button: hand cursor, grows on hover, pushes in on press with the click sound, and a tooltip in the hotbar's look
  ("Path B is locked: You picked Path A for your ... Reset the path on the left to pick another one."; Mastery the same
  for its path). On touch a tap toggles the tooltip. Rows carry it as `lockTip`.
- **The Locklair Mage's label** (Brady): labelled, he gets the ring badge (level, perk ring, Overdrive) left of his
  health bar, which drops its crown; unlabelled his crown bar shows as before.
- **Railgun Spire sizes** (Brady): map `art.scale` 1.56 -> 1.42 (about 0.82 of the tile wide; a Level 10 Sniper 0.74). In
  the menus both pictures fill the room above the tile and the Spire's is the taller, slimmer one, so PurchasePreview
  draws the plain Sniper Tower at `PLAIN_SNIPER_SHARE` 0.85 of its size: the Spire is the bigger one everywhere.

### Balance

- **Mine and Storage upgrades in Shakes** (Brady chose upgrades only): Levels 2+ of the Bitcoin Mine (10) and Bitcoin
  Storage (20) have `costCurrency: 'rp'` at a tenth of their Bitcoin price (Mine 30 ... 7,680, Storage 30 ... 19,200);
  Level 1 (building one) stays Bitcoin, so the tutorial and a new village never wait on Shakes. Every level fits the Shake
  cap of the Village Hall that opens it (Level 2 at VH2: 30 of 75; Level 10 at VH10: 7,680 of 12,650; Storage 20 at
  VH20: 19,200 of 27,550), and every Shake Collector and Shake Storage level fits the Bitcoin cap of its hall
  (tests/v0225-shakePrices.test.js). legacyPrices.js freezes the Mine's old Bitcoin prices, so a pre-v0.18 save's `paid`
  still matches what it spent.
- **Obstacles x hall level** (Brady): decor.js `decorRemoval`: removeCost and Shakes times the Village Hall level (a tree
  at VH10 1,000 Bitcoin for 30 Shakes, a grove 3,000 for 80, rocks 1,500 for 40).

### Bug Fixes

- **Splash flash after loading**: the backdrop cross-faded from the splash to the menu picture over 0.5 s while the menu's
  buttons were already up. `applyMode` now cuts from loading to menu (and a cut sets the pictures this frame, not the next).

## 0.22.4

Lirili Larila becomes the boss of Boss Wave 40 with Time Stop, the Village Bell recharges with time too, meters sit beside
the badge, and the menu's characters can't be clicked from a village or a visit. **Save version 18** (`migrateV17`);
no database change.

### New Features

- **Lirili Larila, a boss** (Brady; `CONFIG.enemies.lirili`, src/logic/lirili.js): `boss: true`, `fromWave` 40, no
  `baseCount` (it left the regular waves it joined at 34), 6,000 HP, Space 35, radius 0.6, speed 0.42, 120 per 2.2 s,
  bounty 200; quake radius 3 / 200 damage / walls 4x (was 2.5 / 150). Time Stop (`timeStop { first: 4, every: 14, radius:
  4.5, seconds: 2.5, poseSeconds: 0.8 }`, `stepTimeStop`): defenses in reach, not traps or hero altars, get `b.stunT`;
  emits `timeStop` (GameScene: ring, "TIME STOP!", `sfx_lirili_voice`, "Stopped!"). specialEnemies.js
  `ACTION_ABILITIES` rows can now `passes` (decide the step only when busy), so its quake still runs. Boss Wave 40 is the
  first without a debut (Siege 75's `noBossWaveWithin` blocks 70 and 80); `newBossKinds` is lirili, tropy, patapim,
  nick, and from 40 it takes the second regular slot alone until Tropy is met. Removed from `headlinerCap.kinds`, the
  Earthshaker theme (and `waveThemes.order`) and the Siege theme's mix. Ability text "Time Stop", tip `liriliBoss`,
  EnemyView 104 px, the Stunned effect page lists it. Save 18: `migrateV17` drops `lirili` from `debuted`. Wave
  strength: without Lirili's 280 HP per Space, themed waves past 40 may have up to 12% less health (wave 50 Bomb Squad
  and Ground 0.89 of v0.15); tests/v016enemies.test.js allows 12% from 41. Tests: tests/v0223-lirili.test.js.

### Changes

- **Village Bell on a timer or a wave** (Brady chose the hybrid): ready again `CONFIG.bell.cooldown` 300 s of play after
  a ring (`state.bell.cooldownT`, run down in `stepBell`, waves or not) or when a wave is cleared (`bellAfterWave` now
  zeroes the cooldown), whichever comes first, so nobody rings less often than with once per break. Button: "Ready in
  4:12 or after a wave". `rungThisBreak` is gone; an older save's loads as ready. The guide's "once" step, the Bell's
  description and How to Play say so.
- **Four loading pictures** (Brady's art): `title_splash_alt1` (sunset battle), `title_splash_night` and
  `title_splash_dawn` join `title_splash` (prepare-art: 2560 wide like it). TitleBackdropScene `pickSplash` chooses one
  at random each page load from the ones the manifest has; assetPlan marks every `title_splash*` deferred, so
  PreloadScene loads only the chosen one and the other three never download.
- **Hand cursor on the map** (Brady: like the menu's buttons): GameScene `updateHover` sets the canvas cursor to
  `pointer` over a building (edit mode too), a tree or rock, a walking hero, a gnome or a wave marker (the same hit tests
  as a click), VisitScene over a building, and `grabbing` (the closed hand) while the mouse button is down on one; both
  reset it at shutdown, since the cursor belongs to the canvas.
- **Meters beside the badge** (Brady): DJ Babyface's hype meter (`HYPE_H` 10) and the Bell's ring timer (`BELL_METER`
  82 x 17, bronze, its boost and time on it) are bars in the health bar's look right of the ring badge (`meterAt`),
  under the health bar while it shows, or alone over the building when it isn't labelled; the beat-ready icon floats
  over the badge and bars.

### Bug Fixes

- **Menu characters in villages and visits**: the title backdrop kept running under GameScene and VisitScene, and their
  maps don't block clicks, so its cast played sounds. `hideTitleBackdrop` sleeps it there (`showTitleBackdrop` wakes
  it), and `tapFree` needs the TitleScene active. Checked: no tap in a village, taps again after quitting to the menu.

## 0.22.3

The building label becomes one ring badge, the Sniper Tower stands a little smaller in the village and shows bigger in
the menus, the Railgun Spire has Brady's beefier picture, and Small Rocks and Tree Groves fit their tiles. No save or
database change.

### Changes

- **Mastery needs a finished perk path** (Brady): merge.js `checkMastery` refuses a new Mastery tier until the type's
  perk path has every tier (`basePathDone`; reason `basePathReason`: "Finish Path A first", or "Finish a perk path first"
  before any pick; `needsPath: true`). Owned tiers are never taken away: an older save with Mastery on an unfinished path
  keeps it, and so does a path reset (the Reset path window says so); only the next tier waits. In practice Mastery opens
  from RV Lab level 9 (perk tier 5), the lab's own Mastery levels (2/4/6/8/10) unchanged. AbilityWindow's Mastery rows
  show red padlocks and "Finish Path A" on every tier not owned, the limit line after the owned ones, and a "Needs path"
  fact. How to Play's Mastery tip and the RV Lab description mention it. All 10 merged defenses.
- **Ring badge** (Brady: the hover label spread too far sideways, and Overdrive would add more): BuildingView `drawRing`
  replaces the label row (gear, level badge, 5 perk pips, divider, 5 Mastery stars, "Overdrive N" tag). The level on a
  blue badge (`RING_R` 11) or on the merge gear for a merged building; `PERK_RING` (r 16, 4 px) one arc per tier in
  `PATH_COLORS`, dark before. On a merged building whose path is finished (or with Mastery from before), the Mastery tiers
  take the same ring in `MASTERY_COLORS`, and a rim in the path's color sits between it and the (slightly smaller) gear,
  so the path still shows. Overdrive has no
  top level, so it isn't arcs: a halo in `OVERDRIVE_GLOW` around the rings and a pill on the ring's bottom edge with
  `ui_overdrive` and the level (the odTag stays only on the Locklair Mage, whose crown bar keeps `drawChip`). Labelled and
  damaged, the health bar stands right of the badge without its own level (HealthBar `draw` level `false`, new); the bar
  carries the gear only while the badge is hidden. Coins, the RV Lab's book, the Bell's icons and the silenced badge are
  `ICON_LIFT` 22 px higher, always; DJ Babyface's hype pill stacks over the badge.
- **Tree Groves on their tiles** (Brady): DecorView `DECOR_ART.grove` width 1.15 -> 1.0, `base` 0.97 -> 1, `front` 0.4 ->
  0.81. Its ground patch is a diamond as wide as the picture; it sat behind its 2 x 2 board and spilled past its corners.
  Checked on the map with the board drawn: only the ferns' tips reach the side corners.

- **New Railgun Spire picture** (Brady): `bld_sniper_merged` replaced, 1.62 tall per wide (was 1.80), 384 x 622. At
  `art.scale` 1.56 it fills about 0.91 of its tile's width on the map like the merged Locklair (0.91), base inside the
  tile; in the Info panel and RV Lab it now shows about as big as the Locklair Citadel. `MERGED_MUZZLE.bld_sniper_merged`
  re-measured from its red lens: 0.572 / 0.837 (was 0.755 / 0.824), so the laser and slug leave its eye.
- **Small Rocks inside their tile** (Brady): DecorView `DECOR_ART.rocks` width 1.2 -> 0.76 tiles, `base` 0.9 -> 1,
  `front` 0.3 -> 0.74: the largest size whose grass patch (each column's lowest pixel and the patch's sides in its lower
  45%) stays inside 96% of the tile's diamond.

- **Sniper Tower size** (Brady): `SPRITE_SCALE.sniper` 0.58 -> 0.54, so Level 10 is about 0.74 of its plot wide (was
  0.79); the Railgun Spire's `art.scale` 1.45 -> 1.56 keeps it the same size on the map (about 0.90).
- **Bigger Sniper pictures in the menus** (Brady): its pictures are taller for their width than the other towers' (1.51-1.64
  tall per wide, the Spire 1.80; a Locklair 1.45), so every height-limited showcase drew them narrow. PurchasePreview
  `drawShowcaseTile` sizes `TALL_ART` (`bld_sniper_*`) as if `TALL_RATIO` 1.3 tall, so only the room under `topY` (the
  name, the Tower | Merged switch) limits it: the Info panel, RV Lab card, Upgrade, Merge, Sell, perk and Overdrive
  windows, How to Play and the visit panel. Level 10 about +5% (Upgrade) to +11% (RV Lab), the Spire +3% to +8%; the
  shop card lets it stand up to 116 px, just under its name (was 96). Checked at 1280x720 and 844x390.

## 0.22.2

Tim Cheese joins the enemies at wave 26, effect pages in How to Play get the building page's layout with stat bars,
the Sniper Tower and Railgun Spire fill their tile, and the Basics and Upgrades pictures come in one sprite sheet. No
save or database change.

### New Features

- **Tim Cheese** (`cheese`, "Trap Saboteur", Brady's art and `sfx_cheese_defuse`; src/logic/cheese.js): `fromWave` 26,
  `baseCount` 1, 350 HP, speed 1.3, 12 per 0.8 s melee, Space 3, bounty 14. Cheese Heist (`heist { radius: 6,
  poseSeconds: 0.8 }`, an `ACTION_ABILITIES` row, `stepHeist`): lures himself to the nearest set Mousetrap within 6 tiles
  (`e.lureId`, the Cheese Bait walk), then `defuseTrap`: `b.sprung` and `b.defused` (traps.js skips re-arming a defused
  trap; `resetTraps` clears it) and a `trapDefused` event (GameScene: "DEFUSED" and the sound). `trapProof`: traps.js
  `groundEnemy` leaves him out. Business Partners (`partner { kind: 'pork', radius: 5, speedPct: 30 }`, an
  `EVERY_STEP_ABILITIES` row, `stepPartner`): `e.speedBoost` 1.3 near a living John Pork, reset by its `interrupt` when
  Disrupted; the movement step multiplies by `e.speedBoost`. In `QUEUE_ORDER` after John Pork and in
  `headlinerCap.kinds`; How to Play special ability "Cheese Heist" (`ui_enemy_ability_cheese`); EnemyView 52 px, faces
  left, pose heights; the menu parade meets him from wave 26 and plays his sound on a tap. Tests:
  tests/v0222-cheese.test.js.

### Changes

- **Effect pages like a building's** (Brady): src/effectText.js gives every effect a description, `stats` (stat bars:
  `secs` fill against the longest time on the page, `share` against 100%, `full` for a fact) and `facts`, and each cause a
  `tag` (Spell, Perk, Mastery, Enemy, Boss, Hero, Building, Waves). Numbers come from `CONFIG` and from the perk trees by
  tier name (`perkFx`, `masteryFx`, which throw on a renamed tier). HowToPlayScene `showEffect` draws description,
  `barColumns`, "Caused by" rows (`causeRow`: the gold tag at one width per page, the picture in the effect's color, the
  line) and `factGrid` (Marker plus the effect's facts). Checked at 1280x720 and 844x390.
- **Bigger Sniper Tower and Railgun Spire** (Brady): `SPRITE_SCALE.sniper` 0.45 -> 0.58 and the Spire's `art.scale` 1.3
  -> 1.45. Measured on the tile outline at zoom 2: Level 10 is about 0.79 of its plot wide (Locklair 0.81, KSI 0.83, was
  0.62) and the Spire about 0.90 (merged Locklair 0.91, merged KSI 0.89, was 0.62); every base stays inside the tile.
- **How to Play tips sheet** (Brady): the Basics and Upgrades pictures (src/tipSheetKeys.js, 31) are packed by
  prepare-art into `ui_tipsheet.webp` (96 px cells, 8 to a row, 800 x 400, 129 KB) with src/tipSheetMeta.js; a core image,
  so it's loaded with the game. `tipIcon` draws from it (src/tipSheet.js `tipSheetTexture`), else the picture itself;
  the building pictures there are the level's art key (`tipBuildingKey`), so the Upgrades tab no longer redraws when the
  Level 5 Cannon streams in. tests/v0222-tipsheet.test.js checks every tab picture is in the sheet.

### Balance

- **`lateKindMaxCut` 0.55 -> 0.6**: Tim Cheese joins at stage 7, past where the regular troops' cut was capped, so the
  other kinds lost share (wave 40 Bone March and Siege DPS 0.89 of v0.15, wave 60 Boss DPS 1.17). At 0.6 they're back
  where v0.22.1 had them (0.96, 0.94, 1.13); the regular troops give up a little more room instead.

### Bug Fixes

- **Menu sounds behind windows**: a menu character still played its sound and showed its name when tapped through an
  open window. TitleBackdropScene `tapFree` now asks every scene over the plaza: no `windowOpen`, `settings` or `dialog`,
  and nothing interactive under the pointer (`input.hitTestPointer`). Checked: no sound with What's New or Settings open,
  the sound with nothing open.

## 0.22.1

The Sniper Tower gets 10 levels like the other towers, the Railgun Spire's laser charge gets Brady's sound, and Boneca
Ambalabu has a new call. Save version 17 (a v0.22.0 Sniper Tower moves up 5 levels); no database change.

### Changes

- **The Sniper Tower has 10 levels** (Brady: like the other towers): its 5 pictures each cover 2 levels (the per-level
  `ART_LEVELS` / `LEVELS_PER_ART_BY_TYPE` entries are gone), all open from Village Hall 13 (no per-level `townHall`).
  Levels 6-10 are v0.22.0's Levels 1-5 exactly (damage 1,000 ... 2,440, HP 2,200 ... 5,370); Levels 1-5 work down from
  Level 6 by 1.25 (328 ... 800 damage, 721 ... 1,760 HP). Prices: weight 2 times the 10-level curve (450 ... 230,400); it
  merges at Level 10 for the same fee. Save version 17: save.js `migrateV16` moves a saved Sniper Tower up 5 levels (Level
  5 and a Railgun Spire to 10), so nothing gets weaker.
- **Sniper Towers grow** (BuildingView `TIER_GROWTH.sniper` 0.05, `SPRITE_SCALE.sniper` 0.55 -> 0.45): they grow on the
  levels that keep their picture (LEVEL_SIZE, like the other towers), and each picture stands 5% taller than the one
  before (the v2 pictures get squatter at Levels 7-10, so they had drawn shorter). Level 10 is about 0.57 of its plot
  wide and the Railgun Spire (`art.scale` 1.15 -> 1.3, `standInScale` 1.4) about 0.58 and 18% taller than Level 10; every
  round base stays inside the tile's border (checked on the map).
- **Rail Shot charge sound**: Brady's `sfx_rail_charge` replaces the Tower of Rah stand-in (`SFX_STAND_IN` is empty
  again). It was a 20 s build, so scripts/prepare-audio.mjs keeps its last 1.3 s, the climax, faded in over 0.5 s (new
  `CLIP_END`), to fill the 1.2 s laser lock; played at 0.6 volume.
- **Boneca Ambalabu's call** (the Wall Breaker, `breaker`): Brady's new clip replaces `sfx_breaker_deployed` (played once
  per wave when the first one spawns, and on a menu tap), its first 3 s from the first sound (`CLIPS`, `CLIP_FROM_SOUND`);
  src/logic/tapLoudness.js re-measured. Its explosion (`sfx_breaker_blast`) is unchanged.
- **Sounds up to 4 s** (Brady): prepare-audio `SFX_MAX_SECONDS` 3 -> 4, the voice `CLIPS` 3 -> 4 (Lirili Larila, John Pork,
  Ballerina Cappuccina, Bombadillo Crocadillo, Bombombini Gusini, Cappuccino Assasino, La Vaca Saturno, Boneca
  Ambalabu), GameScene's John Pork call `maxSeconds` 4, the menu's `TAP.maxSeconds` 4. 38 effects re-cut from their
  originals; the clips cut shorter to match the game (Patapim's quake 2.5 s, the Skeleton's rage 2.8 s) keep theirs.
- **The Rizzler's rizz louder** (Brady): `sfx_rizzler_dazzle` raised 6 dB with a limiter (prepare-audio `GAIN_DB`) and
  played at full volume (was 0.8).

### Bug Fixes

- **Achievements: the village name was hard to read** (AchievementsWindow): it was dark ink under textStyle's dark
  outline; it's white with the outline now, like the other window titles.

## 0.22.0

A new defense, the Sniper Tower (Village Hall 13, before the Diddypult), its merge the Railgun Spire, three new effects,
and the Locklair Mage's staff gem glowing on the menu. Design: docs/design/v0.22.0-sniper-tower.md. No database change;
saves are untouched (a new type, nothing renamed).

### New Features

- **Sniper Tower** (`CONFIG.defenses.sniper`): one target, chosen by the most health left (new `defaultPriority:
  'strong'`, targeting.js `defaultPriority`), ground and air, range 11, a shot every 4 s, no splash or pierce. 5 levels,
  one per Village Hall 13-17 (`townHall` per level), 2 Defense Capacity; prices are its weight times the doubling curve's
  top five (14,400 ... 230,400), HP 2,200 ... 5,370, damage 1,000 ... 2,440. Shop order: after the Tower of Rah, before the
  Diddypult (buildings.js `DEFENSE_TYPES`). Brady's pictures `bld_sniper_lv1`-`lv5` (one each, `LEVELS_PER_ART_BY_TYPE` /
  `ART_LEVELS` 1, `SPRITE_SCALE` 0.55); their rifle points right, so the tower mirrors toward its target (new
  `mirrorToward`, BuildingView). Its round is `proj_sniper` (speed 60, `MUZZLE` 0.72), fired with `sfx_sniper_fire`.
- **Its perk tree** (abilityConfig.js, icons `ui_perk_sniper_a1`-`c5`): Deadeye (Long Scope, Opening Shot = the Locklair's
  `firstShotMult`, Big Game `bigTargetPct` on Space 10+ and bosses, Finishing Shot / One Shot, One Kill `executeBelow` /
  `executeBoss`: combat.js `finishOff`), Overkill (Carry Over / Bank Shot `carryOver`: combat.js `carryOver` sends a kill's
  leftover damage on to the next toughest; Double Tap `doubleTap`, `DOUBLE_TAP_GAP` 0.3 s; Hair Trigger; Triple Tap
  `shotTargets` / `shotTargetsMult`, `toughestTargets`), Recon (Warning Shot `rattleOnHit`: Rattled, in `enemyWeaken`;
  Sandbags +60% HP; Focus Fire `focusPct` / `focusMax`; Pin Down `pinDown`, bosses slowed; Marked for Death `markSeconds`
  / `markVuln`: `chooseTarget` shoots a marked enemy first, every defense, `state.anyMarked` from stepEnemyStatus).
- **Railgun Spire** (`CONFIG.merges.sniper`, new src/logic/railShot.js, src/objects/RailFx.js): two Level 5 towers, 2x
  shots and HP, +1 range, 230,400 Bitcoin + 4,500 Shakes. Rail Shot: every 10 s a laser locks onto the toughest enemy for
  1.2 s (`state.railLocks`, emptied when the wave ends), then the slug hits it for 4x a shot (`railShot`: a beam, Brady's
  `proj_rail` slug and `sfx_rail_shot`; the charge plays `sfx_ra_heat_up` until it has its own sound, `SFX_STAND_IN`).
  The picture `bld_sniper_merged` mirrors toward its target so the laser leaves its eye (`MERGED_MUZZLE`). Mastery A,
  Capacitor (`railEveryCut` 2 / 4: every 8 / 6 s, `railMult` 5 / 7, `railTargets` 2); Mastery B, Disruptor (`disruptSeconds` 4 / 8 / 12,
  `disruptRadius` 2, `disruptVuln` 0.3, `disruptStun` 1.5): Disrupted enemies skip their `EVERY_STEP_ABILITIES` rows (not
  `keepsRunning` ones; a row's `interrupt` ends a spin) and `ACTION_ABILITIES`, and Bobrini Cocosini doesn't heal; bosses
  for half the time. Icons `ui_ability_rail_shot`, `ui_perk_sniper_m1`-`m5` and `n1`-`n5`.
- **Three effects** (effectColors.js, EffectMarks.js, effectText.js, pictures `ui_effect_rattled` / `_marked` /
  `_disrupted`): Rattled (a sweat drop), Marked (a red crosshair), Disrupted (static sparks), in How to Play's Weakened tab.

### Changes

- **The Locklair Mage's staff gem glows on the menu** (Brady; TitleBackdropScene `STATUE_GEMS`, `addGem`): a pulsing
  purple glow and sparkles on his statue's crystal, kept on it every frame like Gandolf's orb.
- **Brady's icons installed** with one standard crop: each trimmed to its visible pixels and padded to a square with a 5%
  margin (projectiles keep their shape, 2%), then prepared as usual.

## 0.21.7

Every one-shot sound effect cut to 3 s, and a voice line for Bobrini Cocosini. No database change; saves are
untouched.

### Changes

- **Sound effects at most 3 s** (Brady: smaller files; scripts/prepare-audio.mjs `SFX_MAX_SECONDS` 3): every `sfx_*`
  longer than that, except `LOOPS` (the bomber's hum, the Rah beam, Case-O's minigun, the snore, the oil pool), is
  trimmed to 3 s with a 0.15 s fade; music and ambience keep their length. 31 effects were trimmed (the spells, the
  bell, wave clear, game over, the voice lines, ...), John Pork's call too (`CLIPS` 3.8 -> 3, GameScene `maxSeconds`
  3.5 -> 3). Silence is cut first where it was
  before (`TRIM_SILENCE`, the guide message), and re-encodes now drop attached cover art (`-vn`): Game Over and Wave
  Clear carried a 500 x 500 PNG, and seven short effects came out smaller for it. public/assets/audio's effects went
  from 8.0 MB to 6.3 MB. Calls that allowed longer clips (spells `maxSeconds` 5, Nick Eh 30's arrival 6) now end
  with the file.
- **Bobrini Cocosini's voice** (Brady's clip, `sfx_bobrini_voice`, first 3 s from the first sound): in `ENEMY_VOICE`,
  so it is said now and then in a wave and on the menu; src/logic/tapLoudness.js re-measured (35 sounds).

## 0.21.6

Voice lines for five enemies, in battle and on the menu, and menu sounds capped at 3 seconds. No database change;
saves are untouched.

### Changes

- **Five enemy voice lines** (Brady's clips, art-source/audio/): `sfx_bomber_voice` (Bombadillo Crocadillo),
  `sfx_bombo_voice` (Bombombini Gusini), `sfx_slinger_voice` (Cappuccino Assasino), `sfx_ballerina_voice` (Ballerina
  Cappuccina), `sfx_vaca_voice` (La Vaca Saturno). Supplied as 10-19 s songs; scripts/prepare-audio.mjs keeps the first
  3 s (`CLIPS`) from the first sound (new `CLIP_FROM_SOUND`: the bomber's clip opened with 0.38 s of silence,
  Cappuccino Assasino's with 0.76 s), with a 0.15 s fade. They join `ENEMY_VOICE` (assetKeys.js), so GameScene's
  `enemyChatter` says them now and then in a wave, and the menu plays them on click. Their in-battle sounds (the
  bomber's flying hum, the Pirouette, the cow's impact) are unchanged.
- **Menu sounds at most 3 s** (TitleBackdropScene `TAP.maxSeconds` 3, `fadeMs` 300, through audio.js `playSfxClip`):
  the bomber's menu sound used to be its 1:55 flying loop; it is now its voice. Tripi Tropi (`tank`) plays
  `sfx_tropy_arrive` (4.4 s, cut at 3), the Neegy Balloon (`balloon`) its Neegy troops' attack `sfx_neegy_hit`
  (plazaCast.js `ENEMY_SIGNATURE_SFX`). src/logic/tapLoudness.js re-measured (34 sounds).
- **Menu flyers spread out** (`PARADE_AIR` x 1112-1232, every other one `lift` 58 px higher, `maxW` 160;
  `paradeSpots` takes `air.lift`): three flyers in the old 82 px row hid each other, and the plane covered the
  balloon (a click on the balloon hit the plane).

## 0.21.5

Menu characters show their name on hover and play their own sound on click, all at one loudness; the parade's flyers
hover above the walkers, the Locklair statue leaves the Shake Collector in view, and the gnome is bigger on his step.
No database change; saves are untouched.

### Changes

- **Menu characters' names and sounds** (Brady; TitleBackdropScene `tappable` / `playTap` / `showTag` / `hideTag`,
  src/logic/plazaCast.js): every character on the menu, now including Gandolf, the archer, the Blade Gnome, the Litman
  Mortar and Litman in the air, shows its name while hovered (a tap shows it on touch) and plays a sound when clicked.
  Heroes: their `selectSfx`, else the new heroList `tapSfx` (the Locklair Mage's staff zap). Enemies (`enemyTapSound`):
  their `ENEMY_VOICE` line, else their own sound (`ENEMY_SIGNATURE_SFX`: John Pork's call, Steve's level up, ...), else
  `ENEMY_TAP_DEFAULT` (`sfx_enemy_big_hit`), which the next enemy's silhouette also plays. Title cast (`CAST_TAP_SFX`):
  Gandolf the Gandolf Tower's voice lines, the archer an arrow, the mortar and Litman the Litman Mortar firing, the
  gnome the guide message sound.
- **Tap spam guard** (`TAP`): a character stays quiet until its last sound ends (at least 400 ms), taps under 250 ms
  apart are ignored, and at most 2 tap sounds play at once.
- **One loudness for tap sounds** (new scripts/tap-loudness.mjs, generated src/logic/tapLoudness.js, `tapVolume`,
  `TAP_LEVEL`): the script measures each tap sound with ffmpeg's EBU R128 filter (integrated LUFS and true peak; clips
  under a second looped 4 times); each plays at the volume that brings it to -20 LUFS, its peak at most -1 dBFS and
  at most 2x. The clips measured -26.2 to -1.8 LUFS (the 67 Kid's clip now plays at 0.123, the Brisket King's voice
  at 2). A test fails when a tap sound has no measurement: run the script after adding one.
- **Flyers above the parade** (Brady; new src/logic/plazaCast.js `paradeSpots`, tested in tests/v021-plaza.test.js):
  a group's walkers take the ground slots `PARADE_SLOTS`, spread out when there are fewer than four (2 walkers: slots
  1 and 3), and its flyers hover in a row above their heads, `PARADE_AIR` x 1156-1238 at feet y 414. `PARADE.airLift`
  and the per-slot lift are gone. The slots move to (1012, 652), (1088, 620), (1162, 660), (1238, 626), clear of the
  statue's pedestal.
- **Blade Gnome**: `GNOME` (238, 616) at h 150 (was 128), both boots on the third stone step's tread.

### Bug Fixes

- **Locklair statue covered the Shake Collector**: its spot moves to the path right of the Collector, (974, 470), and
  `TEASER` to (1056, 452) at h 80.

## 0.21.4

The menu and loading pictures at twice the detail, and the Locklair statue moved off the Village Hall on the menu. No
database change; saves are untouched.

### Changes

- **Sharper menu and loading pictures**: Brady's 2x upscales of `title_splash` and `menu_hub` (art-source/title/,
  3344 x 1882) ship 2560 wide instead of 1280 (scripts/prepare-art.mjs; 2560 = the desktop `RENDER_SCALE_CAP` of
  2 x 1280). The covers are scaled to the screen by their own size, so no code changed.
- **The archer behind Gandolf** (Brady): the title archer's depth is `DEPTH.heroes - 1` (was + 1), still over the
  plaza picture at `DEPTH.plazaBg` 25.

### Bug Fixes

- **Locklair statue on the Village Hall** (TitleBackdropScene `HERO_SPOTS`): on the wall top at x 586 the grey statue
  stood against the Hall's red stairs and lions and read as part of it. Its spot moves to the grass at the path's left
  edge below the Shake Collector, (828, 474), at h 172 (was 136; Brady: bigger); Case-O, who hovers, takes (586, 448). `TEASER` moves to x 946 and the
  parade to x 980 / 1058 / 1140 / 1224 so neither walks over the statue.

## 0.21.3

Gandolf and the archer are smaller and planted on the menu picture. No database change; saves are untouched.

### Bug Fixes

- **Gandolf and the archer too big, feet off the ground** (TitleBackdropScene): Gandolf's front boot hung past the
  mossy block's edge and the archer's boots sat on the back edge of the wall top. `WIZARD` (280, 514) at h 236 (was
  280) stands with both boots on the block, `ARCHER` (420, 458) at h 204 (was 236) on the wall's grassy top, and the
  mortar shrinks to `idleScale` 0.42 at x 146 so it stays clear of the Find Players label and Gandolf's feet.

## 0.21.2

The menu's characters stand on the ground of `menu_hub`. No database change; saves are untouched.

### Bug Fixes

- **Menu characters floated** (TitleBackdropScene): v0.21.1's spots missed the picture's surfaces (Gandolf's feet
  behind the mortar, the archer over the gap before the wall, the gnome in the rock face, the heroes halfway down the
  wall). Feet now sit on measured ground: `WIZARD` (288, 516, h 280) on the mossy block top, `ARCHER` (414, 452,
  h 236) on the end of the low wall, `MORTAR` (156, 610) at `idleScale` 0.5 on the lower-left ledge right of the
  button column, `GNOME` (232, 646, h 128) on a stair step, and `HERO_SPOTS` on the wall top at y 448-450: King 672,
  Queen 762, Locklair statue 586, Case-O 842.

## 0.21.1

Brady's loading key art is in, the menu's characters are placed for the new menu picture, and text boxes show in
fullscreen again. No database change; saves are untouched.

### Changes

- **Loading key art**: `title_splash` (art-source/title/, 1280 wide) is installed, so the loading screen shows it with
  its slow zoom (`SPLASH_ZOOM`) and the tray, and the animated title scene stays hidden until the menu.

### Bug Fixes

- **Text boxes missing in fullscreen** (src/main.js `scale.fullscreenTarget: 'game'`): with no target, Phaser's
  `startFullscreen` made a new div, moved only the canvas into it and fullscreened that, leaving the DOM container (every
  `addTextField`: Find Players' name box, login, village names) outside. Now the `#game` div, which holds both, goes
  fullscreen.
- **Menu characters overlapped** (TitleBackdropScene): the title cast kept its old title_bg spots, so Gandolf's staff
  sat under Settings, the gnome under the Find Players label, and the Locklair statue behind the archer's bow. Since
  the cast only shows on the menu now, it is placed for `menu_hub`: `WIZARD` (204, 548, h 318), `ARCHER` (372, 492,
  h 262) on the low wall, `GNOME` (58, 716, h 186), `MORTAR.x` 142. `HERO_SPOTS` move right of the archer's arrow:
  King (642, 490), Queen (738, 484), Locklair statue (550, 480), Case-O (806, 476). `TEASER` moves to (924, 452) at
  h 92, and parade slot 0 moves to (930, 592) with its own `airLift` 70, so a flyer there stays under the teaser's
  label.

## 0.21.0

The loading screen and the main menu reworked (Brady: a full-screen splash with a tray along the bottom, and a hub of
round buttons around a big PLAY), loading lines that alternate lore and tips, and the clock icons. No database change;
saves are untouched.

### Changes

- **Main menu hub** (TitleScene `buildHub`, `buildVillageBanner`, `buildProfileCard`, `pressPlay`, `openAchievements`;
  layout constants `HUB`; new src/logic/menuLayout.js `rowSlots` / `columnSlots` / `leagueProgress`; new
  src/objects/MenuButton.js `addRoundButton` plus drawn stand-in shapes for PLAY, Find Players and Settings). The
  START GAME sign and the button row are gone. Online: Villages, Leaderboard | PLAY (r 70) | How to Play, Profile
  (r 44, Profile has the `profileNews` count) along the bottom; Settings, Achievements, Find Players down the left
  (the last two only when connected; Achievements opens `AchievementsWindow` with `gs: null`, to look at). The
  caption is on a ribbon above PLAY (red when the save can't be read). Offline: How to Play | PLAY | Settings, New Game
  on the left with a save, Log In top-left when a server is set up. What's New is a round button top-right with a
  "New" ribbon until this version's notes are seen. Each round button shows `ui_menu_<id>` once that picture exists
  (prepare-art rule: 192 px box), else a picture the game has (`bld_townHall_lv4`, `ui_medal_1`, the league badge,
  `ui_achievement`, `ui_stat_star`) or a drawn shape.
- **Live plaza** (TitleBackdropScene `applyCast` / `marchIn` / `marchOut` / `lunge`, `setBackdropCast`; new
  src/logic/plazaCast.js `plazaHeroes`, `metEnemies`, `nextEnemy`, `paradeGroup`): in menu mode the plaza picture
  (`menu_hub`, else `title_bg`) sits at `DEPTH.plazaBg` 25, over the enemy lineup and under the title's own cast, so
  Gandolf, the archer, the Blade Gnome and the Litman mortar stay on the left with their animations (Brady). The heroes
  whose altar the selected village has stand in the middle distance in their `_attack` pictures (the Locklair Mage as
  his Level 1 statue), breathing with a strike every 2.6-4.2 s (`HERO_SPOTS`, `LUNGE`); a hero with
  `hovers: true` in heroList.js (Captain Case-O) floats 78 px up with a bob and a shadow instead (`HERO_HOVER`). On the right 4 enemies met by
  the furthest wave (at least the first 5 kinds, no troops another enemy brings) march in, breathe, and march off every
  16 s for a new group (`PARADE_SLOTS`, `PARADE`); the next enemy to meet stands as a dark silhouette with "Next: wave
  N" (`TEASER`). Tap anyone: a click, a hop and their name. TitleScene sends `{ heroes, wave }`; the same cast again
  keeps the parade walking. EnemyView exports `FACES_LEFT`.
- **Select, then PLAY** (VillagesWindow `select`, `onSelect`): each village's Play button is now Select (the selected
  one shows an orange, disabled "Selected"); New Village's "Create & Play" is "Create", which selects it. Both close the
  window and restart the menu with `{ selected: true }`, and the village banner pops and flashes. The banner is only a
  label: the Villages button opens Villages. The first-village prompt from PLAY still says Create & Play.
- **Profile card** (top-left, 330 x 86): league badge, name, Prestige icon from `session.prestigeLevel`, and a bar
  from this league's `minWave` to the next league's (`leagueProgress`; full at WarLord). Tap: Profile. Log Out and
  Reconnect sit under it; the offline notes moved above the banner.
- **Loading screen** (new src/objects/LoadingTray.js `addLoadingTray`, `LOAD_SHARE` 0.9, `TRAY`): a dark tray along
  the bottom, the purple bar on its top edge with a gold Loading / Connecting tag, the line under it changing every
  4.5 s. BootScene's file progress fills 90% of the bar; AuthScene keeps the tray up while it connects (creeping on
  toward full) and fills it before the menu opens. Its progress, line and turn count live in the registry so the bar
  never jumps back between the two scenes. BootScene `drawLoadingBar` and AuthScene's Connecting pill are gone.
- **Backdrop modes** (TitleBackdropScene `setBackdropMode(scene, 'loading' | 'menu')`, registry `titleBackdropMode`):
  the logo sits top-left at 330 wide while loading and top-center at 280 on the menu, login and How to Play, tweening
  between the two. Brady's `title_splash` (loading key art, slow zoom), once it exists, covers the whole animated scene
  while loading and stops the camera shake; the menu shows the live plaza. La Vaca Saturno moved to (432, 176) to clear
  the corner logo. prepare-art rule: 1280 wide, no trim.
- **Loading lines** (src/loadingTips.js `LOADING_LORE`, 14 lines, `pickLoadingLine`): lore and tips take turns.
- **Clock icons**: Brady's `ui_time_day` / `ui_time_dusk` / `ui_time_night` / `ui_time_dawn` (art-source/ui/, 96 px
  boxes) replace the drawn sun and moon in the HUD clock. scripts/prepare-art.mjs gets rules for them and for the
  `ui_effect_<key>` How to Play badges (256 px boxes).
- **Brady's menu and effect art installed**: `menu_hub` (art-source/title/, the village with the Level 6 Village Hall,
  a Bitcoin Mine, a Shake Collector and a wrecked Bitcoin Storage on the path), the 10 `ui_menu_<id>` round-button
  icons, and all 15 `ui_effect_<key>` badges, which replace the drawn markers on the Effects cards and pages (the
  in-battle markers stay drawn). `PARADE_SLOTS` moved down onto the new picture's dirt path, below the rubble:
  (902, 588), (1046, 642), (1134, 604), (1222, 652). `title_splash` is not in yet; loading keeps the animated scene.
- **Round-button pictures fit inside the rim** (MenuButton.js `iconReach`, `ICON_REACH` 0.78): each picture is measured
  once, how far its visible pixels reach from its middle, and scaled so they stay 0.78 of the radius out. `anchors`
  sets the point of a picture that goes in the middle: PLAY's triangle (0.394, 0.483 of ui_menu_play), not the
  triangle with its spark, with `reach` 0.86 for its thin swirl.

### Bug Fixes

- **Outdated loading tips**: the tips that said destroyed buildings stay in ruins and that every 3rd wave is special
  were rewritten or removed, and the save and Retry tips now say what the game does.

## 0.20.0

UI pass in the new style: the building Stats tab, How to Play's Effects, What's New era tabs, the Profile's Prestige
and Overdrive, a steady day/night clock; plus the scalability audit follow-up that went live on main before this bump
(heroes and enemy abilities in lists, indexed id lookups). No database change; saves are untouched.

### Changes

- **Stats tab** (UIScene `drawInfoStats`, new `statExtras` and `heroStatusTag`, new src/objects/statChips.js): every
  number is a bar. The standard bars (perkStats.js) plus the building's own (`{ label, icon, value, of | max, unit }`):
  Mine Bitcoin inside / `mineStockCap`, Shake Collector Shakes inside / `collectorStockCap`, gnome workers /
  `villagers.maxPerMine` with their bonus, Shake Storage your Shakes / `rpCap`, DJ Hype / `hypeNeeded`, Fuel Station
  brewed / `spellSlots`, Bell ringing seconds left, a defense's blind spot / `towerRange`, the Catapult's pool slow and
  the MultiTurret's light-ball share / 100%, a hero's guard range, aura radius and charges / the top level's. Bars sit
  beside the picture while their top is above its lower edge, the rest go across the panel. Bars with a label the
  standard ones already show are skipped (the house's gnome speeds). Short facts are pills (`drawTags`); the Fuel
  Station's spell list and the Village Hall's next-level adds stay a wrapped line. Perk paths: one chip per researched
  path with an icon per tier (`drawPerkChips`, `placeIcon`), no "none" lines; Mastery: one chip and a slot per tier
  (`drawMasteryChips`). A merged defense's ability line left the Stats tab (it's on Info). `INFO_TIGHT` swaps
  `pathRow` / `pathGap` for `chipH` / `tagSize`. `drawStatBars` rows take `of` ("value / of", filled that far) and
  `suffix`. `abilitySummary` (AbilityWindow.js) is gone; `statNotes` stays for the Upgrade window and visits.
- **How to Play Effects** (HowToPlayScene, new src/effectText.js): a third browser like Enemies: tabs Stopped and hurt
  6, Weakened 6, Boosts 3, cards with the marker moving on a badge in the effect's color (`effectBadge`, the
  `tipMarks` loop now scales by `s`), a page per effect (`showEffect`: badge, "Shows on" tag, what it does, marker,
  tint, a "Caused by" row per cause with the spell, building or enemy picture). `ui_effect_<key>` replaces a drawn
  marker once the picture exists. `buildEffects` and the two tip rows are gone (the two-markers note is on every page).
- **What's New era tabs** (PatchNotesWindow.js, patchNotes.js `patchEras`, `erasPatches`, `versionRank`, `ERA_SIZE`
  5, `SECTION_TAGS`): the latest minor alone, then blocks of five minors (v0.15-0.19, v0.10-0.14, v0.6-0.9); in a tab
  each patch is a heading ("v0.19.9 · Patch", "v0.19 · Update"), newest first, entries in section order with a
  section-colored tag instead of the version tag. `patchPages(era)` rows are `{ patch, continued }` /
  `{ entry, section }`. `releaseLabel` is gone. The v0.19 notes moved to the front of `PATCH_HISTORY`.
- **Profile Prestige and Overdrive** (ProfileWindow.js): the badge with "N/5" and "Prestige +N%", Overdrive Power with
  `addElectricRing` (new src/objects/ElectricRing.js: a jagged arc redrawn every 80 ms, its timer removed with it) and
  the trophy, side by side; a 30 px "i" button opens `infoDialog` (new in Modal.js: icon rows, a "Got it" button) with
  Prestige (`CONFIG.prestige.pctPerLevel`), Overdrive Power and the Siege trophy. The league line is shorter.
- **Heroes in one list**: new src/heroList.js `HEROES` (kind, altar, stateKey, walks, title, pic, targets, selectSfx,
  abilityFx, artLevels) and src/logic/heroes.js `HERO_LOGIC` (each module's ensure / step / waveStarted / afterWave /
  stats / targetable / damage). `HERO_TYPES`, `HERO_OF_ALTAR`, `heroOfAltar`, `heroStatsFor`, `heroAbilityProgress`,
  `allHeroes`, `fightableHeroes`, `hitHero`, `stepHeroes` and the wave hooks loop over it; so do the walking-hero
  loops in mage.js and specialEnemies.js, the enemy attack event's `targetId`, `typeConfig`, assetPlan `ART_LEVELS`,
  BuildingView `ALTAR_HERO` and art levels, AbilityWindow's hero pictures, uiDraw `heroKindOf`, How to Play's
  Targets, UIScene's "Hero: ..." label and GameScene's hero views (HeroView `VIEW_OF_HERO`: one view per walking hero,
  tapped and synced in a loop).
- **Enemy abilities in lists**: enemies.js `EVERY_STEP_ABILITIES`, `MOVEMENT_MODES`, `SPECIAL_ATTACKS` and
  specialEnemies.js `ACTION_ABILITIES` replace the hand-written checks, in the same order.
- **Lookups by id use an index**: new src/logic/lookup.js `enemyById` / `buildingById` (an id -> position map on the
  state, not enumerable, checked against the list on every hit and rebuilt when the list changes) replace 42
  `find`-by-id calls in logic and views and `GameState.getBuilding`. scripts/sim-maxed-base.mjs gives the same result
  lines as before for live waves 100, 150 and 175 and Sieges 125 and 150; live wave 150 runs in 13.4 s, from 14.5 s.
- **Perk trees**: three paths of five tiers is the most there will ever be (Brady); SCALABILITY_GUIDE.md says so.
- tests/v01910-registries.test.js: every hero complete, a mock hero through the loops, every listed enemy field used, a
  mock enemy ability as one row, and 400 random list changes where the index always matches Array.find.

### Bug Fixes

- **Day/night clock width**: `buildClock` measures the widest "Phase m:ss" once (every phase name, every digit, the
  longest phase's minutes) and `refreshClock` keeps that width, text right-aligned, so it no longer jumps as the time
  ticks. `ui_time_<phase>` pictures replace the drawn sun and moon when they exist.

## 0.19.9

The rest of the scalability audit: content lists follow the config, saves survive renamed or removed content, perk
trees of any size, faster battle steps, scene listeners that no longer pile up, and SCALABILITY_GUIDE.md. Stages 2-5
went live on main one by one before this version bump. No database change.

### New Features

- **SCALABILITY_GUIDE.md**: where a new enemy, building, perk tree, hero, spell, decor, achievement or asset goes,
  the UI helpers, collections and listeners, and saves. CLAUDE.md "Content that grows" points to it.

### Changes

- **Content lists follow the config** (stage 2): new src/logic/registry.js `orderedKeys(listed, defined)` keeps a list's
  hand order (it decides wave rounding, queue order and shop order, so every list is exactly as before) but appends
  anything the config defines that the list doesn't name and drops anything it no longer has. Built with it:
  `ENEMY_KINDS` (CONFIG.enemies), waves.js `QUEUE_ORDER` (now exported; before, a kind missing from it was silently
  never queued), `DEFENSE_TYPES` (CONFIG.defenses), `BUILDING_TYPES` (plus any new defense) and `SPELL_KINDS`
  (CONFIG.fuelStation.spells). src/net/limits.js holds `MAX_BASES` for both backends (it was defined twice; the server
  enforces it in SQL too). tests/v0199-registry.test.js checks the shipped content is complete (every enemy has a
  name, description and How to Play tab; every building one category; spells and achievements unique) and adds 100
  mock enemies, a defense and a spell to the config before loading the game modules: all reach every list, the wave
  queues and How to Play, and the old order is unchanged.
- **Saves survive renamed and removed content** (stage 3): save.js `RENAMED` (old id -> new id for buildings, spells,
  decor; empty for now) and `retireUnknownContent`, run after the migrations in `parseSave`: a building, spell, decor
  kind or research / Mastery / Overdrive entry this version doesn't have moves into the save's new optional `retired`
  record (validated by `validRetired`, 50,000 characters at most) instead of making the whole village invalid.
  GameState keeps `retired` and `serializeGame` writes it back, so nothing is deleted. No save version change: a save
  without `retired` is the same as before. tests/v0199-saveCompat.test.js; five tamper tests now expect an unknown
  spell, research type or a Mastery entry on a type that doesn't merge to be set aside rather than rejected
  (malformed values are still rejected).
- **Perk trees of any size** (stage 4): abilityConfig.js `pathKeysOf(type)`, `tierCountOf(type, path)` and
  `maxTierOf(type)`; `registerPerkTree` now takes one to three paths (keys from `PATH_KEYS`) of 1 to `MAX_TIER` tiers
  each, and throws on an unknown path key. Research (`nextResearchTier`, `checkResearch`: "Fully researched" at the end
  of the chosen path, "No such path"), `canResearchFor`, `validResearch` (picks must be paths the type has, no more
  than its tiers), the Shake Collector stock cap, building health bonus, `perkBars`, the RV Lab window (rows, pips,
  "n / m" tag, tier facts, type tiles, icon preload, `abilitySummary`), the Confirm window and the pips over buildings
  all read the type's own tree instead of assuming three paths of five. Every shipped tree still has three paths of
  five, so nothing looks different. tests/v0199-perkTrees.test.js swaps the Cannon's tree for two paths of 3 and 2
  tiers. More than three paths or five tiers needs a design call first (the RV Lab level gate `labMaxTier` and the
  window's room).
- **Faster battle steps** (stage 5): `abilityFx` keeps its last answer per picks array in a WeakMap, checked pick by
  pick, instead of building a key string on every call; `getNav` compares a flat snapshot of the same building fields
  `navSignature` names instead of building that string on every call (the string is still made when the grid is
  rebuilt). Same results: scripts/sim-maxed-base.mjs `--mode=live --waves=150 --seeds=7` clears with the same losses
  in the same 835 game seconds, 14.5 s of run time instead of 16.9 s. tests/v0199-perfCaches.test.js checks both
  caches notice every change.

### Bug Fixes

- **Listeners that piled up** (stage 5): Phaser keeps a scene's own event listeners when the scene restarts.
  GameScene added three pause/resume listeners each time a village opened, and How to Play added one more `update`
  handler each visit, so after N visits its effect markers were redrawn N times a frame. Both now come off at
  shutdown.

## 0.19.8

Scalability audit, stage 1: every card grid and tab row pages instead of spilling out of its window, and the
Achievements text no longer overlaps. No save or database change.

### Changes

- **Grids that grow** (Brady's scalability audit, stage 1; his call: overflow gets pages, not scrolling). New
  src/logic/paging.js (pure: `paginate`, `pageOf`, `pageOfIndex`, `gridSlot`, `gridRows`, `fitCount`) and
  src/objects/Pager.js `addPager`, the shared page switcher (blue rounded arrows and "n / m"), now used by How to Play
  and What's New instead of their own copies. Windows that assumed a fixed count now page: AchievementsWindow.js
  (`COLS` x `ROWS` 2 x 5 cards a page, pager bottom right, opens on the page with the first reward to claim; tab width
  shrinks with more groups), FuelStationWindow.js (`COLS` x `ROWS` 2 x 3 spells, arrows and "n / m" in the Spells band;
  `GRID_H` from `ROWS`), ProfileWindow.js (at most `STAT_PAGE_ROWS` 4 rows of lifetime stats, so the window stays on
  a 720-high screen; more page in the card), SettingsWindow.js credits (when shrinking to 0.76 still doesn't fit, the
  card rows page at full size, pager beside the tabs) and PatchNotesWindow.js (past `MAX_TABS` 14 updates the Latest
  tab stays and the older ones page behind arrows at the row's ends; today's 13 tabs look the same). UIScene's target
  priority buttons take `ceil(PRIORITIES.length / 2)` rows instead of 2.
- **Long text**: uiDraw.js `fitOrTrim` (shrinks to 0.72 at most, then cuts with an ellipsis) and `clampHeight` (drops
  words with an ellipsis until a wrapped text fits); the Achievements cards use both.
- tests/v0198-paging.test.js: paging for 0, 1, odd, 10, 50, 100, 500 and 1,000 items, and which windows use it.
  Checked in the browser with temporary mock content (43 achievements, 9 spells, 21 updates, doubled credits,
  16 stats) on desktop and at 844 x 390.

### Bug Fixes

- **Achievement text overlap**: the description was centered at a fixed height, so a second line ran up into the
  name, and the progress bar sat under the text. The name is now top-anchored, the description under it (12 px past
  two lines), and an unearned achievement's bar and count sit under its reward, where Claim / Claimed go once earned.

## 0.19.7

The windows still in the old look now match the RV Lab and Fuel Station. No save or database change.

### Changes

- **The RV Lab / Fuel Station look everywhere** (Brady's UI audit): three shared helpers in src/objects/uiDraw.js,
  `drawCard` (the light node card: soft frame, cream face 0xfffaf0, a left `stripe` or top `band`, gold outline when
  `selected`, green when `good`), `drawHeaderBand` (the glossy column header) and `drawTray` (the recessed button tray).
  Restyled with them: Modal.js `confirmDialog` (question on a card with a band in the confirm color, the window sized
  to the text, buttons in a tray) and `promptDialog` (label and field on a green-banded card); TitleScene's New Game
  question (now a `confirmDialog`, its own drawWindow dialog removed); GameOverScene (Defeat card and ribbon, Retry and
  Quit to Title in a tray); LateGameWindow.js `victoryWindow` (trophy card with a gold band, button in a tray);
  LeaderboardWindow.js (column names on a purple header band, each village on a card with a medal or own-row stripe,
  the league line in a tray); PlayerSearchWindow.js (blue header band, rows on cards, the pager in a tray);
  PlayerCardWindow.js (a Villages header band, village rows on cards, the big button in a tray); AchievementsWindow.js
  (cards with a gold stripe when earned and a green outline when claimable); PauseScene (Resume and Save side by side in
  a tray, the options on a card under an Options band, Save and Quit in a tray); SettingsWindow.js (Sound and Graphics
  and Saved Game / Account cards under header bands); AuthScene (the fields on a card, `ROW0` 140 to 150, the button
  in a tray). Checked on desktop and at 844 x 390.

### Bug Fixes

- **Stacked windows**: `Modal` took its depth from `open.length`, so after a lower window closed the next one could
  get the same depth as the one still open and draw behind its content. It is now above every open window.

## 0.19.6

A new boss, Nick Eh 30, who censors your strongest defenses. No save or database change.

### New Features

- **Nick Eh 30** (`nick`, "Family Friendly Boss", Brady's art, icon and two sounds): the fourth boss, `boss: true`,
  `fromWave` 110 (the first free Boss Wave after Brr Brr Patapim's 90: 70 and 80 are within the Onslaught's
  `noBossWaveWithin`, 100 is a Siege), then the boss rotation, the Warpath (`nick: 1`, hint and tip name him) and the
  Final Siege (`nick: 2`). Melee: 9,000 HP, Space 40, speed 0.5, 160 every 1.6 s, bounty 300, defenses first. New
  src/logic/nick.js, **Family Friendly Filter** (`censor`): 3 s after he reaches the grass, then every 10 s, the 3
  strongest defenses within 5 tiles (`censorStrength`: base damage per second x `mergeDpsMult`; never traps, the
  F.L.O.C.K Tower, heroes or spells) get `b.censorT` 4 s and can't attack: combat.js `stepDefenses` (before the
  dazzle branch), beams.js, flockZap.js, skyNet.js and wizardWall.js skip them, like a stun. Below 50% health it's 5
  at a time, with a one-time "Let's go!" (`nickHype`). `stepCensored` (specialEnemies.js) runs the bars down; the
  wave's end clears them (waves.js). Events `familyFriendly` (ring, "Oh my goodness!", `sfx_nick_censor`, "Censored!"
  on each) and `buildingUncensored`; `bossArrived` plays `sfx_nick_arrive`. New effect `censored` (0x4a4458, after
  pinned in `EFFECT_PRIORITY`) with a tilted censor bar marker (EffectMarks.js `censorBar`); How to Play: his card in
  Bosses (`BOSS_KINDS`, "Family Friendly Filter") and a Censored row in Effects, Stopped and hurt. Art: `enemy_nick` /
  `_attack` / `_death`, drawn 130 px tall (boss sized; a new 320 px prepare-art target), death at 0.8;
  `ui_enemy_ability_nick`. A village past wave 110 meets him at its next Boss Wave.

## 0.19.5

A new enemy, the 67 Kid, a new obstacle, Small Rocks, and removed obstacles growing back every 5 minutes of play.
**Save version 16** (no database change).

### New Features

- **67 Kid** (`sixseven`, "Brainrot Thrower", Brady's art and sound): from wave 38 (`fromWave` 38, `baseCount` 1),
  Space 4, 400 HP, speed 0.9, 20 damage every 1.3 s from 5 tiles, bounty 20, defenses first (the Rizzler's `prefers`).
  New src/logic/sixSeven.js: every `charge.every` (7th) throw is charged (`chargeThrow` from combat.js
  `fireEnemyProjectile`): `six7charged`, 2x damage; where it lands (`landSixSeven` from `stepEnemyProjectile`) it
  splits into a `six` and a `seven` to the 2 nearest other buildings within 3 tiles (defenses first, never walls or
  ruins) for 1x damage. All three are **Brainrotted** for 6.7 s (`b.brainrotT`, `b.brainrotSlow` 40): `slowPctOf`
  takes the stronger of it and Frigo's `frigoSlow`, read by abilities.js `towerFireInterval` and beams.js. He glows
  (`enemy_sixseven_ability`, his attack picture) from the 6th throw (`e.chargeReady`) to 0.6 s after the 7th; no
  `_attack` picture, so plain throws keep his idle pose. Art: `enemy_sixseven` / `_ability` / `_death` (drawn 54 px
  tall), `proj_six7`, `proj_six7charged`, and `proj_six` / `proj_seven` cut from his ability icon
  (`ui_enemy_ability_sixseven`) at 112 px (prepare-art target). `sfx_sixseven` plays on a charged throw (once per
  1.2 s). New effect `brainrot` (0x38e4ff, before chilled in `EFFECT_PRIORITY`) with a turning cyan swirl
  (EffectMarks.js); How to Play: Ground card ("Charged 67") and a Brainrotted row in Effects, Weakened.

- **Small Rocks** (Brady's picture, `art-source/decor/deco_rocks.png`, 256 px wide via the `deco_(tree|grove|rocks)`
  prepare-art target): `CONFIG.decor.kinds.rocks`, 1x1, 4-6 per new village, `removeCost` 150, `shakes` 4, `blocks`.
  `DECOR_KINDS` places them last, so a seed's trees, groves and fireflies land where they always did. Blocked spots
  say "Clear the rocks first" (grid.js `canPlaceRect`, layout.js `shiftLayout`; GameScene adds "tap them and remove
  them"). DecorView `DECOR_ART.rocks` (width 1.2, base 0.9, front 0.3); removing one squashes it into a puff of grey
  dust instead of tipping over (`fall`, shared `puff`), with the tree's `sfx_tree_removed`. An older village has no
  rocks until they grow back.

### Changes

- **How to Play pager** (Brady: "the same new style as the rest of the application"): the Buildings and Enemies grids'
  round arrows, page dots and "Page n / m" are now PatchNotesWindow's pager: rounded blue arrows (52 x 46, radius 10,
  `buttonBlueDisabled` at the ends) with a bold "n / m" between (`PAGER`); the detail page's arrows are rounded too.
- **Crowd cap is exact** (waves.js `applyCrowdCap`): each kind rounds on its own, so the 33rd kind took a capped wave
  to 406 of 400; the kinds rounded up the most now give one back each until it's at the cap (none below 1).
- **Obstacles grow back** (Brady: "make it so all obstacles spawn back in over time", then "time based rather than
  wave based"): decor.js `stepDecorRegrow(state, dt, waveActive)`, run by simulate.js after `stepClock` while
  `isClockRunning` (so not before the hall is rebuilt or in the early tutorial, and never offline: the game has no
  offline time). `state.decorRegrow` `{ t, n }` counts play time; every `CONFIG.decor.regrow.everySeconds` (300)
  `growDecor` picks a blocking kind below the top of its `count` (tree 10, grove 5, rocks 6; fireflies never) and
  places it on free grass with `buildingGap` (1) tiles to spare round every building and wall, clear of other decor,
  `entranceGap` from the entrances and `hallGap` from the Village Hall, seeded by `decorSeed` and `n`. One due in a
  wave waits for it to end; with every kind full the timer holds at 300 s, so a piece grows right after one is
  removed. Emits `decorGrown`, which GameState saves on; GameScene adds the sprite and DecorView `grow` pops it up
  (Back.easeOut) with a puff, with `sfx_place`.
- **Save version 16** (save.js `migrateV15`): new optional `decorRegrow` `{ t, n }` (`validRegrow`; an older save
  starts a new timer). The version marks saves that may hold `rocks`, which 0.19.4 would refuse in `validDecorList`,
  so an older client shows "saved by a newer version" instead.

## 0.19.4

A marker for every effect that only tinted before, and a How to Play page for them. No save or database change.

### New Features

- **How to Play: Effects tab** (Brady: "in the same style as the rest of the game menus"): a sixth tab, between
  Enemies and Leagues (`TABS`, `TAB.w` 200 to 178, gap 14 to 12; key 6), built by `buildEffects` with `tipColumns`:
  Stopped and hurt, Weakened, Boosts, each tip's icon the live marker (`tipIcon({ mark })`, redrawn every frame from
  `this.tipMarks`). Numbers from config: the enrage `after` (90 s) and the rage spell's name.

### Changes

- **Effect markers** (Brady: "make sure that every effect that is on buildings/enemies has some sort of UI indicator";
  two at once): new src/objects/EffectMarks.js draws one marker per effect, in its `EFFECT_COLORS` color with a dark
  edge: frozen ice shards and a snowflake, chilled a snowflake, stunned circling stars, burning rising flames, shocked
  flickering zig-zags, poison rising bubbles, oiled falling drips, hacked glitch squares, silenced a grey "no" badge,
  heal rising pluses, rage an anger mark with sparks, haste rising double chevrons, and the red anger mark on a
  stalled wave's enraged enemies. `marksFor` picks the two highest in `EFFECT_PRIORITY` (two overhead ones sit side
  by side); low graphics quality draws each still. EnemyView `drawMarks` (over the health bar, the F.L.O.C.K eye and
  level chevrons; `k` 1.15), BuildingView `drawMarks` (heal, chilled, rage, haste; the stun stars, hearts, Aegis,
  invisibility and silenced badge keep their own; `k` 1.6; replaces 0.19.3's `drawHaste`, so Drop the Beat defenses
  get the chevrons too) and HeroView (heal and chilled; Feast and Encore Cloak keep their puffs and notes; `k` 1.25).

## 0.19.3

Mastery's Bitcoin follows each merge's fee, and boosted collectors show haste. No save or database change: tiers
already researched stay.

### Changes

- **Haste on boosted collectors** (Brady: "a haste effect UI effect that is shown on collectors to show they are
  boosted"): while the Village Bell's boost runs (`isBellRinging`), every standing Bitcoin Mine and Shake Collector gets
  the haste effect: `buildingEffects(b, { boosted })` (effectColors.js) adds `haste`, so BuildingView tints it the pulsing
  haste pink like a Drop the Beat defense, and `drawHaste` draws pink double chevrons rising over it (`hasteGfx`, at
  `OVERLAY_DEPTH + 1`). `bellBoosted(b)` skips visited villages. tests/effectColors.test.js.

### Balance

- **Mastery Bitcoin by merge fee** (Brady approved after the price comparison): `masteryPrices.goldCosts` (12,000 /
  24,000 / 40,000 / 60,000 / 85,000 for every type) is gone; after `CONFIG`, each merge's `mastery.goldCosts` is
  `MASTERY_GOLD_SHARES` [0.15, 0.25, 0.4, 0.6, 0.85] x its `cost.gold`, rounded. 115,200 merges (Cannon, Archer,
  MultiTurret and the others at that fee): 17,280 / 28,800 / 46,080 / 69,120 / 97,920 (221,000 to 259,200 in all);
  230,400 merges: 34,560 ... 195,840; Tower of Rah 345,600: 51,840 ... 293,760; Diddypult 460,800: 69,120 / 115,200 /
  184,320 / 276,480 / 391,680. Shakes, lab levels, Master Class discounts and Reset path are unchanged.
  tests/economy10.test.js.

## 0.19.2

Tapping a gnome, and Brady's Key Ring icon. No save or database change.

### New Features

- **Tap a gnome** (Brady: "when you click on a gnome it plays the tutorial pop up sound"): `Villagers.hitTest(wx, wy,
  pad)` finds the frontmost gnome out in the village under the tap (its picture's box, padded 8 px on touch and 3 on
  desktop, divided by the zoom); GameScene `handleClick` checks it after the heroes and before buildings and decor, and
  a building drawn in front of the gnome still wins. The gnome jumps (`poke`, 9 px over 320 ms) and `SFX.guideMessage`
  (`sfx_guide_message`, the guide's pop-up sound) plays; nothing is selected.

### Changes

- **Key Ring icon**: Brady's `ui_enemy_ability_keys` (art-source/ui/, 192 px WebP) shows on Keys O Algo's How to Play
  ability row. tests/enemyAbilities.test.js moves `keys` to the icon list.

## 0.19.1

The RV Lab's Overdrive row gets the Research rows' motion. No save or database change.

### Changes

- **Overdrive in motion** (Brady: "make sure overdrive perks also have the animations"): the Overdrive tab's row passes
  `fx`, `fxKey: 'od'`, `flowAll` and `still` (locked tab or no track) to PerkRowFx. `flowAll` sends the flowing energy
  along the whole row, since nothing on it is researched; the next level still pings when it's affordable. Buying a
  level (`openOverdriveConfirm` `onDone`) calls `startUnlock({ key: 'od', tier: 1, stamp: false, shimmer: true })`:
  the front circle flashes with its ring, rays and sparks and a blue shimmer runs along the row, without the ✔ ring,
  because after the buy that circle shows the next level. `startUnlock` takes the new `stamp` and `shimmer` options.

## 0.19.0

Brady's list after v0.18.1: a third boss for waves 75-125 (Brr Brr Patapim at wave 90), Prestige for villages that beat
wave 150, a second Brisket King ability that charges during the wave (Ground Pound), target priority and damage per
defense on a Battle tab, bonus Shakes for 3-star streaks, the Overdrive tab in the Research look and an Overdrive
guide; then a second Mastery path for every merged defense, the Profile from the title screen, and the hero pages and
visit cards in the building pages' look; last, a new swarm enemy, Keys O Algo, and motion in the RV Lab. **Save version 15** (`migrateV14`, runs on load, all progress kept): takes `patapim` out of `debuted` so a
village that met him in the old waves meets the boss afresh. New optional save fields, missing in older saves:
`priority`, `dmg`, `kills` per building, `streak`, `odGuide` and `masteryPath` (an older save's Mastery is Path A). No database migration: Prestige is worked out on the
device from the villages' `finaleBeaten`, so the leaderboard doesn't show it yet.

### New Features

- **Brr Brr Patapim is the third boss** (Brady: "make brr brr patapim a boss. Make him and his spawned units stronger to
  fit this role"; `CONFIG.enemies.patapim`): `boss: true`, role "Jungle Boss", `fromWave` 90 with no `baseCount`, so
  he leads the Boss Wave at 90, then joins the boss rotation (`bossKinds` babycar / patapim / tropy) and the Sieges at
  100, 125 and 150 (their hints name him); taken out of the Sieges at 50 and 75. 10,000 HP, space 40, radius 0.6,
  speed 0.42, 150 damage per 2 s, bounty 300, drawn 104 px tall (EnemyView). `spawn` `{ kind: 'chimp', every: 2.5,
  count: 2, maxAlive: 12, roar: { at: [0.66, 0.33], count: 6 } }`: **Jungle Roar** in `stepSpawner`
  (specialEnemies.js) drops 6 at once as his health falls below each mark (`e.roars`, event `jungleRoar`: GameScene
  effect and shake). `bossOnSpawn` (bosses.js) sets `faceLeft` only for bosses that ram or fly to the hall. New tip
  `patapimBoss` (the old `patapimJungle` key stays valid in saves) and enemy text. A maxed VH20 village cleared waves
  90, 100 and 110 in the live sim (`--mode=live --waves=90,100,110 --seeds=7,14`) losing walls only. Tests:
  tests/v019-patapim.test.js; v017-bosses, v018-labFuelSieges, v016enemies and waves tests updated (the wave-strength
  check allows 0.15 from wave 41 now that he left the mix).
- **New enemy: Keys O Algo** (Brady's pictures and pack sound; kind `keys`, ability chosen from three ideas: the Key Ring):
  `CONFIG.enemies.keys`: role "Ground Swarm", ground, space 1, radius 0.2, `fromWave` 21, `baseCount` 6, 70 HP, speed
  1.25, 7 damage per 1 s in melee (0.5), bounty 4, `pack` `{ min: 5, max: 7, gap: 0.12 }`, `ring` `{ radius: 2, links: 3,
  reduction: 0.4 }`. `stepKeyRings` (specialEnemies.js) marks a key `ringed` with 3 or more other keys within 2 tiles
  (`ringLinks` holds their ids); `damageEnemy` (combat.js) cuts its damage by 40% and shows it as an armor hit. GameScene
  `drawKeyRings` draws a pulsing gold chain between linked keys (no glow on low quality); a hit on a key plays the
  Bicus armor clank (`SFX.bicusArmorBreak`, soft and throttled), and the first ring of a pack plays `sfx_keys_pack`
  (art-source/audio, from Brady's clip, once per 4 s). Art `enemy_keys`, `_attack`, `_death` (drawn 46 px tall). How to
  Play: Ground tab after Ballerina, with the Key Ring line. `withPacks` (waves.js): a crowd-capped wave trims its
  biggest packs, never below `pack.min`, so two pack kinds no longer push a wave over `maxEnemies`. Older saves meet
  it from wave 21 like any new enemy. tests/v019-keys.test.js; ability, Space and wave tests updated.
- **Prestige** (Brady: "prestiges for every time you get a village to wave 150 ... a small multiplier on shakes and
  bitcoin", chose counting villages; src/logic/prestige.js, `CONFIG.prestige` `{ max: 5, pctPerLevel: 5 }`): one per
  account village with `finaleBeaten`, up to 5, nothing reset; +5% each on `mineProduction`, the hall's Bitcoin and
  Shakes carry, `collectorProduction`, `loot` (bounty and kill Shakes) and the wave-clear Shakes. `session.prestigeLevel(gs)`
  counts the bases (the open one from `gs`, a string save parsed) into `state.prestige`, not saved; GameScene sets it on
  start, UIScene again on the victory clear. Shown on the Profile's top card (Overdrive Power and the trophy moved under
  it), a Prestige tile on PlayerCardWindow (from public bases' `finaleBeaten`, '-' when private) and the victory window
  (434 tall). Badges `ui_prestige_1`-`_5` are Brady's art (art-source/ui/, a `ui_prestige_[1-5]` target in
  scripts/prepare-art.mjs at 160 px; `ui_pound_ready` got its target too); src/objects/
  PrestigeIcon.js draws a stand-in only for a missing one. tests/v019-prestige.test.js.
- **Ground Pound** (Brady: a hero's second ability that charges during the wave, the Brisket King;
  `CONFIG.altar.hero.pound` `{ fillHits: 10, radius: 3, damageMult: 4, stunSeconds: 2, knock: 1.5 }`): `heroHit`
  charges `hero.pound` by the damage dealt during a wave, full at `heroStats().poundNeeded` (10 hits, with Overdrive and
  the damage perk); `usePound` hits ground enemies within 3 tiles for 4x, holds them 2 s (`e.held`) and knocks them
  back. Hotbar slot `pound` after `feast` with a meter (hotbar.js), `GameState.usePound()`, events `heroPound` and
  `poundReady`, a Pound card on the Hero tab, icon `ui_pound_ready`, Brady's art (src/objects/PoundIcon.js draws a stand-in only if it's missing). hotbar and
  queen tests take the new slot order.
- **Target priority and the Battle tab** (Brady: "add a damage count per defense and target priority on every defense
  with stats UI for it"): src/logic/targeting.js (`PRIORITIES` first / last / close / strong, `hasPriority`,
  `defaultPriority`, `priorityScore`, `setPriority`) used by `chooseTarget`, the MultiTurret and Tower of Rah; src/logic/
  battleStats.js credits damage and defeats to the attacking defense through every delayed hit (projectiles, pools,
  strikes, shatters, jugs, poison and burn). UIScene `drawBattleInfo` on a Battle tab for every defense. Saved:
  `priority` (only when not the default), `dmg`, `kills`. tests/v019-battle.test.js.
- **Mastery Path B** (Brady: "a secondary mastery path for each merged building ... identical to the premastery research
  system"; chose a new direction for the ability and a lock like perks): every `CONFIG.merges[type].mastery` has
  `pathName` (Path A, its old tiers) and `pathB` { name, tiers: 5 x { name, desc, fx } } at the same prices and RV Lab
  levels. Path B by building: Mega Cannon Bowling Ball (`rollWidthMult`, `rollKnock`, `rollVuln`, `rollBurstRadius`),
  Locklair Heavy Ballista (`boltMult`, `boltSplash`, `bolts` 2: a second bolt at the toughest other target), Missile
  Silo Carpet Bomb (`tripleShells`, `tripleShellMult`, `shellFire` pools), Sky Net Flak Net (`netEvery`, `netBurst`,
  `netDps`), Gandolf Arcane Ward (`wallEvery`, `wallVuln`, `wallBlast` when the wall ends), F.L.O.C.K Mothership Power
  Surge (`zapMult`, `zapEvery`, `zapSlow`), Harpoon Ballista Barbed Harpoon (`harpoonEvery`, `harpoonMult`,
  `harpoonHold`), KSI Frost Fortress Deep Freeze (`frostSlowAdd`, `chillVuln`, `freezeEvery`), Diddy Trebuchet
  Firebarrel (`jugMult`, `jugPoolDps`, `jugPoolTime`), Great Pyramid of Rah Sunfire (`lanceMult`, `lanceReachAdd`,
  `lanceVuln`) and Barrage Bastion Gatling (`spinPerVolley`, `spinCoolSeconds`, `spinSteps`, `spinCut`,
  `fullSpinMult`). Read in combat.js, skyNet.js, wizardWall.js, flockZap.js, harpoon.js, barrelBurst.js, solarLance.js,
  multiTurret.js and abilities.js; new events `boltBurst` and `wallBlast`, drawn by GameScene: `boltBurstFx`
  (Effects.js: a gold flash, wood and steel splinters, a gold ring to the burst's radius; Siege Bolt shakes the camera)
  and `wallBlastFx` (WallFx.js: the wall's light shoots up, its blast area flashes on the ground, sparks along it).
  Low graphics quality skips the particles. `masteryFxOf` (buildings.js) is path-aware
  and a later tier's value now wins (`Object.assign`; Path A gives the same numbers, a test checks). merge.js:
  `masteryPathOf`, `masteryPathName`, `masteryTier(type, tier, path)`, `checkMastery(..., path)` (a mismatch: "Locked
  to Mastery A. Reset Mastery to switch"), `masteryRespecCost` (`CONFIG.rules.respecShare` 0.5 of the tiers' Shakes,
  no refund), `checkMasteryRespec`; `GameState.researchMastery(type, tier, path)` and `respecMastery(type)` (event
  `masteryRespecced`). Saved as `masteryPath` { type: 'b' } (validated, missing for A); a merged building carries
  `b.masteryPath`. The RV Lab's Merged view has rows A and B, each a third of the body, the ability box the last third,
  a path pill and a Reset path button on the card; the confirm window shows the path. Each Mastery row's label block
  shows Mastery's icon (`MASTERY_ICON`, `row.mark`) over its letter. The building panel's Mastery line reads "Mastery B
  3/5 · ..." in the path's ink, and both Mastery buttons (panel and quick bar, UIScene `paintMastery`) take the path's
  color: gold on A, emerald on B. A row closed by the one-path lock, perks or Mastery, shows one padlock on its label
  block's corner (AbilityWindow `drawPerkRow`, `row.taken`: a dark disc with a white `drawLock`), not one per tier; the
  red padlocks still mean past the RV Lab's level. The Mastery stars on a building's
  hover chip (BuildingView `drawChip`) take the path's color like the perk pips: `MASTERY_COLORS` (abilityConfig.js,
  also the RV Lab's, with `MASTERY_BUTTONS` and `MASTERY_INK`) gold A / emerald B 0x1fc98a, filled per tier, outlined for the rest, grey before any Mastery. Icons `ui_perk_<type>_n1`-`n5`
  (prepare-art's perk pattern takes `n`; the ability icon stands in until they exist), prompts in
  docs/design/v0.19.0-mastery-b-icon-prompts.md. tests/v019-masteryPaths.test.js.
- **3-star streaks** (Brady: "reward clean play ... without making losses hurt"; `CONFIG.rules.waveStars.streak`
  `{ step: 0.1, max: 0.5 }`, `streakShare` in waveStars.js): `state.starStreak` counts 3-star waves in a row (0 on any
  other result and on Retry; checkpoints are written with 0); from the second, the wave's Shakes get `0.1 x (streak - 1)`
  on top, up to 50%. `waveCleared` carries `streak`, `streakPct`, `streakRp`; the wave pill shows " · Streak N" and a
  banner names the bonus. Saved as `streak`.
- **Profile from the title screen** (Brady: "turn the profile UI at the top left of the start screen into a button";
  chose to trim the Leaderboard there): TitleScene's account pill has a hover wash, the news badge and `openProfile()`,
  which opens ProfileWindow with `gs: null` and restarts the title when it closes. Without a village the window has no
  Leaderboard button (the title has its own) and its achievements line says how many wait in the village;
  AchievementsWindow shows no Claim buttons there.

### Changes

- **The Overdrive tab in the Research look** (Brady approved the plan: strip, left card, next 5 levels as big circles,
  stat bars and Upgrade on the right, Power in the title): AbilityWindow.js `drawOverdriveTab` / `drawOdCard` /
  `drawOdMeter`, the shared `drawStrip` (tracks with their level, blue when picked) and `noteBox` (Mastery's and
  Overdrive's notes); `drawPerkRows` takes a `noCap` row (all circles one size); `drawInfoPanel` takes `bars`;
  `balance` takes a pill height (both balances stack in the top row). Bars from `overdriveBars` (perkStats.js) on
  `overdriveShowcase(state, type)`, the highest level building. Upgrade opens the new "Upgrade Overdrive?" window
  (src/objects/OverdriveConfirmWindow.js, the PerkConfirmWindow look). The locked tab still shows every track, greyed.
- **Perk and Mastery icons for every tree, one sheet per type** (Brady's 500 pictures): `ui_perk_<type>_<a|b|c><1-5>`
  for all 26 perk trees (the RV Lab's own included) and Mastery `_m` / `_n<1-5>` for the 11 merged defenses. Sources
  in art-source/ui/ as 384 px PNGs (the 1254 px originals stay out of git). `npm run prepare-art` trims each to 128 px
  (tall ones round down, so none passes its cell) and packs a type's into one WebP sheet,
  `public/assets/images/ui/ui_perksheet_<type>.webp` (660 x 396 for 15 icons, 660 x 660 for 25; 129-259 KB, 4.5 MB
  for all), with each icon's `[x, y, w, h]` in the generated src/perkSheetMeta.js; no loose icon files ship. New
  src/perkIcons.js: `iconTexture` (a perk key draws as its sheet's frame, added on first use), `loadPerkIcons`,
  `prefetchPerkIcons` and `placeIcon`, which draws a pulsing glow in the path's color while the sheet loads and fades
  the icon in at its place (180 ms) without redrawing the window. Used by the Research nodes and details panel, the
  perk confirm medallion and `abilityIcon` (the visit card's Mastery tiers). Loading: sheets are deferred
  (`isDeferredImage` takes `ui_perk*`), never in `coreImages()` or `reachableImageKeys`; tapping a building with a
  tree prefetches its sheet (UIScene `selectionChanged` -> `prefetchResearchIcons`) and, at the back of the queue, its
  strip neighbours' (`stripNeighbours`); the Research window does the same for the type it shows. tests/assetPlan.test.js
  checks every icon is in its sheet, inside it, with no overlaps, and that no sheet loads at startup. Brady: "make sure
  all perks icons are cropped so they fit perfectly within the bounds of the perk circle": `circleFit` (prepare-art)
  pads each trimmed icon onto the square whose inscribed circle holds every visible pixel (alpha 40+, centred where
  that circle is smallest) and clears the corners, so frames are 128 x 128 (3.6 MB for all sheets) and the nodes draw
  them at the face, `(r - 6.5) * 2` (details panel 46, confirm medallion `(r - 7.5) * 2`). The test checks frames are
  square.
- **RV Lab motion** (Brady: unlocks light up along the path, plus a constant animation; then "an animation around the
  final perk icon circle" and "each rim ... the same color as the perk path"): new src/objects/PerkRowFx.js, two
  graphics per row, one under the circles and one over, redrawn each frame from the clock so a window refresh never
  restarts it. Idle: pulses flow along researched lines (not on low quality), owned circles breathe, the next tier you
  can afford pings, and every row's capstone wears a turning gold dashed halo with sparkles, plus rays once owned.
  Unlock (`startUnlock` from `confirmResearch`, 1.25 s, capstone 1.75 s, a tap skips): the line fills to the new tier,
  it flashes with a ring, rays and particles, then the check stamps in; a capstone adds a gold burst, a shimmer along
  the row and the achievement sound; a first pick drops the other rows' padlocks in with a bounce. Rims
  (AbilityWindow `drawPerkNode`) are the path's color when researched or ready, muted before, faded on a closed path;
  they were green when ready and grey otherwise.
- **Overdrive guide** (Brady: "when overdrive levels are unlocked add a tutorial sequence for it"):
  src/logic/overdriveGuide.js, steps open / buy / power like the Fuel Station's guide. Starts on the victory clear (the
  `waveCleared` event with `finaleBeaten`) or on loading a village that won before v0.19 with no Overdrive (with some it
  is marked done). The bubble points at the RV Lab and its Research button; the Overdrive tab sends `overdriveOpened`
  and shows the buy step as its yellow note. Saved as `odGuide`. tests/v019-overdriveGuide.test.js.
- **Hero pages in the building pages' look** (Brady: "make the heroes ability pages in the same UI and style as the
  other building description pages"): HeroWindow.js rewritten on PurchasePreview's `drawShowcase` (the altar on its
  tile, the hero level in the yellow tag, ◀ ▶ beside it), a role line, `infoBars` plus an ability bar, two columns of
  facts and every ability in a gold box (`abilitiesOf`: the Brisket King shows Brisket Feast and Ground Pound).
- **Visit cards in the same look** (Brady: "make sure every building description/info page in game follows the new UI
  design"): VisitHudScene `showBuilding` draws the picture on the grass tile (`drawShowcaseTile`, 128 x 150) instead of
  the blue `drawShowcaseCard`, and the merged ability and each Mastery tier in a gold box (`abilityBox`, Path B's edge
  emerald); its Mastery header names the path.
- **Brr Brr Patapim leaves the regular waves**: no `baseCount`, the `jungle` theme (Jungle Stampede) is out of
  `waveThemes.order` / `types`, and `patapim` is out of `headlinerCap.kinds`.

### Balance

- **Brr Brr Patapim**: HP 2,400 to 10,000, damage 60 to 150, speed 0.45 to 0.42, bounty 60 to 300, space 10 to 40;
  drops 2 every 2.5 s up to 12 (was 1 every 3 s up to 8).
- **Chimpanzini Bananini**: HP 110 to 200, damage 90 to 140, speed 1.5 to 1.7.

### Bug Fixes

- **A village saved by a newer version kept asking to reload**: TitleScene `showUnreadable` (newer) now says that if
  it still won't open after reloading, the update isn't out yet and the village waits for it. Seen when a village was
  played on a build newer than the live site: the live game refuses saves past its `SAVE_VERSION` and keeps them.

## 0.18.1

Everything since the 0.18.0 version bump on the v0.18 branch: a Siege every 25 waves before the Final one
(25, 50, 75, 100, 125), RV Lab perks and 10 lab levels, a 12-level Fuel Station, standard stats on every building page,
How to Play and Credits in the window look, the Mastery icon, tougher enemies and costlier storages. **Save version 14**
(`migrateV13`, runs on load, all progress kept): RV Lab Level L moves to 2L - 1 and Fuel Station Levels 1-8 to
1 / 3 / 5 / 7 / 9 / 10 / 11 / 12. No database migration (the server checks neither level).

### New Features

- **The First Siege (wave 50) and The Second Siege (wave 100)** (Brady; `CONFIG.rules.sieges`, `siegeAt` /
  `isSiegeKey` / `siegeTheme` in [src/logic/finale.js](src/logic/finale.js); `siegeInfo` / `siegeComposition` take a
  key, 'finale' by default): built like the Final Siege, featured bosses on top of an escort of `escortMultiplier` x
  the wave's army. siege1: babycar + glurbo / lirili / patapim / grimace x1, escort 1.5x; siege2: babycar x2, tropy +
  the four giants x1, escort 2x (Final Siege 3x). Only on their exact wave number and never after `finaleBeaten`, so a
  lost one is retried and a village past it never meets it. Theme keys `siege1` / `siege2` (the HUD names them; the
  wave-start banner shows their name), `bonusBounty` 2 (a Boss Wave pays 1). Capacity at VH12 (tests/
  v018-labFuelSieges.test.js): wave 49 2,033 / 50 3,176; 99 4,367 / 100 8,954; 150 19,370. Tips `siege1` / `siege2`
  the wave before; achievement `wave50` now says "The First Siege", new `wave100` "Siege Breaker" (bestWave 100,
  100,000; Builder tab, the Village tab is full). Hands-off live sim, top-level village (`--mode=live
  --waves=49,50,99,100,150 --seeds=7 --hands-off`): all cleared, 0 / 0 / 0 / 0 / 4 buildings lost.
- **A Siege every 25 waves** (Brady): three smaller Sieges between the big ones, in the same list (`CONFIG.rules.sieges`
  is now in wave order, so `TIPS.siege1` / `siege2` read their wave by key, `siegeByKey`): `vanguard` 25 "The
  Vanguard" (babycar x2, escort 1.25x), `onslaught` 75 "The Onslaught" (babycar, tropy and the four giants x1, 1.75x)
  and `warpath` 125 "The Warpath" (babycar x2, tropy x2, giants x1, 2.5x), `bonusBounty` 1.5. Capacity at VH12 over
  the wave before: 25 900 / 683, 50 3,176 / 2,033, 75 5,913 / 3,252, 100 8,954 / 4,367, 125 13,662 / 5,420, 150
  19,370 / 6,343, so each Siege is bigger than the last and a bigger step over its wave (1.3x up to 3.1x). Their
  `noBossWaveWithin: 5` turns off the Boss Wave at 20 / 30, 70 / 80 and 120 / 130 (`nearSiege` in finale.js, read by
  `waveThemeKey`); those waves take the next rotating theme. Tips `vanguard` / `onslaught` / `warpath` the wave
  before (the tip check now takes any mini Siege key). How to Play and the `themes` tip say "most 10th waves" are
  Boss Waves. Hands-off live sim, top-level village (`--mode=live --waves=25,75,125 --seeds=7 --hands-off`): all
  cleared, 0 / 0 / 3 buildings lost. tests/v018-labFuelSieges.test.js; tests/v016enemies.test.js expects Boss Waves
  at 10 and 40 only.
- **RV Lab perks** (Brady: opening the RV Lab should land on its own tree): `registerPerkTree('rvlab', ...)` in
  src/abilityConfig.js, an economy tree listed second in the Economy tab (after the Village Hall). *Grant Money*
  `researchDiscountPct` 5 / 5 / 5 / 5 / 10 (perks cost up to 30% fewer Shakes), *Master Class* `masteryDiscountPct`
  5 / 5 / 5 / 5 / 10 (Mastery Shakes and Bitcoin up to 30% off), *Health* `hpPct` 10 / 12 / 14 / 16 / 20 (+72%).
  `labFx(state)` in src/logic/abilities.js reads the lab's picks from `state.research.rvlab`, so a destroyed lab keeps
  its discounts; `perkPrice` (research) and `masteryPrice` in src/logic/merge.js (checkMastery, the RV Lab and
  PerkConfirmWindow) apply them, rounded. UIScene `openResearch` starts on `rvlab` unless the lab guide is running.
  Icon prompts 87-89 in docs/design/v0.18.0-perk-icon-prompts.md (`ui_perk_rvlab_<a|b|c><1-5>`). Older saves have no
  `research.rvlab` and start with none.

### Changes

- **Grass tiles fit every building, heroes stand on their altars** (Brady): the showcase tile is bigger
  (PurchasePreview `TILE_HW` 138 -> 146, the Info panel's `INFO_TILE.hw` 58 -> 62, RV Lab card 74 -> 84) and
  `drawShowcaseTile` fits the picture to it: bottom at the tile's front corner (`tileY + w/4`, the village's rule),
  width at most `TILE_FILL` 0.9 of the tile, and short enough for the space above. Village Halls and Bitcoin Mines no
  longer hang off it (every type checked at Level 1 and top level in the Info panel and RV Lab). New `standAltar` in
  PurchasePreview.js stands the hero on the altar (`ALTAR_HERO` in BuildingView.js: altar / queenAltar / caseoAltar;
  the Mage's statue is the hero), used by the Info and Upgrade windows, the RV Lab card, strip and Overdrive cards
  (`boxPicture`), the Hero window and How to Play (`altarInBox`).
  Round 7 (Brady: the RV Lab still hung off its tile in the village and the RV Lab, and the Mine, House and Storage
  looked off theirs): pictures whose base is flatter than a full-width 2:1 diamond or off center now get lifted.
  `scripts/measure-footprints.mjs` (`npm run measure-footprints`, run after new art) reads every building webp's lowest
  solid pixel per column and writes `src/artFootprints.js` `ART_LIFT[key] = [lift on the windows' 2:1 tile, lift on the
  map's 0.5505 tiles]`; `fitBottom` in the new src/objects/artFit.js raises a picture's bottom to at most
  `center + halfW x slope + w x lift`. Used by `placeBuildingSprite` (plot edge, `PLOT_RIM` 1; not the Mousetrap,
  `spriteScale` over 1 on purpose), merged defenses drawn bigger (BuildingView), and `drawShowcaseTile` (`TILE_RIM`
  0.96). Pictures that already fit don't move. In the village this lifts the RV Lab at every level, up to 0.32 of a
  tile height at Level 10, and higher levels of the Village Hall, Bitcoin Mine, Storage, House, Gandolf Tower,
  F.L.O.C.K Tower and Fuel Station by up to 0.15. The RV Lab card's yellow tag moved below the tile (`tagY = tileY + 58`,
  was 26) so it no longer covers the tile's front. tests/v018-artFit.test.js checks every building picture is measured.
- **Shorter player text** (Brady: nothing over-explained, few parentheses): descriptions (buildingText.js,
  enemyText.js), perk lines (abilityConfig.js, the merged and Mastery text in config.js), tips, guides, hotbar and
  window lines, and every What's New tab from v0.6 on (same entries, versions and icons; 46,655 -> about 31,900
  characters, no parentheses). Rules now in README.md "Writing player text"; tests/v018-writingRules.test.js
  checks them.
- **RV Lab: 10 levels** (was 5; `CONFIG.rvlab.levels`, VH4 -> VH13, one per hall, 4,000 Bitcoin then 500 / 900 /
  1,400 / 2,500 / 4,000 / 6,000 / 8,000 / 10,000 / 12,000 Shakes, HP x1.25 a level, a picture per 2 levels): odd
  levels open path tiers (`labLevelForTier` 2T - 1, `labMaxTier` in abilities.js; `checkResearch` "Needs RV Lab level
  N"), even levels Mastery tiers (`masteryPrices.labLevel` 2 / 4 / 6 / 8 / 10, was 3 / 4 / 5 / 5 / 5;
  `masteryLabLevels` in merge.js). The research window shows the limit: a red padlock badge on every node past the lab
  (`labLock`), a dashed red line with a padlock between the last tier it researches and the first it can't
  (`row.limit`), "RV Lab lv N" under them, and the title "level 5: tiers 1-3, Mastery 1-2". Upgrade window bars "Perk
  tiers unlocked" and "Mastery tiers unlocked". Old saves: `migrateV13` (2L - 1); `levelAllowance` lets validateSave
  accept a lab or station above its Village Hall when the migration put it there (a v0.17 Level 5 lab at VH8 is 9).
- **Fuel Station: 12 levels** (was 8; VH2 -> VH13, 400 Bitcoin then 150 / 300 / 500 / 800 / 1,200 / 1,800 / 2,700 /
  3,600 / 4,500 / 6,000 / 7,500 Shakes, a picture per 3 levels): spells open on odd levels (heal 3, freeze 5, heat 7,
  invisibility 9, lightning 11; were 2 / 3 / 4 / 5 / 7) and even levels add `powerPerStep` 0.12 (`levelPower` in
  spells.js; +72% at 12, was `powerPerLevel` 0.08 a level, +56% at 8). Upgrade window bars "Spells unlocked" and
  "Spell strength" (100% -> 172%; Brady). Old saves keep every spell and at least their strength (`FUEL_V14`).
- **RV Lab Tower | Merged switch** (Brady: Mastery read as the unmerged tower's research): a mergeable type's card has
  a switch under its name (`view` in `openResearchWindow`, `drawViewSwitch`). Tower shows Paths A-C only; Merged shows
  the merged name (`mergeConfig(type).name`), its picture (`buildingPictureKey` on a max-level merged stand-in, the
  art streamed in when missing), a "Mastered N / 5" tag, the ability pill, the Mastery row alone and a short note under
  it (`drawMasteryNote`). The other side gets a red "!" when it has research ready. `focusMastery` (a merged building's
  Mastery button) opens on Merged; changing type or tab goes back to Tower. The card's grass tile moved down 22 px.
- **White outline on body text** (Brady: every dark text in the RV Lab perk names' look): `bodyStyle` in
  [src/theme.js](src/theme.js) gives dark ink (luminance < 0.6) a `BODY_OUTLINE` #ffffff stroke, 3 px from 12 px up and
  2 px below; light text keeps none and `extra` can still set its own. The perk names use `BODY_OUTLINE` too (was
  #fffaf0). Checked on desktop and 844x390: What's New, How to Play, shop, info panel, sell, settings, upgrade and RV
  Lab windows, tips.
- **How to Play: Basics and Upgrades redone** ([src/scenes/HowToPlayScene.js](src/scenes/HowToPlayScene.js)): three
  cards of five icon tips each (`tipColumns` / `tips` / `tipSize` / `tipIcon`: picture or a lettered badge, an accent
  heading, one or two short lines), one text size for the page (the smallest any card needs, 15 px down to 11, 16 on
  touch). Basics: Controls / Waves / Bitcoin & Shakes; Upgrades: Leveling up / RV Lab perks / Merging and Mastery.
  Updated for v0.18: Capacity, selling, Sieges at 50 / 100 / 150, odd / even lab levels, the Merged switch, Overdrive.
  The old Upgrades page ran past its card under the Back button and its example showed a Cannon on two paths.
- **RV Lab Heroes tab** (Brady): the heroes' altars moved from Defenses to their own tab (Defenses / Economy / Heroes /
  Overdrive; `TABS_W` 354 -> 456, 470 on touch; the type strip shows 5 tiles on desktop, 4 on phones).
- **Fuel Station window** ([src/objects/FuelStationWindow.js](src/objects/FuelStationWindow.js)): the Perks tab is
  gone (Brady); its perk tree opens from a new **Abilities** button beside Brew in the quick bar and the Info panel
  (UIScene `perkButtonState`, `openAbilities`), like every other building's. Its details panel uses `drawInfoPanel`
  (rows from `spellFacts`: Radius, Lasts, the spell's own numbers, Spell slots, red needs). **Brewing asks first** in
  [src/objects/BrewConfirmWindow.js](src/objects/BrewConfirmWindow.js) (`openBrewConfirm`): the spell's icon, tag
  "Brewed 0 -> 1", its summary, bars for the spell slots used and the Shakes left, its rows and the Brew button.
- **Tip sets** ([src/logic/tips.js](src/logic/tips.js)): tips that come up together show "Tip N of M" (`currentTip`
  `index` / `total`, `state.tipSetDone`, not saved). "Got it" (`dismissTip`) shows the next; the bubble's X now calls
  `closeTipSet` (the whole set marked seen) instead of dismissing one tip; later tips still come. The bubble's "No more
  tips" button is gone: the pause menu has a **Tips** On / Off row ([src/objects/TipsToggle.js](src/objects/TipsToggle.js),
  `GameState.setTipsOn`, key `ibtd.tips` = '0' when off, `loadTipsSetting` / `saveTipsSetting` in save.js; off drops the
  queue without marking it seen). The pause menu is 60 px taller (ph 600).
- **Lists fill from the left**: a page with fewer items keeps a full page's slots from the left instead of centering
  them: the RV Lab type strip and the edit-mode hotbar (UIScene `refreshHotbar`). The Village Hall window's Unlocks
  row is the exception: its cards are centered under the "Unlocks:" heading, a short last page too (UpgradeWindow
  `drawUnlocks` centers on the page's item count, Brady).
- **Capacity shield art**: Brady's `ui_capacity_defense` / `_economy` / `_trap` (art-source/ui, prepare-art rule,
  128 px) replace the drawn shields wherever they show: the hall window's Unlocks cards (now 60 px), shop cards, the
  shop's capacity meter and the Sell window (uiDraw.js `capacityIconKey` / `placeShield`, `addCapacityBadge`,
  `addCapacityMeter`; PurchasePreview stat icon `capacity_<group>`). The number sits on each picture's plain panel,
  measured per shield (`SHIELD_PANEL_Y`: defense -1%, economy -4%, trap -2% of the size from center), at 60% of the
  size and shrunk to fit 56% of its width. `drawShield` stays as the stand-in. `CAPACITY_COLORS`
  toned toward the art: defense 0x2a56c8, economy 0x2e8a36, trap 0xa0521c (were 0x3d7fd0, 0x3f9e4a, 0xa8742a).
  Prompts: docs/design/v0.18.0-capacity-icon-prompts.md.
- **Starter village clear of trees**: the starter Locklair Tower (hall anchor + 4, -4) sat just inside the trees'
  keep-clear ring (`decor.hallGap` 6 from the hall's center), so about 1 new village in 125 had a tree or grove under
  it after skipping the tutorial (tests/decorTrees.test.js failed now and then). `GameState.startNew` now passes the
  `STARTER_BASE` footprints to `generateDecor`, and `applyStarterBase` runs `cleanDecor` over the village (older
  villages). 0 of 20,000 new villages need a tree cleared (tests/v018-starterDecor.test.js).
- **Research stat bars** (Brady): the Research window's bars come from new src/logic/perkStats.js (`perkBars`,
  `masteryBars`, `statCategory`, `standardStats`, `OWN_STATS`; replaces PerkConfirmWindow `perkStatRows`). Every type
  shows its category's standard stats whether the perk changes them or not: defense Hit points, Damage, Attack speed,
  Range (Mousetrap Hold time and Trap radius, F.L.O.C.K Marked damage bonus, Tower of Rah Beam damage per second); hero
  the same four from `heroStatsFor`; economy Hit points plus Mine production / capacity, Storage capacity, House gnomes and
  gnome speeds, DJ range / drop boost / gnome boost / defeats to fill the meter, Shake Collector and Shake Storage;
  village Hall income, RV Lab price cuts, Fuel Station strength / radius / time / slots, Bell pulses and ring. Damage
  taken joins when armor changes. Then the tier's own number: the first fx key with an `OWN_STATS` label that the tier
  changes (277 labelled keys; 'cut' keys like `brewCostPct` read as a positive cut). Bars scale to the top level with the
  whole path; Mastery is measured on the highest merged building (or a top-level stand-in) with `mastery` before / after.
  The tiers, Shakes and Bitcoin bars are gone; the price stays on the button. Spacing shrinks from 54 to 38 px so six
  fit; an unchanged stat drops first if not (`trimBars`). tests/v018-perkStats.test.js. Reference:
  docs/design/building-stats.md.
- **Upgrade window uses the same stats** (Brady): `upgradeContent` draws `upgradeBars(gs, b, level, nextLevel)` (now and
  at the next level, out of the top level, at most 5 via `trimBars`) instead of `UIScene.upgradeStatRows`, which is
  removed. The standard sets gained the numbers that grow with level: the hero's ability (`heroAbilityProgress`) and
  the Mage's Sanctuary healing, Diddypult Pool damage, KSI Chill, DJ Drop the Beat time, the hall's Bitcoin and Shake
  capacity (first, as before), RV Lab Perk / Mastery tiers unlocked, Fuel Station Spells unlocked. Moved to `OWN_STATS`
  (shown in Research when a perk changes them): RV Lab price cuts, Fuel Station spell radius and time, DJ Smaller
  meter. Heroes show the hero's Hit points, not the altar's. Facts that repeated a bar are gone: Range and Fires every
  (a mortar or Diddypult keeps a Blind spot row), Attacks every, the DJ's gnome line.
- **Human check above the button** (Brady): AuthScene stacks the Turnstile widget (300 x 65) centered above a
  full-width Log In / Create Account button instead of beside a narrow one; `CAPTCHA_ROW` 18 -> 80.
- **Every button clicks** (Brady): `playClick` / `playInvalid` in src/audio.js. The custom tap zones that were silent
  now click: RV Lab perk nodes, tabs, type strip, Tower | Merged switch and Overdrive cards (AbilityWindow), Fuel
  Station spell cards and brewed-spell slots (a buzz during a wave), leaderboard and player-search rows, How to Play
  cards and page dots, the sign-in "send again" link, the spell slot being aimed, and the volume sliders on release.
  A greyed-out `Button` now buzzes by default (`invalidFeedback` defaults to true; pass `false` to mute it).
  tests/v018-clickSounds.test.js fails on any `pointerdown` / `pointerup` handler outside Button.js that plays no
  sound. The crash, other-tab and no-WebP notices are HTML buttons and stay silent.
- **Guide highlight in the game's style** (Brady): the tutorial, tips, RV Lab, Fuel Station and Bell guides draw their
  target with `drawGuideRing` (a rounded box: dark frame, gold band with a shine, pulsing glow) and point with
  `drawGuideArrow` (a fat gold arrow with a dark outline, shine and drop shadow, bouncing 12 px) from src/objects/uiDraw.js,
  instead of the thin pulsing circle and flat triangle. `UIScene.drawFocus` also dims the screen outside the target
  (black 0.2, `focusDim`). The hotbar's free-Rage pointer uses the same pair at 0.75 size. The guide portrait drops
  until its bottom edge is on the canvas bottom (`guideDrop`, flush on every screen since the canvas is letterboxed)
  while the shop is closed, and rides up with the bubble while it is open.
- **Achievements show only this village** (Brady): AchievementsWindow drops the left / right arrows that paged through
  `session.bases`; it always shows the village being played (`session.activeId`), the only one whose rewards can be
  claimed there. Player cards still open one village each.
- **Every building info page uses the standard stats** (Brady): one list, `infoStatBars(gs, b, { nextLevel, live,
  count })` in src/logic/perkStats.js (`infoBars` in UpgradeWindow.js adds the icons; `infoFacts` the fact rows), in
  the Upgrade and Research windows' look. The shop card's "i" opens src/objects/BuildingInfoWindow.js, "Build a
  Cannon?" (`withArticle` in buildingText.js): picture on its tile, "Built at Level 1" tag, description, bars with the
  village's perks and Overdrive, capacity / built / damage-type rows and a Build button that calls
  `world.beginPlacement` like the card (grey with the card's reason otherwise; heroes get a Hero button). The popup it
  replaces (`showShopInfo`'s container, `SHOP_INFO_W`, `drawStats`) and `UIScene.statRows` are gone. The info panel's
  Stats tab, a visited village's card (VisitHudScene, which drops its `statRows`) and How to Play's building pages
  (`buildingBars`, two columns, Level 1 or the top level with the picture buttons; facts that a bar covers are left
  out) all read it. Text: defense notes drop Range and Fires every (bars), DJ notes drop what its bars show, the RV
  Lab note says "perk tier 1" and loses its parentheses, `defenseKind` says "Splash, 1 tile".
  tests/v018-buildingInfo.test.js.
- **How to Play's building and enemy pages in the window look** (Brady): src/scenes/HowToPlayScene.js drops the
  spotlight `pictureCard`, `nameBlock`, `tagRow` and `statGrid`. Left column (`SHOW`, `showcase`): the name over
  `drawShowcaseTile` (hw 118), the browse arrows beside the picture, a `drawYellowTag` (a building's price, the Village
  Hall's level, an enemy's `enemyDebutWave`) and "n / total"; under it the Level 1 / top level buttons or the enemy
  link card. Right column: the description, `barColumns` (two columns, step 38-50 by the room left, font 14-16), the
  paths / merge / ability rows and `factGrid` (`drawFacts`). Buildings: `buildingFacts` turns the old tags into Type,
  Targets, Opens at / Unlocks at, capacity or Up to, Size, then `buildingStats`' fixed rows (as many as fit, two to a
  row; MultiTurret "Balls per volley", Mortar "Blind spot"; the RV Lab and Fuel Station rows lose their
  parentheses). Enemies: `enemyBars` (Hit points, Damage, Attacks every, Damage per second, Speed, Attack range out of
  the regular enemies' most; exploder and carrier sets) and `enemyFacts` (**Type: Ground or Air**, Role, Space,
  Bounty, plus Attacks / When it falls / Walls / Hits harder where no ability row says it). The "Hit by N of M
  defenses" row and its `ATTACKERS` / `defenseHitsEnemy` are gone, and so are the trait tags, which the ability row
  and the facts cover. The loading tip says "whether it walks or flies". Every page ends above the Back button
  (lowest row y 587 of 600) on desktop and at 844x390. Enemies stand on the tile by `standEnemy`: the pictures are
  trimmed to the body, so the bottom edge is the feet or wheels, set 12% of the tile's half width in front of its center
  over a soft shadow (drawShowcaseTile's building rule put Da Baby Car's wheels on the tile's front edge), never drawn
  above their own size and at most 170 x 140 (`ENEMY_PIC`; the Bomber and Sneaker Shark were upscaled 1.2-1.3x);
  flyers (`type: 'air'`) hover `ENEMY_LIFT` (81 px) up with their shadow on the tile (`SHOW.tileY` is CONTENT_TOP +
  232 to leave them room). The "same stats" What's New entry's icon is the Level 1
  Cannon: a Level 5 one was loaded up front and broke tests/assetPlan.test.js's sample village.
- **Mastery icon** (Brady's art, `art-source/ui/ui_stat_mastery.png`, `MASTERY_ICON` in src/assetKeys.js) replaces the
  ★ wherever Mastery shows: the Mastery row's label and the Mastery note's bullets in the
  Research window (src/objects/AbilityWindow.js), the perk confirm's medallion for a Mastery tier with no perk icon
  (PerkConfirmWindow.js), the info panel's Mastery line (UIScene.js), the RV Lab's "Mastery tiers" bar
  (`statIconFor` in UpgradeWindow.js) and the Mastery tip in How to Play. The Merged card's ability pill shows the
  merge's own `abilityIcon` (the hotbar art, Brady) instead, and the Tower | Merged switch the map's merge gear
  (`MERGE_GEAR`, Brady: one icon, one meaning). Each Mastery spot keeps the ★ text if the picture is missing.
- **Wave hotbar in the window look** (Brady: consistent with the rest of the game; src/objects/AbilityHotbar.js): the
  edit-mode hotbar's cream window and tray, slots split into Abilities (heroes, DJ booths) and Spells by a divider
  (`GROUP_GAP` 22) with glossy name pills across the top edge (`TOP` 12 px above the panel), every slot the RV Lab
  strip's tile (frame, cream face, white shine; `FACE_READY` gold when ready or aiming, `FACE_OFF` grey when not), a
  slate key chip, the red count badge, framed charge pips in the slot's color (`charges`) or the DJ's hype bar, a
  sleeping hero's seconds left on the slot (`wait`; both new in `hotbarSlots`), and gold rings with a dark edge for
  ready (pulsing) and aiming. `place` keeps the bar's right edge at x 1004 or less, clear of Edit and Shop.
- **Perk rows in thirds** (Brady: fill the space, bigger icons; every type, one function): `drawPerkRows` gives each
  row a third of the body (`perkRowH`; a quarter before, with a blank fourth for types without Mastery), `MAX_CAP_R`
  46 -> 64 so the circles take their slot's width (capstone radius about 49 in the window, up from about 40), and
  `L.padTop` centers each row's circles, names and prices in its height. The Merged view uses the same thirds: the
  Mastery row, then `drawMergedAbility` (icon up to 104 px, 112 on touch; title 24, text 18, both centered; the text
  shrinks if it runs long) and `drawMasteryNote` (fills its third, lines centered, gaps 0.6 of the font size).
- **Merged ability box in the Research window** (Brady: like the merge window's): the Merged view draws
  `drawMergedAbility` (src/objects/AbilityWindow.js) under the Mastery row: the merge window's gold-edged gradient box
  with `abilityIcon` (76 px, 84 on touch), "Ability: <name>" and the merge's `abilityText` (falls back to
  `abilityShort`); no strip of Mastery tiers in it (Brady: the Mastery row above already lists them). The Mastery note takes the height left and shrinks to fit. The card's ability pill is gone.
- **Credits in the window look** (Brady): SettingsWindow.buildCredits draws each `CREDITS_SECTIONS` entry as a
  card (`creditCard`: cream face, its `color` strip and a glossy title pill like What's New's sections), people as fact
  rows (name in the Upgrade window's blue on the left, role on the right, wrapping) and `lines` as plain rows; cards sit two
  to a row, both as tall as the taller one (Brady: level boxes), "Italian Brainrot Tower Defense v<VERSION>" and the Supercell notice sit under them,
  and the text steps down from 1 to 0.76 if they would overlap. The Settings window is 720 x 540 (560 x 490); the
  Options sliders are centered on the window (`cx - 80`) and its rows moved down 12-32 px into the extra height.

### Balance

- **Tougher enemies** (Brady: too easy with the new defenses): `rules.enemyHealth` 1.25 multiplies every wave's
  `hpMultiplier` in `triggerWave` (waves.js), so every enemy, Sieges, Endless and summoned troops included, has 25% more
  health. Bounties unchanged. `waveToughness` (spells.js) divides it out, so Heat Field and Lightning keep their damage.
  scripts/sim-maxed-base.mjs's proposal mode applies it too.
- **Storage upgrades cost more** (Brady: too cheap): `CONFIG.storage.levels` Levels 2-10 cost the same-level
  `CONFIG.mine` price (300 ... 76,800, were 100 ... 24,000), then +11,520 a level to 192,000 (were 36,000 ... 150,000);
  `CONFIG.shakeStorage` stays 1.5x the same-level Storage (450 ... 218,880, were 200 ... 144,000). Shop prices stay.
  Storages already built keep their level (they can't be sold, so no refund changes); a paid rebuild of a destroyed
  one (`rules.rebuildCostShare` 0.3 of its level's price) rises with it. tests/storageLevels.test.js pins the rule.

### Bug Fixes

- **Tall info panels ran off the screen** (Brady): a merged defense's Stats tab at its top level (bars, four notes,
  three path lines, Mastery, then Max level / Abilities / Mastery + Sell) ran past the bottom of the 720 view, and
  with perks and Mastery the Hatsune Queen's and Captain Case-O's Hero tabs ended at y 726 and 745. UIScene `refreshInfoPanel` now redraws the body
  through `INFO_TIGHT` until the panel fits under `INFO_TOP_MIN`: step 1 puts the path lines on one row and drops the
  Hero tab's closing tip (`heroTip`, it repeats the description), step 2 bar step 34 and notes 14 px, step 3 bar step
  32 and notes 13 px. Measured with every type at its top level, merged where it can be, every perk and Mastery: the
  lowest panel ends at y 712.
- **Spell stats over the Brew button** (Brady): with every slot full, Energy Drink's five rows didn't fit above the red
  "Note!" band even at the smallest size, and `drawInfoPanel` (AbilityWindow.js) drew them over it. The Fuel Station
  leaves out the Spell slots row when the note says the slots are full and the When row when it says "Not during a
  wave"; `drawInfoPanel` drops the last rows that still don't fit and sizes the rest again (RV Lab panels too).

## 0.18.0

Defense, Economy and Trap Capacity replace the per-type building limits, selling returns, a fourth hero (Captain
Case-O, from Village Hall 15) and a reworked RV Lab window. **Save version 13** (`migrateV12`, runs on load: stamps
`paid: { gold, rp }` on every capacity building from v0.17's prices in `src/logic/legacyPrices.js`, and moves the
tutorial step past the new step 8; all progress kept). No database migration.

### New Features

- **Captain Case-O** (`caseoAltar`, "Captain Case-O's Launch Pad"; [src/logic/caseo.js](src/logic/caseo.js), `CASEO_VIEW`
  in HeroView.js, [src/objects/ZeroGFx.js](src/objects/ZeroGFx.js); spec docs/design/astronaut-hero-draft.md): 2x2, 1
  from VH15 (`CONFIG.limits.caseoAltar`), 20 levels. Level 1 300,000 Bitcoin; Levels 2-15 4,000-15,000 Shakes at VH15,
  16-20 15,000 at VH16-20. heroHp 4,000 -> 11,676, heroDamage 32 -> 110, pad hp = queenAltar hp x 1.3. Hovers (drawn
  14 px up while awake), speed 1.6, attackRange 5, guardRange 8, keepAway 2, ground and air. **Flies** (`h.flies`;
  hero.js `heroStep`): straight over buildings and walls, never around them or hopping like the King; `h.overBuilding`
  lifts him 14 px more (`OVER_BUILDING_LIFT`) and while he hovers he's drawn at `x + y + 1000` like a flying enemy
  (`AIR_DEPTH`, his shadow and ready ring stay on the ground), so he never looks like he passes through a building.
  Knocked out over one, he drops onto the nearest open tile (`landOnOpenGround`). Tests: tests/v018-caseoFlight.test.js.
  - **Minigun** (`hero.minigun`): spin 0 -> 1 over `spinUpSeconds` 2.5 with a target in range, rate `minRate` 2 ->
    `maxRate` 10 shots/s, wind-down 0.5/s; +1 heat a bullet, overheat at `heatMax` 100 for `overheatSeconds` 3 (then
    heat 0, spin 0), cooling 20/s after `coolDelay` 0.5 s. Frigo's chill slows the barrels. Events `caseoShot`
    (tracers), `caseoOverheat`, `caseoCooled`. `MinigunLoop` plays `sfx_caseo_minigun` at rate 0.8 + 0.35 x spin.
    `caseoStats().attackInterval` is the full-spin interval (generic hero rows).
  - **Zero-G** (`zeroG`: 3 s + 0.25 s per 5 levels, radius 3, +25% damage taken, bosses slowed 40%): hotbar slot
    `zerog` (hotbar.js), key **J**, `GameState.useZeroG()`. Non-boss enemies get `applyStun` + `applyVuln` and
    `e.floatT`; Steve's `levelNext` and Rizzler's `dazzleNext` restart. Vents the gun. `state.zeroGFields` (not saved)
    drawn by ZeroGFx as a violet column; new effect color `zeroG` 0x7a6bff (effectColors.js, priority after frozen;
    `enemyEffects` shows it instead of stunned). EnemyView floats the enemy 26 px.
  - **Perks** (`registerPerkTree('caseoAltar')`): Heavy Gunner (caseoDamagePct 20, spinUpFasterPct 40 /
    spinDownSlowerPct 50, heatMaxAdd 50 / coolFasterPct 50, redHotPct 30 above 0.6, Meltdown 2 tiles x 25 bullets and
    1.5 s overheat), Gravity Well (zeroGRadiusAdd 1, zeroGSecondsAdd 1.5, zeroGPull 0.6, zeroGCharges 2,
    zeroGSlamBullets 40), Mission Control (caseoMarkPct 10 for 2 s, caseoSpeedPct 25 + caseoRangeAdd 1, caseoArmorPct
    25, caseoSleepFasterPct 50 + zeroGHealPct 30, Orbital Strike every 8 s, 1.5 tiles, 30 bullets).
  - Wired into heroes.js (`HERO_OF_ALTAR`, stats, ability progress `Zero-G duration`, fightable heroes, hits, steps),
    the Mage's aura and Frigo's chill, UIScene (Hero tab `drawCaseoInfo` / `drawZeroGCard`, info lines, badge
    `infoCaseoBadge`), HeroWindow, How to Play, RangeCircle, UpgradeWindow, tips (`caseo`), uiDraw `HERO_FACES.caseo`.
    Art `hero_caseo` (+ `_attack`, `_select`, `_sleep`, `_wake`, `_defeated`), `bld_caseoAltar_lv1-5` (4 levels per
    picture), `ui_zerog_ready`; sounds `sfx_caseo_minigun` (loop), `_overheat` (+15 dB in prepare-audio
    `GAIN_DB`), `_zerog`, `_select`.
- **Capacity** (`CONFIG.capacity`): `defense` 2 -> 147, `economy` 3 -> 32, `trap` 0 until VH6 then 3 -> 7, per hall;
  `weights` cannon / archer / mortar / wizard / spear / multiTurret 1, firework / ksi / flock 2, ra 3, catapult 4,
  mousetrap 1, mine / shakeCollector 1, house 2. Merged = 2x weight. buildings.js `capacityGroupOf`, `capacityWeight`,
  `capacityFor` / `capacityUsed` / `capacityFree`; `limitFor` / `checkBuy` use free points (reason "Needs W · F
  free"); `hallUnlocks` lists capacity gains. Storages, walls and one-of buildings keep `CONFIG.limits`. Shop
  capacity meter, shield badges, hall window "+N capacity", How to Play pages and tips (`capacity`, `sell`).
- **Selling** ([src/logic/sell.js](src/logic/sell.js), [src/objects/SellWindow.js](src/objects/SellWindow.js)):
  capacity buildings sell for `SELL_SHARE` 0.5 of `b.paid` per currency (rounded down) whenever no enemies are out;
  merged defenses sell whole; research stays with the type; refunds may pass the storage cap (the window warns).
  `paid` is stamped on purchase, upgrades and merges. The window is the Upgrade window's layout (PurchasePreview.js
  `drawShowcase` / `drawStatBars` / `drawFacts` / `drawPurchaseFooter`, 980 x 650): bars for Bitcoin, Shakes (when
  refunded) and "<group> used" going down by its weight (new stat icon kind `capacity_<group>`; new bar option
  `lowerIsBetter` shows the drop in green), number rows (Amount returned `SELL_SHARE` 50%, "112 Bitcoin of 225 Bitcoin
  paid" from `paidFor`, capacity freed, perks / Mastery / Overdrive the type keeps, and in red what lands past the
  storage), and a red "Sell" button with the refund; blocked reasons go in the "Note!" band. No Cancel button (the X
  closes it, as in the Upgrade window).

### Changes

- **RV Lab window** ([src/objects/AbilityWindow.js](src/objects/AbilityWindow.js)): a strip of types along the top
  (◀ ▶, paged), the type card on the left, Path A/B/C as rows of round nodes Tier 1 -> 5 (gold capstone, tier number,
  ready / researched badge, name, price), a gold Mastery row, the details panel on the right. Overdrive tab always shown
  (padlocked until `finaleBeaten`). Perk icons `ui_perk_<type>_<path><tier>` (Mastery `_m<tier>`), deferred
  (assetPlan.js) and streamed in; prepare-art rule at 128 px. Lab guide text updated. The selected node's gold ring is
  drawn before the tier number and the ready / researched badge (their own graphics layer), so it sits under them.
  Prompts for all 430 icons, one per path (86): docs/design/v0.18.0-perk-icon-prompts.md. In the Upgrade window's look
  (Brady): the type card is its picture on the grass tile (`drawShowcaseTile`) with a yellow "Researched N / 5" tag
  (`drawYellowTag`, now exported from PurchasePreview.js); the details panel (`drawInfoPanel`, exported) has number rows
  (`drawFacts`: Tier, Goes onto, Needs RV Lab, Needs, When, Path lock; red when not met) instead of the ✔ / ✘
  checklist, a green Research button (Mastery gold), and the red "Note!" band over a grey button when it can't be
  researched. **Research asks first** in [src/objects/PerkConfirmWindow.js](src/objects/PerkConfirmWindow.js)
  (`openPerkConfirm`, replaces the small "Research perk?" box): the building on its tile with the perk's medallion
  (icon, or the path letter), tag "tiers 1 -> 2", the perk's text, bars for what it changes on the type's highest
  building (src/logic/perkStats.js, see **Research stat bars** below), then Path / Tier / Goes onto / Path lock rows and
  the price button. Rows always take four slots: a type with no
  Mastery row (traps, heroes, economy) leaves the fourth blank instead of stretching its three paths. **Bigger perk
  circles that never overlap** (Brady): the tabs, type strip and Shakes pill share the top row (`ROW1_Y`), the yellow
  guide note gets its own row only while the guide shows a step there (`guideNote`; the old grey info line is gone), and
  the rows fill the rest of a 708 px window. `drawPerkRows` measures the name (15 px) and price / "Researched" /
  "Mastered" line (14 px) once (`textHeight`), then sizes the circles to what's left of a row and of a tier's slot
  (`capR` 20-46 px, other tiers `capR - NODE_INSET` 3 px), so the text always ends inside its row, also on phones and
  with the guide note showing: on a 1280x720 screen a tier is about 76 px across with its frame (was 56), a capstone 88
  (was 72). Badges scale with it; the selected capstone's ring lies over its gold frame (`SEL_OUT` 6, was 8). Perk names have a light outline and
  darker ink (`NAME_DIM`). Fuel Station cards: names in the outlined title type (18 px), effect / size / price lines
  14 px in darker ink; the tray's "Next raid: N / M spells" is 23 px (was 17), its note 15 px.
- **Unlock halls** (`unlockTownHall`): archer 2 -> 1, firework 3 -> 5, mousetrap 2 -> 6, dj 5 -> 6, wizard 3 -> 7, spear 3 -> 9,
  multiTurret 4 -> 11, ksi 5 -> 12, ra 6 -> 13, catapult 10 -> 14. Existing buildings stay.
- **sim-maxed-base.mjs**: `--base=legacy|value` (legacy: v0.17's maximum village from
  tests/fixtures/limits-v0.17.json, exactly 147 Defense / 32 Economy points); places Case-O and casts Zero-G when 4
  enemies are within 3 tiles of him or he is under 65%.

### Balance

- **Defense prices**: every defense's top level costs 115,200 Bitcoin per capacity point, lower levels on one doubling
  curve (cannon 150 -> 76,800 became 225 -> 115,200; firework 500 -> 256,000 became 450 -> 230,400; ra 5,000 -> 50,000
  became 2,700 -> 345,600; catapult 30,000 -> 170,000 became 28,800 -> 460,800). Merge fees (`CONFIG.merges[*].gold`)
  = the top level's price. Full tables in docs/BALANCE_LOG.md.

## 0.17.0

The late game (Fixes and Features 8): the Final Siege at wave 150, Endless with checkpoints, village-wide Overdrive,
Siege trophies and Overdrive Power online, a new boss (Tropy, a flying cat lobster) and two support enemies
(Steve and the Rizzler). Also a minimum
spawn rate for waves from few entrances. **Save version 12** (`migrateV11`, runs on load: adds `finaleBeaten: false`,
`endless: { start: 0, checkpoint: 0, best: 0 }`, `overdrive: {}`; all progress kept). **Database:** run
`supabase/migration-2026-12-09-late-game.sql` (also in `supabase/schema.sql`); the game works before it runs (no
trophy or Power column until then).

### New Features

- **Steve** (`steve`, "Level-Up Support", art `enemy_steve` / `_attack` / `_ability` / `_death`, sound
  `sfx_steve_level_up`; [src/logic/levelUp.js](src/logic/levelUp.js)): from wave 42. Ground melee, 320 HP, speed 0.8,
  18 per 1.2 s, Space 3, bounty 15 (1.5 Shakes per kill). **Level Up** (`levelUp`): every 8 s (first 3-5 s after
  spawning) every living non-boss enemy within 3 tiles, himself too, gains a level (`e.boosts`, max 3): maxHp x (1 +
  0.2 per level) of its pre-level health, healed by what that adds; damage +15% and speed +5% per level through
  `enrageFactor` (enrage.js), so every attack and movement path gets them. `enemyLevel` adds `e.boosts` to the health
  bar badge; EnemyView draws a gold chevron per level over the head, a gold flash (`levelFlashT`) and his
  `_ability` pose (`abilityPoseT`, 0.9 s); GameScene `enemyLevelUp`: two gold rings, "LEVEL UP!", the shout.
- **Rizzler** (`rizzler`, "Dazzle Support", art `enemy_rizzler` / `_attack` / `_ability` / `_death`, projectile
  `proj_cookie`, sounds `sfx_rizzler_cookie` and `sfx_rizzler_dazzle`; [src/logic/dazzle.js](src/logic/dazzle.js)): from
  wave 45. Ranged (5.5 tiles), 280 HP, speed 0.9, 25 per 1.6 s, Space 3, bounty 15, prefers defenses; cookies via
  `shot: 'cookie'` (`fireEnemyProjectile` now takes the enemy's `shot` kind, `CONFIG.projectiles.cookie`). **Dazzle**
  (`dazzle`): after 9 s of attacking (first 3-5 s) the defense he's hitting gets `b.dazzleT` 5 s (a non-defense target:
  the timer waits; traps never). A dazzled defense stops defending everywhere a stun stops it (combat.js
  `stepDefenses`, beams.js, flockZap.js, skyNet.js, wizardWall.js) and instead shoots the nearest other standing
  defense in its range with its **base attack only** (Brady): level damage at the type's `fireInterval` (a merged
  defense keeps its merge; a beam: dps every 1 s) x `damageMult` 0.4; no perks, auras, spells or buffs. New effect
  color `dazzled` hot pink `0xff3fa4` (priority after Stunned), floating hearts (`BuildingView.drawDazzle`), pink
  tracers (`dazzleShot`). Cleared at every wave's end. Both are supports (107 and 93 HP per Space; Bobrini 130), in
  `headlinerCap.kinds`, on How to Play's Ground tab with Brady's ability icons (`ui_enemy_ability_steve`,
  `ui_enemy_ability_rizzler`; prompts in docs/design/v0.17.0-icon-prompts.md). Debuts 42 / 45: anywhere in waves 34-39 Steve's
  Space rounding pushed wave stage 9 past its 5% capacity band (tests/waves.test.js). Siege sims unchanged in outcome
  (docs/BALANCE_LOG.md).
- **The Final Siege** (`src/logic/finale.js`, `CONFIG.rules.finale`): wave 150 (`finale.wave`) replaces
  `bossesForWave` with `finale.bosses`: every enemy in How to Play's Bosses tab, 2 each (Brady): Da Baby Car,
  Tropy, Grimace Golem, Glurbo Fruttodrillo, Brr Brr Patapim and Lirili Larila (224 Space; a kind the game doesn't
  have is skipped), on a Boss Wave mix with `escortMultiplier` 3x the troop Space (capacity 19,370 at wave 150:
  6,382 x 3 + 224). The giants are featured on top of the escort's own giants (`comp.featured`); `buildSpawnQueues`
  deals them to the front of the entrances behind the bosses, and `triggerWave` stores `wave.lead` (per entrance, how
  many queue-front enemies spawn with pack 1), so they come at their own health while the escort is packed. They
  keep their ordinary enemy rules (no raid-boss slow or freeze resistance). The escort spawns at the ordinary 1x cadence (`spawnPack`: the gap is stretched by the
  1x pack, not the Siege's). Theme `finale` ("The Final Siege" banner and pill, Boss Wave bonus bounty), a
  `finalSiege` tip the wave before (`tips.js`), and a "Village Saved!" window on victory (`LateGameWindow.js`) that
  sets `state.finaleBeaten` and starts Endless. `finaleDue` is `!finaleBeaten && n >= 150`, so a v0.16 village already
  past 150 fights its Siege on its next wave. The Siege marks every boss met. Tuning: docs/design/v0.17.0-design-lategame.md
  ("Post-merge tuning"); with every boss (the real wave, `--mode=live`), active play on the maxed VH20 test village
  clears all three entrance patterns (1/4/8 entrances: 3/7/1 buildings lost, Hall at full HP); hands-off clears 1
  and 4 (3 and 20 lost) and falls on 8 (with only Da Baby Cars and Tropys it fell on 4 and 8; 3.5x escort did not
  change that: docs/BALANCE_LOG.md).
- **Endless** (`src/logic/endless.js`, `CONFIG.rules.endless`): past the Siege wave the health ramp term is
  `(1 + hpPerWave x (start - 1)) x hpGrowth^(n - start)` (`hpGrowth` 1.03; x8.70 at 151, x11.36 at 160, x17.69 at 175,
  x37.04 at 200, against the old linear 8.50 / 8.95 / 9.70 / 10.95). Count growth, the crowd cap, packing and the boss
  schedule carry on. The Siege clear is the first checkpoint, then every `checkpointEvery` (10) clears
  (`state.endless.checkpoint`, `best`); a loss restores the checkpoint snapshot (buildings, upgrades, balances) and the
  defeat screen reads "Run over: back to wave N" (`GameOverScene.js`). Waves at or below `endless.best` pay
  `repeatPay` (25%) of their wave Bitcoin and Shakes (`rewardRate`, `state.wave.rewardRate`); new waves pay in full;
  mine and collector income unchanged. Before the Siege, Retry is unchanged.
- **Overdrive** (`src/logic/overdrive.js`, top-level `CONFIG.overdrive`): after the Siege, one village-wide level per
  defense type (12: Cannon, Locklair, Mortar, Gandolf, Firework, Spear Thrower, MultiTurret, KSI, Mousetrap,
  F.L.O.C.K, Rah, Diddypult; merged copies included) and per Level 20 hero altar (3). Damage and HP x
  `1 + 0.5 x (1 - 0.97^level)` (+1.50% at 1, +13.13% at 10, +26.65% at 25, +39.10% at 50, +47.62% at 100). Price
  50,000 Bitcoin + 1,500 Shakes x 1.1^(level - 1), capped at 900,000 / 25,000 (reached at levels 32 / 31; both fit an
  unresearched VH20's 1,095,500 Bitcoin and 27,550 Shakes). Between waves only, not on a ruin. **Bought in the RV Lab**
  (Brady): a third research-window tab, Overdrive, once `finaleBeaten` (`AbilityWindow.js` `drawOverdriveTab`): a
  summary card (icon, Overdrive Power, what it does) and one card per track (`overdriveTracks()`, `overdriveTrack()`:
  level, bonus now / next, the price on its Upgrade button with short amounts red, or why not: "Build one first",
  "Build the altar first", "Needs hero level 20", "Between waves only"), with the usual confirm window; the tab row
  widens to fit three tabs. The Info panel's Overdrive tab (`drawOverdriveSummary`), the upgrade and hero windows'
  Overdrive buttons and a maxed building's quick-bar Overdrive button open that tab on their type (`startTab`).
  Hovering or selecting an Overdriven building shows a blue glow (a blue copy of its picture, `OVERDRIVE_GLOW`), blue
  tile outline and an "Overdrive N" tag over its labels (`BuildingView.drawOverdriveFocus`). Combat, HP and merge
  previews read it (`towerDamageMult`, `maxHp`). Saved as `state.overdrive` (`{ type: level }`), copied to each
  building as `b.overdrive`. Levels have no cap; past the price caps each level costs the same and adds less.
- **New boss: Tropy** (`tropy`, debut wave 60, `src/logic/bosses.js stepTropy`), a flying cat lobster (built as the
  Brainrot Blimp, renamed with new pictures before release, same rules): air, 7,000 HP, speed 0.35, Space 35, bounty
  200. Flies straight from its entrance to the Village Hall over everything (`fliesToHall`), with a dashed route line for `routeSeconds` (4 s) and `sfx_tropy_arrive` (Brady's "Trippy Troppy" sound; the
  bomber's flying sound stood in until it came, `SFX_STAND_IN` in assetKeys.js, now empty); bombs the hall for 250 every 2.5 s (`proj_bomb`), showing `enemy_tropy_attack` for each drop
  (`tropyBomb`, `POSE_HEIGHT_BY_KIND.tropy`). Crash on death: 500 to buildings and walls within 2 tiles (`crash`), then Da Baby Car's army (`BOSS_DEATH_SPAWN`,
  shared config) at the nearest walkable tile (`groundSpot`), with the Neegy Balloon's death sound (`tropyCrash`,
  `SFX.balloonDied`). Only slowed by Grounding Burst, ignores Decoy Flare. How to Play ability "Crash Landing". Art
  `enemy_tropy` / `_attack` / `_death` (face right; `DISPLAY_HEIGHT` 98), flies at the balloon's height.
- **Village Hall perks** (Brady; `registerPerkTree('townHall', ..., 'economy')` in `src/abilityConfig.js`, effects in
  the new `src/logic/hallPerks.js`): the hall gets an RV Lab tree, first in the Economy tab, at the usual prices.
  *Command* is a rally: every spell cast (`castSpell` calls `startHallRally`) sets `state.hallRallyT` to
  `ABILITY_RULES.hallRallySeconds` (10; not saved; event `hallRally`: a gold ring over the reach and "RALLY!"), and
  while it runs Rallying Cry (`hallAuraPct` 10, `hallAuraRadius` 7: defenses whose footprint is within 7 tiles of the
  hall's center), War Drums +10, Signal Towers 9 tiles, High Command +10 (30% in all) and `hallAuraDmgPct` 15 apply;
  Hall Armory is `spellSlotsAdd` 1 (read by `spellSlots` with the Fuel Station's). `stepHallAura(state, dt)`
  (simulate.js, after `stepEconomyPerks`) sets `b._hallAura` / `b._hallDmg`, read by `towerFireInterval` /
  `towerDamageMult`; nothing from a destroyed hall; selecting the hall shows the reach (`inspectionRange`). The first
  build was an always-on aura (5/5/10 tiles/slot/10 +10% damage, then 3/3/9/slot/4 +5%): either let the hands-off
  test village clear the Siege from 4 and 8 entrances, so it was tied to spell casts (docs/BALANCE_LOG.md).
  *Treasury*: Royal Mint `hallIncomePct` 50, Shake Bar `hallShakePct` 50 (`hallIncomeRate(level, hall)` /
  `hallShakeRate(level, hall)`, also in the info panel), Vault Annex `villageCapPct` 10 (`villageCapMult`: every
  Storage and Shake Storage, through `storageCapacity(b, state)` / `shakeStorageCapacity(level, b, state)`; the hall's
  own store unchanged), War Chest `warChestPct` 10 of the wave's `bountyEarned` again in `economyWavePayout` (beside
  After Party), Golden Throne +50 / +50 / +10. *Bulwark*: Barred Doors `lowHpArmor` 0.25, Spiked Gate `thorns` 0.25
  (the existing building keys), Royal Stomp `hallShock` (`ABILITY_RULES.hallShock`: the hit that takes the hall under
  40% shoves enemies within 5 tiles 3 tiles back with `pushFromBell` and stuns them 2 s, once a raid;
  `hallStompCheck` from `damageBuilding`, `b.hallStomps` reset with Last Stand at the wave start; event `hallStomp`:
  gold rings, a shake, `sfx_mortar_impact`), Emergency Repairs `hallShockWallHeal` 0.5 (standing walls within 7
  tiles), Unbreakable (`hallShockTwice`: again under 15%; `lowHpArmor` 0.4). No Overdrive track for the hall. Older
  saves have no hall research, so nothing changes until a path is picked. `scripts/sim-maxed-base.mjs
  --hall=a|b|c|none` picks the hall's path for the test village (default a).

### Changes

- **Siege trophy and Overdrive Power online** (`src/net/session.js`, `supabaseBackend.js`, `localBackend.js`,
  `ProfileWindow.js`, `LeaderboardWindow.js`, `PlayerCardWindow.js`): the profile and village leaderboard show the
  verified Final Siege trophy (Brady's `ui_final_siege_trophy`, `art-source/ui/`, replacing the stand-in) and
  Overdrive Power (sum of the village's Overdrive levels); the board adds a Power
  column when the RPC returns it. Rank and leagues still use the furthest wave. The migration stores server-owned
  progress, checks claims in `check_base` and extends `get_village_leaderboard` / `get_player_profile`; older RPC
  shapes still work.
- **Boss schedule** (`src/logic/bossSchedule.js`, `bossesForWave`): bosses are every `boss: true` kind; one new boss
  debuts per Boss Wave from its `fromWave` (Tropy 60; the code takes any number) and is then met (`state.debuted`). The 2nd regular
  slot (from wave 34) rotates the met new bosses (`floor(n / 2) mod met`) instead of a 2nd Da Baby Car; Boss Waves add
  one of each met new boss; Air Raid brings one Tropy once it's met. Bosses add their Space on top of capacity, lead
  their entrance's queue (`QUEUE_ORDER`) and never stop to fight a hero.
- **Close any guide** (Brady): every guide bubble message has a red X at its top right (`UIScene.closeGuide`,
  `guideClose`), replacing the Skip buttons: a tip is dismissed (`dismissTip`; "No more tips" stays); the RV Lab, Fuel
  Station and Village Bell guides end (`skipLabGuide` / `skipFuelGuide` / `skipBellGuide`, their free first research
  / brew go with them); the tutorial ends with the starter base (`skipTutorial`; `canSkipTutorial` now allows every
  step except during its wave, it was steps 1-2; an open placement is cancelled on `baseReset`). During the tutorial
  wave the X only closes that message until the step changes (`guideClosedStep`). The yellow guide notes in the RV
  Lab and Fuel Station windows have the same X. All saved. Brady didn't want a Skip all button in the pause menu
  (briefly built as `GameState.skipAllGuides`; removed, `PauseScene` back to 540 px).
- **Minimum spawn rate** (`spawnTiming` in waves.js, `rules.spawnSpread.minRate` 3.6, `minRateFrom` 5): from wave 5 a
  wave sends at least 3.6 enemies a second in total over its planned entrances: 1 entrance 3 every 0.83 s (was 1 every
  0.8 s), 2 entrances 1 every 0.56 s while one is open, then 2 every 1.1 s each, 3 entrances 1 every 0.83 s each; 4+
  unchanged. The crowd-cap pack still stretches every gap.
- **Boss facing** (`bossOnSpawn`, EnemyView.js): every boss faces right if it spawns left of the Village Hall, left
  otherwise, and keeps that facing (moving, attacking, death picture); bosses never rotate (`setFlipX` with
  `FACES_LEFT`). Normal enemies still face the way they walk.
- **Da Baby Car's defeated picture** (`enemy_babycar_death`, `spawnCorpse`, `POSE_HEIGHT_BY_KIND.babycar.death` 1.25):
  left where it's destroyed, facing its spawn side; the troop burst is unchanged.
- **How to Play's Bosses tab** keeps its pre-v0.17 rule (`BOSS_KINDS` plus Space 10+) and adds every `boss: true`
  enemy: Da Baby Car, Lirili Larila, Brr Brr Patapim, Grimace Golem, Glurbo Fruttodrillo, Tropy. The Crocadillo
  Catapult (`glurbocat`, which threw Glurbos over walls), the Skibidi Drill and Tung Tung Tronco from the bosses design
  were cut before release (Catapult code in `b2c97de`, the other two in `c0fa36d`; their art, and the Blimp's, is in git
  history only: `unused-assets/` up to commit `9c452e2`, deleted after).
- **How to Play: no Ranged tab** (Brady): `ENEMY_TABS` is Ground / Air / Bosses / Spawned; `enemyCategory`
  (enemyText.js) and `fallbackEnemyCategory` (howToPlayGrid.js) put every non-flying, non-boss, non-spawned enemy on
  Ground, so Cappuccino Assasino and Big Yahu moved there (their cards keep the Ranged tag; Ground now 15).
- **What's New tabs** (`PatchNotesWindow.drawTabs`): with 12 tabs the Latest tab keeps `LATEST_TAB_W` (130 px) so
  "v0.17 · Latest" stays readable; the older tabs share the rest, with 6 px gaps once there are more than 10.

### Balance

- Boss Waves from wave 60 carry one Tropy (35 Space) on top of 3 Da Baby Cars: boss Space on top 90 at wave 50, 125
  from 60. Regular boss waves from 62 have Da Baby Car + Tropy.

### Bug Fixes

- **Waves that never ended** (`villagers.js`): Brave Gnomes (Villager House perk) repaired under fire even when a lone
  packed enemy no defense could reach was hitting the building, so the wave never ended. They now stop repairing
  under fire once `state.wave.enraged`.

## 0.16.1

Village Bell follow-ups (10 levels that cost Bitcoin and Shakes, full stats, a guide for existing villages, smaller art,
a greyed-out card once built, a steady ready icon) and decor sizes. **Save version 11** (`migrateV10`, runs on load: a
bell's old Level n becomes 2n - 1); `bell.guide` gains the value 4. No database change.

### Changes

- **Village Bell: 10 levels** (`CONFIG.bell.levels`, was 5; `ART_LEVELS.bell` / `LEVELS_PER_ART_BY_TYPE.bell` 1 -> 2, so
  the 5 pictures cover 2 levels each). Levels 2-10 cost Bitcoin and Shakes (new level field `shakes`: 200, 300, 600,
  1,200, 2,000, 3,500, 5,000, 7,500, 10,000; Bitcoin 6,000 ... 350,000; halls 4, 5, 6, 8, 9, 11, 12, 14, 16); the rebuild
  stays 2,000 Bitcoin. New `upgradeShakes` / `upgradeCosts` (buildings.js); `checkUpgrade` returns `shakes` and refuses
  when either is short; `upgradeBuilding` spends both; `previewUpgrade`, the upgrade window and the Upgrade button show
  both prices; `repairCost` counts the Shakes at `shakeGoldValue`. Old Levels 1-5 are the new 1, 3, 5, 7, 9 with the same
  HP and hall and the same or better ring and pulse (Level 9 = old 5); `save.js migrateV10` moves saved bells there, so
  a bell keeps its picture. Numbers in docs/BALANCE_LOG.md.
- **Village Bell stats** (`UIScene.statRows`): the Info panel's Stats tab and the upgrade window show Ring boost, Ring
  time, Pulses per minute, Pulse radius and Push distance (with RV Lab perks, `bellStats`; the ruin reads 0 with Level 1's
  gain), replacing the upgrade-only rows; `statIconFor` gives Ring boost the Ring the Bell icon. How to Play's bell page
  shows the ring boost, ring time, pulses and upgrade prices by level.

- **Bell guide for existing villages** (`src/logic/bell.js`): a new first step `BELL_GUIDE.rebuild` (4, "rebuild it"),
  started by `startBellGuideIfDue` when the first tutorial is done, the hall is at `CONFIG.bell.unlockTownHall` (3)+, the
  bell is still a ruin and the guide is off. Called from `GameState.loadFromSave` (so villages from before v0.16 get it on
  their next load), on `townHallUpgraded` and when the first tutorial ends (`tutorialChanged` with `done`). Rebuilding
  the bell moves it to the Ring step; Skip ends it. `UIScene.bellGuideFocus` points at the ruin, then its Rebuild button.
  A village that already rebuilt, skipped or finished the guide is not affected.
- **Smaller Village Bell** (`src/objects/BuildingView.js`): `BELL_SCALE` / `PER_LEVEL_GROWTH` replaced by
  `PLOT_SHARE_BY_TIER.bell` (0.60, 0.60, 0.605, 0.61, 0.615, 0.62 for the ruin and pictures 1-5), so the bell is drawn
  0.60-0.62 of its 2x2 plot wide, was 0.74-0.85. Measured from the pictures' ground outlines: picture 5's red carpet fits
  the plot's 92% rim up to 0.625. The shop card stands the bell on its tile at that same share (new
  `plotWidthShare(type, level)`), instead of fitting it to the card's box.
- **Built bell's shop card** (`UIScene.makeCard`): once rebuilt it is greyed out (locked style) with "1/1 built" and no
  price, and tapping it does nothing (it used to say "Built: tap it to ring it" and jump to the bell). The ruin's card is
  unchanged ("Rebuild it: tap the ruin").
- **Tree and grove sizes** (`src/objects/DecorView.js` `DECOR_ART`): a single tree is drawn 1.15 tile widths wide (was
  1.45), a grove 1.15 per tile, 2.3 across its 2x2 (was 1.05, 2.1). Their tiles, blocking and removal costs are unchanged.

### Bug Fixes

- **Bell ready icon jumped on hover** (`BuildingView.drawBellIcons`): `ui_bell_ready` sat 12 px over the badge row and
  jumped to 31 px when hovering showed the level badge (the ring timer chip did the same). Both now keep the higher spot
  all the time, like the Bitcoin Mine's coin.

## 0.16.0

iBTD Fixes and Features 7: four new enemies (Ballerina Cappuccina, Fruli Frula, Glurbo Fruttodrillo, Bobrini Cocosini),
the MultiTurret and its merge the Barrage Bastion, the Village Bell, trees / groves / fireflies, Space and
capacity-based waves, the 1 Shake = 10 Bitcoin economy with gnomes at Shake Collectors, a card-grid How to Play, spell
domes, one color per effect, a green merge highlight, guide bubbles that fit their text and the enemy death-picture
fix. Design: [docs/design/v0.16.0-design.md](docs/design/v0.16.0-design.md) (its "As built" section lists where the
game differs); numbers and reasons: [docs/BALANCE_LOG.md](docs/BALANCE_LOG.md). **Save format: version 10**
(`migrateV9` in `src/logic/save.js`: adds the Village Bell ruin and the decor list). No database change.

### New Features

- **MultiTurret** (`CONFIG.defenses.multiTurret`, rules in the new `src/logic/multiTurret.js`, a volley branch in
  `combat.js stepDefenses`): a ground-and-air defense from VH4 (`limits.multiTurret` 0,0,0,2,2,2,2,3,3,3,3, then 4 to
  VH20; `BUILDING_TYPES` / `DEFENSE_TYPES` after `spear`). Range 6.5, `fireInterval` 2.5 s from volley start to volley
  start, `volley { balls: 4, gap: 0.15 }`, no splash. Each ball targets the nearest enemy in range this volley hasn't
  shot yet (then starts over, so one enemy takes all 4); the turret turns to each ball's target (`b.aimId`, the
  Cannon's `_dl/_dr/_ul/_ur` pictures `bld_multiTurret_lv1`-`lv5`, `SPRITE_SCALE` 0.62). **Light Shot:** enemies with
  `space` >= 10 (else the `lightShot.kinds` list: lirili, patapim, grimace, glurbo, babycar) take x0.5 per ball. Levels
  1-10: 1,000 / 2,000 / 4,000 / 8,000 / 16,000 / 30,000 / 55,000 / 100,000 / 160,000 / 240,000 Bitcoin, HP 350 to
  2,608, damage per ball 18 to 134. Projectile kind `multiball` (`proj_cannon` at 9 px, speed 14; Barrage Bastion
  balls drawn x1.3); `sfx_multiturret_fire` once per ball (`playSfxClip`, minGapMs 0, maxAtOnce 4). RV Lab tree
  (`src/abilityConfig.js`): *Barrage* (Extra Drum 5 balls, Quick Loader gap x0.7 and -10% cooldown, Double Drum 6
  balls, Chain Feed +1 ball per kill up to +3, Bullet Storm every 4th volley 12 balls), *Caliber* (Heavier Balls +20%,
  Stopping Power 0.25-tile knockback, Shrapnel Shell 0.5-tile splash at 30%, Armor Breaker: no Light Shot penalty and
  +50% to armor, Siege Rounds +40% and a 0.5 s stun on the last ball), *Tracking* (Long Barrels +1 range, Sky Sweeper
  +30% to flyers, Wide Arc +1 range, Proximity Fuse `noDodge` + seeInvisible, Flak Screen 30% slow 2 s and +15%
  damage taken on flyers). Shop, How to Play, Info, Stats and the upgrade window show it ("Damage per ball", "Fires
  every ... (4 balls)", "Huge enemies 50% damage"). `tests/townHalls.test.js`: per-hall defense totals now 43 at VH10,
  50 / 58 / 63 / 69 / 77 at VH11-15 and 81 / 86 / 90 / 95 / 100 at VH16-20. Tests: tests/multiTurret.test.js.
- **Barrage Bastion** (`CONFIG.merges.multiTurret`, `MERGE_TYPES` + 'multiTurret'): two Level 10 MultiTurrets, 240,000
  Bitcoin + 4,500 Shakes; `hpMult` 2, `rangeAdd` 0.5, `damageMult` 2, `fireIntervalMult` 1 (5,216 HP, 268 per ball;
  `merge.js fightStats` counts balls per volley, `volley: true`). **Spin-Up** (`spinUp { steps: 4, cut: 0.15,
  coolSeconds: 1 }`): each volley fired with an enemy in range adds a step, cooldown x(1 - 0.15 x steps) (2.125 /
  1.75 / 1.375 / 1.0 s); with nothing in range it loses a step a second. Glow: an additive `fx_light` over the muzzle,
  0xb8561e / 0xff8a26 / 0xff4a18 / 0xfff2d8 for steps 1-4 plus a warm haze at step 4. Art
  `bld_multiTurret_merged_dl/_dr/_ul/_ur` (scale 1.15, ground 0.15, `MERGED_MUZZLE`), icon `ui_ability_spin_up`.
  Mastery (shared `masteryPrices`): Belt Feed (6 balls), Hot Start (2 steps at wave start, held until the first volley;
  cools a step per 2 s), Incendiary Rounds (burn 10%/s for 3 s at full spin), Flak Curtain (grounds a flyer 2 s at full
  spin), Meltdown (12-ball sweep every 6 s at full spin).
- **Village Bell** (`CONFIG.bell`, `src/logic/bell.js`, `UTILITY_TYPES`, `RUIN_TYPES`): one per village (limit 1 at
  every hall), 2x2, a level 0 ruin at `ruinSpot` (25, 29) in every new and existing village (`bellRuinSpot`: else the
  nearest free 2x2 grass spot, ring search). The ruin is never targeted or damaged and is walked over
  (`isBellRuin`); it can't be moved or stored until rebuilt (Shift moves it with the rest). Levels 1-5 cost 2,000 /
  10,000 / 40,000 / 120,000 / 250,000 Bitcoin, need VH3 / 5 / 8 / 11 / 14, HP 1,000 to 2,441. **Ring the Bell**
  (`ringBell`, quick bar and Info, between waves, once per break, `state.bell.rungThisBreak` reset when a wave is
  cleared): `bellBoost(state)` multiplies `economy.js mineProduction` and `shakes.js collectorProduction` by
  `ringBoost` (x1.5 / 1.75 / 2.0 / 2.25 / 2.5) for `ringSeconds` (60 s, 90 s at Level 5); gnome trips only with
  Worker's Chime (Collector gnomes too). `sfx_bell_ring`, the `_swung` pictures, `ui_bell_ready` over the bell and a
  timer chip (neither in visited villages). **Pulses** (`stepBell`, in a wave): the timer only fills while an enemy is
  within `pulseRadius` (+ Quick Ears); every `pulseEvery` (8 s, 6 s at Level 5) it pushes every enemy within 4 tiles (5
  at Level 5), ground and air, `pushTiles` 1 straight away from the bell (ground enemies stop at walls and buildings),
  big ones (`space` >= 10 or `bigKinds`) `bigShare` 0.25 as far; a Quandale dash is cut; no damage. Pushed enemies get
  `knockFlashT` 0.3 (a bronze ring, `EFFECT_COLORS.knockback`); `sfx_bell_pulse` (new: the first 1.2 s of the ring at
  -8 dB with a 0.2 s fade). RV Lab tree (Economy tab): *Louder* (Bronze Lip +0.5 radius, Deep Toll push 1.25, Great Bell
  +0.5, Shock Toll 30% slow 2 s, Thunder Bell +1 radius and big share 0.5), *Faster* (Oiled Yoke -1 s, Quick Ears sense
  +1 tile, Light Clapper -1 s, Echo Toll a 0.5-tile push 0.6 s later, Clockwork Toll -1 s; never under 1 s), *Richer*
  (Market Day +15 s, Golden Toll +0.25x, Worker's Chime, Long Festival +15 s, Jubilee +0.25x). Shop card from VH3:
  "Rebuild it: tap the ruin" (then "Built: tap it to ring it"); tapping it closes the shop and centers on the bell
  (`GameScene.focusBuilding`). Bell guide: 3 steps after the rebuild (`bellGuideEvent`, saved in `state.bell.guide`).
  Tests: tests/bell.test.js.
- **Ballerina Cappuccina** (`ballerina`): ground, 140 HP, speed 1.35, 12 per 1 s, Space 2, `fromWave` 8, `baseCount`
  2, bounty 10. **Pirouette** (`pirouette { every: 5, seconds: 2, firstMin: 1, firstMax: 3 }`, `stepPirouette` in
  specialEnemies.js, `e.spinT`): while she spins, single-target hits aimed at her miss through one `dodges(e, hit)`
  check: homing non-splash tower shots, the first target of a spear / harpoon line (it doesn't use a pierce), the Rah
  beam on her as its main target, the Brisket King's swing, the Hatsune Queen's first hit, the Mage zap's main target,
  Flak. Splash, chains, pierce extras, rolls, pools, traps, spells and damage over time still hit; `fireDefense(...,
  { noDodge: true })` opts out (Proximity Fuse). MultiTurret Shrapnel splash runs before the dodge check. "MISS!" float
  at most every 0.25 s per Ballerina (`MISS_FLOAT_GAP`), events `enemySpin` / `enemyMissed`. Spin pose
  `enemy_ballerina_spin` drawn 1.2x, flipped every 70 ms with a +/-4% wobble, cream foam swirl
  (`EFFECT_COLORS.spinning`), `sfx_ballerina_spin` (at most 2 at once). Icon `ui_enemy_ability_ballerina`.
- **Fruli Frula** (`fruli`): air, `melee: true` (bites its building, no bomb), 70 HP, speed 1.5, 9 per 0.6 s, Space 1,
  `fromWave` 9, `baseCount` 5, bounty 4. Comes in `pack { min: 4, max: 6, gap: 0.15 }` (size seeded by the wave
  number; each entrance queues whole packs back to back, 0.15 s apart); its counts round to whole packs. Silent except
  the shared hit and death sounds.
- **Glurbo Fruttodrillo** (`glurbo`): ground, 2,400 HP, speed 0.5, 300 per 2.5 s (range 0.6), Space 15, `fromWave`
  31, `baseCount` 1, bounty 60, `targetsWalls: true` (the nearest building of any kind, walls included). Drawn 80 px
  (Grimace's height); his hit uses `sfx_enemy_big_hit`.
- **Bobrini Cocosini** (`bobrini`): ground, 650 HP, speed 0.8, 16 per 1.5 s, Space 5, `fromWave` 16, `baseCount` 1,
  bounty 20. **Coconut Water** (`heal { radius: 2.5, pct: 0.04, bossPct: 0.01 }`, `coconutWater` in
  specialEnemies.js): every attack heals each enemy within 2.5 tiles (itself too) for 4% of its max HP (bosses 1%),
  capped at max HP, never armor; `healFlashT` 0.4 s, event `enemyHeal { radius, healed }`, a "+N" float on the biggest
  heal and "+" on the rest, `sfx_spell_heal` at 60% at most every 0.5 s. Icon `ui_enemy_ability_bobrini`.
- **Decor** (`CONFIG.decor`, `src/logic/decor.js`, drawn by the new `src/objects/DecorView.js`): `state.decor` (saved
  `{ kind, col, row }` list) made once from the village's `decorSeed`: trees 6-10 (1x1), groves 3-5 (2x2), firefly
  groups 4-6 (1x1), on free grass, at least `entranceGap` 3 tiles from entrances and (new villages) `hallGap` 6 from the
  hall. Trees and groves block building (`withDecor` into `canPlaceRect` / Edit Mode drops, swaps and Shift: "Clear the
  tree first"); fireflies never block and only show at night. Tap a tree or grove between waves: "Remove · 100" (grove
  300) Bitcoin, gives back 3 (grove 8) Shakes through the cap (`GameState.removeDecor`, event `decorRemoved`,
  `sfx_tree_removed`). Enemies walk through decor. Visited villages show it read-only. Tests: tests/decorTrees.test.js.

### Changes

- **1 Shake = 10 Bitcoin** (`rules.shakeGoldValue` 15 -> 10). Every Bitcoin number is unchanged; Shake income and
  storage are their Bitcoin twins / 10 and Shake prices ~1.5x (full tables in the Balance section and
  docs/BALANCE_LOG.md). Kill Shakes come from `killResearchPoints(kind)` = bounty / 10 with the fraction carried in
  `state.rpFrac` (`addKillResearchPoints`; not saved, `GameState.reset` sets it to 0); the per-kind `researchPoints` config fields
  are no longer read. `enemyKilled.rp` is the whole Shakes added, so kill floats only show for a whole Shake. Gold perks
  still don't apply to Shakes; Data Leech still adds a whole 1. **Older saves:** `GameState.loadFromSave` cuts the
  Shake balance to `rpCap` on every load (a VH10 village with 19,000 Shakes loads with 12,650); `deserializeGame` cuts
  each Shake Collector's stock to `collectorStockCap(b)` (with its perks). A balance pushed over the cap at runtime (a
  merge refund) is still not cut.
- **Space and capacity-based waves** (`src/logic/waves.js`): every enemy has `space` (grunt 1, slinger 2, thief 1,
  bomber 3, shark 2, breaker 2, balloon 6, tank 5, pork 4, toilet 3, bicus 4, skeleton 5, frigo 6, babycar 30, vaca 8,
  quandale 4, yahu 6, bombo 8, lirili 10, patapim 10, grimace 12, neegy 2, bones 1, chimp 1, plus the four new ones).
  `waveCapacity(n)` = round(`rules.waveCapacity[stage - 1]` x `waveRamp(n).count`), with `rules.waveCapacity` [7, 17,
  50, 71, 162, 193, 230, 265, 311, 351, 420, 443, 466, 479, 494] (each stage's v0.15 base wave measured in Space). A
  plain wave fills its capacity by Space shares (`fillCapacity`: round(capacity x share / space), at least 1); a kind
  that joins later takes its base Space out of `rules.lateKindPool` (grunt, slinger, bomber, tank, shark, thief, each
  cut at most `lateKindMaxCut` 0.55), replacing v0.6-v0.15's `lateKindOffset`. Themed waves keep their HP budget (filling
  them by Space put most combinations outside +/-10%). `nextWaveInfo.capacity` adds Da Baby Cars' 30 each, shown as
  "Capacity N" in the next-wave pill. Theme mixes: air bomber .45 / fruli .08 / balloon .24 / vaca .1 / bombo .13;
  boneMarch skeleton .5 / bicus .3 / bobrini .2; ironLegion bicus .6 / tank .25 / bobrini .15; gooParade grimace .45 /
  glurbo .15 / grunt .25 / tank .15; siege tank .7 / lirili .1 / glurbo .12 / breaker .065; `headlinerCap.kinds` +
  ballerina, bobrini, glurbo; boss `skip: ['glurbo']`, `capMult` 3.5. Total HP and DPS of waves 5-60 (plain and every
  theme) stay within +/-10% of v0.15 except wave 10 plain DPS (+13%), pinned by tests/v016enemies.test.js against
  tests/fixtures/wave-strength-v0.15.json (+/-15% DPS allowed on that row).
- **Gnomes at Shake Collectors** (`src/logic/villagers.js`): `GNOME_WORKPLACES = ['mine', 'shakeCollector']`;
  `assignGnomes` gives 2 gnomes to each standing Mine and Collector, one round at a time, closest home first (a village
  with few gnomes has fewer on its Mines). A Collector gnome's rate is the Collector's base production x the house share
  x the DJ boost and perks (the same formula as a Mine, so exactly 1/10 of a same-level Mine's), carried to the nearest
  standing Shake Storage or the Village Hall (`nearestDropoff`, never a Bitcoin Storage) through
  `addResearchPoints(state, n, 'collector')`. A gnome moved between a Mine and a Collector drops its sack. The gnome
  holds the Shake icon and deliveries show a purple float with the shake sound; the Collector's Info gets the "Gnome
  workers: n / 2" line. "By day" became "Between waves" in the house note, the Gnome Worker table, the house and Collector
  descriptions and the loading tip. AchievementTracker's "mined" counts gnome Bitcoin only.
- **Ballista Bolt as a spear** (`ProjectileView`): the Locklair Citadel's bolt uses `proj_spear` (the Spear Thrower's
  spear, untinted, `BOLT_WIDTH` 60; was the archer arrow tinted 0xffe2b0 at 56). It still points along its flight.
- **Encore Cloak notes** (`HeroView`): the Hatsune Queen's music-note particles start at the top of her head (the
  picture's first solid row, `artClearTop` in Effects.js) instead of 55% of her height.
- **Merge arrows** (`GameScene.updateMergeArrows`): measured from the picture's visible top (`artClearTop`: pictures share
  a trimmed canvas, so lower levels have clear space above them), and kept below the merge banner when zoomed in.
- **Tree removal Shakes**: "+N" with the Shake icon at 26 px, held 0.7 s before it fades (the shared float faded too fast
  to read). The bell ruin's rebuild window shows Level 1's ring boost, time and radius (was "0x" with a gain). The RV
  Lab's How to Play line says "all 23 buildings that have them" (was "defenses": 11 of them aren't).
- **Village Bell in How to Play**: its page has a "Ring the Bell" ability row with `ui_ability_ring_bell` (boost and
  time from `CONFIG.bell.levels`, Level 1 to 5) and the "Utility" subtitle, like DJ Babyface. The Villager House's Gnome
  Worker row "Between waves" reads "+X% to storage" (was "Mines +X% to storage": gnomes work Collectors too).
- **How to Play** (`src/scenes/HowToPlayScene.js`, data in the new `src/howToPlayGrid.js`): enemies in Ground / Air /
  Ranged / Bosses / Spawned tabs (`enemyCategory` in enemyText.js: droppedBy, then boss or Space >= 10, then air, then
  attack range > 0.5), buildings in Economy / Defenses / Walls / Heroes, each sorted by debut wave (`enemyDebutWave`)
  or unlock hall. Card grids: picture, name, "Wave N" / "From <dropper>" / "Village Hall N", a teal Space badge;
  columns from the real display scale (`CARD_MIN` 120 px mouse / 130 touch, 150 tall, `CARD_GAP` 12): 8x2 at 1280x720,
  4x1 at 844x390, 2x1 at 390x844; pages by arrows, dots, wheel and swipe; reflows on resize. The detail page is full
  width (the roster panel is gone), with a Space tag ("not counted in waves" for spawned troops) and "‹ All <category>"
  back to the grid; spawned troops' cards name who brings them. Keys: 1-5 tabs; arrows, Enter / Space in the grid; Esc / Backspace back. Tests:
  tests/howToPlayGrid.test.js.
- **Spell domes** (`src/domeFx.js` `DOME`, `SpellFx.drawDome`): a ground rim, outline, 3 inner shells, a specular arc,
  fill 0.18, height 0.85 x the ground radius; rises over 0.35 s, pulses +/-0.04 every 1.2 s, sinks over the last 0.6 s;
  Energy Drink flashes one for 0.5 s. `SPELL_COLORS` come from the effect colors.
- **One color per effect** (the new `src/effectColors.js`: `EFFECT_COLORS`, `EFFECT_PRIORITY` Frozen > Stunned >
  Invincible > Hidden > Spinning > Shocked > Burning > the rest, `effectTint` capped at `BLEND_CAP` 0.55 (`FROZEN_CAP`
  0.7) and multiplied by the night light). Applied in EnemyView (incl. `spinT`, `healFlashT`, `knockFlashT`; netted
  from `gs.nets[].caught`; vulnerable as a crimson ring at the feet; pin ring steel grey, goo magenta), BuildingView
  (stunned yellow, Aegis white flashes, hidden cocoa, heal green, chill, silenced grey, rage purple, Drop the Beat
  pink), HeroView (Feast purple, Encore cocoa, chill, aura heal), Villagers (pink near a DJ), PoolView (oil amber, fire
  orange-red, goo magenta) and NetFx (teal). New state fields (not saved): `e.shockT` (`SHOCK_SECONDS` 0.6, lightning),
  `e.heatT` (in a Spicy Tornado), `b._auraHealT` / `hero._auraHealT` (Sanctuary Aura). Tests: tests/effectColors.test.js.
- **Merge partner highlight** (the new `src/logic/mergeHighlight.js`): partners pulse light green 0xa6eeae <-> 0xe6ffe6 (lighter than the design's 0x56e06a <-> 0xd8ffd0, which made the pictures dark; was
  gold 0xffc040) on a green tile glow, with `ui_merge_arrow` over each: 36 world px wide, tip 30 px over the picture,
  bobbing 6 px over 1.2 s at 0.7 +/- 0.1 alpha, depth 5000 (under every UIScene window); removed in `cancelMergePick`
  (pick, Cancel, Esc, right click, wave start).

### Balance

- **Shake income and storage** (old -> new): Collector production per s (L1-10) 0.078 ... 0.663 -> 0.2, 0.4, 0.6, 0.9,
  1.2, 1.8, 2.4, 3.1, 3.9, 4.8 (`stockCap` 160 ... 1,460 -> 12, 30, 54, 90, 144, 242, 361, 522, 736, 1,015: a same-level
  Mine / 10); Shake Storage capacity (L1-16) 1,050 ... 16,250 -> 100, 200, 350, 550, 800, 1,200, 1,800, 2,700, 4,050,
  6,100, 7,300, 8,500, 9,700, 10,900, 12,100, 13,300 (Bitcoin Storage / 10); hall `shakeCapacity` 100 x level -> the
  hall's Bitcoin capacity / 10 (ruin and VH1 50, VH2 75, VH3 100, VH4 150, VH5 200, then +50 a hall to 950 at VH20);
  `rules.hallShakeIncome` 1/60 + 0.5/60 per level a second -> `{ base: 0.1, perLevel: 0.05, batch: 1 }` (6 to 63 a
  minute). Largest Shake cap per hall (hall + its allowed Shake Storages at top level): VH3 450, VH4 700, VH5 1,000, VH6
  1,450, VH7 2,100, VH8 5,750, VH9 8,500, VH10 12,650, VH11 15,100, VH12 17,550, VH13 20,000, VH14 22,450, VH15 24,900,
  VH20 27,550 (VH20 was 34,500).
- **Shakes earned**: per kill bounty / 10 (grunt 0.3, tank 2.5, Da Baby Car 15; was per-kind 1 ... 50);
  `rules.researchPointsPerWave` 22 -> 33.
- **Shake prices** (~1.5x, trimmed to fit each hall's cap): `ABILITY_COSTS.research` 80 / 240 / 600 / 1,400 / 3,000
  -> 120 / 360 / 900 / 1,800 / 4,500; RV Lab L2-5 300 / 800 / 2,000 / 4,000 -> 450 / 1,200 / 1,800 / 5,000; Fuel
  Station L2-8 100 ... 3,000 -> 150 / 300 / 500 / 900 / 1,500 / 2,700 / 4,500; brews (rage, heal, freeze, heat,
  invisibility, lightning) 40 / 50 / 80 / 100 / 120 / 180 -> 60 / 75 / 120 / 150 / 180 / 270; merges 3,000 (Diddy
  Trebuchet 3,500) -> 4,500 (5,250); `masteryPrices.costs` 1,200 / 2,000 / 3,000 / 4,200 / 5,600 -> 1,800 / 3,000 /
  4,500 / 6,300 / 8,400 (the Great Pyramid of Rah, the only merge at VH8: 1,800 / 3,000 / 4,500 / 4,750 / 5,000);
  Brisket King L2-20 -> 225 ... 15,000; Hatsune Queen L2-20 -> 2,250 ... 15,000; Locklair Mage L2-20 -> 3,000 ...
  15,000 (+750 a level). Rebuilding a Shake-priced level costs max(build, cost x 10) x 0.3 Bitcoin (was x 15). The
  Fuel Station's Level 2 (150) no longer fits a bare VH3 hall (100): it fits once the VH3 Shake Storage is built.
- **Debuts**: John Pork `fromWave` 10 -> 11, Brr Brr Patapim 40 -> 41, so a village playing in order meets Boss Waves 10
  and 40 again (a debut used to take their place). Debuts in a full playthrough: Ballerina 8, Fruli 9, Pork 11, Toilet
  14, Bicus 15, Bobrini 16, Skeleton 18, Frigo 19, Vaca 23, Quandale 24, Yahu 28, Bombo 29, Glurbo 31, Lirili 34,
  Patapim 41, Grimace 48.

### Bug Fixes

- **Guide bubbles overflowing** (the new `src/logic/guideFit.js` `layoutGuide` / `fitGuide`, used by
  `UIScene.refreshGuide`): the bubble was a fixed 486 x 152 with text wrapped at 440 and buttons at a fixed y, so long
  steps ran into the buttons. It now grows from 152 to 300 px tall (keeping its bottom edge; portrait, tail and click
  blocker move with it), buttons under the text, and only shrinks the font if 300 px isn't enough (18 -> 16 -> 15 -> 14
  for the tutorial, 16 -> 14 -> 13 for tips and guides). `guideRect()` uses the measured height, so the quick bar, edit
  row and hotbar follow it. The RV Lab and Fuel Station "Guide:" notes use `pickFontSize` (`LAB_NOTE` / `FUEL_NOTE`).
  Tests: tests/guideFit.test.js lays out every tutorial, RV Lab and Fuel Station guide step, every tip and the in-window
  notes (the Bell guide goes through the same `refreshGuide` path).
  With the Next button now right under the text, tutorial step 9's focus arrow (drawn above its target) covered the
  last line: `focusTarget` step 9 returns `side: 'left'` and `drawFocus` points that arrow at the button from its left.
- **First sounds after loading** (`src/audio.js` `playSfx`): a key never played counted as last played at time 0, so in
  the first moments after the page loaded (small `performance.now()`) a crowd of first-time sounds could be skipped. A
  key with no last play is never held back now (tests/audioCrowd.test.js; it failed on a fast CI runner).
- **Enemy death pictures** (`EnemyView.spawnCorpse`): since v0.6.1 a `//` comment swallowed `.setOrigin(0.5, 1)
  .setDepth(...)`, so every death picture was centered on the enemy's feet at depth 0 (half in the ground, under
  buildings). It now stands on the ground at the enemy's depth.
- **Spicy Tornado ticks**: 'heat' joined GameScene's damage-over-time list, so a tick no longer flashes the enemy white or
  plays the hit sound; its damage shows as one orange-red number per enemy every 0.5 s.

## 0.15.11

Credits the Da Baby Car's voice line and the Hatsune Queen's voice effects in the game. No save format or database change.

### Changes

- **"Suge" credit** (`src/credits.js`, Audio section): a second credits line, "Da Baby Car voice line: from 'Suge' by
  DaBaby (2019)." for `sfx_babycar_voice.mp3`. Also credited in the README, the final report's acknowledgements and the
  trailer README.
- **Hatsune Miku credit** (same section): "Hatsune Queen voice effects: Hatsune Miku (Crypton Future Media)." for the
  Hatsune Queen's voice sounds (her select line and the v0.15.8 Encore Cloak sound).
- **Credits tab fit** (`SettingsWindow.buildCredits`): two tighter layout tries (`f` 0.74 / 0.7, smaller gaps, starting a
  little higher, `top`), so the three Audio lines and the Supercell notice stay inside the window on desktop and phone (the
  last try used to run past the window's bottom margin).

## 0.15.10

The Arcane Aegis ready icon floats over the Locklair Mage (FS-37). No save format or database change.

### Changes

- **Arcane Aegis ready icon over the Locklair Mage** (FS-37, Brady's request). `MageFx` now has a `readyIcon` made the
  way `HeroView` makes the Brisket King's and the Hatsune Queen's (`ui_aegis_ready` through `ensureAegisTexture`,
  bottom-center origin, depth 5002, 32 px wide like Encore's) and bobs it the same way (`sin(time * 0.006) * 3`), its
  bottom 20 px over his health bar's center (`READY_ICON_UP`, HeroView's `barUp` with the bar showing). The bar's spot
  comes from `BuildingView` (new `heroBarAt`, set where his statue's crown bar is drawn), so the icon sits above the
  bar and crown badge, never on them. It shows while `checkAegis` is ok (in a wave, awake, not knocked out, not
  active, a charge left) and he isn't asleep or knocked out, so it hides during Aegis and once it's used, and before
  a wave, like the other two. Visits draw no MageFx, so it never shows there (nor do the others). Checked in a muted
  browser: hidden before the wave; shown in the wave beside DJ Babyface's beat icon without overlapping it; hidden
  during Aegis, after it was used, and while he slept. No unit test: the King's and Queen's icons have none either
  (they're Phaser drawing; the rule itself is `checkAegis`, tested in tests/mage.test.js).

## 0.15.9

New ability icons (FS-36): Brady's 16 enemy ability icons and redesigned Brisket Feast, Encore Cloak, Arcane Aegis and
Drop the Beat icons. No code change in how they're drawn; no save format or database change.

### Changes

- **New ability icons for enemies and heroes** (FS-36, art by Brady, 1254 x 1254 transparent PNGs). The 16
  `ui_enemy_ability_<kind>.png` went into `art-source/ui/`, and `npm run prepare-art` made the game copies
  (`public/assets/images/ui/*.webp`, 192 px box like `ui_ability_*`, the v0.15.8 target) and added them to
  `src/assetManifest.js`; they load with the core pictures (not deferred), so the How to Play ability rows now show
  them instead of the enemy's picture (the fallback stays for a missing file). New `enemyAbilityIconKey(kind)` in
  `src/assetKeys.js` (used by `enemyAbility`). `ui_feast_ready`, `ui_encore_ready`, `ui_aegis_ready` (192 px) and
  `ui_beat_ready` (128 px) were overwritten in `art-source/ui/` and `public/assets/images/ui/` (the old pictures are
  only in git history). `ensureEncoreTextures` / `ensureAegisTexture` only draw a stand-in when the file is missing,
  so they use the new art as is; checked in a wave: the hotbar's four slots ready and then used (greyed with their
  meters empty), the Feast icon over the Brisket King, the Encore icon over the Hatsune Queen and the beat icon over
  DJ Babyface. (The Locklair Mage has no floating ready icon, as before.) The root drops are recorded in
  `unused-assets/README.md`. Test: tests/enemyAbilities.test.js checks every icon is in the manifest and not
  deferred.

## 0.15.8

Enemy abilities in How to Play (FS-35), a new startup jingle (FS-34), a new Encore Cloak sound for the Hatsune Queen
(FS-33), and the first village's suggested name never cuts a word (FS-32). No save format or database change.

### Changes

- **Special enemy abilities in How to Play** (FS-35, Brady's request). The 16 special enemies (thief, breaker, babycar,
  toilet, balloon, pork, skeleton, vaca, yahu, lirili, patapim, bicus, frigo, bombo, quandale, grimace) get a row under
  their card: a gold "Special ability" tag, the ability icon in the gold box and "Name: what it does", drawn with the
  merged defenses' code (the merge row moved into `HowToPlayScene.abilityRow`, shared by both; same tag, `abilityIcon`
  box, 14 px bold line, `fitWidth` to the right edge). Data: `ENEMY_ABILITIES` / `enemyAbility(kind)` in
  `src/enemyText.js` (names "Unseen Heist", "Wall Breaker", "Hall Rammer", "Tunnel Under", "Troop Drop", "Silencing
  Call", "Raise the Dead", "Bouncing Boulder", "Missile Strike", "Earthquake", "Jungle Call", "Legion Armor", "Freezing
  Aura", "Fire Breath", "Stunning Dash", "Rage Goo"; every number read from `CONFIG.enemies`). Icons
  `ui_enemy_ability_<kind>` don't exist yet (prompts: docs/phase3/team/enemy-ability-icon-prompts.md): a new
  `prepare-art` target (`/^ui_enemy_ability_[a-z]+$/`, 192 px box, like `ui_ability_*`) installs one from
  `art-source/ui/`; until then the enemy's own picture is drawn in the box (only files in the manifest are loaded, so
  nothing 404s). The 8 plain troops keep their tags and get no row. Tags, the defenses row and stats are unchanged; the
  row sits between the card and the defenses row (every page checked on desktop and phone width: nothing outside the
  content box, lines shrink at most to 0.88). Test: tests/enemyAbilities.test.js.
- **New startup jingle** (FS-34): Brady's "Intro jingle V2" (4.02 s, 174 kbps; root drop `Intro jingle V2.mp3`, moved
  to `unused-assets/root/`) replaces `art-source/audio/music_startup_jingle.mp3` (3.79 s). `prepare-audio` now copies it
  as supplied (new `KEEP_AS_IS`; it was re-encoded at 96 kbps) and drops its 0.35 s `FADE_OUT` (the new one fades out
  on its own). No timing needed changing: nothing assumed the old length; `whenJingleDone` waits for the `ended`
  event plus `AFTER_JINGLE_MS` (0.75 s), with its 8 s cap still well above 4.0 + 0.75 s. Checked in a muted browser:
  the jingle played 0.46 s to 4.67 s after the page started (duration 3.99 s, ended at its end) and the title screen
  opened after it.
- **The Hatsune Queen's Encore Cloak has a new sound** (FS-33): `sfx_queen_encore` (`SFX.queenEncore`; Brady's clip,
  supplied as `nani-hatsune-miku_MbslAPr.mp3`, now in `unused-assets/root/`; game copy 128 kbps by `prepare-audio`, in
  the manifest). `GameScene` `queenEncore` plays it through the new `playQueenEncore` (`playSfxCapped`, one at a time,
  effects volume); before, Encore Cloak played the Invisibility spell's sound (`SPELL_SFX.invisibility`, still the
  fallback if the new file isn't loaded). Selecting her or her altar is unchanged (`sfx_queen_select` /
  `SFX.altarSelect`). Test: tests/queenEncoreSound.test.js.

### Bug Fixes

- **First village name for long usernames** (FS-32). `TitleScene.startOnline` pre-filled the "Your First Village"
  prompt with `` `${username}'s Village`.slice(0, BASE_NAME_MAX) `` (20), so usernames over 10 characters got a cut word
  ("BrainrotBoss's Villa"). New `defaultVillageName(username, max)` in `src/logic/villageName.js`: "<username>'s Village"
  when it fits in `BASE_NAME_MAX`, else "Home Village" (visited: "BrainrotBoss's Home Village", `ownedVillageName`).
  That prompt is the only default built from the username: New Village offers "Village N", `Session.createBase` falls
  back to "Village N" and imports use the saved name or "My Village", none of which is cut. Villages already named
  are unchanged. Tests: tests/villageName.test.js (short name, exactly 20, one over, 16-character username, another
  limit, no name).

## 0.15.7

Full-storage feedback when collecting (FS-31) and no doubled owner name when visiting a village (FS-30). No save
format or database change.

### Changes

- **Collecting into a full storage** (FS-31, Brady's request). `GameState.collect`: when `collectionStatus` says
  'Storage full' (a ready Bitcoin Mine or Shake Collector, no room at all in that storage) nothing is collected any more
  (before, it ran `collectMine` / `collectShakes`, which moved nothing but raised the one-time "Storage full" /
  "Shakes full: build or upgrade a Shake Storage" banner); it emits the new `collectFull` event `{ id, shakes }` and
  returns `{ ok: false, collected: 0 }` (reason 'Storage full', or 'Shakes full' for Shakes, as before). GameScene shows
  "Bitcoin storage full!" / "Shake storage full!" over the building with `floatText` (`COLORS.textBad`, 18 px, the
  style of the game's other building notices) and plays `SFX.invalid`; the tap still opens the building as before.
  The Info panel's Collect All (`UIScene.refreshCollectButton`; the quick bar has no Collect button) was already greyed
  while full (`setEnabled(!status.reason)`, `invalidFeedback`: a tap plays `SFX.invalid` and collects nothing); its
  second line now names the storage ("Bitcoin storage full" / "Shake storage full") instead of "Storage full". It turns
  back on live when there's room (`goldChanged`, `researchPointsChanged`, `buildingUpgraded` refresh the panel). Some
  room is not full: collecting fills up to the room and the rest stays inside, as before. Test: tests/shakes.test.js
  (both building types: a full tap collects nothing, keeps the stock and emits `collectFull` once; after spending 12
  the status is on again with amount 12 and collects exactly 12).

### Bug Fixes

- **Doubled owner name when visiting** (FS-30, seen by the deck agent: "BrainrotBoss's BrainrotBoss's Villa").
  `VisitHudScene.showVillage` prefixed the owner to every village name, and default names already start with it
  (`<username>'s Village`, cut to `BASE_NAME_MAX` 20, so "BrainrotBoss's Villa"). New `src/logic/villageName.js`
  `ownedVillageName(owner, name)` leaves a name that already starts with "<owner>'s" or "<owner>’s" (any capitals) as
  it is. That was the only place that adds the owner: the leaderboard, player cards and Profile show the player and
  the village name separately. The title now shrinks from full size each time (`setScale(1)` before `fitWidth`, 560 px;
  switching to a shorter name used to keep the last shrink) and its pill is sized to the shrunk text (`displayWidth`).
  Test: tests/villageName.test.js.

## 0.15.6

Balance (Brady's request): Shake Collectors make and hold 30% more, and Shake Storages hold 30% more, at every level. No
save format or database change. Saved Collectors keep their stock (the new caps are higher); the Village Hall's own
`shakeCapacity`, the costs and the health are unchanged.

### Balance

- **Shake production and storage x1.3** (`src/config.js`). `shakeCollector.levels`: `production` x1.3 to 3 decimals
  (0.078 / 0.117 / 0.156 / 0.195 / 0.254 / 0.312 / 0.39 / 0.468 / 0.566 / 0.663 Shakes a second, was 0.06 / 0.09 /
  0.12 / 0.15 / 0.195 / 0.24 / 0.30 / 0.36 / 0.435 / 0.51: 4.68 to 39.78 a minute, was 3.6 to 30.6) and `stockCap` x1.3
  to the nearest 10 (160 / 230 / 310 / 420 / 550 / 680 / 830 / 1,010 / 1,220 / 1,460, was 120 / 180 / 240 / 320 / 420 /
  520 / 640 / 780 / 940 / 1,120), so a Collector still fills in about 33-37 minutes before perks (Level 2 32.8).
  `shakeStorage.levels`: `capacity` x1.3 to the nearest 50 (1,050 / 1,700 / 2,100 / 3,250 / 4,400 / 5,050 / 6,500 /
  7,000 / 7,650 / 9,100 / 10,000 / 11,300 / 12,350 / 13,650 / 14,950 / 16,250, was 800 / 1,300 / 1,600 / 2,500 / 3,400 /
  3,900 / 5,000 / 5,400 / 5,900 / 7,000 / 7,700 / 8,700 / 9,500 / 10,500 / 11,500 / 12,500), still rising every level.
  A Hall 20 village with two Level 16 Shake Storages now holds 34,500 Shakes before research (was 27,000). Perks scale
  with the new bases (a Level 10 Collector with all five Stock Capacity perks holds 2,993, was 2,296; Mega Cooler path
  adds 9,750 to a Level 16 Storage, was 7,500). Tests updated to the new values (tests/shakes.test.js,
  tests/update51.test.js; the collect-all test now uses 20 Shakes of room and a 16.5 stock, ready on a 160 stock cap).
  The rule that a Collector makes less than half a same-level Bitcoin Mine's value (at `shakeGoldValue` 15) no longer
  holds at Level 1 (0.078 x 15 = 1.17 against the Mine's 2: 58.5%); the test now allows 60% at Level 1 and keeps the
  half for Levels 2-10 (Level 2 is 43.9%).

## 0.15.5

Final-sprint fixes: an unreadable village save is kept and explained instead of silently started over (FS-23), one
device at a time now also covers making and deleting villages (FS-18), moving dots on every waiting message (FS-24),
light grey buy buttons when short (FS-25), "Save and Quit" in the pause menu (FS-26), and Brady's and Nathan's
credits. No save format change.
**Database:** run [migration-2026-11-29-single-session-villages.sql](supabase/migration-2026-11-29-single-session-villages.sql)
(also in `schema.sql`) after deploying, and after `migration-2026-11-28-single-session.sql`. Until it runs, villages
are made and deleted exactly as in 0.15.4. Once it runs, a 0.15.4 game still open somewhere can't delete or make a
village on an account that has an active device (refused with the "opened on another device" error); a reload
brings it to 0.15.5.

### Changes

- **Moving dots on every waiting message** (FS-24; new `src/objects/waitingDots.js`: `animateDots(scene, text)`,
  `waitingWord`, `dotFrame`, `DOT_MS` 400): AuthScene's 0.15.4 dot logic moved into one helper used everywhere. Once
  set up, a text animates whenever it shows a message ending in "…" or "..." (its `setText` is wrapped), stops and goes
  back to its own anchor for any other text, and keeps the left edge the full "Word..." has so the word doesn't move;
  the timer is the scene's and ends with the text. Now on TitleScene "Opening…", "Loading village…", "Logging out…";
  VisitHudScene "Loading village…"; PauseScene "Saving…"; LeaderboardWindow, PlayerCardWindow and the Profile rank
  "Loading…"; PlayerSearchWindow "Searching…"; promptDialog "Working…"; VillagesWindow "Deleting…" / "Restoring…";
  BootScene "Some pictures are slow to load, trying again…"; and, as before, AuthScene's "Connecting…" pill and
  "Logging in…" / "Creating…" button. Settings' bare "…" placeholder is left alone. Tests: tests/waitingDots.test.js.
- **Buy buttons light grey when short** (FS-25, `Button.setAffordable`): the short color is now
  `COLORS.buttonDisabled` (the light grey of the upgrade window's button when something is missing, `drawPurchaseFooter`,
  and of the Info panel's "Max level") instead of `COLORS.buttonDark`. The button stays enabled, so hover (lighter) and
  the press squash still work and it opens the window that explains; the short amount stays `COLORS.textBad` with the
  usual black outline. Applies to every `setAffordable` button (Info panel and quick bar Upgrade / Rebuild / Merge).
- **"Save and Quit"** (FS-26, `PauseScene`): the pause menu's "Quit to Title" button is renamed; it already saved first
  (`gs.save()`, skipped during a wave). The Game Over screen keeps "Quit to Title": it doesn't save (after a defeat
  `GameState.save` refuses, `gameOver`; the save from before the wave and the checkpoint stay as they were).
- **Credits** (`src/credits.js`): Brady Messick "Creator: concept and design / Front-end and back-end design / Building
  and enemy ideas" (three lines), Nathan DiCarlo "Testing and business analysis (Jira)". Robert and Cole unchanged.

### Bug Fixes

- **An unreadable village save is never silently replaced** (FS-23, found by the Phase 3 testing workstream: garbage
  text, `{}`, `{ version: 9 }` only, a future version 99, `buildings: null`, gold as text, negative gold all opened a
  fresh village and the next save replaced the server's copy). `Session.unreadableSave(id)` (null, or `{ newer }` when
  its `version` is past `SAVE_VERSION`: `isNewerSave` in save.js) and a guard in `Session.setItem`: the game's save of
  a village whose save can't be read is refused (nothing written, nothing uploaded) until `Session.startFresh(id)`,
  which keeps the old save and checkpoint on this device first (`ibtd.unreadable.<id>`, `keepUnreadable`; Villages
  offers it to import once an update reads it, as before) and sets `freshOk` (cleared when `refreshBase` takes a new
  server copy). `TitleScene.playVillage` no longer starts a new game on such a village: `showUnreadable` opens a
  "Village Can't Be Opened" window (Modal) saying it was kept safe and nothing changed, with Reload
  (`location.reload()`, which also fetches a newer game) and Start Fresh, which asks again ("Start Over?") before
  `startFresh`. The close button / Esc leaves everything as it is. The title caption reads "save can't be read · kept
  safe" (was "... starts over"); offline without an account, START GAME on an unreadable browser save shows the same
  window and Start Fresh runs New Game (which keeps it in `ibtd.save.backup`). `GameScene` with `mode: 'continue'` on an
  unreadable save goes back to the title screen instead of `startNew`. Tests (tests/accountsAndSaves.test.js): each
  of the seven corrupt forms is refused, nothing uploads, the server keeps it; after `startFresh` it's kept on the
  device and the fresh village saves; a readable save or none is not flagged; a damaged copy from another device needs
  Start Fresh again. The older "kept on the device" test now calls `startFresh` first.
- **One device at a time covers new and deleted villages** (FS-18 gap). Server
  (`migration-2026-11-29-single-session-villages.sql`, also in schema.sql): the `bases_session_insert` trigger runs
  `check_base_session` before insert (the new row's `session_id` must be the account's device; never kept), and the
  `bases_session_delete` trigger (`check_base_delete`) refuses a signed-in player's delete unless the transaction-local
  setting `ibtd.session` (set only by the new `delete_base(p_base uuid, p_session text)`, security invoker, so the row
  rules still apply) is the account's active device. Accounts that no device has claimed, and the SQL editor / service
  role, are never refused. Client: `SupabaseBackend.createBase(fields, { session })` sends `session_id` (only when
  `deviceSession()` has one, i.e. after a successful `claim_session`); `deleteBase(id, { session })` calls
  `delete_base`, falling back to the plain delete when the function is missing (`isServerSetupError`); both read
  `IBTD_SESSION_REPLACED`. `Session.createBase` / `deleteBase` go through `deviceCall`: a refusal runs `deviceReplaced`
  (lock 'device', the "opened on another device" notice) and throws `sessionReplacedError`. LocalBackend mirrors it
  (`checkDevice`). Before the new migration (with 0.15.4's run), a new village's `session_id` stays in the row until its
  first save clears it (checked in PGlite). Tests: tests/session.test.js (a stale device can't delete or make a village,
  the account's device can; a server without it works as before), tests/accountsAndSaves.test.js (the Supabase calls,
  mocked: no device id before, `session_id` and `delete_base` after, the fallback, refusals). The SQL was run
  (agent-run) in PGlite: on top of schema.sql, on top of the v0.15.3 schema plus the two migrations, and on the v0.15.3
  schema with only the new migration (it adds the columns itself); claims, refusals (stale device, no device id, a
  plain delete), the account's device, another player's `delete_base` (no effect), and the SQL-editor case behave as
  above, and schema.sql and the new migration each run twice without error.

## 0.15.4

Final-sprint work requested by Brady: one device at a time per account, buy buttons that show what you can afford,
the building info panel in the upgrade window's look, the Edit Mode controls in one row, game-styled notices and
"turn your phone" screen, animated connecting dots, hero altars centered in the upgrade window, RV Lab perk cards that
fit their text, and Robert's credit. No save format change.
**Database:** run [migration-2026-11-28-single-session.sql](supabase/migration-2026-11-28-single-session.sql) (also in
`schema.sql`) after deploying. Until it runs, the game works exactly as 0.15.3 did (one device at a time is off).

### New Features

- **One device at a time per account** (the newest login wins). Server: the migration adds
  `profiles.active_session` and `bases.session_id`, `claim_session(p_session)` (security definer: makes the device the
  account's), `session_active(p_session)`, and the `bases_session` trigger (`check_base_session`, before update), which
  raises `IBTD_SESSION_REPLACED` (P0001) for any save of a signed-in player whose `session_id` isn't the account's
  active one, then clears `session_id` (every save must bring its own; SQL-editor / service-role updates, with no
  `auth.uid()`, are never refused). Client (`src/net/session.js`): a device id per browser (`ibtd.device` in
  localStorage, shared by its tabs, which the tab guard already handles); `loadAccount` (log in, sign up, a page load
  with a saved login) calls `claimDevice`; `uploadBase` / `renameBase` send `session` with each save
  (`SupabaseBackend.updateBase` writes it to `session_id`); `checkDevice` asks `session_active` every
  `DEVICE_CHECK_MS` (15 s, `deviceCheck: true` in account.js) and when the page comes back into view. A refused save
  (`isSessionReplaced`), a stale-revision conflict while the device is no longer the account's, or a failed check calls
  `deviceReplaced`: unsent progress is kept as a device backup (`reason: 'device'`), every village is given up
  (`loseBase`), `lock` becomes `{ reason: 'device' }`, `canSend` turns false (no stats or achievement uploads either),
  and LockOverlay shows "Your village was opened on another device" with Reload; the reload logs in again and takes the
  account back. Before the migration `claim_session` is missing (PGRST202, `isServerSetupError`): `claimSession`
  answers false, nothing is sent or checked, and saves are exactly 0.15.3's. LocalBackend mirrors it
  (`claimSession` / `sessionActive`, `activeSession` on the user, a save with another device id refused). Tests:
  tests/session.test.js "one device at a time per account" (takeover, refused save, check without saving, reload takes
  it back, tabs share a device, a server without it); tests/accountsAndSaves.test.js (the Supabase calls, mocked:
  silent before the migration, `session_id` sent and the refusal read after). The SQL was run (agent-run) in PGlite on
  top of schema.sql: the claims, the refusals (stale device, no device id, rename) and the SQL-editor case behave as
  above, and schema.sql and the migration each run twice without error.

### Changes

- **Buy buttons follow what you can pay** (`CurrencyCost.markShort`, `Button.setAffordable`): the Upgrade / Rebuild /
  Merge buttons in the info panel and the quick bar keep their color (green; Merge gold) only while every cost is
  covered; when short they turn `COLORS.buttonDark` with the missing amount red (as in the upgrade window), and stay
  pressable (the window says what's missing). They update live: `researchPointsChanged` now refreshes the panel for any
  selected building (it did only for the RV Lab, Fuel Station and Shake Collector), `goldChanged` already did. The RV
  Lab's Research and Reset path buttons and the Fuel Station's Brew button (grey when they can't be used, as before)
  now show a short amount in red. Shop cards already priced in red when short.
- **"Opened on another device" and the other lock notices in the game's window style** (`LockOverlay.js`,
  `lockMessage`): the HTML notice now uses `index.html`'s new `.ibtd-window` / `.ibtd-window-header` / `.ibtd-title` /
  `.ibtd-button` styles, which copy `drawWindow` (dark frame, slate header, light stone body) and `drawGlossy` (green
  face, darker lip, shine) and use Lilita One (`@font-face` on `assets/fonts/LilitaOne-Regular.ttf`). Texts for the
  tab and "saved somewhere else" cases are unchanged.
- **"Turn your phone" screen in the game's look** (`index.html` `#rotate`): the same window (header "Turn your
  phone"), the app icon, and the phone-turn badge drawn as a blue glossy button (the `turn` animation kept), sized for
  320-412 px wide portrait screens.

- **Info panel in the upgrade window's look** (`UIScene.buildInfo` / `syncInfoPic` / `drawInfoStats` /
  `drawHeroRows`): the panel stays a 440 px side panel in the same place, but draws with the upgrade window's helpers
  from `src/objects/PurchasePreview.js` through a `panelTarget(box)` stand-in for the Modal. The picture stands on the
  grass tile (`drawShowcaseTile`, new: the light, tile and picture taken out of `drawShowcase`, scaled by `hw`;
  `INFO_TILE.hw` 58) instead of the blue showcase card; a hero's altar uses its village footing there too. The Stats
  tab uses `drawStatBars` (the same `ui_stat_<kind>` icons through `statIconFor`, now exported from `UpgradeWindow.js`;
  `INFO_BARS` step 38, font 14) and the facts as `drawFacts` rows across the panel (`INFO_NOTES`, wrapped); the ability
  paths and the Mastery line run across the panel under them. The Hero tab's Status and other rows are `drawFacts` rows
  (`INFO_FACTS`, 20 px on that tab) and its health is a `drawStatBars` bar. New options: `drawStatBars` `step`, `font`
  and a row's `current` (reads "current / value", lost health in `GREEN_LOST`; text too long for a bar shrinks with its
  gain); `drawFacts` `x`, `width`, `size`, `rowH`, `wrap` and a fact's `ink` (the value and its gain now stay clear of
  the label: the old Hero tab drew "Status" into "Sleeping (night) · wakes for a raid"). Buttons, live updates (health
  in a raid, collection, hero recovery), `placeInfoPanel` and touch sizes are unchanged; the shop's building card
  (`drawStats` / `drawBuildingPic`) is unchanged. Tallest panels now 633 px (merged Diddy Trebuchet / KSI Frost Fortress
  Stats), 632 (Hatsune Queen's Hero tab): inside the 636 px between `INFO_TOP_MIN` and the screen's bottom margin.
- **Edit Mode controls in one row** (`UIScene.layoutEditRow`, `EDIT_ROW`, `SHIFT_ARROW`; `SHIFT_PAD` and `ROW_BTN`
  removed): Shift, Select Row, the placement buttons (Put Back / Deselect, Store in Hotbar, Rotate, Place on touch;
  centered over the hotbar while carrying) and Remove All / Cancel / Save sit in one row centered 28 px above the
  hotbar (y 570), all 40 px tall, with the hint on a 26 px pill above (was four heights: the pad at y 474, Select Row at
  474, the hint and Remove All / Cancel / Save at `HOTBAR.y - 32`, the placement buttons at `HOTBAR.y - 90`). Shift is a
  pill with "Shift" and four 32 px arrow buttons side by side (down-left, up-left, up-right, down-right; on touch each
  arrow's click area stops halfway to the next). Buttons size to their label (12 px a side, at least 80 px wide); a row
  wider than the hotbar (988 px) tightens the padding to 6, then the type from 17 to 14 (not needed today: the widest,
  a phone carrying a building with walls placed, is 938 px). The row and hint rise over the guide bubble
  (`editRowY` -> `liftClear`; `refreshGuide` re-lays the row). Hidden controls move to y -500. Outside Edit Mode the
  placement buttons keep their sizes (`PLACE_SIZE`). `hudRects` reports the new rects.
- **Animated connecting dots** (`AuthScene.animateDots`, `waitingWord`, `DOT_MS` 400): every waiting message ending in
  "…" or "..." ("Connecting…" in its pill, and "Logging in…" / "Creating…" on the submit button) steps its dots
  . -> .. -> ... on the scene clock. The text keeps the left edge the full "Word..." has, so the word doesn't move; the
  pill is sized for "Word...". The timer ends with the text (`destroy`), with `setBusy(false)`, and with the scene.
- **Robert's credit** (`src/credits.js`): "Code" is now "Gameplay ideas, playtesting and balancing".

### Bug Fixes

- **RV Lab perk card overflow** (`AbilityWindow.drawDetails`): the "locked to Path X" note's box was centered on the
  button's line (`y + h - 42`), so a three-line note ran 3 px past the card's bottom onto the Reset path button; it now
  stands on the card's bottom (14 px inside) and grows upward, smaller type if it has to. The description, "applies"
  line and checklist step down a size together (`SIZES`, four steps) when they'd run into the button or note: three
  checks under a long description hid "Not during a wave" under the Research button (Cannon Path A Tier 4, Gandolf
  Tower Mastery 5, Brisket King Path B Tier 5). A long reason under the button ("Needs a Gandolf the Grand: merge two at
  Level 10") shrinks to the button's width. Checked by an agent-run sweep of every node of all 21 trees (lab level 4
  and 5, no Shakes, path taken, fully researched, Mastery locked / open / owned) on desktop and touch: no text outside
  its card or window, none overlapping.
- **Hero altars in the upgrade window** (`PurchasePreview.drawShowcaseTile`, `BuildingView.showcaseFooting`): the
  window stood every picture on its bottom edge 30 px below the tile's center and fitted it to 260 x 186. The altars'
  pads meet the ground `GROUND_SHARE` (44-45% King / Queen, 21% Mage) up their pictures, so the King's and Queen's pads
  were drawn 76-86% of the tile's width (56-65% in the village) with their centers about 50 px behind the tile's
  center. A picture with a footing now puts that ground point on the tile's center at the village's width share
  (`spriteScale` x `levelSizeFactor`), capped so it stays under the name (the Mage's tall statue: about 51% of the tile).
  The other 21 types, their last pictures and the merged pictures (their `art.ground` is 0.16-0.25) were checked in the
  same window and were not off; they are unchanged. (The `bld_mageAltar_lv*` points in `MERGED_MUZZLE` are his staff
  tip, not a foot anchor.)

## 0.15.3

"Tap to start" is back, so the startup jingle plays on every start (Chrome blocks page sound on a refresh).

### Changes

- **Startup jingle: "Tap to start" again** (reverts 0.15.1): when `play()` is refused (`NotAllowedError`) the jingle waits
  (`state: 'waiting'`) and plays on the first pointer / key event, and the full bar reads "Tap to start" / "Click to
  start" (`jingleWaitingForTap`). That tap (at once when sound was allowed) moves on to the connecting screen
  (`audio.js whenStartTapped`; AuthScene's "Connecting…" / login check runs while the jingle plays), and AuthScene opens
  the main menu only after the jingle and `AFTER_JINGLE_MS` (`AuthScene.toTitle` -> `whenJingleDone`, 8 s cap; every
  path to TitleScene goes through it). The title music waits the same way (`holdForJingle`).

## 0.15.2

A step-by-step Fuel Station guide, and the guide message sound plays without its delay.

### New Features

- **Fuel Station guide** (`src/logic/fuelGuide.js`, replacing the three `fuelBuild` / `fuelBrew` / `fuelCast` tips):
  starts on `townHallUpgraded` to Village Hall 2 with no Fuel Station, like the RV Lab guide. Steps: build (arrow on
  the Shop, which opens on the Economy tab at the card's page, then the card; `UIScene.guideShopFocus`, shared with the
  RV Lab guide) -> open (arrow on the station, then its Brew button; `fuelStationOpened` from `UIScene.openFuelStation`)
  -> brew the free Karuba Coffee (yellow "Guide:" note in the window, `fuelGuideHint`) -> ready (Next) -> cast in a
  wave (hotbar slot pulses, `fuelGuidePulses`) -> done (Next). Skip guide ends it. The bubble picks between the two
  follow-up guides with `UIScene.sideGuide()` (Fuel Station first). Saved `fuelGuide` ids 1 / 2 / 3 keep their old
  meaning (build / brew / cast), new steps are 4 (open), 5 (ready), 6 (cast done); the free Rage is free at open or
  brew (`isFreeBrew`). Moved out of `spells.js`; the plain `fuel` tip now shows only outside the guide.

### Bug Fixes

- **Guide message sound delay**: `sfx_guide_message` started with 0.75 s of near-silence (hiss under -60 dB). Its
  original is now in `art-source/audio`, and `prepare-audio` trims silence from both ends (`TRIM_SILENCE`, 5 ms
  fade-in), so the chime starts as the message shows (2.7 s, was 3.5).

## 0.15.1

The startup jingle no longer asks for a tap: it plays during loading only when the browser allows sound.

### Changes

- **Startup jingle without "Tap to start"**: when the browser refuses `play()` (`NotAllowedError`, sound blocked
  before the first gesture), `index.html` ends the jingle at once (`finish(false)`, no `endedAt`), so the loading
  screen and title music don't wait and add no pause, and no click ever starts it late. Removed `jingleWaitingForTap`,
  the `waiting` state, `whenJingleDone`'s `waitForTap` and BootScene's "Tap to start" label. When the browser allows
  sound (installed app, a site allowed to play sound, Chrome's media engagement), nothing changed: it plays as the page
  loads and the loading screen waits for it plus `AFTER_JINGLE_MS` (0.75 s).

## 0.15.0

Upgrade and merge confirmation windows, per-village achievements, wall drawing in Edit Mode, Shake-economy rebalance,
mobile viewport and visit-audio fixes. Folds in the never-released 0.15.0-0.17.3 work (Codex), reviewed and reworked.
**Database:** run [migration-2026-11-25-village-achievements.sql](supabase/migration-2026-11-25-village-achievements.sql)
before deploying (achievement earns use `onConflict: 'user_id,base_id,achievement'`, which needs its unique index); the
revised [migration-2026-11-23-village-halls-20.sql](supabase/migration-2026-11-23-village-halls-20.sql) restores Hall 16-20 on the leaderboard.

### New Features

- **Upgrade window** (`src/objects/UpgradeWindow.js`, layout in `src/objects/PurchasePreview.js`, rules in
  `src/logic/upgradePreview.js`): Upgrade (quick bar and Info) opens "Upgrade to level N?": the next level's picture on a
  grass tile (`ui_showcase_tile`, flattened to the 2:1 ground, `PurchasePreview` `TILE_TOP` / `TILE_FLATTEN`; the yellow tag is
  drawn over it) with a yellow "Level 5 → 6" tag, stat bars with icons ("Damage: 116 +29", from `UIScene.upgradeStatRows`; icons `ui_stat_<kind>` for hp / damage / range / time / speed / slow / research / spells / star, picked by `statIconFor`, drawn stand-ins without the art),
  facts (Range / Fires every / Damage type / Targets for defenses, hero facts for altars, `statNotes` otherwise) and a
  centered price button. `previewUpgrade` returns `notes` (whole sentences: "You need to upgrade your Village Hall to
  level 6!", "You need 10,795 more gold!") and `short`; with any note the bottom turns into a red "Note!" band beside a
  grey price button with the price in red. The Village Hall's window shows its five bars (capacities, HP, incomes) and
  "Unlocks Buildings:" cards (`hallUpgradeUnlocks`, incl. spell slots), 7 per page; the level 0 ruin reads "Rebuild the
  Village Hall?"; walls "Upgrade walls to level N?". `GameState.upgradeBuilding(id, expectedLevel)` refuses a stale
  window. The Upgrade button is always enabled below the top level (the window says what's missing).
- **Merge window** (`src/objects/MergeWindow.js`): replaces `UIScene.openMergeConfirm`. Opens from Merge on any max-level
  unmerged copy, even with no partner: merged picture (gear badge), "Merges 2 × Level 10", HP / damage bars, the ability
  box, Range / Damage type / Targets, gold + Shake price. `merge.js previewMerge` gives the notes ("You need another
  Level 10 Cannon to merge with!", raid, gold / Shakes short). Confirm starts `GameScene.beginMergePick`; tapping the
  partner buys the merge (`mergePickClick` → `gs.mergeBuilding`). `checkMerge` lost Codex's `canPreview`.
- **Per-village achievements**: awards and claims are keyed by village (`session.js` `achievementKey(baseId, id)`,
  `earnedIds(baseId)`, `unclaimed(baseId)`, `claim(id, baseId)`); counters per village in `stats.villageCounters`
  (stored in `player_stats.counters.villages`, merged by high-water mark in `mergeVillageCounters` and the
  `merge_village_achievement_counters` trigger). Older account-wide counters stay as lifetime stats and are not
  assigned to a village; existing awards keep the village they were earned in. AchievementsWindow pages through your
  villages and claims only into the one being played; player cards list each village's achievements. The title
  screen's Achievements button is gone (Profile → Village achievements). Deleting a village drops its counters and
  pending earns.
- **Edit Mode wall drawing** (`layout.js` `wallStrokeTiles`, `placeWallStroke`; `GameScene.paintWalls`): with walls
  picked from the hotbar, dragging lays an edge-connected line or corner, one hotbar wall per tile. Store in Hotbar
  button for a lifted building. The draft is kept in `localStorage` `ibtd.layoutDraft` (`readLayoutDraft` /
  `writeLayoutDraft`; only restored when the saved layout still matches and every spot is valid). Buildings are drawn at
  76% opacity while editing and only footprints are pickable.
- **RV Lab**: perk trees for `shakeCollector` (productionPct / stockCapPct / hpPct) and `shakeStorage` (capacityPct /
  drainResistPct / hpPct) in `abilityConfig.js` (`economyPath`; `...Pct` sums down a path, so the lines say the running
  total). Mastery has 5 tiers (`masteryPrices`: Shakes 1,200 / 2,000 / 3,000 / 4,200 / 5,600, gold 12,000 / 24,000 /
  40,000 / 60,000 / 85,000, RV Lab 3 / 4 / 5 / 5 / 5); `researchMastery(type, tier)` spends both. Saved tiers carry over.
- **Visits**: range circles like at home (`RangeCircle.inspectionRange` / `showBuilding`) and a Mastery list on merged
  defenses (`VisitHudScene.showBuilding`).

### Changes

- **Collecting**: a tap on a Bitcoin Mine or Shake Collector showing its ready icon calls `GameState.collect`, which now
  takes from every standing one of that type with stock (the tapped one first) up to the room left
  (`collectionStatus`, `collectionProducers`, `economy.js mineCollectionAmount` so Tip Jar never overfills). Info has a
  Collect All button with the amount. Storage full: the tap opens the building as before. Selecting a mine no longer
  opens Info by itself (only the RV Lab does). `mineStockChanged` / `collectorStockChanged` also fire when the ready
  icon flips.
- **Hero recovery** runs on the real clock: `simulate(state, dt, recoveryDt)` and `stepHeroes` get `step / steps` at 2x /
  4x, so a nap isn't shortened by speeding up a raid. A hero asleep when a raid starts joins when the nap ends (hotbar
  "Recovering · Ns left"). Saves keep the exact `heroSleep` (no rounding).
- **Upgrade effect** (`Effects.upgradeBurst` / `levelUpText`, `GameScene.upgradeFx`): on `buildingUpgraded` the
  building flashes, gold rings ripple round its footprint (`footprintRipple`), a pillar of light and a ground glow
  (`fx_light`, ADD), rising gold motes and twinkle stars (`fx_sparkle`, made on first use, drawn normally so they show on
  grass) and a star burst over the top, then a gold "Level N!" that pops, holds and floats off. The Village Hall's is
  1.5x with a small camera shake. `wallsUpgraded`: a 0.6x sparkle on up to 20 walls and one "Walls Level N!". Low
  quality: fewer particles, no pillar.
- **Startup jingle** (`music_startup_jingle`, 3.8 s, a 0.35 s fade-out baked in by `prepare-audio` `FADE_OUT`): an
  inline script in `index.html` plays it as a plain `<audio>` the moment the page loads (before the game bundle
  downloads), at the saved Music level (`ibtd.settings`; nothing at 0), and keeps its state in `window.__ibtdJingle`
  (`playing` / `waiting` / `done`). `BootScene` keeps the full loading bar up until it ends
  (`audio.js whenJingleDone`, at most 8 s after loading) plus a 0.75 s pause (`AFTER_JINGLE_MS`), and music asked for meanwhile (the title track) starts after
  it (`holdForJingle`). A browser that blocks sound (`NotAllowedError`): the full bar reads "Tap to start" / "Click to start"
  (`jingleWaitingForTap`) and waits; that tap plays the jingle (index.html's listener), then the same wait and pause
  (`whenJingleDone(..., { waitForTap: true })`). The Music slider changes its volume; 0 stops it.
- **Gold is now Bitcoin** in every player-facing text: prices and notes ("You need N more Bitcoin!", `needGoldReason`,
  `economy.js`, `upgradePreview.shortText`), `CurrencyCost`, banners, toasts, tips, loading tips, How to Play, the
  tutorial, perk texts (`Gold Magnet` -> Bitcoin Magnet), achievements (`Gold Rush` -> Bitcoin Rush; ids unchanged),
  the Profile stat, the village list and the Heist theme hint. Mines and Storages show "Bitcoin production" / "Bitcoin
  capacity" bars (`UIScene.statRows` / `upgradeStatRows` metric keys). Code and save fields keep `gold` (`gs.gold`,
  currency `'gold'`, `goldChanged`), so saves and the database are untouched. The last Burger names in code went too:
  `rules.burgerGoldValue` -> `shakeGoldValue`, `merge.js burgersSpentOnLevels` -> `shakesSpentOnLevels`.
- **Prices with icons** (`src/objects/CurrencyCost.js`, `Button.setCosts`): upgrade, repair, merge, research, respec,
  brewing; a `short` cost is drawn red. `invalidFeedback` buttons play `sfx.invalid` when tapped while greyed out; the
  guide plays `sfx_guide_message` once per message (`audio.js notifyGuideMessage`).
- **RV Lab window**: bigger list rows (4 per page on touch, 6 on desktop, arrows), bigger nodes, a confirm dialog
  before research. How to Play's Buildings tab uses picture cards grouped like the shop; its Upgrades tab describes the
  new windows.
- **Art**: Village Halls 13-20 replaced (`bld_townHall_lv7`-`lv10` art files); Shake Storage pictures 7 and 8
  (`bld_shakeStorage_lv7`/`lv8` + fills, Levels 13-16); picture 2 now uses the Level 3 sheet (`scripts/cut-sheets.mjs`).
- Locklair Mage aura: a faint copy drawn over buildings (`MageFx.over`), and it follows the Mage's draft spot or
  hides while he's stored (`GameScene.mageDisplayPosition`). Rotation prompt restyled (`index.html`).

### Balance

- **Shake Collector** (`CONFIG.shakeCollector.levels`): production 0.06 ... 0.51 Shakes/s (3.6 ... 30.6 a minute, was
  0.02 ... 0.17), `stockCap` 120 ... 1,120 (was 60 ... 560): full in about 33-37 minutes.
- **Shake Storage** (`CONFIG.shakeStorage.levels`): 16 levels (was 12), gold 150 ... 144,000 (about 1.5x a gold
  Storage of the same level), capacity 800 ... 12,500. Levels 13-16 need Village Hall 13-16. Existing Storages keep their
  level and get the new capacity.
- **Shake income**: `rules.researchPointsPerWave` 15 → 22; enemy `researchPoints` up about 25-30% (Slinger and Shark 3 → 4,
  Baby Car 40 → 50, Patapim / Lirili 14 → 18, Grimace 12 → 15 ...).
- **Hero ability levels** (`src/logic/heroAbilityLevels.js`, `CONFIG.heroAbilityLevelInterval` 5): Feast +2.5
  points of healing (`feast.healPctPerMilestone`, 50% at Level 20), Encore Cloak +0.5 s (`encore.secondsPerMilestone`,
  6 s at 20; Codex had +1 s), Arcane Aegis +0.5 s (`aegis.secondsPerMilestone`, 6 s at 20). Shown in the hero panels
  and the upgrade window.
- **Mastery tiers 4-5** rewritten to be worth their price (Codex's were +3-20% nudges): e.g. Cannon Long Ember (trail
  0.75 tiles, 5 s) / Hot Coals (30% trail damage); Locklair Deep Barbs (pin 2.5 s) / Exposed Target (+40%); Firework
  Wide Mesh / Triple Net; F.L.O.C.K Long Pulse / Fifth Bolt; Spear Winch Drum / Triple Hook; others in `CONFIG.merges`.
  Tier effects combine by taking the larger value (`masteryFxOf`), so each tier's numbers exceed the earlier ones.
- **Spawn pacing** (`rules.spawnSpread.perEntrance` 0.2 → 0.1, `waves.js spawnGap` back to the plain formula): each
  entrance spawns every 0.8 + 0.1 per extra open entrance (8 open: 1.5 s, was 2.2 s), halfway between pre-v0.12.5
  and v0.12.5. Codex's harmonic-mean version (8 open: 1.17 s) is gone.
- Locklair Archer Tower cap at Village Hall 20 stays 15 (Codex lowered it to 14; reverted).

### Bug Fixes

- Leaderboard Village Hall 16-20: the revised Hall 20 migration recomputes derived Hall levels from saves, keeping wave
  ranks, save revisions and wave credit.
- Viewport: window, `visualViewport`, orientation, fullscreen and parent `ResizeObserver` changes refit the canvas and
  refresh pointer bounds (`renderScale.js syncViewport`, `main.js`), including during loading. `MapDetail` keeps the
  base map under detail pieces so zooming out never shows black edges.
- Visits replace the menu music with the village's saved day / night ambience (`VisitScene` `DayNight`, `startAmbience`);
  HTML5 audio tags are unlocked on touch browsers (`audio.js unlockStreamedAudio`, village tracks preloaded in
  `BootScene` when HTML5 audio is in use); destroyed sounds are removed from Phaser's locked-actions queue so leaving a
  scene before the first tap no longer crashes on unlock.
- Locklair Mage knocked out while napping and rebuilt in the raid: after it he now takes the full knockout nap (Codex's
  version let him keep the shorter old nap). Untouched naps still just continue (`mageAfterWave`).
- Edit Mode wall placement plays one short clip per wall (`playEditWallSound`) instead of queuing full-length sounds.
- Performance: enemy separation reuses its buffers and compares squared distances; targeting uses squared distances.

## 0.14.0

Shakes: Burgers become Grimace Shakes (still `rp` internally), with two new buildings that make and hold them, and the
cap moves from the RV Lab to the Village Hall plus Shake Storages. Heroes get their own shop tab. No database migration
and no save version change (new building types and the Collector's `stock` just save).

### New Features
- **Shake Collector** (`shakeCollector`, `CONFIG.shakeCollector`, `src/logic/shakes.js`): 10 levels from Village Hall 3,
  gold-priced (1,000 ... 120,000), a picture per 2 levels (`bld_shakeCollector_lv1`-`lv5`, the user's drops). It fills
  its own `stock` at `production` Shakes/s (0.02 ... 0.17, i.e. 1.2 ... 10.2 a minute) up to `stockCap` (60 ... 560,
  about 50-55 minutes), and is clicked to collect like a Bitcoin Mine: the Shake (`ui_shake`) bobs over it from
  `rules.mineCoinIconThreshold` and pulses when full; not during a wave (it keeps filling); only up to the room under
  the cap ("Shakes full: build or upgrade a Shake Storage"). `GameState.collect` handles it; events `shakesCollected`
  (purple "+n", `sfx_shake_collect`, the user's "Collect Shake Sound.mp3"), `shakesFull`, `collectorStockChanged`.
  Count `limits.shakeCollector`: 1 at VH3, 2 at VH6, 3 at VH10, 4 at VH14. Its `stock` saves like a mine's (`save.js`,
  `COLLECTOR_TYPES` in `buildings.js`); a `stock` on any other type is now an invalid save.
- **Shake Storage** (`shakeStorage`, `CONFIG.shakeStorage`): 12 levels from Village Hall 3, gold (800 ... 140,000),
  `capacity` 500 ... 4,800 Shakes. Count `limits.shakeStorage`: 1 at VH3, 2 at VH8. Six pictures, each in three fills
  (`bld_shakeStorage_lvN_fill1-3`, plain = full), picked by the village's Shakes / cap like the gold Storage
  (`shakeFill`, BuildingView `variantKey`). The user's 2172 x 724 sheets are cut by the new `scripts/cut-sheets.mjs`
  (`node scripts/cut-sheets.mjs`, then `npm run prepare-art`): three 724 px frames per sheet, the fills lined up on their
  plinth, each level scaled to its own height (600 ... 710 px) on one 740 x 740 canvas, bottom on row 726, so
  prepare-art's `trim: 'group'` keeps one scale. A hit drains Shakes like a Storage drains gold
  (`shakeStorageDrainAmount`, `rules.storageDrainOnDestroy`; event `shakesDrained`). Mr. Least's `prefers` now includes
  both Shake buildings. Achievement **Shake Vault** (`shakeVault`, a Level 12 Shake Storage, 25,000 gold, Builder tab).
- **The Village Hall makes Shakes** (`rules.hallShakeIncome` `{ base: 1/60, perLevel: 0.5/60, batch: 1 }`,
  `produceHallShakes`): 1 a minute at VH1 up to 10.5 at VH20, straight into the balance like its gold (`hallShakes`
  event, a small purple "+1"); it pauses at the cap (no "lost" note). It doesn't count toward a wave's Shakes or stars.
  Its own store: `shakeCapacity` on every `CONFIG.townHall.levels` row (100 x the level; the ruin 100).
- First-time tip `shakeCollector` once the hall allows one and none is built.

### Changes
- **Burgers are Shakes** for players: `RP_NAME` / `rpText` say Shake(s); every string in `src/` (shop, upgrade buttons,
  hero window, RV Lab, Fuel Station, merge window, banners, tips, How to Play, perk text) was renamed.
  `tests/burgerText.test.js` now also fails on "Burger" anywhere but `src/patchNotes.js` (live notes are never edited).
  The HUD bar is Grimace purple: `RP_COLOR` 0x9b4dff, `RP_TEXT_COLOR` #d7a8ff, `RP_BAR_COLORS` (fill, lilac shine,
  plum shade and rim) in `theme.js`, same size as before. Icon: `TEX.researchPoint` is now `ui_shake` (the user's
  "Grimace Shake UI Icon.png", `art-source/ui/ui_shake.png`, fit by height); the burger (`ui_research_point`) moved to
  `unused-assets/`. Internal names (`rp`, `researchPoints`, `costCurrency: 'rp'`, `burgerGoldValue`) are unchanged.
- **The RV Lab no longer sets the cap.** `rules.rpCaps` is gone; `rpCap(state)` = the hall's `shakeCapacity` + every
  Shake Storage's capacity (ruins count). Sized so the hall plus its allowed Shake Storages at their top level hold
  the biggest Shake price open at every hall (`tests/shakes.test.js` with `shakePricesAt` / `shakeCapAt` in
  `tests/helpers.js`): VH3 1,300 / VH7 3,300 (biggest price 2,000) / VH8 6,800 (4,500) / VH10 8,600 (6,000) / VH12
  10,800 (7,500) / VH15 11,100 (10,000) / VH20 11,600. The hero, merge and Fuel Station tests check the same cap.
  - **Older saves:** nothing is migrated or taken away. A village whose balance is over its new cap (a big RV Lab, no
    Shake Storage yet) keeps every Shake and can spend them; kills, waves, Collectors and the hall just add nothing
    until it drops below the cap (`addResearchPoints` only fills the room left, `rpRoom`).
- **Heroes tab in the shop** (`SHOP_TABS` in `UIScene.js`): the three altars moved out of Defenses into a new Heroes
  tab (Defenses, Traps, Economy, Heroes, Walls). Tab widths come from `shopTabLayout(n)` in `hudLayout.js` (130 px for
  five, ending at x 848, clear of the page arrows at 862; tested in `tests/hudLayout.test.js`).
- Shake Collector pictures are sized with `TIER_GROWTH` 0.04 and `SPRITE_SCALE` 0.58 (Level 1 about 50% of its plot
  wide, Level 10 about 73%), the Shake Storage at 0.72 (Level 12 about 71%): both inside the plot rim (92%), both grow
  every level.

## 0.13.1

Fewer Storages late, and dearer Village Hall upgrades to match the bigger Storages. No database or save changes.

### Balance
- **Village Halls 12-20 cost more** (`CONFIG.townHall.levels[11..19].upgradeCost`): 400k / 460k / 520k / 590k / 650k /
  720k / 780k / 850k / 920k (were 300k / 340k / 380k / 410k / 450k / 480k / 520k / 550k / 600k).
  - Each is about 89% of what the hall before it can hold: 6 Storages at its level plus the hall (443,000 at VH11 ...
    1,023,000 at VH19).
  - `tests/townHalls.test.js` now measures `maxGold` with Storages at the hall's level (it used the top Storage level).
    It checks each upgrade fits and is at least 75% of that.
- **At most 6 Storages from Village Hall 11** (`CONFIG.limits.storage`, was 6 / 6 / 7 / 7 / 8 / 8 / 9 / 9 / 10 / 10 for
  VH11-20). `hallUnlocks` no longer lists a Storage at VH13, 15, 17 or 19.
  - A village that already has more keeps them, as with any over-cap village (`checkBuy` refuses another). Test in
    `tests/storageLevels.test.js`.

## 0.13.0

The Storage goes to Level 20 with the user's new pictures, and its upgrades cost about half. **Save format version 9**
(older saves convert on load); no database change.

### New Features
- **Storage Levels 1-20** (`CONFIG.storage.levels`, was 10): a new Level 1 picture, the five old pictures on Levels 2-3,
  4-5, 6-7, 8-9 and 10-11, new pictures on Levels 12, 13, 14 and 15, and Levels 16-20 keep the Level 15 picture.
  - Pictures: `ART_TIERS.storage` in `src/assetPlan.js` maps each level to its picture (1-10). `artTierOf` and
    BuildingView `artTier` read it, so asset loading, `levelSizeFactor` growth and How to Play follow it.
  - Art: `art-source/buildings/bld_storage_lv1..lv10` (+ `_fill1..3`). The old `lv1..lv5` were renamed `lv2..lv6`.
    The user's 3-wide sheets were cut into fills on the shared 718 x 738 canvas, each scaled to stand taller than the
    one before. The `trim: 'group'` box grew a little, so Levels 1-11 draw about 5% narrower than before.
  - Stats: capacity and HP by level number are unchanged for Levels 1-10, so the `tests/costs.test.js` sums hold. Then
    capacity is +12,000 a level (73,000 ... 181,000) and HP x1.25 a level (4,658 ... 34,704).
- **Older saves** (`migrateV8`, `SAVE_VERSION` 9):
  - Every Storage moves up one level (old Level N is Level N + 1). It keeps its picture and holds at least as much.
  - A Storage that was at its hall's level ends one above it. `validateSave` allows that for Storages only (hall + 1).
    It can't upgrade until the hall catches up.
  - An old game version can't read a version 9 save, the same as earlier format changes.
  - Test: `tests/storageLevels.test.js`.

### Balance
- **Cheaper Storage upgrades:** Levels 2-10 cost 100 / 200 / 400 / 800 / 1,500 / 3,000 / 6,000 / 12,000 / 24,000. They
  were 200 doubling to 51,200, so getting one Storage to 61,000 capacity costs 48,000 gold instead of 102,200.
  Levels 11-20 cost 36k / 48k / 60k / 72k / 84k / 96k / 108k / 120k / 135k / 150k. The shop price stays 100.

## 0.12.5

Many-sided waves spread out, plus fixes for a stuck La Vaca Saturno, sound at 4x and black map edges. No database or save changes.

### Changes
- **A wave's entrances open in turn** (`stepWaveSpawning` in `src/logic/waves.js`, `CONFIG.rules.spawnSpread`): when the countdown ends the wave sends from `startingEntrances(n)` of its `paths` (1, or 2 when it has `startTwoFrom` 5+), and the next one opens every `every` 8 s (`w.open`, `w.openTimer`; new `entranceOpened` event). An entrance opens early once every open one has run out of enemies, and a pass where nothing spawned adds no gap. A wave saved from before (no `w.open`) runs with every entrance open. GameScene: the "!" badges warn about every side during the countdown, then show only the open ones; a new side gets its badge back with two red rings (`WaveMarkers.alertPoint`) and the countdown sound at 35%.
- **Arcane Aegis flash** (GameScene `mageAegis`): every building with `_mageAegis` (walls too) flashes white 3 times, 450 ms apart, 170 ms each (`AEGIS_FLASHES`, `AEGIS_FLASH_GAP_MS`, `AEGIS_FLASH_MS`). `BuildingView.flash` / `WallView.flash` take an optional length (`ms`, 80 by default). Its length is unchanged (4 s).
- **Speed button shows the speed** (`UIScene.styleFast`): labelled `1x` / `2x` / `4x` and stepping 1x -> 2x -> 4x -> 1x; it stays visible at 1x during waves, and the pulsing glow ring (`fastGlow`) is removed. How to Play updated.

### Balance
- **Slower spawns per entrance with more entrances** (`spawnGap(open)` = `rules.spawnInterval` 0.8 + `spawnSpread.perEntrance` 0.2 x (open entrances - 1), still x the crowd-cap pack): 0.8 s with 1 open, 1.0 with 2, 1.4 with 4, 2.2 with 8. Wave sizes are unchanged.

### Bug Fixes
- **La Vaca Saturno stuck in a Frequency Jam** (`enemies.js stepEnemy`, `jammable: true` on `CONFIG.enemies.bomber`): the F.L.O.C.K Frequency Jam perk disarmed every air enemy (`e.airJammed`), so a La Vaca Saturno (or Bombo) hovering in a jammer's range, out of every anti-air's reach, never attacked or moved and the wave couldn't end. Now only `jammable` enemies (Bombers) are disarmed; Neegy Balloons' drops are still checked in `stepBalloon`. Test: `tests/frequencyJam.test.js`.
- **Sound crackling and going silent at 4x** (`src/audio.js`): at most `MAX_LIVE_SFX` 18 effects play at once (`liveSfxCount()`), `playSfx`'s same-sound gap grows with the crowd (`SFX_MIN_GAP_MS x (1 + live / CROWD_GAP_PER 6)`), `playVoiceLine` / `playSfxClip` respect the cap, and `keepAudioAlive(scene)` (GameScene, every second) resumes a suspended AudioContext that isn't waiting for a first click. Test: `tests/audioCrowd.test.js`.
- **Black map edges after a fast zoom-out** (`MapDetail.update`): the soft map's visibility check ran on a timer, so the soft map stayed hidden for a moment after a big zoom out. A camera change (scroll or zoom) now runs the check on that frame.

## 0.12.4

New sound effects from the user's drops. No database or save changes.

### Changes
- **New sounds** (`SFX` in `src/assetKeys.js`, played in `GameScene`): `sfx_hero_knocked_out` (the King, the Queen or the Mage knocked out; replaces the building-destroyed sound there), `sfx_hero_ready` (ready again, Second Wind, Curtain Call, the Mage's Undying and waking), `sfx_arrow_hit` (a Locklair arrow lands, new `arrowHit` event in `combat.js stepTowerProjectile`, and the Queen's bolts; at most 3, 70%), `sfx_building_damaged` (an enemy hurts a building; at most 2, 35%), `sfx_enemy_frozen` (KSI Fully Frozen), `sfx_toilet_surface` / `sfx_toilet_dig` (the Skibidi Toilet), `sfx_balloon_died` (a Neegy Balloon shot down or popped). `sfx_spear_hit` replaced with the user's new one. Chain lightning plays the lightning sound (at most 1, 30%).
- **Tower of Rah beam loop**: `SFX.raBeam` now plays `sfx_spell_heat` (the Heat spell's burning sound) instead of `sfx_ra_beam`.

## 0.12.3

New hero ability icons. No database or save changes.

### Changes
- **Brisket Feast and Encore Cloak icons** (`art-source/ui/ui_feast_ready.png`, `ui_encore_ready.png`): the user's v2 pictures (a crowned, sizzling brisket in flames; a teal cloak swirling away in music notes) replace the old crown and cloak. Same keys, so the hotbar, Hero tabs, hero profile window and the icon over a ready hero all pick them up.

## 0.12.2

The Locklair Mage has one range for everything, marked by his white ring. No database or save changes.

### Changes
- **His white ring marks his range** (MageFx): it runs at his range (`mageStats(...).auraRadius`) instead of 1.35 tiles around his tile, faint and pulsing as before; the gold aura outline shown when he's selected is removed (the buildings in range are still tinted gold), and the raid-time violet outline gives way to the white ring (the violet fill and ripple stay).
- **His labels without the plate** (`BuildingView.drawHeroBar` replaces v0.12.1's `drawHeroPlate`, `PLATE` removed): the crown health bar where any building's bar goes (no dark box, not lifted), and while he's hovered or selected the normal perk bar (the dark pill with 5 pips, `drawChip`) centered right under it.

### Balance
- **One range for zap, Sanctuary Aura and Arcane Aegis** (`mageStats`; `hero.auraRadius` 4.5 removed from `CONFIG.mageAltar`): both reach `attackRange` 6 plus Long Staff (`mageRangeAdd` 1.5) and Wider Sanctuary (`auraRadiusAdd` 1), whichever path he's on; both perks' texts say so.

## 0.12.1

The Locklair Mage tidied up (hero plate, white ring, gold Arcane Aegis highlight, staff-tip fix, the user's ability icon) and a hero profile window in the shop for every hero. No database or save changes.

### Changes
- **Hero profile window** (new `src/objects/HeroWindow.js`, `openHeroWindow`): the shop info card of every hero (`HERO_TYPES`) has a "<hero>: stats & ability" button that opens it, built or not; it replaces "Open <hero>" (which closed the shop and selected the altar). Picture, role, stats at a level picked with ◀ ▶ (starts at your hero's level, else 1; includes your researched perks: `picksFor(research)`), that level's price and Village Hall, the ability card, the three perk paths.
- **Locklair Mage hero plate** (`BuildingView.drawHeroPlate`, `PLATE`): one dark violet-rimmed plate with his crown health bar and, while hovered / selected, his 5 perk pips under the bar, lifted 18 px clear of his staff's gem (before: the bar on the left and a separate pip chip on the right, off-center).
- **White ring** around his tile, always (MageFx, `HOME_RING` 1.35 tiles, pulsing), and with him selected his aura's outline in gold plus every building inside it (walls and himself too: what Arcane Aegis covers) tinted gold with a gold ground diamond (`GameScene.updateDjHighlight` now also does the Mage; `scene.affectedTint`).
- **Arcane Aegis icon**: the user's picture (`art-source/ui/ui_aegis_ready.png`) replaces the drawn stand-in.

### Bug Fixes
- **The Mage's zap and staff glow sat left of his staff's gem** (`MERGED_MUZZLE.bld_mageAltar_lv1`-`lv5`): v0.12's points were the middle of all magenta pixels, pulled left by the purple smoke; now the middle of the gem's bright facets (x 0.713-0.724, y 0.913-0.918).

## 0.12.0

The Locklair Mage (third hero, Village Hall 10), the F.L.O.C.K Mothership's new lightning, and DJ Babyface's hype meter emptying after each wave. No database changes; no save version change (`mageAltar` is a new building type; older saves load unchanged, a saved DJ charge is dropped).

### New Features
- **The Locklair Mage** (`CONFIG.mageAltar`, new `src/logic/mage.js`, `src/objects/MageFx.js`, `src/objects/AegisIcon.js`; `mageAltar` in `BUILDING_TYPES` / `HERO_TYPES`, `limits.mageAltar` 1 from VH10): a stationary hero whose building is his body and health (crown health bar, `badgeStyle: 'crown'`, always shown). 20 levels (`townHall` 10 for Levels 1-10, then N; Level 1 120,000 gold, Levels 2-20 2,000-10,000 Burgers; hp x1.08, heroDamage x1.06, heal x1.07 per level). Staff zap every 1.6 s, 6 tiles, ground and air, one target (purple `ZapFx` from `MERGED_MUZZLE.bld_mageAltar_lv*`, `sfx_mage_attack`). Sanctuary Aura: buildings (not his own) and the other heroes within 4.5 tiles heal `heal` HP/s in raids. Arcane Aegis (`useAegis`, hotbar slot `aegis`, key H, once per wave): buildings in his aura take no damage for 4 s (`b._mageAegis` in `damageBuilding`). Naps after every raid (`max(minSleepSeconds 20, lowest health share lost x 120)`, KO = 120 s); destroyed = knocked out, the statue stays (`STANDS_WHEN_DESTROYED`, grey tint, stars, normal depth). Perk tree `mageAltar` (Archmage / Sanctuary / Eternity; `mageWard` reduces damage in `damageBuilding`). Hero tab (`drawMageInfo`, `drawAegisCard`), shop / How to Play / visit badges (`HERO_FACES.mage`, his face on `bld_mageAltar_lv1`), range circle = zap range. Art `bld_mageAltar_lv1`-`lv5` (prepare-art `trim: 'group'`, a picture per 4 levels in `LEVELS_PER_ART_BY_TYPE` / `ART_LEVELS`; `SPRITE_SCALE` 0.78, `GROUND_SHARE` 0.21). Ability icon: a drawn stand-in (`ui_aegis_ready`; prepare-art rule added for the real picture). New tests: `tests/mage.test.js`.

### Changes
- **F.L.O.C.K Mothership's Triple Zap is a lightning bolt** (`ZapFx.js`, the user's reference picture): a zigzag (kinks every 16 px, up to 9 px off the line, re-struck every 70 ms) with a blue-violet haze, cyan glow, pale body and white core, plus 3 short forks; low graphics keeps glow + core. Colors are now an option (`ZAP_COLORS`, `MAGE_ZAP_COLORS`) and the bolt leaves a picture's `muzzlePoint()` when it has one. Its sound is unchanged: the user's "Merged FLOCK tower attack sound.mp3" is byte-for-byte `sfx_spell_lightning`, which it already plays.
- **DJ Babyface's hype meter empties when a wave is beaten** (`checkWaveCleared` sets `b.hype = 0`; it's no longer saved, and a saved charge loads as 0). Before, the charge carried over and showed half full between waves.

## 0.11.0

Village Halls 16-20 with the user's five new hall pictures, walls to 10 levels (one every 2 halls), both heroes to Level 20, and two new achievements. **Database:** run `supabase/migration-2026-11-23-village-halls-20.sql` (raises the server's Village Hall cap from 15 to 20; without it a Hall 16-20 village shows as 15 on the leaderboard and in player search). **Save version 8:** walls at Level 6+ move up one level (same picture and HP).

### New Features
- **Village Halls 16-20** (`rules.maxTownHallLevel` 15 -> 20; `townHall.levels` 16-20: upgrade 450,000 / 480,000 / 520,000 / 550,000 / 600,000 gold, HP x1.25 per level to 83,299, capacity +500 to 9,500; each upgrade fits the gold the hall before can hold). Every per-hall table now has 20 entries (`limits.*`, `fuelStation.spellSlots` stays 5). Each hall adds +1 Cannon and +1 Locklair Tower plus 2-3 others in turn (VH16 Mortar, Rah; VH17 KSI, Spear, Diddypult, Mine, Storage; VH18 F.L.O.C.K, Mortar, House; VH19 Rah, KSI, Mousetrap, Storage; VH20 Spear, F.L.O.C.K, Diddypult, Mine, House) and +12 walls (252 at VH20). Defense totals VH16-20: 77, 82, 86, 91, 96; every mergeable defense except Cannon / Locklair is even at VH20. A full VH20 village fits the map with a tile between buildings (new test).
- **Village Hall pictures** `bld_townHall_lv6`-`lv10` (the user's "Village Hall 11"-"15" drops): one per 2 levels, Halls 11-12 ... 19-20 (they reused the Level 10 picture before). Village Hall sizes now grow over 20 levels (`LEVEL_SIZE`), so Halls 1-10 draw up to 3% smaller.
- **Walls: 10 levels** (`walls.levels`): a new Level 6 (the user's dark stone tower, 1,900 HP, 220 gold) and Level 10 (red skull fortress, 4,800 HP, 1,200 gold); the skull fortress / lava block / lava tower moved from 6-8 to 7-9 with their HP and price. Art: `art-source/buildings/bld_wall_lv7`-`lv9.png` are the old `lv6`-`lv8` (git mv); the two new pictures were scaled onto the shared 1024 canvas at the old pillars' width and baseline so the group crop and every old wall's size stay the same. `WALL_RUBBLE`: stone to Level 6, skull 7, lava 8-10. Pillar widths per level (`PILLAR_WIDTHS` in WallView.js): the moved pictures keep their old widths, Level 6 0.48, Level 10 0.62 (`PILLAR_WIDTH.maxLevel` 8 used to clamp anything higher). Wall Breakers one-shot Levels 1-7, Levels 8-10 take two.
- **Both heroes to Level 20** (`altar.levels`, `queenAltar.levels` 16-20; 10,000 Burgers each, the top Burger cap; the King x1.15 altar HP / x1.12 health / x1.1 damage per level to 27,130 / 17,628 / 921, the Queen x1.15 / x1.075 / x1.067 to 34,155 / 9,487 / 550). Altar pictures every 4 levels (`LEVELS_PER_ART_BY_TYPE` / `ART_LEVELS` `altar: 4, queenAltar: 4`).
- **Achievements** `hall15` "Brainrot Empire" (60,000 gold) and `hall20` "Eternal Brainrot" (150,000), in the Builder tab (a tab holds 10 cards; Village is full).

### Changes
- **Walls upgrade every 2 Village Halls** (`walls.levels[].townHall` 1, 3, 5 ... 19; was 1, 2, 3, 5, 7, 8, 9, 10). `migrateV7` (save version 7 -> 8) adds one to `wallLevel` and each wall's level when it's 6 or more, so a wall keeps its picture and HP; that stays within the save's Village Hall level, so old saves stay valid. Walls above the new rule are kept and upgrade again once the hall catches up.
- **The Hatsune Queen's levels follow the hall like the Brisket King's** (`queenAltar.levels[].townHall`: 8 for Levels 1-8, then N for Level N; was two levels per hall from VH8): both heroes have the same top level at every hall from 8. Her stats per level are unchanged, so she's stronger than before at Halls 8-13 (at VH8 her Level 8 has 1.24x the King's dps and about his health) and the same from VH14.
- Tests: wave stages are their own 15 (no longer tied to the hall count); the full-village map test packs buildings with a one-tile margin.

## 0.10.3

The Great Pyramid of Rah stands centered on its tile, and every Tower of Rah is drawn smaller to keep it above a Level 8 one. No save or database changes.

### Changes
- **Tower of Rah sizes** (`SPRITE_SCALE.ra` 0.48 -> 0.40 in `BuildingView.js`; `TIER_GROWTH.ra` 0.03 kept, so each level still stands 3-4% taller than the last): visible size at zoom 1 Level 1 44 x 87 px (0.10.2: 58 x 105), Level 8 55 x 111 (0.10.2: 66 x 133). Every Tower of Rah is about 17% smaller than in 0.10.2.

### Bug Fixes
- **The Great Pyramid of Rah stood off its tile** (`CONFIG.merges.ra.art`): at `scale` 1.7 on Level 8's spot, its round base's ground ring (97% of the picture's width, its middle 17.5% of the way up) had its middle 11 px behind the tile's center, and the stones at its back sides hung over the tile's back edges (0.10.2's fit check only tested the front half of the base). Now `ground` 0.175 puts the ring's middle on the tile's center and `scale` 1.52 keeps the whole ring about 10% inside the plot rim (inset 0.08): 77 x 117 px at zoom 1, 1.39x wider and 1.06x taller than Level 8.

## 0.10.2

Towers of Rah merge into the Great Pyramid of Rah (Solar Lance), and every Tower of Rah level now draws bigger than the one before. No save or database changes (`merged` and `mastery.ra` use the existing save fields; older saves load as before).

### New Features
- **Great Pyramid of Rah** (`CONFIG.merges.ra`): two Level 8 Towers of Rah merge for 50,000 gold (Rah's own Level 8 upgrade, like every merge) + 3,000 Burgers; `hpMult` 2, `damageMult` 2 (the beam's dps, via `mergeDpsMult` in `towerDamageMult`; Sun Ring burns scale with it too), `fireIntervalMult` 1, `rangeAdd` 0.5 (6.5 tiles).
  - **Solar Lance** (new `src/logic/solarLance.js`, called from `beams.js` `stepBeams`, so the game and `simulate.js` share it): a beam at heat stage `lance.stage` (2 = x8) or hotter becomes a lance from the tower's center through its target to its range (`beam.lance` = the line in tiles, read by the view). Every other enemy, ground and air, within `lance.halfWidth` (0.5) tiles of the line takes `lance.mult` (0.5) x the beam's current tick (heat, Hotter Peak, damage perks; the enemy's own mark via `damageEnemy`), source `'lance'`. At most one lance hit per enemy per beam tick per tower, even where Prism lances cross (`b._lanceHits` / `b._lanceClock`, not saved). Prism: each beam lances on its own; chained beams never lance; Afterburn, Cauterize and Supernova come only from the beam's own target.
  - **Mastery** (1,200 / 2,000 / 3,000 Burgers, RV Lab 3 / 4 / 5): Early Lance (`lanceStage` 1: from x3), Wide Lance (`lanceHalfWidth` 1, `lanceMult` 0.75), Blinding Light (`lanceSlow` 0.3 on everything a lance touches, its target too, renewed each step for `slowLinger` 0.25 s; bosses take `bossShare` 0.5, so 15%).
  - The user's picture (`art-source/buildings/bld_ra_merged.png`, `art.scale` 1.7) and ability icon (`ui_ability_solar_lance`); a drawn stand-in icon in `MergeIcons.js`. The beam leaves from its third eye (`MERGED_MUZZLE.bld_ra_merged` 0.5, 0.845; `GameScene.drawBeams` now uses `BuildingView.muzzlePoint` when a picture has one).
  - The lance view (`GameScene.drawBeams`, `LANCE`): one shared normal-blend graphics object for every lance, white core / red body / crimson edge from the muzzle through the target to the end of range (past the target 18 px above the ground), 3 pulses running along it; lance hits show a crimson "/s" number and a small spark per enemy every 450 ms, at most 8 sparks per 250 ms.
  - The merge window shows a beam's damage per second ("70/s -> 140/s": `fightStats` returns `perSecond` for beam types; it showed "-"). How to Play's merge line says "Towers of Rah Level 8" (its `plural` handles "X of Y" names).

### Changes
- **Tower of Rah sizes** (`BuildingView.js`): `SPRITE_SCALE.ra` 0.54 -> 0.48 and `TIER_GROWTH.ra` 0.03, so every level stands 3-4% taller than the one before (the Level 5-6 picture is squatter and drew 1.4% shorter than Level 4; Levels 3 and 7 were under 1% taller). Visible size at zoom 1: Level 1 58 x 105 px (was 59 x 118), Level 8 66 x 133 (was 68 x 136): low levels are drawn about 11% smaller, Level 8 about 2%. The Great Pyramid at `art.scale` 1.7 is 103 x 158 (1.55x wider, 1.19x taller than Level 8) with its base inside the plot rim (inset 0.08), 13 px clear of each side corner.

## 0.10.1

Both heroes to Level 15, more Cannons and Locklair Towers past Village Hall 10, and the UI caught up with wave-based difficulty. No save or database changes (heroes keep their level).

### Changes
- **Heroes have 15 levels** (config `altar.levels`, `queenAltar.levels`): Brisket King Levels 11-15 cost 7,000 / 7,500 / 8,500 / 9,000 / 10,000 Burgers (Level N needs VH N), x1.15 altar HP, x1.12 his health (to 10,003), x1.1 damage (to 572); Hatsune Queen Levels 2-15 re-priced 1,500 ... 10,000 Burgers and re-gated two per hall (`townHall` 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15), Levels 1-10 keep their stats, 11-15 x1.15 altar HP, x1.075 health (to 6,607), x1.067 damage (to 398). Every price fits the top Burger cap (10,000).
- **Altar pictures every 3 levels** (`LEVELS_PER_ART_BY_TYPE` / `ART_LEVELS` `altar: 3, queenAltar: 3`): the same 5 pictures over 15 levels (Levels 1-3, 4-6, 7-9, 10-12, 13-15).
- **UI for wave-based difficulty**: the Village Hall's upgrade button no longer says "tougher waves" (UIScene: "To level N" like every building); How to Play's Waves and Upgrades text, the post-tutorial message and GameState's comment say the waves follow the wave number and the Village Hall only unlocks buildings (How to Play also drops the old "every 3rd wave is special": every 10th is a Boss Wave).
- **Bought buildings land with the upgrade sound again** (GameScene.confirmPlacement, the user's call); moves and edit-mode placements keep the building placed sound.

### Balance
- **Defenses at Village Halls 11-15** (`limits`): one more Cannon and Locklair Tower per hall after 10 (Cannons 6, 7, 8, 9, 10, 11; Locklair Towers 5, 6, 7, 8, 9, 10 at VH10-15), plus one more of about two other defenses per hall, taking turns, every other mergeable one ending even at VH15: Mortar 5, 5, 6, 6, 7, 8; Gandolf 4, 5, 6, 6, 6, 6; Firework 3, 3, 4, 4, 4, 4; Spear 3, 4, 4, 4, 5, 6; KSI 3, 4, 4, 5, 5, 6; F.L.O.C.K 3, 3, 4, 4, 5, 6; Tower of Rah 2, 3, 4, 4, 5, 6; Diddypult 1, 2, 2, 3, 3, 4; Mousetrap 5, 5, 5, 6, 6, 6. Defense totals VH10-15: 40, 47, 54, 59, 65, 73 (were 40, 45, 47, 50, 54, 56).

## 0.10.0

Wave difficulty by wave number instead of Village Hall, enemies joining at set waves, and the Hatsune Queen's new poses. No database changes; older saves keep their waves cleared (a high-hall village at a low wave now gets easier waves, a low-hall village at a high wave harder ones).

### Changes
- **Wave stages** (waves.js, enemies.js `waveStage`, config `rules.waveStages`): the wave number now picks the base wave, not the Village Hall. `rules.waveStages` [1, 4, 7, 10, 14, 18, 23, 28, 34, 40, 48, 56, 65, 75, 85] is the wave where each of the 15 stages starts; stage s fights the old Village Hall s base wave (`CONFIG.waves`, then the endless formula), its rotating themes and its most entrances (`rules.entrancesByHall` -> `entrancesByStage`, same numbers: all 8 from stage 13 = wave 65). `rules.waveRamp` still adds +8% enemies / +5% HP per wave. `scaledWaveComposition(stage, n)`, `themesAt(stage, n)`, `waveThemeKey(stage, n, debut)`; `nextWaveInfo` returns `stage` (no `th`). Da Baby Car's burst picks troops from the running wave's stage. The Village Hall level no longer touches any of it.
- **Enemies join at set waves** (config enemies `fromTownHall` -> `fromWave`, `rules.babyCar` `fromWave` 18 / `lateWave` 34): John Pork 10, Skibidi Toilet and Bri Bri Bicus Dicus 14, Rahhh Skeleton and Frigo Camillo 18, La Vaca Saturno and Quandale Dingle 23, Big Yahu and Bombombini Gusini 28, Lirili Larila 34, Brr Brr Patapim 40, Grimace Golem 48 (each the first wave of its old hall's stage). A kind is absent before its fromWave and has `baseCount` from its stage, growing per stage after it. Debut waves follow the wave (`debutKindsAt(n)`, `nextDebut`); an old save without a `debuted` list counts the kinds due by its next wave as met (`legacyDebuted(n)`). How to Play says "From wave N"; the loading tip says waves grow with every wave survived.
- **Hatsune Queen poses** (HeroView `QUEEN_VIEW`, art-source/heroes/hero_queen_defeated / _wake / _select, the user's pictures): knocked out (`defeated`, height 46), waking (`wake`, 58) and clicked (`select`, a wave, 74) instead of reusing her sleep / standing pictures; her Hero tab picture follows too (UIScene).

## 0.9.4

A sound for brewing spells. No save or database changes.

### Changes
- **Spell brewed sound** (`SFX.spellBrewed`, art-source/audio/sfx_spell_brewed.mp3, the user's new sound): GameScene plays it on `spellBrewed` (spells.js `brewSpell`), so every brew at the Fuel Station has it, the free guided first brew included.

## 0.9.3

Sharp rendering (the canvas at the screen's real resolution, full-detail map pieces when zoomed in on a desktop), tiles that blend into the grass, and every Mastery path shown in the RV Lab. No save or database changes.

### Changes
- **Mastery column for every mergeable type** (AbilityWindow.js, merge.js): the RV Lab shows the ★ Mastery column for every `CONFIG.merges` type; until the village has a merged one it's grey with no glow ("Merge to unlock"), and its tiers' details say `needsMergeReason` ("Needs a Mega Cannon: merge two at Level 10"). `checkMastery` now also requires a merged building of the type (it used to allow researching ahead); a Mastery already researched is kept.
- **Building placed sound** (`SFX.buildingPlaced`, art-source/audio/sfx_building_placed.mp3, the user's new sound): GameScene.confirmPlacement plays it for a bought building (was the upgrade sound), a move, and a placement in edit mode (`placeSound`); walls keep theirs (upgrade when bought, `sfx_place` otherwise, which has no file).
- **Credits** (credits.js): the Audio section adds "Menu Music: 'Bomboclat Wallahi' by TR3N TEN (Produced by Tren Tenovic)."
- **Tiles blend into the grass** (scripts/draw-map-tiles.mjs): the playable tiles stay solid, and the checker now fades out over `BLEND` 1.1 tiles beyond them (distance to the nearest playable square, so the stepped edge rounds off, with a small noise wobble), only where the painting is grass (`grassScore`, smoothed at 1/4 size). All four maps redrawn; prepare-art rebuilt the game copies and detail pieces.
- **Real-resolution canvas** (new src/renderScale.js, main.js): the canvas is the 1280 x 720 view x `renderScale()` (the canvas's displayed size x `devicePixelRatio` / 1280, in 0.25 steps, 1 to `RENDER_SCALE_CAP` 2 on desktop / 1.5 on touch; always 1 on Low graphics). Every screen scene's camera zooms by it and centers on the view (`installViewCameras` patches `CameraManager.start`), so layouts keep their 1280 x 720 coordinates; `this.scale.width / height` reads in the screens became `VIEW` (AuthScene, BootScene, GameOverScene, HowToPlayScene, PauseScene, TitleScene, VersionScene, VisitHudScene, Modal, SettingsWindow). The map scenes work in canvas pixels, so only `camera.startZoom / minZoom / maxZoom` and `dragThresholdPx` are scaled (`zoomLimit`, `dragThreshold`), and what they hand the HUD is in view pixels (`buildingScreenAnchor`, `spawnMarkerScreen`, WaveMarkers' size and HUD test, GridOverlay's line width). `add.text` renders at the scale (`installSharpText`). A window resize or graphics change re-picks the scale live (`applyRenderScale`: map scenes keep their zoom per view pixel and their middle); text made at a lower scale stays as it is until its screen is rebuilt.
- **Full-detail map** (new src/mapDetail.js, src/objects/MapDetail.js, prepare-art): prepare-art also cuts each full-size map (6680 x 3768) into 4 x 2 pieces with a 2 px overlap, `public/assets/map-detail/<key>_<col>_<row>.webp` (10 MB for all four, not in the asset manifest). On desktop at High graphics, when a map pixel of the 2672 px picture would cover more than 1.15 canvas pixels, GameScene and VisitScene load the pieces in view of each time of day showing (none for a map hidden under an opaque one), draw them just above their picture and hide the soft picture once a full set is in. Unused pieces go after 15 s (at most 20 kept; ~12 MB of GPU memory each). Phones never load them.

## 0.9.2

The user's new map (forest and mountains, four times of day) on a 52 x 52 grid with its playable grass tiles drawn on, 8 new entrances, and a title-screen fix. Older saves move onto the new grid automatically (see below); a wave planned from an entrance the map no longer has is planned again.

### Changes
- **New map** (gridConfig.js): the user's paintings (upscaled_1795465442.zip: day / Dawn / Dusk / night, 6680 x 3768; the zip is kept in unused-assets/root/). Their grass is a rounded oval with a wooden bridge at each point. A 40 x 40 diamond's corners meet the four bridges (`BRIDGE_CORNERS` top 3327,585 / right 5615,1837 / bottom 3327,3090 / left 1065,1837: 4550 x 2505 px, 1.82 : 1, symmetric, so an even isometric grid) and `WORLD_SCALE` = 64 / 113.75 keeps tiles 64 px wide (64 x 35.2; the map is 3758 x 2120 world px). The grid carries on `GRID_EXTEND` 6 tiles past it on every side: `GRID_SIZE` 52, `GRID_CORNERS` extrapolated along the same bilinear fit, `TOWN_HALL_ANCHOR` (19, 19) -> (25, 25). `camera.minZoom` 0.35 -> 0.33 (fill: 0.34). `GRID_TINTS` re-sampled from the new tiled maps (they colour the solid ground under buildings and the dev grid).
- **Playable grass** (new src/mapGrass.js, `MAP.tiles`): only the grid tiles lying wholly on the painted grass are playable, measured on the day painting (at least 97% of 49 sample points on grass; the largest patch, holes filled, spurs removed): 1,943 tiles (was 1,600), out to the oval's rounded sides, while the grid's corners (over the bridges and scenery) aren't. Placement, decor (`DECOR.tufts` 80 -> 100, the same density) and the dev grid (GridOverlay draws only playable tiles) follow it; pathfinding ignores it, so enemies still walk in off the grass. Tests: the mechanics tests' hall is pinned at (19, 19) (`TEST_TOWN_HALL` in tests/helpers.js).
- **Tiles drawn on** (scripts/draw-map-tiles.mjs): the paintings' grass is plain, so the tiles are its own colour 10% lighter / darker (`TILE_CONTRAST`, the same on all four maps; measuring the paintings' texture gave 0.06-0.29). The user asked for whole, equal tiles and nothing over the scenery: tiles are drawn on exactly the playable tiles (src/mapGrass.js; each tile's coverage from 2 x 2 subsamples, so the stepped edge is crisp), with no fades, rounding or blends; everywhere else the painting is untouched. The script's `[DAY]` argument is gone. The full-size tiled maps (6680 x 3768) are now the map sources, `art-source/map/game_map_grid*.webp` (prepare-art reads WebP for art-source/map, decoded with sharp); the half-size PNGs and art-source/map/full-size/ are gone. The game still ships them 2672 wide.
- **8 entrances** (gridConfig.js `PATHS`, waves.js `PATHS`): `top`, `right`, `bottom`, `left` over the wooden bridges, `cave` out of the cave (top right), `stairsRight` up the mountain stairs, `stoneBridge` over the stone arch bridge, `stairsLeft` down the forest stairs; enemies appear 12-16 tiles of walking back (behind the bridges, at the cave's mouth, past the stone bridge, on the stairs) and walk the paths' bends; the cave, stairs and stone bridge reach the oval's rounded sides first, so their routes cross that plain grass to the grid. `rules.entrancesByHall` 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, then 8 from VH13. `PER_ROW` per entrance.

- **Older saves** (save.js `migrateGrid`; saves now store `grid: 52`): a `grid: 40` save (v0.9.0-0.9.1) moves every building +6, +6 (`GRID_40`); a save with no `grid` (32 x 31, before v0.9.0) moves by the hall's shift (+8, +10). Then any building or wall that isn't on the playable grass (the old grids' corners lie over today's scenery) moves to the nearest free grass spot (`onGrass`, a ring search). Own saves, cloud saves and visited villages all load through it.

### Bug Fixes
- **A player's card kept reopening** (TitleScene `init`): Phaser keeps a scene's last start data when it's started again without any, so after a visit (`reopenPlayer` / `reopenFrom` / `reopenBase`) every later Quit to Title, How to Play Back or Game Over reopened that player's card. The one-time fields (`justLoggedIn`, `reopen*`, `notice`) are now cleared once read; `offline` stays.

## 0.9.1

Diddypults merge into the Diddy Trebuchet (Barrel Burst), and the F.L.O.C.K Mothership stands centered on its tile. Saves load as they are.

### New Features
- **Diddy Trebuchet** (`CONFIG.merges.catapult`, new src/logic/barrelBurst.js): two Level 5 Diddypults merge (170,000 gold: the Diddypult's own last upgrade, like every merge; the brief asked 200,000 + 3,500 Burgers; x2 health and damage, impact **and** pool (`catapultPool` now multiplies its dps by the merge's `damageMult`), `fireIntervalMult` 1, +0.5 range; art `bld_catapult_merged`, the user's "Merged Diddypult building image v2", `art.scale` 1.3, `art.ground` 0.25: 94 x 88 px against a Level 5's 72 x 72 at zoom 1.3, inside its 2 x 2 tile's outline; muzzle `MERGED_MUZZLE.bld_catapult_merged` 0.31 / 0.8, the barrel in its arm; ability icon `ui_ability_barrel_burst`, the user's picture, with a drawn stand-in in MergeIcons.js). **Barrel Burst** (`barrelBurst: { jugs: 4, distance: 2, delay: 0.4, mult: 0.5, poolRadius: 1 }`): every shot is a giant barrel (`p.barrel`, `barrelFor`; ProjectileView draws a wooden barrel made in code, `proj_barrel`, 34 px, spinning 0.07 rad per frame). Where it lands, its pool appears with `group` = the barrel's id, then `burstBarrel` throws the jugs to `jugSpots` (on the grid's diagonals, a + on screen; evenly spread for 6; pulled back toward the impact if off the map picture) into `state.jugs`; `stepJugs` (simulate.js, after `stepPools`) lands them `delay` s later: each is an `applySplash` of radius `poolRadius` for `mult` x a normal barrel's hit (not a Big Jug's; Splash Zone's `poolBonus` is its only perk, so Hangover, Concussion and Pressure Cap never come from jugs) and a pool with the barrel's pool numbers (Toxic Fumes included) at `poolRadius`, in the same group, its tick synced to the barrel's pool. **Pools don't stack within a group:** `stepPools` keeps a per-call set of `group|enemy`, so an enemy in several of one barrel's pools takes one pool's damage per tick (other pools still stack as before). Boulder shots return before `fireDefense`, so they never burst. Mastery (1,200 / 2,000 / 3,000 Burgers, RV Lab 3 / 4 / 5): More Jugs (`barrelJugs: 6`), Wide Spray (`jugDistance: 3`, `jugPoolRadius: 1.25`), Tar Pit (`tarSlow: 0.6`, `tarSeconds: 10` on the barrel's own pool: `tarPool`). `state.jugs` isn't saved (GameState `jugs`, cleared at wave end). GameScene: `barrelBurst` breaks the barrel into 10 tumbling wooden planks and lobs a small oil jug to each spot over `delay` (shorter at 2x / 4x); a `splash` of kind `jug` draws an oily ring and a soft thud. Checked in a running game: the greyed "Merge · Needs Level 5" on a Level 3, a merge through `GameState.mergeBuilding`, the barrel's lob, planks, jugs and 5 pools.

### Changes
- **F.L.O.C.K Mothership on its tile, F.L.O.C.K Towers smaller:** the Mothership stands by its base's side corners (`CONFIG.merges.flock.art.ground` 0.16: a diamond whose corners are 16% of the way up the picture and span its full width) on the tile's center, its base 1.02 tiles wide, the corners on the tile's edge (the user's pick of three; fitting inside the outline would have needed it smaller than a Level 10 F.L.O.C.K Tower, which itself covers its one-tile outline). The user then found a Level 10 F.L.O.C.K Tower looked bigger than it, so BuildingView `SPRITE_SCALE.flock` 1.15 -> 0.9 (every level, 22% smaller) and the Mothership's `art.scale` 1.2 -> 1.15 (its size unchanged: 0.9 x 1.15). At zoom 2: Mothership 66 x 95 px, Level 10 F.L.O.C.K Tower 57 x 87.
- **Grass tufts** (new src/logic/decor.js, src/objects/Ground.js `GrassTufts`; the user's "Isometric Grass Tile Image" as `art-source/decor/deco_grass.png`, prepare-art rule `/^deco_/` 128 px, a 6 KB core image): `DECOR.tufts` 80 tufts on random tiles of the field (not its outermost ring), each 0.72-1 x 90% of a tile wide, randomly flipped, standing on the tile's center (origin 0.5 / 0.7), depth -8800 (over the map and plots, under everything else), tinted with the time of day (`scene.ambientTint`). Purely visual: nothing reads them. Where they grow comes from the village's `decorSeed` (`grassSpots`, mulberry32), a new save field (`validDecorSeed`; made at random for a new village, and for an older save on load, then saved), so the owner and visitors see the same tufts. A tuft whose tile a building or wall covers (`coveredTiles`, from GameScene's `layoutList`, so edit-mode drafts count) is hidden, and shows again if the building moves away. VisitScene draws them too.
- **Solid ground under buildings** (Ground.js `drawGroundPlots`, GameScene `drawPlots`, VisitScene): every building's and wall's tiles are filled with solid grass (was a faint dirt tint, not under walls), so the map's checker doesn't show under them; the colour is the map's own grass for the time of day (`groundColor`: the middle of `GRID_TINTS` light / dark, blended like the maps by `overlayColors`), redrawn when it changes. The light rim round each building's plot stays (not walls). Visits get them too (day colour).
- **7 entrances** (the user's call): the left waterfall corner (`left`) is gone from gridConfig.js `PATHS`, waves.js `PATHS` and `PER_ROW`; the pillar path beside it (`upperLeft`) already brings enemies in there. `rules.entrancesByHall` is now 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, then 7 from Village Hall 13 (still every entrance from VH13). A save whose planned wave names an entrance the map no longer has (`left`) loads with `wavePlan: null` and plans it again (save.js `parseSave`; `validateSave` would otherwise refuse the whole save).
- Merge texts drop a leading "The" (`plainName` in merge.js: "Tap another Level 5 Diddypult to merge"); How to Play's merging line names each type's top level when it isn't 10 ("top-level (Level 10; Diddypults Level 5)").

## 0.9.0

The new 40 x 40 map (four times of day) with its tiles drawn on the game's grid, and enemies from 8 entrances. Older saves and online villages are moved onto the new grid when they load.

### New Features
- **The 40 x 40 map** (new src/gridConfig.js; mapTiles.js builds `MAP` from it). The user's paintings (6688 x 3764, day / dawn / dusk / night) are drawn at `WORLD_SCALE` 0.5305 (3548 x 1997 world px), so the nominal tile stays 64 px wide (64 x 31.3). The painted grass diamond is a skewed quadrilateral, so logic/iso.js maps the grid onto its four measured corners (`GRID_CORNERS`) with a bilinear fit (`gridToScreen` / exact inverse `screenToGrid`, `gridJacobian`; range circles are sized to the tiles where they stand, `rangeEllipse(r, gx, gy)`). Every tile of the diamond is grass. The Village Hall anchor moves to (19, 19) and the starter base sits around it (tutorial.js `STARTER_BASE`, relative to the hall).
- **Tiles drawn on the maps** (new scripts/draw-map-tiles.mjs): the painted checker didn't follow any regular grid (its squares were bigger than a tile and drifted), so buildings never lined up with it. The script replaces the grass inside the diamond with a light / dark checker on the exact game grid. Every colour comes from the painting: the grass colour at each spot is the painting's own grass there, smoothed (a normalized blur of its grass pixels, about a tile wide: its light and colour without its checker), and the tiles are that colour lighter / darker by the map's own checker contrast. The field has a soft border: corners rounded (`CORNER_R` 3 tiles), the tiles fading into plain grass over the outer tile along a wavy line (grid-space noise), a rounded fade around every path's mouth (`MOUTH_R`), and at the four paths whose dirt runs onto the grass the grass wears into the painted dirt along a wavy, soft line (`WEAR`; dirt and grass shadow only, never grey stone or the crystals; decided on the day painting for all four maps so they match). The new grass blends into the painting just outside the field, where its grass is smooth, and what's painted over the edge (bushes, stones, pillars, dirt) keeps its exact outline (a per-pixel "not grass" score near solid shapes; stray shadow specks are painted over). The painted dirt is never redrawn. Only the picture changes: every tile can still be built on. The tiles are baked into the map pictures: the game only shows the images (nothing is drawn at run time). Full-size results in art-source/map/full-size/ (webp), the game's sources art-source/map/game_map_grid*.png (3344 wide), shipped by prepare-art at 2672 wide. Checked in game with the dev grid (G): its lines fall on the drawn tile edges everywhere.
- **8 entrances** (gridConfig.js `PATHS`, waves.js `PATHS`): `top`, `topRight` (the gate path), `right` (the right waterfall, no path), `bottom`, `bottomLeft` (the bridge), `left` (the left waterfall), `upperLeft` (the pillar path near the left corner) and `topLeft` (the path halfway along the top-left edge); never the lake on the bottom-right edge. Each has an `entrance` (0.6 tile onto the grass), an `edge` where its enemies appear (in the spawn fog, ~13 tiles of walking back along the dirt, like the old map's 10-14) and `via` bends (`MAP.spawnRoutes`) that ground troops walk in order before they pathfind (enemies.js `spawnEnemy`: `e.entry` then `e.route`), so they follow the gate path's bends and cross the bridge. Spawn fog and wave markers work at all 8 (`PER_ROW` per entrance; no marker touches the grass at any zoom).

### Changes
- **Entrances per Village Hall** (`rules.entrancesByHall`: 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8 from VH13; waves.js `entrancesForHall`, `waveComposition(n).spawnPaths`): each wave picks 1 up to that many at random (`planPaths`; it used to be up to the base wave's count + 1, out of 4). The scripted waves' `spawnPaths` and `ENDLESS_WAVES_PER_EXTRA_PATH` are gone. Wave 1 still comes from the top. A saved wave plan with the old names (`right`, `left`...) is still valid.
- **Old saves** (save.js `migrateGrid`, save field `grid: 40`): a save without `grid` comes from the 32 x 31 map; every building moves by the hall's shift (+2, +4), so the layout keeps its shape and the old map fits well inside the new one. Visited and leaderboard villages go through the same `parseSave`. The server doesn't check positions, so there's no migration to run.
- **Camera:** `camera.minZoom` 0.5 -> 0.35, so the whole map and every entrance fit on screen (GameScene `minZoom` keeps the screen filled: 0.36 at 1280 x 720).
- The debug grid (src/objects/GridOverlay.js, G) only exists in dev builds: in the game G is the Encore hotkey.

### Bug Fixes
- **F.L.O.C.K Mothership tiny:** `CONFIG.merges.flock.art.scale` 0.7 -> 1.2. v0.8.8's 0.7 (to show the tile's outline) drew it smaller than the F.L.O.C.K Towers it's merged from, which are already wider than their one tile, so no size is both bigger and inside the outline. Both pictures are the same shape (cropped to their full width); at 1.2 it's 83 x 120 px at zoom 1.8 against a Level 6 one's 69 x 105 (corrected in 0.9.1: the F.L.O.C.K Tower's top level is 10, not 6).

## 0.8.12

A greyed Merge button shows which buildings can merge, and the KSI Frost Fortress stands centered on its tile. Saves load as they are.

### Changes
- **Greyed Merge preview** (merge.js `checkMerge`, UIScene, Button.js): `checkMerge` returns a new `preview` flag (a type in `CONFIG.merges`, not merged, not destroyed, below `maxLevel`; `show` is unchanged and still means the real Merge at max level). `mergeButtonState` passes it on with `top`. The info panel then shares the Upgrade row with a 118 px `mergePreview` button on its right (Upgrade narrows to fit), and the quick bar adds a compact one (104 px, or wider if its text needs it) right after Upgrade. Both are disabled, labelled "Merge" with "Needs Level N", in a dimmed gold (`MERGE_PREVIEW_DIM` over `MERGE_COLOR`). A tap shows "Upgrade to Level N, then merge two into one stronger building." in the banner (`mergePreviewTip`), through a new Button option `onDisabledClick` (a disabled button used to ignore taps). Not on non-mergeable types, walls, merged or destroyed buildings; at max level Merge still takes the Upgrade button's place. How to Play's merging line mentions it.

### Bug Fixes
- **KSI Frost Fortress sat off its tile:** 0.8.11 put its picture's bottom 40% of the way from the footprint's center to its front corner (12.8 px below the center at zoom 1; a Level 10 KSI's is 24.6), checked only against the front half of the plot rim. Its base is a round ice mound, widest 15-20% of the way up the picture, so that pushed the widest part ~18 px behind the tile's center line and over the tiles behind and beside it. `art.ground` now means what `GROUND_SHARE` does for the altars: the share of the picture's height (from its bottom) where its base's side corners meet the ground, placed on the footprint's center (BuildingView `sync`). The Frost Fortress uses 0.18 at `art.scale` 1.35 (was 1.45): its bottom lands 28 px below the center (Level 10: 25), it's 12% taller and 8% wider than Level 10 (106 x 158 vs 98 x 141 px), and its base's sides stop 6 px inside the outline's side corners. Like the normal KSI Tower's, its round base still covers the outline's front edges (the art's base isn't diamond-shaped).

## 0.8.11

KSI Towers merge into the KSI Frost Fortress (Shatter). Saves load as they are.

### New Features
- **KSI Frost Fortress** (`CONFIG.merges.ksi`, new src/logic/shatter.js): two Level 10 KSI Towers merge (120,000 gold + 3,000 Burgers; x2 health and damage, `fireIntervalMult` 1, +0.5 range; art `bld_ksi_merged`, the user's "Merged KSI Tower Image", `art.scale` 1.45 with `art.ground` 0.4 (see Changes); muzzle `MERGED_MUZZLE.bld_ksi_merged` = the right-hand Prime bottle, 0.68 / 0.84). **Shatter** (`shatter: { radius: 1.5, mult: 1 }`): its bottles carry `p.shatter` (combat.js `fireDefense`, `shatterFor`), and every enemy they chill is marked (`landSplash` -> `markShatter`: `e.shatter`, `e.shatterT` = the chill's seconds; Avalanche bounces carry it too). A marked enemy that dies before the mark runs out, whatever kills it, is queued by `damageEnemy` (`queueShatter` -> `state.shatters`) and bursts on the next `stepShatters` (simulate.js, after `stepEnemyStatus`): every enemy within `radius` (ground and air, not burrowed) takes `mult` x one of its bottles (`areaDamage`, source `shatter`). A shard kill on another marked enemy queues that one (a chain, one step per link). Mastery (1,200 / 2,000 / 3,000 Burgers, RV Lab 3 / 4 / 5): Bigger Burst (`shatterRadiusAdd: 0.5`), Sharp Shards (`shatterMult: 1.5`), Splinter (`shatterChill`: shards chill with the tower's own chill and mark what they hit). No slow, freeze, ice patch, blizzard, splash or bounce added (its perks have those). `state.shatters` and the marks aren't saved (cleared at wave end; GameState `shatters`). GameScene's `enemyShattered`: an icy ring over the burst's reach, nine ice shards flying out, "SHATTER!" (at most every `SHATTER_TAG_MS` 350 ms) and `sfx_spell_freeze` (capped, 40%); shard damage shows as small icy-blue numbers. Ability icon `ui_ability_shatter`: the user's painted shattering-ice icon (`art-source/ui/ui_ability_shatter.png`, prepare-art 191 x 192 webp); MergeIcons.js also has a drawn stand-in (a cracking ice crystal) for when it's missing. Checked in a running game (a pack of grunts: 4 bursts, all 6 down; each shard hit = 382, a merged Level 10 bottle).

### Changes
- **Merged pictures can stand further back on their plot** (`CONFIG.merges[type].art.ground`, BuildingView `sync`): the picture's bottom goes that share of the way from the footprint's center to its front corner instead of at the Level 10 picture's spot (`min(1, k)`). Used by the KSI Frost Fortress (0.4): its wide icy base is drawn at the very bottom of the picture, and at the Level 10 spot (0.61) it covered the tile's outline even when smaller than a Level 10 KSI Tower. Measured on the trimmed picture against the plot rim (GameScene `drawPlots`, inset 0.08 tile, lower half): at `art.scale` 1.45 it uses 95% of the rim and stands 20% taller and 16% wider than Level 10 (114 x 169 vs 98 x 141 px at zoom 1). The normal KSI Tower keeps its size (`SPRITE_SCALE.ksi` 0.62).

## 0.8.10

A smaller Harpoon Ballista. Saves load as they are.

### Changes
- **Harpoon Ballista smaller:** `CONFIG.merges.spear.art.scale` 1.15 -> 1.05, so its base sits inside its 2x2 tile and the plot's rim (GameScene `drawPlots`) shows around it on every side (at 1.15 the front corner and edges were covered).

## 0.8.9

4x wave speed. Saves and settings load as they are.

### Changes
- **4x wave speed** (src/logic/fastForward.js, UIScene `toggleFast` / `styleFast`): the 2x toggle is now a three-step button, `WAVE_SPEEDS` [1, 2, 4]: each press (or T) goes off -> 2x -> 4x -> off (`nextWaveSpeed`). At 4x GameScene runs the same capped step four times a frame during a wave (`stepsPerFrame` returns the speed), so the wave plays out exactly as at 1x (tests/fastForward.test.js: same result in a quarter of the frames); between waves it's still 1x. The button reads "2x" (grey when off, orange with a pulsing ring at 2x) and "4x" (red, faster pulse). New `getWaveSpeed` / `setWaveSpeed` / `toWaveSpeed`; `isFastForward` / `setFastForward` / `FAST_FACTOR` (2) kept. Settings: `fast` in ibtd.settings is `true` for 2x (as before, so a 0.8.8 setting loads as 2x) and `4` for 4x (save.js `loadWaveSpeed`, `saveFastSetting(storage, speed)`; `loadFastSetting` = speed > 1); `saveGraphicsSetting` and `saveSettings` keep it. How to Play explains the three steps.

## 0.8.8

A smaller F.L.O.C.K Mothership. Saves load as they are.

### Changes
- **Presentation** (docs only): `docs/presentation/Italian_Brainrot_TD_v0.8.8.pptx` replaces the v0.8.6 deck. The last slide has all 24 enemies as cut-outs behind its panel (now 80% opaque) and around the app icon; every screenshot and app icon is clipped to rounded corners matching its frame (slide 2's icon now sits inside its ring); the title slide says v0.8.8. POWERPOINT_BRIEF.md matches. (The game's own icons already had smooth rounded corners: favicon-32/192 and icon-512 have anti-aliased transparent corners; apple-touch-icon and icon-maskable stay full-bleed, as iOS and Android round them.)
- **F.L.O.C.K Mothership smaller:** `CONFIG.merges.flock.art.scale` 1.25 -> 0.7, so its base fits inside its 1x1 tile and the plot's rim (GameScene `drawPlots`) shows around it. On a 1x1 tile even the Level 10 F.L.O.C.K Tower (`SPRITE_SCALE.flock` 1.15) covers its rim, so the Mothership is now drawn a little smaller than it. `standInScale` (unused: the picture exists) stays 1.25. ZapFx's emitter follows the picture's top, so the zaps still leave from it.

## 0.8.7

Shots leave merged defenses and the Hatsune Queen's crossbow from the right spot, and a smaller Harpoon Ballista. Saves load as they are.

### Changes
- **Harpoon Ballista smaller:** `CONFIG.merges.spear.art.scale` 1.25 -> 1.15.

### Bug Fixes
- **Merged defenses' shots left from the wrong spot:** ProjectileView placed every tower's shot at its kind's `MUZZLE` share of the picture's height over its center, which didn't fit the merged pictures (the Mega Cannon's barrel mouth is off to one side, the Missile Silo's nose is up front, Gandolf the Grand's staff is on top), and line shots (the Harpoon Ballista's spears) ignored the muzzle and flew 30 px over the footprint's center from the start. New `MERGED_MUZZLE` in BuildingView.js gives the muzzle on each merged picture, per facing (x = share of the width from the left, y = share of the height from the bottom; mirrored if the sprite is flipped), and `BuildingView.muzzlePoint()` turns it into screen px. ProjectileView's `launchOffset` uses it first (`fromMuzzle`); a line shot from a muzzle starts there and settles to its flight height over its first `LINE_BLEND` (1.2) tiles. HarpoonFx's chain and NetFx's Sky Net rocket start from it too. Checked in a running game: the first frame of every merged shot sits on its muzzle (the mortar's 6 px is its arc).
- **Hatsune Queen's bolts left from her waist:** HeroView drew them from her ground spot, `BOLT_LIFT` (34 px) up. New `HeroView.crossbowTip`: from `CROSSBOW_TIP` ({ x: 0.37, y: 0.79 }) of her shooting picture (`hero_queen_attack`, sized by `QUEEN_VIEW.height.attack`), on the side of her target; the side offset blends away as the bolt homes in. Checked in a running game: a bolt's first frame is 21 px to the side and 52 px over her feet, the crossbow's tip, mirrored when she aims left.

## 0.8.6

The Harpoon Ballista's own picture, and an updated presentation. Saves load as they are.

### Changes
- **Harpoon Ballista art:** the user's four facing pictures (`Spear_Thrower_Merged.zip`, now in unused-assets/root/) are `art-source/buildings/bld_spear_merged_dl/_dr/_ul/_ur.png` (new prepare-art rule `bld_spear_merged_(dl|dr|ul|ur)`: one shared 384 px box, 384 x 512 webp). `CONFIG.merges.spear.art` is now `{ key: 'bld_spear_merged_dl', facings: { dl, dr, ul, ur }, scale: 1.25 }`, so BuildingView turns it toward its target and looks around when idle like the Mega Cannon, and the gold-glow stand-in (the Level 10 Spear Thrower drawn 1.25x) is gone. The What's New entry "Spear Throwers can merge" (0.8.3) now shows it (`icon: { texture: 'bld_spear_merged_dl' }`, was the Level 10 picture). Windows (merge window, Info, How to Play) show the down-left picture. The old `bld_spear_merged` key was never drawn (no file), so nothing else changes.
- **Presentation:** `docs/presentation/Italian_Brainrot_TD_v0.8.6.pptx` replaces the v0.8.3 deck: the Harpoon Ballista's new picture and all seven painted ability icons (in gold boxes) on the merging slide, the new gear badge on the Mastery slide, the armor shield on Bri Bri Bicus Dicus's card, and Brady Messick credited as the game's creator (title slide, "Created by Brady Messick." team slide: the game concept, the design and every part of the game; art credit shared with Cole Martin; speaker notes to match). docs/POWERPOINT_BRIEF.md matches.

## 0.8.5

Player cards, the leaderboard and Find Players all show the same, per-village numbers; a tesla-style Triple Zap; painted merged ability icons, a new merge gear and an armor shield. **Database:** run `supabase/migration-2026-11-23-village-ranks.sql` (after the 0.8.4 leaderboard fix). Saves load as they are.

### Changes
- **Painted icons** (the user's art): the 7 merged ability icons `art-source/ui/ui_ability_rolling_thunder / ballista_bolt / triple_strike / sky_net / shall_not_pass / triple_zap / reel_in.png` (new prepare-art rule `ui_ability_*`: 192 px box, trimmed), shown by MergeIcons.js `abilityIcon` inside its gold box instead of the drawn symbols (which stay as the fallback); a new `ui_merge_gear.png` (same key and size, the old one is `unused-assets/root/Gear Icon Image.png`); and the armor shield `ui_armor_shield.png` (`TEX.armorShield`, 64 px), drawn by HealthBar.js `armorShield()` past the right end of an armored enemy's health bar (Bri Bri Bicus Dicus) while its armor holds, at 1.75x the bar's height, instead of the drawn kite (kept as the fallback).
- **Triple Zap look** (new src/objects/ZapFx.js; GameScene's `flockZap` handler): the zaps were drawn once as a jagged, zigzag bolt (13 px jitter per segment) that faded in place. Now each is a tesla-style beam redrawn every frame for `LIFE_MS` (350 ms): a straight glow / beam / white core from the tower's emitter (10 px under the top of its picture) to the target's body, two thin crackle arcs re-randomized every frame (pinned to the beam at both ends), a spark burst on the target and a glowing orb on the emitter; it follows a moving target and fades over the last 45%. Low graphics: the beam only. The zap logic was checked in a running game (every ~1 s, the 3 closest enemies within 5.5 tiles, ground and air, 60 x its own mark = 84 each at Level 10; enemies past 5.5 tiles untouched) and is unchanged.

### Bug Fixes
- **Card rank didn't match the leaderboard** (`get_player_profile`, PlayerCardWindow.js): the card's rank counted players with a higher all-time best wave (`player_stats`), while the leaderboard ranks villages, so clicking a row could open a card with another rank. `rank` is now the board rank of the player's best village (the same `rank() over (order by best_wave desc, best_wave_at asc nulls last)` as `get_village_leaderboard`); "Furthest wave" / "Village Hall" are their villages' best (`max(bases.best_wave)` / `max(bases.town_hall)`; the all-time stats only with no villages left, so a deleted village no longer shows); each village in `bases` carries its own board `rank` and they're listed in board order. The card shows `#rank` on every village row, labels the tile "Best rank", and marks the village it was opened for: `get_village_leaderboard` returns `base_id` (only for villages whose name it shows: public or your own), LeaderboardWindow passes it (`onOpenPlayer(username, baseId)` -> TitleScene `openPlayerCard(username, baseId)` -> `focusBaseId`), and Back from a visit reopens the card on the village visited (`reopenBase`). `search_players` uses the same village numbers (a `lateral` max over the player's villages). LocalBackend matches (`villageOrder`).
- **Village Hall shown as 11:** databases that ran the 0.8 code before the 0.8.4 leaderboard fix stored `bases.town_hall` (and `player_stats.best_town_hall`) capped at 11; a village was only corrected on its next save. The migration reads each village's level from its save once, with the tables' triggers off (`disable trigger user`), so no wave counting runs and no village revision moves (open games keep saving), then raises each player's best to their villages'.
- **SQL files in step:** spam-guard, leaderboard-fix, village-ranks and schema.sql now all define the same, newest `get_village_leaderboard` (dropping both older signatures first), `get_player_profile` and `search_players`, so re-running any of them can't fail on a changed return type or undo another; migration-2026-11-21-player-profiles.sql is marked superseded. Checked in PGlite from the v0.7.1 schema through all three migrations, re-runs in any order, and a fresh project.

## 0.8.4

The leaderboard works again on databases that skipped the v0.8 migration, a "Something went wrong" window instead of a frozen screen, friendly server errors, and a slightly smaller Mega Cannon. **Database:** run `supabase/migration-2026-11-23-leaderboard-fix.sql` (the game falls back to the per-player leaderboard until then). Saves load as they are.

### Changes
- **Crash window** (new src/objects/CrashOverlay.js, installed in main.js): an error inside a frame stops Phaser's loop (RequestAnimationFrame never schedules the next step), which froze the screen. `installCrashGuard` listens for window `error`, waits `CRASH_CHECK_MS` (1.5 s; longer while the tab is hidden) and, if `game.loop.frame` hasn't moved, shows a DOM window in the game's style (slate header, stone body, red message): Keep Playing (`loop.sleep()` + `loop.wake()`: the loop restarts, the broken frame is skipped) and Reload. Errors that don't stop the loop are only logged. `crashMessage` never shows stack traces or code words.
- **Friendly server errors** (supabaseBackend.js `friendlyError`): "column / relation / function ... does not exist" reads "This isn’t available on the server yet. Try again later."; any other database error with a Postgres SQLSTATE or PostgREST code (except P0001, which our functions raise with player-facing text) reads "Something went wrong on the server. Try again in a moment." (details to the console). The Profile window's rank says "Unavailable" when online but the server didn't answer (was "Offline").
- **Mega Cannon smaller:** `CONFIG.merges.cannon.art.scale` (and `standInScale`) 1.15 -> 1.08.

### Bug Fixes
- **Leaderboard: "column b.best_wave_at does not exist"**: the paged `get_village_leaderboard` (0.8.3, migration-2026-11-22-spam-guard.sql) reads `bases.best_wave_at`, added by migration-2026-11-22-v0.8.sql; a database that never ran that one got a leaderboard that failed with the raw SQL error. New `supabase/migration-2026-11-23-leaderboard-fix.sql` has everything the v0.8 migration does (the `best_wave_at` column filled in from `updated_at`, its index, the other check_base columns if missing, check_base / keep_bests with Village Hall caps of 15 and their triggers) plus `rate_limits` / `rate_limit_hit` and the paged leaderboard, so it works whichever ran before; safe to re-run. migration-2026-11-22-v0.8.sql no longer creates the old one-argument `get_village_leaderboard` (it drops it): next to the paged one it made calls ambiguous. In the game, `isServerSetupError` (paging.js: PGRST202, 42703, 42P01, 42883) sends the leaderboard to the per-player `get_leaderboard` instead of failing. Checked in PGlite from the v0.7.1 schema: reproduced, fixed, saves and Village Hall 15 go through, any order of the three migrations, and a fresh project.

## 0.8.3

Spear Throwers mergeable into the Harpoon Ballista (Reel In), the F.L.O.C.K Mothership's own picture, new achievement sounds, a fix for visits getting stuck, no more free path reset after merging, a cleaner edit mode, audio and asset credits, a smaller Gandolf the Grand and smaller F.L.O.C.K Towers, spam guards on log in and player search, and pages on the leaderboard and Find Players. **Database:** run `supabase/migration-2026-11-22-spam-guard.sql` (the game works without it, with only its own guards). Saves load as they are (an unused free reset in an older save is dropped).

### New Features
- **Harpoon Ballista** (`CONFIG.merges.spear`, new src/logic/harpoon.js, chain drawn by new src/objects/HarpoonFx.js): two Level 10 Spear Throwers merge (280,000 gold + 3,000 Burgers; x2 health and damage, `fireIntervalMult` 1, +0.5 range; stand-in art: the Level 10 picture drawn 1.25x with the gold glow until `bld_spear_merged` exists). **Reel In** (`harpoon: { every: 3, pull: 3, pullSeconds: 0.4, bossSlow: 0.5, bossSlowSeconds: 2, dragRadius: 0.6 }`): combat.js `shoot` counts throws (`b.harpoonCount`, `harpoonDue`); every 3rd is thrown by `throwHarpoons` at the toughest valid target (highest current hp, ground or air) as a normal merged spear line carrying `p.harpoon`. When that line hits its target, `hookEnemy` drags it `pull` tiles opposite its heading (`-e.vx/-e.vy`; away from the tower when still): `e.reelT/reelLeft/reelDx/reelDy`, stepped by `stepHarpoons` (after `stepFlockZaps` in simulate.js) with motion.js `knockback` for ground enemies (stops at walls and buildings, which ends the drag) and `moveToward` for flyers. The hooked enemy is held for `pullSeconds` (`applyStun`, so a Quandale dash ends with no impact). Bosses get `applySlow(0.5, 2)` instead. Emits `harpoonHit` { sourceId, targetId, x, y, boss }; GameScene floats "REELED IN!" / "SLOWED" with `sfx_catapult_impact` (capped, 60%), and HarpoonFx draws a chain from the tower's top to the enemy while it's dragged. Mastery (1,200 / 2,000 / 3,000 Burgers, RV Lab 3 / 4 / 5): Longer Chain (`harpoonPullAdd: 2`), Dragnet (`harpoonDrag: 0.25`: enemies within 0.6 tiles of the dragged one take 25% of the harpoon's hit, once per harpoon each), Double Hook (`harpoonHooks: 2`). No pierce, bleed, vulnerability, slow or stun added (the Spear Thrower's perks have those). Nothing is saved (enemies are cleared at wave end; `harpoonCount` isn't serialized). Ability icon `ui_ability_reel_in` (stand-in: a hook on a chain, MergeIcons.js).

### Changes
- **New merged F.L.O.C.K picture:** `art-source/buildings/bld_flock_merged.png` is the user's "F.L.O.C.K Tower Merge Image" (prepare-art: 384 x 558 webp). `art.scale` stays 1.25 (the stand-in's size), so the Mothership no longer uses the gold-glow stand-in. The What's New entry "F.L.O.C.K Towers can merge" (0.8.2) now shows it (`icon: { texture: 'bld_flock_merged' }`, was the Level 10 picture).
- **Achievement sounds:** `sfx_achievement.mp3` is the user's new "Achievement Unlocked Sound" (the unlock toast, UIScene `nextToast`); the old one moved to the new `sfx_achievement_claim.mp3` (`SFX.achievementClaim`), played by the Claim button in AchievementsWindow.js `claim` instead of `sfx_coin_collect` (which stays as the fallback if the file is missing).
- **No free path reset after merging:** merge.js `mergeBuildings` no longer sets `state.freeRespecs`; abilities.js `hasFreeRespec` and the free branch of `checkRespec` are gone (it always returns the normal `respecCost`, no `free` flag); GameState drops `freeRespecs` (constructor, `loadFromSave`, `respecPath`); the RV Lab reset button (AbilityWindow.js) is always the purple "Reset path · <price>" with the normal confirm text (no gold "Free Reset" / "From merging"). save.js no longer writes `freeRespecs` (`serializeFreeRespecs` / `deserializeFreeRespecs` removed from merge.js), but `validFreeRespecs` still checks it in older saves, so a v0.8.0-0.8.2 save that has it stays valid (and one with a bad list stays invalid); it's then ignored, so any unused free reset is dropped. Still save version 7.
- **Edit mode without perk pips:** new `GameScene.showPips()` (false in edit mode); BuildingView's label update leaves out the 5 perk pips and the Mastery stars when it's false (on every building, hovered and selected too), so the chip is sized as the level badge alone (plus the merge gear on merged buildings) and stays centered over the building. Health bars unchanged; nothing changes outside edit mode.
- **Gandolf the Grand smaller:** `CONFIG.merges.wizard.art.scale` 1.3 to 1.2 (other merged types unchanged).
- **Missile Silo bigger:** `CONFIG.merges.firework.art.scale` 1.22 to 1.32 (the stand-in scale is unchanged).
- **F.L.O.C.K Towers 10% smaller:** BuildingView.js `SPRITE_SCALE.flock` 1.28 to 1.15 (every level). The merged Mothership is drawn `CONFIG.merges.flock.art.scale` (1.25, unchanged) times that, so it shrank by the same 10%.
- **Credits sections:** src/credits.js now has `CREDITS_SECTIONS` (Team, with Brady Messick's fuller credit on two lines: a `role` can be a list of lines; Audio: Supercell and Pixabay sound effects; Assets: Supercell inspiration, ChatGPT AI-generated images; Font & Engine: the existing notes) and `CREDITS_DISCLAIMER` (Supercell's Fan Content Policy notice). SettingsWindow.js `buildCredits` draws each section under a small accent heading between faint rules, people in one shared name | role split, and the notice in small print at the bottom; `layoutCredits` shrinks the gaps, then the text, a step at a time if it would run past the window.
- **Paging** (new src/net/paging.js; LeaderboardWindow.js, PlayerSearchWindow.js; supabaseBackend / localBackend; SQL in migration-2026-11-22-spam-guard.sql and schema.sql). The leaderboard pages through every village, `LEADERBOARD_PAGE` (10) a page, with arrows beside the subtitle ("places 11-20"); your best village shows under the page when it isn't on it. Find Players asks the server for each page, `SEARCH_PAGE` (8), instead of 50 rows cut up in the game; Back / Next and "Page n", through the same spam guard as searching (`request()` with `wantPage`; paging uses the filters of the last search). Both ask for a page plus one row to know if there's a next page. Server: `get_village_leaderboard(lim, off)` returns `pos` (place in board order; `rank` stays the shown rank, shared by ties) and the villages at pos off + 1 .. off + lim (lim <= 100, off <= 10,000) plus the caller's best village; it's plpgsql now, 40 calls a minute (`rate_limit_hit('leaderboard')`). `search_players` gains `off` (<= 10,000). The old signatures are dropped (an older game still works: `off` defaults to 0). Game side: `backend.leaderboardPage(offset, limit)` -> `{ rows, mine, hasMore }` (`boardPage`); `searchPlayers({ ..., offset })`; until the migration runs, both fall back to the old calls (`isMissingFunction`: PGRST202) and cut the page in the game (the leaderboard then reaches place 100 at most). `backend.leaderboard(limit)` is unchanged (the Profile window's rank).
- **Spam guards** (new src/net/spamGuard.js, new supabase/migration-2026-11-22-spam-guard.sql, also in schema.sql). Game side: AuthScene waits after repeated failures (`createAuthGuard`: 3 free tries, then 5 / 10 / 20 / 40 / 60 s, cleared by a success; lost connections don't count) and allows one confirmation email per 30 s; PlayerSearchWindow runs one search at a time, `SEARCH_GAP_MS` (1,000) apart, merging presses in between into one search with the newest filters. Server side: `rate_limits` table (RLS on, no policies or grants) and `rate_limit_hit(act, max_calls, per_secs)` (security definer, not callable by players): `search_players` 20 / min, `get_player_profile` 40 / min, `get_player_base` 40 / min per player, then "Too many requests" (friendlyError: "Too many tries. Wait a minute and try again."). Those three are plpgsql and volatile now (they write the counter; supabase-js rpc posts them, so nothing changes in the game). `search_players` cuts `q` to 16 characters; `get_player_profile` returns null for a name over 16; `username_available` returns false for anything outside `^[A-Za-z0-9_]{3,16}$`. Reviewed and unchanged: no SQL is built from text, player text is drawn on the canvas (no HTML), inputs have `maxLength`, usernames are checked by `profiles_username_format`, and the game has no AI model to prompt-inject. Checked in PGlite (schema.sql + the migration, re-run, 20 checks) and in the browser.

### Bug Fixes
- **Find Players sort buttons past the edge** (PlayerSearchWindow.js `drawFilters`): three 128 px toggles from `left + 360` ended 32 px past the window's inner edge, so "Achievements" was cut off. They now share the room left of the row (`sortLeft` = left + 348 to the inner edge, about 121 px each, labels fitted). The 8 result rows are a little tighter (`ROW_H` 40 -> 38, `ROW_GAP` 4 -> 3) so the page arrows (now at H - 32) no longer cover the last row.
- **Fresh database setup failed** (supabase/schema.sql): `get_village_leaderboard` read `profiles.public_bases` before the file added that column, so running schema.sql on a new project stopped with "column p.public_bases does not exist". The column is now added right after the profiles table. Existing databases already have it.
- **Second visit stuck** (src/scenes/VisitScene.js, VisitHudScene.js): the VisitHudScene object lives on between visits, and VisitScene.create launches it and calls `setStatus('Loading village…')` before it has started again, so it set text on the last visit's destroyed `statusText` (`Cannot read properties of null (reading 'drawImage')`). The exception ended VisitScene.create, so the screen stayed stuck on every visit after the first (Visit / Visit Best Village after Back, and the village switcher's restart). VisitHudScene now forgets its texts and card on `shutdown` (and in `init`), and VisitScene only talks to the HUD once it's running (`hudReady()`: setStatus, showVillage, showBuilding, covers); the HUD shows the village's title itself if it arrived first.

## 0.8.2

Gandolf Towers back to 6 and mergeable into Gandolf the Grand (You Shall Not Pass), F.L.O.C.K Towers mergeable into the F.L.O.C.K Mothership (Triple Zap), a new Encore Cloak icon, heroes sleeping at their altars at night, a steadier gold Mastery column, and boxed ability icons. No database change; saves load as they are.

### New Features
- **Gandolf the Grand** (`CONFIG.merges.wizard`, new src/logic/wizardWall.js, drawn by new src/objects/WallFx.js): two Level 10 Gandolf Towers merge (307,200 gold + 3,000 Burgers; x2 health and damage, +0.5 range; art `bld_wizard_merged`, `art.scale` 1.3). **You Shall Not Pass:** every 10 s (`wall.every`), with a ground enemy in range, a wall 3 tiles long stands for 3 s across the way the biggest ground crowd in range is walking (the crowd's average `vx`/`vy`; toward the tower if it's standing still), 1 tile ahead of it and at least 1.5 tiles from the tower. Ground troops within 0.45 tiles of it are held (`applyStun`, 0.2 s renewed every step, so a Quandale dash ends there), bosses slowed 50%, flyers and burrowed tunnelers pass. Mastery: Wider Wall (+1.5 tiles, +1 s), Searing Ward (held enemies burn for 30% of his shot damage per second), Double Cast (a second wall the same distance behind the crowd). Walls live in `state.barriers` (not saved, cleared at wave end); `stepWizardWalls` runs after the Sky Nets in simulate.js. GameScene's `wallRaised` shows "YOU SHALL NOT PASS!" over the tower with a thump, a small shake and one of Gandolf's voice lines.

- **F.L.O.C.K Mothership** (`CONFIG.merges.flock`, new src/logic/flockZap.js): two Level 10 F.L.O.C.K Towers merge (150,000 gold + 3,000 Burgers; x2 health, +0.5 range, marks +5% via `markAdd` in flock.js; stand-in art: the Level 10 picture drawn 1.25x with the gold glow until `bld_flock_merged` exists). **Triple Zap:** every 1 s it zaps the 3 closest enemies within 5.5 tiles (its own zap range, shorter than its marking), ground and air, 60 damage each (a normal hit, so its mark and armor apply). No zaps while silenced by John Pork or stunned. Mastery: Fourth Bolt (4 targets), Overcharge (x1.5 on enemies under half health), EMP Pulse (every 12 s stuns everything in zap range 0.75 s; bosses slowed 50%). `stepFlockZaps` runs after the walls in simulate.js; GameScene's `flockZap` draws a jagged blue bolt to each target (gone in about 0.3 s) with `sfx_spell_lightning` at 30%, and `flockEmp` an "EMP!" ring. `fightStats` reports its zaps (the merge window shows "- -> 3 x 60"); its Stats tab shows its range / mark bonus with the merge and a zap bar, and merges may set their own `description` for the Info tab. Ability icon `ui_ability_triple_zap` (stand-in: three bolts).

### Changes
- **Heroes sleep at night** (just for looks; hero.js `bedtime` / `restAtNight` / `wakeFromRest`, used by both heroes): when it's dark (`isDark(state.clock)`) and no raid is on or counting down (`isWaveInProgress`), a hero with nothing to do walks home to its altar's center (roam speed; snapped there after 20 s if it can't reach) and lies down (`h.resting`, not saved): HeroView shows the sleeping pose, "z Z" and the Brisket King's snoring, and the Hero tab says "Sleeping (night)". No healing, no timer. A raid's countdown (or daylight) gets it up with a 0.8 s wake-up (`heroWaking` / `queenWaking` with `night: true`). A healing nap that ends at night goes straight into night rest.
- **Encore Cloak icon:** the user's cloak picture as `art-source/ui/ui_encore_ready.png` (the key EncoreIcon.js already used; prepare-art rule width 192). It's loaded at boot, so the drawn teal music-note disc is now only a fallback; the icon over her is 32 px wide (was 28).
- **RV Lab Mastery column** (AbilityWindow.js): the outline is steady (v0.8.1's pulse removed); every tier name and status line is in gold tones (`MASTERY_INK`), available tiers get a gold outline instead of green, and the hover tint is gold.
- **Merged ability icons** (src/objects/MergeIcons.js `abilityIcon`): a glossy gold rounded box (`drawGlossy`) instead of a disc, with the art or the drawn symbol inside; bigger everywhere (building panel 40 -> 56 px, merge window 40 -> 60, How to Play 30 -> 40). New stand-in symbol for `ui_ability_shall_not_pass` (a staff and a wall).

### Balance
- **Gandolf Towers back to 6** (`limits.wizard` `[0,0,1,1,2,2,3,3,4,4,5,6,6,6,6]` as in v0.8.0; `limits.mortar` back to ending `5,5,5,5,6,6`): VH12 gives +1 Gandolf again instead of a Litman Mortar. A village that built a VH12 Mortar in v0.8.1 keeps it as an over-limit building (`overCap`).

## 0.8.1

Fewer Gandolf Towers, bigger merged shots, a pulsing Mastery column, a new app icon, the new Litman Triple Mortar picture, and the Hatsune Queen's shot sound. No database change; saves load as they are.

### Changes
- **Merged shots drawn bigger** (src/objects/ProjectileView.js): `MEGA_BALL_WIDTH` 26 -> 40 (a cannonball is 14); other merged shots use `MERGED_SCALE` (cannon 2.6, firework 1.8: the Missile Silo's rockets), flagged by `p.merged` set in combat.js `fireProjectile`. `attachRocketFx(scene, sprite, lightKey, k)` scales the rocket's glow and trail with them.
- **RV Lab Mastery column** (AbilityWindow.js `masteryAura`): the sparkles are gone; the gold glow pulses (alpha 1 to 0.1, 750 ms yoyo) only while a Mastery tier is available and affordable, otherwise it stays still at 35%. The header text is white with the outline, like the path headers. (The 3 Mastery stars on a merged building's label chip stay.)
- **New merged Mortar picture:** `art-source/buildings/bld_mortar_merged.png` is the user's "Litman MultiMortar Image V2" (same framing, so `art.scale` 1.24 is unchanged).
- **App icon:** the start screen's background with the game logo centered, as plain files (no script): master `docs/branding/app_icon.png`; `public/apple-touch-icon.png` (180) and new `icon-maskable-512.png` are square (the OS rounds them); `favicon-32.png`, `favicon-192.png` and new `icon-512.png` have rounded app corners. `manifest.webmanifest` lists 192 / 512 (any) and 512 (maskable).

### Balance
- **Gandolf Towers capped at 4** (`CONFIG.limits.wizard` `[0,0,1,1,1,2,2,2,3,3,4,4,4,4,4]`, was up to 6): one at VH3, VH6, VH9 and VH11. VH12 gives +1 Litman Mortar in its place (`limits.mortar` now ends `5,5,6,6,7,7`). Defense totals per hall: VH10 39, VH11 44, VH12-15 46 / 49 / 53 / 55. Villages over the new cap keep their Gandolfs (`overCap`: they work but block building more).

### Bug Fixes
- **Hatsune Queen's shots were often silent:** `queenShot` played `SFX.arrowFire` through `playSfxCapped(..., ENEMY_HIT_MAX)`, which skipped it while 4 arrow sounds were playing (several Locklair Towers). It now plays `FIRE_SFX.archer` with `playSfx`, like a Locklair Tower's shot.

## 0.8.0

A second hero (the Hatsune Queen), defense merging, two new enemies, Village Halls 12-15 (Bonus Slots removed), 2x wave speed, a per-village leaderboard, selling removed, and fixes. Saves load as they are (still save version 7; villages over the new caps keep their buildings). **Database:** run [supabase/migration-2026-11-22-v0.8.sql](supabase/migration-2026-11-22-v0.8.sql) (or all of schema.sql): it raises the server's Village Hall cap to 15 in `check_base()` / `keep_bests()` (without it, villages still save, but a Village Hall 12-15 village shows as 11 on the leaderboard and in player search) and adds the per-village leaderboard (`bases.best_wave_at`, kept by `check_base`; `get_village_leaderboard(lim)`). v0.7.2 never shipped; its changes are listed here.

### New Features
- **Hatsune Queen** (second hero; `CONFIG.queenAltar`, src/logic/queen.js, src/logic/heroes.js, HeroView `QUEEN_VIEW`; art `bld_queenAltar_lv1`-`lv5`, `hero_queen` / `_attack` / `_sleep`, sound `sfx_queen_select`): her own 2x2 altar (`queenAltar`, 1 allowed from VH8; 25,000 gold, Levels 2-10 1,500-9,500 Burgers needing VH8-15). Ranged crossbow hero (bolt every 0.8 s, range 5, guard range 8, speed 1.4; 2,400-4,602 HP, 160-288 per bolt), hits ground and air, backs off from ground enemies closer than 2.5 tiles, sleeps/KO like the Brisket King (`heroSleep` on her altar). **Encore Cloak** (hotbar, key G, once per wave): untargetable 4 s, bolts +150% and pierce 2, heals 30%. RV Lab tree (3 x 5): Sharpshooter (Sharp Tips, Long Draw, Critical Note, Piercing Bolt, Headliner), Idol (Warm-Up, Backup Chorus, Encore+, Fan Favorite, Sold Out Show), Stagecraft (Stage Armor, Quick Step, Dodge Roll, Understudy, Curtain Call). `state.queen` / `state.queenBolts` aren't saved (rebuilt from her altar), so older saves load and re-save unchanged; `save.js` allows `heroSleep` on both altar types (`HERO_TYPES`). Ground enemies fight the nearest awake, visible hero; flyers never attack heroes. Frigo's chill reaches her too.
- **Defense merging** (`CONFIG.merges`, src/logic/merge.js, src/logic/skyNet.js; Cannon, Locklair Tower, Litman Mortar, Firework Launcher): two Level 10 copies of a mergeable type merge into one (`b.merged`), which still counts as 2 toward the limit (`countOwned`; merging frees no slot); between waves only; one merge level. Cost gold + 3,000 Burgers (76,800 / 128,000 / 204,800 / 256,000 gold). about two buildings' worth: x2 health, +0.5 range (Mortar +1), plus: Mega Cannon (x3.2 damage per shot at x1.6 interval, 2x DPS; **Rolling Thunder** ball rolls 4 tiles through ground enemies, end burst), Locklair Citadel (x2 damage; **Ballista Bolt** every 5th shot 4x + 1 s pin, bosses slowed instead; a pin ends Quandale's dash), Litman Triple Mortar (**Triple Strike**, 3 shells at x0.67; heavy perks on the main shell only, `sideShellDrops`), Missile Silo (the merged Firework Launcher; x2 damage; **Sky Net** every 6 s pulls the biggest flyer group together and slows 50% for 3 s; ground too with Ground Show; bosses only slowed). **Mastery** per type (`state.mastery[type]`, 3 tiers, 1,200 / 2,000 / 3,000 Burgers, RV Lab 3 / 4 / 5) as a gold 4th column in the RV Lab window (with a breathing gold glow and twinkling sparkles; a merged building's label chip adds 3 Mastery stars after its 5 perk pips and its Stats tab a "★ Mastery n/3" line; the free respec button reads "Free Reset"; opened on it by a gold Mastery button on the merged building's panel and quick bar; research plays `sfx_ability_unlocked`); each merge grants a free respec for that type (`state.freeRespecs`), which doesn't reset Mastery. Timed perk specials get only the DPS gain (`mergeDpsMult`). UI: a gold Merge button in place of Upgrade at Level 10 (with the reason when unavailable), pick mode (eligible copies glow, banner + Cancel), one confirm window with the stat preview; a merged building's Info and Stats tabs show its ability row; ability icons `ui_ability_rolling_thunder` / `_ballista_bolt` / `_triple_strike` / `_sky_net` (drawn stand-ins until the art exists, src/objects/MergeIcons.js); merging plays `sfx_merge`; a 28 px gear badge (`ui_merge_gear`) on a gold-rimmed disc left of the level badge with a gap; merged pictures `bld_cannon_merged_dl/_dr/_ul/_ur`, `bld_archer_merged`, `bld_mortar_merged`, `bld_firework_merged_left/_right` (a gold-glow stand-in for future types), drawn bigger than Level 10 (`CONFIG.merges[type].art.scale`: Cannon 1.15, Locklair 1.15, Mortar 1.24, Missile Silo 1.22); the merged Cannon and Missile Silo turn randomly when idle. The normal Litman Mortar is drawn 10% smaller (`SPRITE_SCALE.mortar` 0.65 to 0.585). Saves: `merged`, `mastery`, `freeRespecs` (validated; still save version 7).
- **2x wave speed** (src/logic/fastForward.js): a round 2x toggle beside Start Wave (key T) during the countdown and the wave; GameScene runs the normal capped step twice per frame (never a doubled step), so every timer and collision behaves as at 1x; always 1x between waves. Saved as `fast` in `ibtd.settings`. The server's one-wave-per-30-s credit only delays a fast clear's leaderboard credit.
- **Quandale Dingle** (`quandale`, "Dash Striker", VH7, art `enemy_quandale` / `_attack` / `_death`, sounds `sfx_quandale_dash`, `sfx_quandale_voice`): 380 HP, speed 1.35, 24 per 1 s, bounty 22. `stepDasher` (enemies.js): when his target is `dash.minRange`-`dash.range` (1.5-4) tiles away, his dash is ready (`dash.cooldown` 2 s) and his route needs no wall broken (`e.breakingId === null`), he dashes along his route at `dash.speed` (4.5 tiles/s, at most `maxSeconds` 1.4); reaching the building he lands `impactMult` (3x) damage (`dashImpact`) and stuns it for `dash.stunSeconds` (1.5 s: `b.stunT`, counted down in `stepSpecialEnemies`; `stepDefenses` and `stepBeams` skip stunned buildings; event `buildingStunned`). A wall in the way, a new target or `maxSeconds` ends the dash with no impact. Views: attack pose and afterimages while dashing, "WHAM!" and a small camera shake on impact, stars over a stunned building (BuildingView `drawStun`).
- **Grimace Golem** (`grimace`, "Goo Tank", VH11, art `enemy_grimace` / `_attack` / `_death`): 3,200 HP, speed 0.5, 50 per 2 s, bounty 60. `stepGooTrails` (specialEnemies.js) drops a goo pool (`dropGoo`, pool kind 'goo', `goo.radius` 0.55, `goo.seconds` 6, no damage) every `goo.every` (1) tile; `stepPools` enrages other enemies standing in goo (`e.gooT` = `rageSeconds` 4, x`speedMult` 1.3 speed and x`damageMult` 1.3 damage through `enrageFactor`; no stacking, not Grimaces; event `gooRage`). Where he dies: one pool of `deathRadius` 2 for `deathSeconds` 8. PoolView style 'goo'; enraged troops pulse purple with a glow.
- **Village Halls 12-15** (`rules.maxTownHallLevel` 11 -> 15): costs 300k / 340k / 380k / 410k, HP x1.25 and capacity +500 per level; per-hall unlocks (CONFIG.limits, 15 entries each; `hallUnlocks(level)`): VH12 +1 Tower of Rah, +1 Gandolf; VH13 +1 Diddypult, +1 KSI, +1 Archer, +1 Storage; VH14 +1 Cannon, +1 Mortar, +1 Spear, +1 F.L.O.C.K; VH15 +1 Tower of Rah, +1 Firework, +1 Mine, Storage, House; +12 walls each. The Village Hall Stats tab says what the next level adds. Waves past VH11 grow by `rules.topHallGrowth` (x1.04 count, x1.03 health per hall; `hallWaveGrowth` in enemies.js; VH1-11 unchanged). Halls 11-15 reuse the top hall picture.
- **Leaderboard by village:** one row per village (`get_village_leaderboard`: rank by `bases.best_wave` desc, `best_wave_at` asc; only server-verified numbers; village name hidden when its owner hides their villages, except your own); the player's best village is added when outside the top. LeaderboardWindow shows the village name under the player name. Falls back to the old per-player `get_leaderboard` on PGRST202 until the migration runs. Local backend matches.

### Changes
- **Selling removed** (user): no Sell button for any building or wall; `checkSell`, `sellBuilding`, `sellRefund`, `rules.sellRefund`, the `buildingSold` event and the tutorial's `sell` permission are gone. Every type has a per-hall cap and buildings move in edit mode. Nothing is refunded or removed from existing villages; the no-working-mine free rebuild stays as the gold safety net.
- **Title screen:** Tripi Tropi (the fish giant) is drawn 300 px tall instead of 380 (TitleBackdropScene `ENEMIES`).
- **Bonus Slots removed** (`rules.bonusSlots` and its helpers gone): Village Hall 11 instead gives +1 Tower of Rah, Gandolf, Diddypult, KSI Tower and Cannon over VH10 (defense total +5, as before). Villages with buildings past the new caps keep them (they work, upgrade and move; `overCap`); the shop shows the count in gold ("7/3", "Over the limit") and only blocks building another of that type until under the cap.
- **Themed waves:** `dashGang` (Quandale 60%, Shark 40%; needs quandale) and `gooParade` (Grimace 50%, Grunt 30%, Tank 20%; needs grimace) appended to `waveThemes.order`; both kinds in `headlinerCap`, `OFFSET_KINDS`, `QUEUE_ORDER` and the legacy debut list.
- **Profile buttons instead of Visit on the lists:** leaderboard and Find Players rows end in a green "Profile" button (`profileButton` / `rowButton`, PlayerCardWindow.js, `VISIT_W` 78) that opens the player card, like clicking the row; `onVisitBest` and TitleScene `visitBest` are gone. Visiting is only from the card (village rows' Visit, "Visit Best Village"). TitleScene `visitVillage` passes `from` ('leaderboard' / 'search') to VisitScene (kept through `switchTo`); Back starts TitleScene with `reopenFrom`, which reopens that window and the card on top, so closing the card lands back on the list (Find Players keeps its last filters).
- **Neegy:** role "Summoned Paratrooper" (it was already a summoned sub-troop in How to Play); the Neegy Balloon's stat tile says "2 Neegies".

- **Sounds:** the perk-unlocked sound (`sfx_ability_unlocked`, played for perk and Mastery research) is the user's new "New Perk Unlocked sound" (the old one archived as unused-assets/root/sfx_ability_unlocked_v1.mp3); merging plays the new `sfx_merge`.
- **Edit mode:** a stored merged defense gets its own hotbar card (merged picture + gear; `hotbarGroups` groups by `merged` too, `pickFromHotbar(type, level, merged)`), and its placement ghost / swap preview use the merged picture and size.

### Bug Fixes
- **Whole village drawn as placeholder blocks** (playtester report): a failed or stalled picture request at boot left a placeholder for the whole session (BootScene drew stand-ins and nothing asked again; src/assetLoader.js treated stand-ins as loaded, never retried failures and re-requested a missing picture every frame). Now: BootScene retries missing core pictures 3 times (3 / 4.5 / 6 s, cache-busting `?r=n`) with a "slow to load" status; assetLoader retries failed files after 2 / 6 / 15 s and remembers given-up files (`imageRequested`); missing `bld_*` pictures keep loading after boot and replace their stand-ins safely (temporary key, then re-point views in the same tick); `loader.timeout` 60 s in src/main.js; new src/assetNotice.js shows "Some pictures failed to load (n)" with Retry / Reload page when 3+ stay missing (Retry also on `online`); main.js detects browsers without WebP (older than Safari 14 / iOS 14) and says so, with Play anyway.
- **Hero health bar not full after an altar upgrade:** a hero's `hp` was set at creation and never rescaled when its max health rose (altar level, RV Lab health perk), so the bar looked hurt. New `syncHeroMaxHp(h, maxHp)` in src/logic/hero.js (called from `stepHero` / `stepQueen`) keeps the same share of health; HeroView draws `hp / h.hpMax`. Clicking the Hatsune Queen's altar now plays `SFX.altarSelect` (her voice plays when clicking her).
- **Volume sliders at 0 didn't silence everything:** `setMusicLevel` skipped tracks mid-fade (and fade tweens wrote absolute volumes), ambience only updated in GameScene's update (not while paused), and effects already playing never followed the Effects slider. audio.js now gives music sounds a fade factor (volume = factor x track x level, recomputed on every tick and slider move), `applyAmbience()` runs on slider changes, and `playSfx` / `playVoiceLine` / `playSfxClip` sounds are tracked and rescaled live. Pure helpers in src/logic/volume.js (tests/volume.test.js).
- **Black screen when visiting a village:** VisitScene drew nothing until the village and up to 8 s of building pictures had loaded, and its "Loading village..." status was dropped (the HUD wasn't created yet). The map and camera now start in `create()`, the status is kept (`statusMsg`) and shown, the picture wait is 2.5 s (views swap pictures in as they stream), and any failure shows a message with a Back button (`fail`, logged as `VisitScene: ...`); one bad building view is skipped instead of freezing the frame loop.
- **Title screen buttons locked after visiting a village:** TitleScene kept `this.leaderboard` / `this.search` from before the visit (the scene object is reused and leaving for VisitScene never ran their onClose), so closing the reopened player card set `windowOpen = !!(this.search || this.leaderboard)` back to true and every button ignored clicks until a reload. `init()` now clears both.
- **Enemies drawn as a missing-texture box:** BootScene now gives every enemy kind without art or a placeholder shape a grey stand-in figure, so a picture that hasn't loaded (e.g. a tab opened before new art was added) never shows Phaser's missing-texture box.

## 0.7.1

Polish on v0.7. Saves load as they are (still save version 7). **Database:** if the v0.7 migration ([supabase/migration-2026-11-21-player-profiles.sql](supabase/migration-2026-11-21-player-profiles.sql)) isn't run yet, run it now; it now ends with `notify pgrst, 'reload schema'` so the API sees the functions at once.

### Changes
- **Visiting: building card restyled** (VisitHudScene `showBuilding`): a `drawWindow` with a slate header (name, gold "Level x / y"), a red X, the building's picture on `drawShowcaseCard`, stat rows (Health with perks, Size, and for defenses Damage, Range, Targets; `statRows`) and a glossy chip per researched tier in `PATH_COLORS`. Presses on the card or the top bar no longer reach the map (`VisitHudScene.covers`, checked in VisitScene's pointerdown).
- **Incoming troop markers condensed by default:** each wave marker (WaveMarkers.js) starts as its disc plus one summary chip with the corner's total (`markerChips(entries, open)`, logic/waveMarkers.js); clicking it (`GameScene.handleClick` -> `WaveMarkers.toggleAt`, `markerHit`) opens every kind plus a Hide chip, kept per corner (`open` set) across waves. Mouse hover: 8% bigger with a gold outline and a hand cursor (`hoverAt`, from GameScene's hover check). Not in edit mode; placement and spell aiming take the click first.
- **League badges graded by league:** `leagueBadgeSize(league, size)` (leagues.js, `LEAGUE_BADGE_MIN` 0.85): Bronze 85% of the spot's size, each league +3%, WarLord 100%, then corrected for each picture's shape (`LEAGUE_ART_FILL`, sqrt(w x h) / longer side measured from the art, against 0.93) so a squarish badge (Silver) no longer looks bigger than a tall one (Champion). Used by the leaderboard (36), Find Players (36), player card (62), Profile (118), How to Play / Profile league rows, and the title / HUD corner badges (58 / 52).
- **Green Visit buttons:** the round blue eye buttons (`eyeButton`) on leaderboard rows, Find Players results and player-card village rows are now green rectangular "Visit" buttons (`visitButton(scene, rightX, y, h, onClick)`, `VISIT_W` 72, PlayerCardWindow.js); the card's big button is green "Visit Best Village" without the eye. Find Players' columns moved 30 px left to make room.
- **What's New tabs for past updates:** the window (PatchNotesWindow.js, now 640 px tall) has a tab per minor update under its title (`drawTabs`, `showRelease`; green for the open one): `PATCH_NOTES` ("v0.7 · Latest", new `release: '0.7'`) and the new `PATCH_HISTORY` (patchNotes.js; v0.6 with the 0.6.0-0.6.3 entries, which left the latest tab). `PATCH_RELEASES` lists them; the asset plan keeps every tab's building icons core. CLAUDE.md says how to roll a release into the history.
- **Big Yahu's airstrike hits a single target:** its missile damages only the building it was aimed at (if still standing and hittable), no longer every building and wall within 1.25 tiles; `yahu.missileRadius` is replaced by `missileStrike: true` (the combat.js dispatch reads it). The red warning ring is drawn just around that building (`fireMissileAt` / `stepEnemyShot` in specialEnemies.js). How to Play tag ("Missile strikes (one building)"), description and tip updated.
- **Enemy voice lines:** Bri Bri Bicus Dicus, Frigo Camillo, Brr Brr Patapim, Lirili Larila and Da Baby Car join the random raid chatter (`ENEMY_VOICE`; sounds `sfx_bicus_voice`, `sfx_frigo_voice`, `sfx_patapim_voice`, `sfx_lirili_voice`, `sfx_babycar_voice`; Lirili's line is cropped to 3 s by prepare-audio's `CLIPS`).
- **How to Play: sub-troop buttons.** Rahhh Skeleton, Brr Brr Patapim and the Neegy Balloon have a card button with their troop's picture that opens its page (Skeleton, Chimpanzini Bananini, Neegy), and the troop's page links back.
- **Leaderboard:** the medals are sized by place (36 / 34 / 32 px), and ranks 4 and below sit on a dark badge with a white number (orange on your own row).

### Balance
- **Bri Bri Bicus Dicus:** while its armor holds, hits are reduced by `bicus.armorReduction` (0.3) before they reach the armor (`damageEnemy`: the armor loses the reduced amount, `enemyHit.amount` is the reduced figure, `source: 'armor'` unless another source is set); the breaking hit still does no health damage, and after that it takes full damage. How to Play's tag reads "Armor 450 (-30% damage)", its description and tip mention it, and armored damage numbers are steel blue (`#9fb8d6`, GameScene).

### Bug Fixes
- **Fuel Station text overflow:** its description is shorter (buildingText.js, 11 lines instead of 13) and UIScene's `drawInfoContent` now steps any building's description font down (14 to 11 px) only if it would reach the button stack. Its stat lines (shop popup and Stats tab) are shorter: "Brews Karuba Coffee" / "Spell slots: 5 · 0 brewed" / "Level 2 adds Donut (Heal)" ("Brews N of 6 spells" from level 4, "Every spell unlocked" at max). Brew window cards (FuelStationWindow.js) split the effect into two lines (name, then range and timing).
- **Missing server functions:** a call to a server function that isn't installed ("Could not find the function ... in the schema cache") now says "This isn't available on the server yet. Try again later." (`friendlyError`, supabaseBackend.js) instead of the raw database error.

## 0.7.0

"iBTD fixes and features 3": other players' villages, five new enemies, Brr Brr Patapim reworked, themed waves, a grouped What's New. Saves load as they are (still save version 7; a new optional `debuted` list). **Database:** run [supabase/migration-2026-11-21-player-profiles.sql](supabase/migration-2026-11-21-player-profiles.sql) (or all of schema.sql) for player search, player cards and visiting villages; without it those windows show an error and the rest of the game is unaffected. From this release on, this file and the What's New use the same four groups (format: [CLAUDE.md](CLAUDE.md)).

### New Features
- **Other players' villages.** Leaderboard rows open a player's card and their eye button visits their best village; Settings has **Find Players** (name search, League filter as a wave range, Village Hall filter, sort by furthest wave / Village Hall / achievements; `PlayerSearchWindow.js`). The card (`PlayerCardWindow.js`) shows league, joined date, furthest wave, Village Hall, rank, achievements (newest 8) and their villages best first, each with an eye. Visiting (`VisitScene.js` + `VisitHudScene.js`) draws their saved village read only with the game's building views: pan, zoom, tap a building for its level and perks, switch between their villages, Back reopens the card. "Let others view my villages" in Settings (`profiles.public_bases`, on by default). Server: `search_players`, `get_player_profile`, `get_player_base`, `set_public_bases` (security definer, login required, read only); the local backend has the same.
- **Themed waves** (`CONFIG.waveThemes`, waves.js; replaces `specialWaves`). From wave 2 every wave has a theme rotating through the 16 the hall has unlocked (`order`, `needs`): headliner themes give `share` (about 55%) of the wave's strength to their mix and keep the rest of the normal mix; the 5 old special waves are `pure` themes and keep their +50% bonus. Every 10th wave is a **Boss Wave** (the 4 toughest kinds the wave has at 60%, x1.15 strength, one more Da Baby Car than usual, +100% bonus). A **debut wave** (45% of the wave) introduces each enemy that joins by Village Hall the first time the village can meet it (`state.debuted`, saved; older saves count their hall's enemies as met except the v0.7 ones). Da Baby Cars keep their schedule except on pure themes. Enemies with stacking abilities are capped per theme at 3x their normal count (or +2; `headlinerCap`), the rest of the budget going to the other troops, so a theme never floods the map with Patapims or Frigos. The tip about special waves became a "themes" tip.
- **Bri Bri Bicus Dicus** (`bicus`, VH5): melee legionary with `armor` 450 (scaled like health). While armor is left every hit goes into it, and the hit that breaks it does no health damage (its leftover is lost); `armorBroken` plays `sfx_bicus_armor_break` with steel shards. Its health bar shows a steel armor bar and a shield (HealthBar `armor`). Sword sound = Rahhh Skeleton's. The Tower of Rah counts armor as toughness.
- **Frigo Camillo** (`frigo`, VH6): a cold aura (`chillAura` 2.5 tiles, 35%): defenses fire slower (`towerFireInterval`), the Tower of Rah burns slower and the Brisket King swings slower within it (`b.frigoSlow`, `hero.frigoSlow`, `stepChillAuras`). Slowed defenses shimmer icy blue; a frosty ring follows it; its footsteps play the Freeze spell's sound every 3.5 s (at most one at once).
- **Bombombini Gusini** (`bombo`, VH8): a flyer that breathes fire from 2.5 tiles: full damage to its target, 35% to every building and wall within 1 tile of it (`breatheFire`, `fireBreathFx`).
- **Lirili Larila** (`lirili`, VH9): the earthquake tank (Brr Brr Patapim's old `quake`, numbers and sound unchanged).
- **Chimpanzini Bananini** (`chimp`): dropped by Brr Brr Patapim; targets the nearest building (never walls), jumps walls, hits once (90) and is gone (`kamikaze`, `enemyDive`, no bounty).

### Changes
- **Brr Brr Patapim** reworked and moved to Village Hall 10: he drops a Chimpanzini every 3 s while walking in (not on the path in, not while attacking), up to 8 of his alive (`spawn`). 2,400 HP (was 2,800).
- **How to Play:** every new enemy has its entry, tags and description; a fifth group, **Summoned** (Neegy, Skeleton, Chimpanzini); roster tiles size themselves to fit five groups.
- **Leaderboard medals:** ranks 1-3 show the gold, silver and bronze medal pictures (`ui_medal_1`-`3`, art-source/ui) instead of colored circles (kept as the fallback).
- **What's New is grouped** into New Features / Changes / Balance / Bug Fixes (colored headings, repeated on the next page), each entry tagged with its version (`PATCH_NOTES.sections`). The format guide for agents is in CLAUDE.md.
- **RV Lab building list tidied:** no Brisket King portrait beside the Brisket King Altar any more; each row has its picture in a small tile, its name over slim tier bars (they overlapped the name in the short rows of the 12-defense list), and its "!" inside the row. The list uses the window's full height, and the Defenses / Economy tabs' "!" sits inside the tab instead of over its corner.

### Balance
- **Late waves make room for the new enemies:** `rules.lateKindMaxCut` 0.35 -> 0.55, so each hall's base wave stays within about 5% of its v0.6.3 strength (Village Halls 9-11 would otherwise be 11-18% stronger). Air Raids can bring Bombombini; Sieges bring Lirili Larila instead of Patapim.

## 0.6.3

Saves load as they are (still save version 7).

### Changed
- **Village Hall 11 Bonus Slots take defenses only** (every Defenses and Traps tab building: Cannon to Diddypult, F.L.O.C.K and the Mousetrap). Instead, Village Hall 11 allows one more Mine (7), Storage (6) and House (6). A village that already put economy buildings in Bonus Slots keeps them (they count past the new limits, so no more can be built until it's under).
- **KSI Tower effects in the Gandolf's style:** its bottle flies with an icy glow, a frosty halo and a trail of ice sparkles and snow (`attachFrostFx`), and bursts in a cold flash, ice shards, frost mist, spinning snowflakes and an ice-blue shockwave, with its splash ring (`frostImpact`, Effects.js).

### Fixed
- **Tower of Rah losing its heat on flyers at the edge of its range:** La Vaca Saturno hovers 3.5 tiles off its target, often right at the beam's 6-tile range, and the crowd nudged it out and back, so the beam kept dropping it and starting cold (x1) again. Once locked on, the beam now holds its target `leash` (0.75) tiles past its range; a new target still has to be in range.
- **Enemies drawn under rubble:** a destroyed building's rubble kept the standing building's draw depth (its front corner), so enemies, gnomes and the hero crossing it vanished under the picture. Rubble is now drawn from its back corner, and the ground layering ignores destroyed buildings.

## 0.6.2

Faster loading, especially on phones. Saves load as they are (still save version 7). Details in [README.md](README.md) under Graphics and performance.

### Faster loading and phones
- **About 8x less to download before the title screen** (about 11 MB instead of 94 MB): pictures are WebP (60 MB of PNGs down to 12 MB, looking the same) and sounds are smaller (32 MB down to 16 MB: lower-bitrate music, mono ambience and long loops, trimmed clips). On a phone at 4 Mbps the game reaches the login screen in about 28 s instead of about 3 minutes.
- **Only what's needed loads up front.** Building pictures past Level 1 stream in: your village's own before it opens (START GAME waits for them, usually already in), then what your Village Hall can build, in the background; anything else when it's first shown, with the closest lower level standing in for a moment. Music and ambience load when they first play; the unused village track never loads.
- **Much less memory on phones:** sounds are decoded only when needed (about 240 MB at most in a village instead of about 450 MB at startup), and the title music is freed once a village opens.
- New scripts: `npm run prepare-audio` (originals now in `art-source/audio/`, the maps' in `art-source/map/`); `sharp` and `ffmpeg-static` are dev-only tools. The deploy skips their install scripts.

### Changed
- The gold Neegy no longer stands with the enemies on the title screen.

### Fixed
- The wall's shop "i" popup showed the Level 1 picture and health while the card and price were for your wall level (new walls are built at it). It now shows that level, and a line explains the price.

## 0.6.1

Saves load as they are (still save version 7). Details in [README.md](README.md) under the enemy list.

### Changed
- **Village Hall 11 reworked: Bonus Slots instead of the shared building limit.** Every building keeps its Village Hall 10 limit, and Village Hall 11 adds 5 Bonus Slots on top: each is one more building of any kind (not unique buildings or walls) past its limit, at the normal price, any mix. Selling a copy frees its slot. The shop shows a gold "Bonus Slot · n left" tag on capped cards and "Bonus Slots n / 5" in its footer. The +50% price for extra copies is gone. Villages already more than 5 past their limits keep everything but can't add more extras.
- **Rahhh Skeleton reworked:** instead of enraging the enemies around him, he summons. Within 4 tiles of the building he's after he bashes his shield and 3 **Skeletons** climb out of the ground around him, then more every 10 s while fewer than 6 of his are standing. They're as tough as he is for the wave. His enrage (+40% damage, +25% speed) and its red tint are gone.
- How to Play's enemy roster is as wide as its biggest category's row, so the 6 Special enemies fit.

### New
- **Skeleton** (`bones`): the summoned minion, with its own walk, attack and death pictures. Weak and quick (80 HP, 10 per hit, speed 1.2), worth 2 gold and 1 Burger.
- La Vaca Saturno flies in on the title screen over the heroes, left of the logo.

## 0.6.0

A feature release (the 13-item "Fixes & Features Batch 2"). Details in [README.md](README.md): KSI Tower, Village Hall 11, and the enemy list under Walls and pathfinding. Saves load as they are (still save version 7). **Database:** run [supabase/migration-2026-11-21-village-hall-11.sql](supabase/migration-2026-11-21-village-hall-11.sql) (or all of schema.sql) so the leaderboard counts Village Hall 11; the game works without it.

### New
- **KSI Tower** (Village Hall 5): an ice tower that splashes ground and air enemies and chills them (30-50% slower, icy blue). Slows never stack (the strongest wins); bosses take half. Perk paths Blizzard, Fully Frozen and Snowball.
- **Five new enemies:** John Pork (VH4, silences F.L.O.C.K Towers with a phone call), Rahhh Skeleton (VH6, a shield bash that enrages enemies around him), La Vaca Saturno (VH7, a tanky flyer whose boulders bounce 3 times), Big Yahu (VH8, missiles with a red target ring first), Brr Brr Patapim (VH9, earthquakes that hit every building and wall around him).
- **Village Hall 11** (250,000 gold), the new top level, with **the shared building limit:** the per-type caps become one pool of 56 buildings (any mix); copies past a type's cap cost +50% each (compounding). Unique buildings and walls keep their caps; Village Hall 11 adds 12 walls. Village Hall 10 keeps the usual caps. The shop shows "Buildings n / 56". (Replaced by Bonus Slots in 0.6.1.)
- **Select Row** in edit mode: a toggle beside the Shift pad; tap a wall to pick up its whole straight row and move it.
- **Spell sounds:** each spell has its own cast sound (repeat casts within half a second stay quiet, at most two of one at once).
- **How to Play:** the Enemies tab is a new roster: every enemy as a picture card on one panel, grouped into Ground, Air, Tanks & Bosses and Special, with the picked enemy's details beside it. KSI Tower and the new enemies have entries.
- **The Brisket King's portrait** on his altar in the shop card and info, How to Play, the building panel, the edit hotbar and the RV Lab list. His Hero tab lines its stats up like the Stats tab (values on the right, the next level's gain in green) and shows Brisket Feast as a card with its crown icon, and the altar's shop info has a full-width "Open Brisket King" button (it overlapped the picture).
- **Patch Notes:** a What's New window on the title screen, shown once per version to returning players.
- The title screen gained Brr Brr Patapim, John Pork and Rahhh Skeleton.

### Changed
- The shop's page arrows are blue (greyed-down blue at the first / last page).
- The KSI Tower grows with its level like the other defenses: its later pictures are squatter, so each is sized to stand about 4% taller than the one before (`TIER_GROWTH` in BuildingView.js); Level 10 had been drawn shorter than Level 5.

### Fixed
- The title screen's mortar fired every few seconds while the game was still loading (several shots on a slow phone). It now waits idle and fires once, when loading is done.
- Enemies in a pose without a set size (John Pork's call, the Skeleton's bash) were drawn at no size; found and fixed before release.

## 0.5.1

- The wave's "!" warning now sits on each attacking path's corner marker, out at the back of the path, instead of floating over the village.
- Rebuilding a destroyed Fuel Station, RV Lab or Brisket King altar mid-wave now costs more at higher levels (it was a flat price at every level). A level bought with Burgers counts as 15 gold per Burger (`rules.burgerGoldValue`), times the usual rebuild share.
- "Storage full" shows once, and again only after your gold has dropped below capacity, instead of on every collect.
- The title screen's mortar is silent now.

## 0.5.0

A big feature release: everything since 0.4.1 (the 37-item fixes and features list, plus the QA rounds).

### Before you deploy (manual steps)

1. **Update the Supabase database first.** In the Supabase SQL editor, run **supabase/migration-2026-11-20-base-limit-lock.sql** and **supabase/migration-2026-11-20-base-revision.sql** (or simply run the whole **supabase/schema.sql** again; it includes both and is safe to re-run). Do this *before* pushing: the new game saves villages only on top of the revision the server gave it, which needs the revision trigger (`stamp_base`), and the server-side wave count (`check_base()`) now counts waves the way the game does.
2. Then push to `main` (GitHub Pages deploys it).

### Burgers (research points, renamed)

- **Research points are now Burgers**, with a burger icon everywhere they show: the top bar, costs and buttons ("Brew · 40 Burgers", "Research · 240 Burgers"), the "+N" over defeated enemies, the wave-cleared banner, "Burgers full: N lost", the research and Fuel Station windows, tips, the guide and How to Play. The bar is a toasted-bun orange instead of purple. Nothing about how they work changed, and saves are untouched.
- **Burgers are capped**, like gold: the bar in the top row (left of the gold bar, with the day/night pill moved directly under the gold bar) shows a cap that grows with the RV Lab's level (400 with no lab, then 700 / 1,500 / 3,500 / 6,500 / 10,000). Anything earned past it is lost, so spend them.
- **What they pay for:** perks, path resets, spells, and upgrades of the RV Lab (Levels 2-5: 300 / 800 / 2,000 / 4,000), the Fuel Station (Levels 2-8) and the **Brisket King's altar** (his Levels 2-10: 150 / 250 / 400 / 650 / 1,000 / 1,600 / 2,500 / 4,000 / 6,000; building the altar still costs 3,000 gold). Burger levels aren't refunded as gold when selling. Beating a wave now pays 15 x the wave number (was 10).

### Perks (RV Lab)

- **One path per building type:** your first pick for a type (say Cannon A1) locks every Cannon to Path A for tiers 2-5. **Reset path** (under the tree) clears a type's picks for half of what they cost, with no refund, so it can take another path. Existing villages keep their picks (save version 7).
- **Perks no longer depend on building level:** a perk goes onto every building of that type at once, whatever its level. Only the RV Lab's level gates a tier (tier N needs lab level N). This covers the defenses, the economy buildings, DJ Babyface, the Brisket King's altar and the Fuel Station.
- New perk trees are added with one call (`registerPerkTree`, see docs/PERKS.md).

### New: Fuel Station, spells and the hotbar

- **Fuel Station** (a Kwik Trip; Economy tab, from Village Hall 2, 8 levels, four pictures, growing each level). Level 1 costs 400 gold; later levels cost Burgers. It opens a window like the RV Lab's: **Brew Spells**, and a **Perks** tab (*Potency*, *Spread*, *Refinery*).
- **Six spells**, opened by the station's level: Karuba Coffee (**Rage**), Donut (**Heal**), Ice Bag (**Freeze**), Spicy Tornado (**Heat Field**), Chocolate Milk (**Invisibility**) and Energy Drink (**Lightning Strike**, which hits the toughest enemies in its circle hard). Each is brewed with Burgers and used once; your Village Hall level sets how many you can carry (1 to 5). Every spell has its own icon art.
- **A guided first spell:** at Village Hall 2 the guide walks you through building the station and brewing a free first Karuba Coffee; its hotbar slot pulses until you cast it.
- **The hotbar** (bottom middle, during waves) replaces the old ability buttons: your spells, **Brisket Feast** and DJ Babyface's **Drop the Beat**, each with a number key (F for the Feast). Click a spell, then the map, to drop it (a ring shows its radius). Clicking the hero, his altar or the DJ booth now only selects them. The building info panel steps aside when it would cover the hotbar.

### New defense: Spear Thrower

- A long-range sniper (Defenses tab, from Village Hall 3; 1 / 2 / 3 allowed at Village Hall 3 / 5 / 8; 10 levels). Range 8.5, a heavy throw every 2.5 s, ground and air. The spear flies on through a short line behind its first target, piercing at 100% / 75% / 50% / 25%. Five pictures in four facings (it turns toward its target), its own spear, two throw sounds and a hit sound, and three perk paths (*Impaler*, *Hunter*, *Throwing Arm*).

### The Diddypult

- **The final unlock:** it now opens at Village Hall 10 and is last in the shop. It has **5 levels, one new picture each** (Levels 4 and 5 are new), hitting much harder per level so it holds up at Village Hall 10, with cheaper top levels.

### The Brisket King

- **Knocked out in a raid, he stays down until it ends** (no sleep cycle mid-raid), with a KO effect over his head. The new **Second Wind** perk gets him back up after 20 s at 40% health.
- **Always-on health bar** with his level drawn on the new crown picture. **Rage look** while Brisket Feast is active: a red tint and anger puffs. A soft light surrounds him at night.
- **New poses:** standing, both attacks (alternating), sleeping, waking up, defeated, and a select pose when you click him. Brisket Feast has its own sound; he snores softly while asleep.
- His ability and its description are on every hero info page, and the altar's shop info has a button that opens his Hero page.
- **His upgrades cost Burgers** (see Burgers above).

### Waves

- **Wave markers:** for each corner the next wave attacks from, a red arrow disc and the enemy types with counts sit on the map at the back of that path, always visible, the same size at any zoom, and sliding in along the path when the HUD would cover them. **Fog** drifts over the back of every path where enemies come onto the map.
- **Random corners:** every wave picks how many corners it uses and which ones at random, at every Village Hall level, and its enemy types come **mixed together** instead of one type after another.
- **The wave countdown is back:** Start Wave gives you 30 seconds before the attack, with a red "!" over each path the enemies will use and the planning music, which ends as the wave hits. Build during it, press **Start Now** to skip it, or **Cancel** to put the wave back. The tutorial's first wave counts down 10 seconds.

### Walls

- **Walls upgrade all at once:** click any wall and press **Upgrade Walls** to raise every wall one level, for walls placed x the new level's price (all or nothing; each level still needs its Village Hall). The per-wall upgrade and "Select connected walls" are gone. New walls are built at your current wall level. Prices are much lower: 10 / 20 / 40 / 80 / 150 / 300 / 500 / 800 per wall per level (was up to 4,000), so 132 walls go to Level 8 for 105,600. Existing villages bring every wall to its most common level (ties go to the higher one).

### Characters and art

- **Mr. Least replaces the Goyum Goblin:** the sneaky gold thief is now a smug man in a sharp suit (walking, attack and death pictures; a little taller). He works exactly as before.
- **Animated title screen:** the loading screen and title menu are a living scene. The logo drops in and pulses; Gandolf, the archer and a worker gnome stand by the mortar, facing a crowd of enemies, all breathing gently; the crocodile plane flies past, the balloon bobs, embers drift and the wizard's staff glows. While the game loads, the mortar fires its man at the enemies; when loading finishes he hovers at the top of his arc on the title menu.
- **Gnomes at work:** a gnome working at a building (mining, repairing) shows a working pose. New gnome picture.
- **Skibidi Toilet** has an attack picture; new Tank and Diddypult pictures.

### Interface

- **Fixes for overlapping UI:** the RV Lab window no longer sits under its title bar, long window titles shrink clear of the close button, shop cards keep names, "Village Hall N required" and traits apart, the Villages list never runs a long name under the Play button, the Start Wave button is sized to its hint, How to Play's stat tiles no longer let a long value run into its label (the Fuel Station's "New spell at level" tile), the RV Lab guide's note in the research window stays clear of the grid, and an upgrade that can't be bought yet still says what it costs in ("600 Burgers", not "600").
- **Leagues:** the Profile shows every league's badge and the wave it takes (yours tagged YOU), and How to Play has a Leagues tab. Leagues are much harder: Bronze needs wave 5, Silver 20, Gold 40, Crystal 70, Champion 110, WarLord 160 (was 1 / 4 / 7 / 10 / 15 / 25). The Leaderboard and the Profile now agree on your league (the server used to count waves by Village Hall level).
- **Graphics setting** (Settings and the pause menu): **Auto / High / Low**. Low draws fewer particles, fog puffs, night glows and floating numbers; Auto switches to Low by itself when the frame rate stays low.

### Balance

- Village Halls 2-4 had waves far harder than the defenses they allow; they're toned down, and Village Hall 5 has a scripted base wave of its own. Late waves grow faster from there (enemy count x1.18 and health x1.14 per Village Hall, was x1.15 / x1.1).
- Bitcoin Mine Levels 6-10 make 12-33% more gold. Cannon damage +10%; Locklair Tower and Firework Launcher -10% (the Spear Thrower shares air cover now); Litman Mortar -5%, Gandolf -7%; F.L.O.C.K Tower and Tower of Rah upgrades cheaper.

### Accounts, saves and sync safety

- **Safer saving across tabs and devices:** opening a village in a second tab tells the first, which stops saving it ("This village was opened in another tab", with **Reload here and take over**). A tab or device with an older copy can no longer overwrite newer progress: the server refuses it, and that copy is kept as a backup you can **Restore** from Villages → Import from this device. Unsent progress left on a device is merged by the server's revision instead of the device clock.
- **Play Offline:** if the server can't be reached when you start, the login screen offers **Retry** and **Play Offline** (your villages from this device, as the last account that logged in here); everything is sent at the next login. The leaderboard and achievement rewards wait until then.
- **Shared devices:** each account's unsent copies wait for that account only; Villages no longer offers another account's copies. Log Out also forgets the remembered email and clears the saved login, even offline.
- **Account and save fixes:** the 5-village limit holds when two tabs create villages at once (a database lock); logging out mid-upload and another player logging in can't put the upload in the wrong account, and nothing is sent once the login changed (another tab logging in as someone else); a game keeps saving into the village it started in, whatever the session does next; switching villages starts a clean game (a leftover HUD piece from the last one could crash it); a save the game can't read is kept on the device before a fresh start replaces it; an old-version village on the device imports as a current save; a village update that changed nothing on the server (deleted elsewhere) stays unsent instead of being dropped; and saves from every version (1 to 7) load, while corrupt or tampered ones are rejected without crashing.

### Performance and stability

- Faster drawing for slow devices and late waves: cached circles, arcs and shapes, a pooled and capped layer of floating numbers, health bars that redraw only when they change, and a faster gnome lookup.
- Very high waves (tested to 500+) stay stable: Da Baby Car's burst is capped, a bad frame time can no longer reach the game rules, spells check where they're cast, and sounds are skipped while the browser still has audio locked.
- Fixed a test that failed now and then (the two-tab test's message timing).

### Cleanup

- Unused images and sounds moved out of the shipped game into `unused-assets/` (outside `public/`), with a list of where each came from; the old research point token is kept there too.
- Removed code left over from replaced systems and duplicated helpers (unused functions, the old wall group upgrade, the unused `UNLOADED_FILES` list), and brought comments and docs up to date.

## 0.4.1

- **Brisket King's health bar** now rides along with him when he hops walls (and with the bounce in his step), and sits above his tallest pose, so it never covers him.
- **Brisket Feast from the altar:** clicking his altar (or him) during a wave sets off Brisket Feast. When it can't be used right now, the reason floats over him ("Used this wave", "He's asleep") and the altar is selected as usual.

## 0.4.0

- **Perk bar on every perk building:** every building with a perk tree (defenses, the Brisket King's altar, mines, storages, houses, DJ Babyface) shows its 5-slot perk bar next to its level from the start, empty until perks are researched in the RV Lab.
- **New hero: the Brisket King**, a melee hero who guards his altar (Defenses tab, from Village Hall 4, 10 levels).
  - He roams his area when there's no enemy to fight, walking around buildings and hopping over walls. In a wave he charges ground enemies near his altar, and they fight back.
  - The altar has five pictures as it levels up, one per 2 levels, and sits flush on its tiles.
  - After a wave he naps to heal (longer the more he was hurt); knocked out, he sleeps 2 minutes. He sleeps through any wave you start meanwhile. While he naps, a blue sleep bar over him fills as he heals, with the time left above it.
  - Click him during a wave for **Brisket Feast**: a heal, a speed and damage boost, and a slam.
  - Upgrading the altar levels him up, and he has a 3-path perk tree in the RV Lab.
  - His altar's info panel has a **Hero** tab: his portrait, health, damage, attack speed, guard range, status (with the nap timer) and Feast charges, plus what the next level adds.
  - His health bar wears a dark purple crown badge with his level, so he stands out from buildings and enemies.
  - He and his altar each have their own click sound.
- **Sky:** dusk and dawn now have their own pictures. Day fades into the dusk sky, then into night, and dawn runs the same way back, with buildings and enemies tinted warm in between.
- **DJ Babyface:** its level 2, 3 and 4 pictures now show as it is upgraded (level 5 shows the level 4 picture for now).

- **Phones and tablets:** the game plays by touch, sideways.
  - **Moving around:** drag to pan and pinch with two fingers to zoom.
  - **Placing:** a new building's ghost appears on a free spot. Drag it, or tap where it should go, then tap **Place** (or the ghost itself). **Cancel** / **Put Back** stop. Walls continue the row after each Place.
  - **Tapping:** small buttons are easier to hit by touch, and nothing stays highlighted after a tap.
  - **Screen:** holding the phone upright shows "Turn your phone sideways" and pauses the game. A full screen button sits on the title, login and pause screens; on iPhone, Add to Home Screen opens the game full screen instead.
  - **Browser:** the page no longer zooms, scrolls or pull-to-refreshes under your fingers, and How to Play shows touch controls.
- **Economy perk trees:** the Bitcoin Mine, Storage, Villager House and DJ Babyface each get 3 paths x 5 tiers in the RV Lab (60 new perks, e.g. auto-collecting mines, interest-paying storages, a gnome militia, an auto-DJ). The research window now has Defenses / Economy tabs.
- **New building: DJ Babyface**, a utility booth (Economy tab, from Village Hall 5, 5 levels).
  - Gnomes nearby work faster.
  - Defeating enemies fills its hype meter; when it's full, click the booth during a wave to Drop the Beat, and defenses in range fire much faster for a few seconds.
  - At night its light show keeps enemies in range from being restless.
  - Selecting it lights up every building in its range in purple, so you can see what it boosts.
- **New enemy: Skibidi Toilet**, a burrower in waves from Village Hall 5.
  - It tunnels underground, under your walls, to the nearest building, pops up to attack it, then tunnels on to the next.
  - Underground nothing can hit it, unless a F.L.O.C.K Tower sees it.
- **New enemy: Da Baby Car**, a raid boss mixed into every 2nd normal wave from Village Hall 6 (two from Village Hall 9).
  - It drives in a straight line for your Village Hall, smashing walls in one hit and ramming through any other building.
  - It has about 6 Tanks' health. When destroyed it bursts into a crowd of the wave's ground troops, and more of them in later waves.
  - The top bar warns you before such a wave.
- **Fixed: severe lag in late waves.** The enemies' path finder could re-check the same tiles over and over once walls got tough, so a single frame could freeze for many seconds around wave 100+. It's now exact and much faster: the worst frame at wave 128 went from about 16 s to under 30 ms.
- **Crowd cap for huge waves:** a wave never sends more than 400 enemies. Past that, each enemy is tougher instead (health, damage and rewards scaled, and they come further apart), so late waves are as hard and pay as much, with far less to draw. Wave 128: 401 enemies at ×4.55 instead of ~1,800.
  - Area damage (splash, pools, traps, quakes, Starfall, Ring of Fire, area poison and burns) hits a packed enemy about pack^0.66 times over, since it stands for a crowd. Without this, capped waves took 25-30% less damage than the crowds they replace. Tuned in simulations to within about 5% of the uncapped waves. Single-target shots are unchanged.
- **Enemy levels:** enemies show a level badge on their health bar, like buildings (dark red). It's how many times a basic one's health they have: wave 1 enemies are level 1, a packed wave-128 Grunt is about level 71.
- **Wall Breaker nerfed slightly:** its blast does 2,400 to walls (was 3,000), so Levels 7-8 take two blasts, and its radius is 1.75 tiles (was 2).
- **Wall level 8:** a lava tower is the new top wall (Village Hall 10, 3,800 HP). Wall levels now unlock at Village Hall 1, 2, 3, 5, 7, 8, 9 and 10, and walls grow clearly with level, from a thin post to a big tower.
- **Wave stars:** every wave is rated 1-3 stars by how much of your village survives (walls don't count). 3 stars pays +50% gold and RP, 2 stars +20%. The wave pill shows the rating live, and there's a new Star Collector achievement.
- **First-time tips:** the guide explains research points, wave stars, special waves, Da Baby Car, restless nights and edit mode the first time each one comes up ("Got it" / "No more tips").
- **Research tree:** tiers beyond your RV Lab's level stay hidden until it levels up.
- **New art:**
  - **Cannon:** four facings per level. It turns toward the enemy it's shooting, and looks around at random when there's nothing to shoot.
  - **Litman Mortar:** a right-facing picture per level. It faces left or right toward its target, and turns at random when idle.
  - **Storage:** three gold-fill pictures per level, switching at 1/3 and 2/3 of your max gold.
  - **DJ Babyface:** pictures for levels 2-4.
  - **Beat-ready icon:** shown over DJ Babyface when Drop the Beat is ready.
- **New sounds:** a beat-drop sound for Drop the Beat, and an ability-unlocked sound when a building gets a new ability tier. When a level-up unlocks a tier, the sound (and the "New ability!" pop) waits until the upgrade sound has finished.
- **DJ Babyface's overhead UI is cleaner:** the hype meter is a slim pill that stacks above the level chip or health bar instead of overlapping them. Between waves it only shows on hover or selection, and when it's full the beat-ready icon takes its place.
- **Cleanup:** removed leftover files from the project folder, and two unused sounds (the old dusk countdown music and tick) that were still being downloaded.
- **Docs:** [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md), a one-document overview of the project for presentations (pitch, features, numbers, architecture, engineering highlights, demo script). The README is brought up to date: touch support, waves on demand, gnome behavior, wall numbers and open questions.
- **Removed the outlines on hidden buildings:** in a packed village they covered everything. Fading and tile-first clicks still handle buildings behind others.

## 0.3.0

### RV Lab and defense abilities
- **New building: the RV Lab** (Economy tab, from Village Hall 4, 5 levels, one picture per level). A book bobs over it when research is ready, and clicking it opens its info panel, whose Research button opens the research window.
- **Ability trees for every defense:** three paths (A, B, C) of five tiers each, every tier unique to its building. Each one either covers a weakness or doubles down on a strength.
- **One pick per tier, made in the lab:** at each tier you pick Path A, B or C for a defense type, in any mix. Picks are final.
  - The pick goes straight onto every building of that type whose level is high enough (2 / 4 / 6 / 8 / 10). Lower-level buildings get it when upgraded. Nothing is bought per building.
- **Research points (RP):** earned from kills (tougher enemies give more) and by beating waves. Research costs 80 / 240 / 600 / 1,400 / 3,000 RP per tier.
- **Research window:** laid out as a skill tree, with a details panel that shows what each perk does, which of your buildings get it, and what it needs.
- **RV Lab guide:** a short follow-up tutorial with a free first research.
- **Existing villages are converted automatically** (save version 5). At each tier, the option most of a type's buildings had bought is kept, and research that isn't kept is refunded in RP.

### Day, night and waves
- **The day/night cycle runs on its own** (about 8 minutes: day 4 min, dusk 30 s, night 3 min, dawn 30 s). A sun or moon clock shows under the gold bar.
- **Start Wave works any time:** the wave attacks at whatever time it is.
- **Restless nights:** while it's dark, attacking enemies deal +25% damage and move 15% faster, but kills (and the wave's research points) pay +25%. A banner and the wave pill show it.
- **Night lighting:** enemy glows and building lights only show once it's dark.
- **New sounds:** day and night ambience replace the village music between waves and crossfade with the cycle. The attack music still plays during waves.
- **Free rebuilds:** everything destroyed in a wave is rebuilt for free when you beat it. During a wave you can still pay to rebuild a building early.

### Walls
- **Seven wall levels, one picture each**, including the new skull and lava walls. They unlock at Village Hall 1, 2, 3, 5, 7, 9 and 10.
- **New rubble** for destroyed level 6 and 7 walls.
- **Much cheaper walls:** 10 / 25 / 60 / 150 / 350 / 800 / 1,800 gold.
- Older walls keep their picture (save version 4).

### A less cluttered village
- **Clicks pick the building on the tile under the cursor first**, so tall buildings in front no longer steal clicks. A white outline shows what you're hovering.
- **See-through buildings:** buildings in front of the hovered or selected one fade to see-through.
- **Labels only when needed:** the level and tier pips are one small chip, shown only on the hovered or selected building (and in edit mode). Damaged buildings always show their health bar.
- **Ground plots:** a soft dirt plot under each building shows which tiles it uses.

### Also new
- **Profile:** a profile pill (top left) with your league, rank, achievements and lifetime stats, plus a badge for unclaimed rewards and news. Achievement sound.
- **Layout editor:** move buildings in edit mode, with a hotbar, Remove All and Save.
- **Other:** sign-up "are you human?" check (Cloudflare Turnstile), and the version label.
- **How to Play:** restructured, with pages for buildings, upgrades and the RV Lab.

## 0.2.0

- Online accounts (Supabase): login, up to 5 villages per account, achievements, leaderboard and league badges. Served from GitHub Pages at `/BrainRot-Tower-Defense/`.
