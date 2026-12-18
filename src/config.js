// AUTO-GENERATED from Game_Balance_Sheet.xlsx. Edit the spreadsheet, then re-export.
// Units: distances in tiles, times in seconds, money in gold.
// levels[i] = level i+1. Building cost at level 1 = shop price; later levels = upgrade price.
// waves[i] = the base wave for wave stage i+1; stages 6+ use the endless formula in logic/waves.js.
// Waves start when the player presses Start Wave. v0.9.5: difficulty follows the wave number, not the Village Hall:
// rules.waveStages says which stage (base wave) a wave number fights, and rules.waveRamp scales it up for every wave
// survived before it. Each enemy kind joins at its own wave (fromWave).
// Levels 6-10 extend the sheet's growth (costs x2, HP/damage x1.25, storage capacity x1.5);
// they are NOT in Game_Balance_Sheet.xlsx yet: copy them in before the next re-export.
// Map shape, image origin, town hall position, and spawn points live in src/mapTiles.js.
import { TILE_WORLD, FOOTPRINTS } from './gridConfig.js';

// The grid's numbers (tile size, corners, the hall's and the usual footprint) live in src/gridConfig.js; a type's own
// footprint is its `size` below.
const masteryPrices = {
  // Shakes. v0.24.3 (Brady: Mastery tiers are like upgrades, so they climb like them; tier 5 = RV Lab Level 10's price).
  // v0.16-0.24.2: 1,800 / 3,000 / 4,500 / 6,300 / 8,400.
  costs: [2000, 4000, 6500, 9000, 12000],
  // Bitcoin: set per merge below from its own merge fee (v0.19.3, Brady: Mastery costs more Bitcoin; it was 12,000,
  // 24,000, 40,000, 60,000, 85,000 for every type, so the dearest merges' Mastery was a bargain).
  // v0.24.1 (Brady): the RV Lab level each Mastery tier needs, Levels 6-10 (its Levels 1-5 open the perk tiers). A merged
  // building is all it needs besides; no finished perk path. (v0.24.0: Village Hall 12-15 and the finished path;
  // v0.18-0.23: RV Lab 2 / 4 / 6 / 8 / 10.)
  labLevel: [6, 7, 8, 9, 10]
};

// v0.17: Da Baby Car's burst when it's destroyed, shared by Tropy's army (one rule, so they never drift
// apart): `base` troops at wave `fromWave`, +1 every `perWaves` waves; past `maxCount` the burst keeps maxCount troops,
// each packed to stand for the rest (enemies.js babyCarBurstSize / babyCarBurstPack).
const BOSS_DEATH_SPAWN = { base: 6, perWaves: 5, fromWave: 10, maxCount: 24 };

export const CONFIG = {
  grid: { tileWidth: TILE_WORLD.width, tileHeight: TILE_WORLD.height, townHallSize: FOOTPRINTS.townHall, buildingSize: FOOTPRINTS.default },
  startingGold: 250, // 100 rebuilds the ruined Village Hall (level 0 -> 1), 150 buys the first Mine
  heroAbilityLevelInterval: 5,
  // v0.17 late game
  // v0.19 (Brady): Prestige (src/logic/prestige.js): one for each village that beats the Final Siege, up to `max`; each
  // adds pctPerLevel% to the Bitcoin and Shakes every village of the account earns.
  prestige: { max: 5, pctPerLevel: 5 },
  overdrive: { bonusCap: 0.5, decay: 0.97, growth: 1.1, bitcoin: 50000, shakes: 1500, bitcoinCap: 900000, shakesCap: 25000 },

  rules: {
    finale: { wave: 150, escortMultiplier: 3, singleBossEscortMultiplier: 4,
      // Every enemy in How to Play's Bosses tab (v0.17, Brady): the raid bosses and the four giants, 2 each, as featured
      // bosses: on top of the army (which keeps its own giants), never packed, at the front of their entrance.
      bosses: { babycar: 2, tropy: 2, grimace: 2, glurbo: 2, patapim: 2, lirili: 2, nick: 2 } }, // (v0.19.6: + Nick Eh 30)
    // v0.18 (Brady): hard boss waves before the Final Siege, built like it (finale.js siegeAt): the bosses and giants
    // (`bosses`, featured: on top of the army, never packed) and an army escortMultiplier x the wave's. Each is harder
    // than the one before (the Final Siege's escort is 3x); a lost one is a normal retry. bonusBounty: x the wave's
    // bounty paid on top when it's won (a Boss Wave pays 1x). Tropy joins at wave 60 and the giants from wave 31, so
    // The Vanguard has only Da Baby Cars. Brady also asked for one every 25 waves: the smaller ones at 25, 75 and 125
    // sit between the big ones, and no Boss Wave comes within noBossWaveWithin waves of them (waves.js waveThemeKey).
    sieges: [
      { key: 'vanguard', wave: 25, name: 'The Vanguard', hint: 'Two Da Baby Cars lead a bigger army. Your first Siege!',
        escortMultiplier: 1.25, bonusBounty: 1.5, noBossWaveWithin: 5, bosses: { babycar: 2 } },
      { key: 'siege1', wave: 50, name: 'The First Siege', hint: 'Da Baby Car and every giant, with a bigger army. Hold your Village Hall!',
        escortMultiplier: 1.5, bonusBounty: 2, bosses: { babycar: 1, glurbo: 1, lirili: 1, grimace: 1 } }, // (v0.19: Brr Brr Patapim is a boss from wave 90)
      { key: 'onslaught', wave: 75, name: 'The Onslaught', hint: 'Tropy, Da Baby Car and every giant, with a bigger army.',
        escortMultiplier: 1.75, bonusBounty: 1.5, noBossWaveWithin: 5, bosses: { babycar: 1, tropy: 1, glurbo: 1, lirili: 1, grimace: 1 } },
      { key: 'siege2', wave: 100, name: 'The Second Siege', hint: 'Tropy, Brr Brr Patapim, two Da Baby Cars and every giant, with an army twice the size.',
        escortMultiplier: 2, bonusBounty: 2, bosses: { babycar: 2, tropy: 1, glurbo: 1, lirili: 1, patapim: 1, grimace: 1 } },
      { key: 'warpath', wave: 125, name: 'The Warpath', hint: 'Two Tropies, Brr Brr Patapim, Nick Eh 30, two Da Baby Cars and every giant, with a huge army.',
        escortMultiplier: 2.5, bonusBounty: 1.5, noBossWaveWithin: 5, bosses: { babycar: 2, tropy: 2, glurbo: 1, lirili: 1, patapim: 1, nick: 1, grimace: 1 } } // (v0.19.6: + Nick Eh 30)
    ],
    endless: { hpGrowth: 1.03, checkpointEvery: 10, repeatPay: 0.25 },
    // v0.24 (Brady): a player's aura or spell reaches a building only when at least this share of its footprint is
    // inside the circle (src/logic/coverage.js). Walls (long segments) and enemy effects still count any part.
    auraCoverage: 0.5,
    // v0.24: knockback resistance (CONFIG.enemies[kind].knockResist, 0..1) and the tiredness that stops endless pushing:
    // each tile an enemy is pushed adds `perTile`, it fades by `decay` a second, the first `free` tiles cost nothing, and
    // a push is cut by (tired - free) / `full`. Pushes can't keep up more than `decay` tiles a second for long, slower
    // than any enemy that can be pushed walks (0.5), so nothing is held back forever.
    knockFatigue: { perTile: 1, decay: 0.4, free: 1, full: 2 },
    // Everything destroyed in a night is rebuilt for free when the wave is beaten. During a wave a destroyed
    // building (not a wall) can be rebuilt early for this share of its current level's cost.
    rebuildCostShare: 0.3,
    // Wave stages (v0.9.5): the wave number where each stage starts (stage 1 first). A stage picks the base wave
    // (CONFIG.waves, then the endless formula: the old per-Village-Hall base waves), its rotating themes and its
    // most entrances; past the last start, the last stage. Difficulty no longer depends on the Village Hall.
    waveStages: [1, 4, 7, 10, 14, 18, 23, 28, 34, 40, 48, 56, 65, 75, 85],
    // The most entrances (MAP paths, 8 on the v0.9.2 map) a wave can come in from, per wave stage (stage 1 first;
    // past the end, the last). Each wave picks a random number from 1 up to it (waves.js planPaths), the same enemies
    // spread across them; wave 1 always comes from the top. Every entrance is in play from stage 13 (wave 65).
    entrancesByStage: [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 8, 8],
    // Rebuilding is always paid in gold. A level bought with Burgers (RV Lab, Fuel Station, Brisket King) counts
    // as this much gold per Burger, so its rebuild price grows with the level like every other building's.
    shakeGoldValue: 10, // (v0.16: 1 Shake = 10 Bitcoin everywhere; was 15)
    // Safety net so a ruined economy can always recover: the Village Hall itself makes gold (base +
    // perLevel per level above 1; none while the starting hall is in ruins), paid in batches of `batch`.
    hallIncome: { base: 1, perLevel: 0.5, batch: 5 },
    storageDrainOnDestroy: 0.5,
    // Waves start on the Start Wave button, at whatever time of day it is. Pressing it starts a countdown
    // (waveCountdown s, the length of the music_planning track, which ends as the wave hits; the tutorial's
    // first wave counts down tutorialCountdown s) while "!" markers show where the enemies will come from.
    waveCountdown: 30,
    tutorialCountdown: 10,
    // Every wave survived makes the next ones bigger: +countPerWave enemies and +hpPerWave enemy HP
    // (shares of the wave stage's base wave, linear: wave 11 has 1 + 10 x 0.08 = 1.8x the enemies).
    waveRamp: { countPerWave: 0.08, hpPerWave: 0.05 },
    // v0.18 (Brady: the game got too easy with the new defenses): every enemy of every wave, Sieges and Endless too,
    // has this much more health (waves.js triggerWave multiplies the wave's hpMultiplier; summoned troops take their
    // wave's). Bounties stay the same, and damage spells don't grow with it (spells.js waveToughness divides it out).
    enemyHealth: 1.25,
    // Starting the next wave within this many seconds of clearing the last counts as a quick start
    // (the "Bring It On" achievement).
    quickStartSeconds: 10,
    // Research points (Shakes): each defeated enemy pays its bounty / 10 (v0.16, 1 Shake = 10 Bitcoin; fractions
    // carry over, researchPoints.js killResearchPoints; v0.16 removed the per-kind researchPoints fields), plus
    // this many x the wave number for surviving a night (v0.16: 33, was 22: 22 at 15 Bitcoin a Shake, now at 10).
    researchPointsPerWave: 33, // A guaranteed share of each clear, in addition to enemy bounties.
    // RP (shown as Shakes since v0.14) is a capped resource. The cap is the Village Hall's own Shake store (townHall
    // levels' shakeCapacity) plus every Shake Storage's capacity (shakeStorage levels); the RV Lab no longer sets it
    // (v0.5-v0.13: rpCaps [400, 700, 1500, 3500, 6500, 10000] by RV Lab level). Shakes earned beyond the cap are lost; a
    // balance already over it (an older save) stays and can be spent. tests/shakes.test.js checks that the biggest Shake
    // price open at every Village Hall fits the cap of that hall plus its allowed Shake Storages at their top level.
    // The Village Hall's own trickle of Shakes, like its gold (hallIncome): base + perLevel per level above 1, in Shakes
    // per second, the hall's Bitcoin income / 10 (v0.16: 0.1 a second at Village Hall 1 = 6 a minute, 1.05 at 20; was
    // 1 a minute to 10.5), paid straight into the balance in batches of `batch`.
    hallShakeIncome: { base: 0.1, perLevel: 0.05, batch: 1 },
    // Resetting a type's path costs this share of what its picks cost to research (no refund of the picks).
    respecShare: 0.5,
    spawnInterval: 0.8,
    // Each entrance spawns every spawnInterval + perEntrance x (open entrances - 1) s (src/logic/waves.js spawnGap):
    // 1 entrance 0.8 s, 2 -> 0.9, 4 -> 1.1, 8 -> 1.5. v0.15: perEntrance 0.1, halfway between the flat 0.8 s before
    // v0.12.5 and v0.12.5's 0.2 (8 entrances: 2.2 s), which players found too slow. Entrances still open one at a time:
    // a wave starts from startingEntrances (2 when it has `startTwoFrom` or more, else 1) and the next joins every `every` s.
    // v0.17 minimum rate (waves.js spawnTiming): from wave `minRateFrom`, a wave sends at least `minRate` enemies a second
    // in total, shared by its planned entrances, so a wave from one or two sides isn't a slow single file: each entrance
    // spawns sooner and, past ~1.5 per gap, in a group side by side (1 entrance: 3 every 0.83 s instead of 1 every 0.8 s;
    // 2: 2 every 1.1 s each; 4 or more: as before). The crowd-cap pack still stretches every gap.
    spawnSpread: { perEntrance: 0.1, every: 8, startTwoFrom: 5, minRate: 3.6, minRateFrom: 5 },
    // Anti-stall (src/logic/enrage.js): `after` s after a wave's last enemy spawns, enemies start to enrage.
    enrage: { after: 90, ramp: 30, maxDamage: 5, maxSpeed: 2 },
    // Restless nights (src/logic/enrage.js): while it's dark, attacking enemies deal `damage`x damage and move
    // `speed`x faster, and every kill (and the wave-cleared research points) pays +lootBonus gold and RP.
    night: { damage: 1.25, speed: 1.15, lootBonus: 0.25 },
    // The regular boss slots (src/logic/bossSchedule.js): from wave `fromWave`, every `every`th wave (normal waves only,
    // not pure themes) brings `count` bosses, `countLate` from wave `lateWave`. v0.17: the 1st slot is always Da Baby
    // Car; the 2nd cycles through the new bosses the village has met (Da Baby Car until one is met).
    babyCar: { fromWave: 18, every: 2, count: 1, lateWave: 34, countLate: 2 },
    // Wave stars (src/logic/waveStars.js): each beaten wave is rated by how many of the buildings standing
    // when it started (walls don't count) were lost: none = 3 stars, at least `twoStarShare` still standing =
    // 2 stars, else 1. `bonus[stars - 1]` of the wave's gold and RP is paid on top.
    // v0.19 (Brady): `streak`: 3-star waves in a row pay extra Shakes, `step` more of the wave's Shakes for each one after
    // the first, up to `max` (2 in a row +10%, 6 or more +50%). A lower rating or a lost wave starts it over (waveStars.js).
    waveStars: { twoStarShare: 0.75, bonus: [0, 0.2, 0.5], streak: { step: 0.1, max: 0.5 } },
    // Crowd cap (applyCrowdCap in src/logic/waves.js): a wave never sends more than maxEnemies (bosses not
    // counted). Past that, there are fewer enemies and each one is "packed": its health, damage, gold and RP
    // are multiplied by the wave's pack factor, so the wave is as strong (and pays as much) as before, with far
    // fewer sprites to draw and move. Packed enemies are drawn a little bigger (up to maxSizeBoost).
    // areaExponent: area damage (splash, pools, traps...) hits a packed enemy pack ** areaExponent times over
    // (combat.js areaPack), tuned so a capped wave takes about as much damage as the uncapped crowd would.
    crowdCap: { maxEnemies: 400, maxSizeBoost: 0.35, areaExponent: 0.66 },
    // Wave stages 6-11 (the old Village Halls 6-11): their base wave is the previous stage's with x endlessCountGrowth
    // enemies and x endlessHpGrowth health (stages 12-15: topHallGrowth below) (v0.5: 1.18 / 1.14 from the scripted VH5 wave; was 1.15 / 1.1 from VH4).
    endlessCountGrowth: 1.18,
    // Capacity-based waves (v0.16, src/logic/waves.js): each wave stage's base wave holds waveCapacity[stage - 1] Space
    // (every enemy's `space`), measured from the v0.15 base waves; wave n holds that x waveRamp's count ramp. The
    // stage's mix is Space shares, and a kind that joins later (fromWave) takes its base Space (baseCount x space,
    // grown per stage) out of the regular troops (lateKindPool, each cut by the same share, at most lateKindMaxCut),
    // so a new kind never makes a wave bigger. (v0.6-v0.15 took 70% of its health back out instead: lateKindOffset.)
    waveCapacity: [7, 17, 50, 71, 162, 193, 230, 265, 311, 351, 420, 443, 466, 479, 494],
    lateKindPool: ['grunt', 'slinger', 'bomber', 'tank', 'shark', 'thief'],
    lateKindMaxCut: 0.6, // v0.7: 0.35 -> 0.55 so Village Halls 9-11 make room for Lirili Larila, the new Patapim and Bombombini too; v0.22.2: 0.6 for Tim Cheese, so waves keep their v0.15 strength
    endlessHpGrowth: 1.14,
    // Wave stages 12-15 (v0.8 as Village Halls 12-15, wave stages since v0.9.5): past stage `from` - 1 (11) the base
    // waves grow gentler than the endless formula above: x `count` enemies and x `hp` health per stage (x1.07
    // strength). Kinds that join later (fromWave) grow the same way past their stage.
    topHallGrowth: { from: 12, count: 1.04, hp: 1.03 },
    maxTownHallLevel: 20, // (v0.11: 15 -> 20)
    // (v0.6.1-v0.7 had Bonus Slots at Village Hall 11: 5 extra defenses of any kind past their caps. v0.8 replaced
    // them with fixed caps per hall (limits). A village that built past a cap keeps those buildings, but can't build
    // another of that type until it's back under the cap: checkBuy in src/logic/buildings.js.)
    mineCoinIconThreshold: 0.1,
    buildingGap: 0
  },
  // Ground-enemy pathfinding: crossing a tile costs 1; a standing wall or building costs extra (they
  // have to break it), so enemies walk around when the detour is cheaper than smashing through.
  pathing: { wallCostPerHp: 0.02, buildingCostPerHp: 0.02, buildingExtraCost: 20 },
  projectiles: {
    cannon: { speed: 12 },
    archer: { speed: 16 },
    wizard: { speed: 10 },
    firework: { speed: 9 },
    mortar: { flightTime: 1.2 },
    catapult: { flightTime: 1.8 }, // a long, high lob
    spear: { speed: 22 },          // the Spear Thrower's spear flies in a straight line (see fireSpear in combat.js)
    sniper: { speed: 30 },         // v0.22: the Sniper Tower's round, a bright tracer (ProjectileView); v0.23.3: 60 -> 30 tiles/s so it shows (Brady), still the fastest shot
    ksi: { speed: 11 },            // the KSI Tower's bottle (spins in flight, bursts into a chilling splash)
    multiball: { speed: 14 },      // the MultiTurret's small cannonballs (v0.16; combat.js DEFENSE_PROJECTILE)
    slinger: { speed: 10 },
    cookie: { speed: 9 },          // v0.17: the Rizzler's cookie (spins like the Slinger's shuriken)
    six7: { speed: 9 },            // v0.19.5: the 67 Kid's 67...
    six7charged: { speed: 7.5 },   // ...his charged one (every 7th throw), heavier and slower...
    six: { speed: 11 },            // ...and the 6 and 7 it splits into when it lands (sixSeven.js)
    seven: { speed: 11 },
    bomber: { dropTime: 0.4 },
    vaca: { flightTime: 0.8, bounceTime: 0.35 }, // La Vaca Saturno's boulder: the throw, then each bounce
    missile: { fallTime: 1.5 }                   // Big Yahu's missile: the red target shows this long before it lands
  },
  // Day/night clock in seconds: a cycle of its own (about 8 minutes), separate from the waves.
  dayNight: { daySeconds: 240, duskSeconds: 30, nightSeconds: 180, dawnSeconds: 30 },
  camera: { startZoom: 0.75, minZoom: 0.33, maxZoom: 2.0, dragThresholdPx: 6 }, // 0.33: the whole map and every entrance fit (GameScene.minZoom keeps the screen filled: 0.34 at 1280 x 720)
  townHall: {
    name: "Village Hall",
    // Every game starts with the hall in ruins (level 0): nothing can be built, no gnomes live there,
    // and the day/night clock waits until it's rebuilt (levels[0].upgradeCost).
    // shakeCapacity (v0.14): the hall's own small Shake store (v0.16: its Bitcoin capacity / 10; was 100 x its level), part of the Shake cap with
    // every Shake Storage (researchPoints.js rpCap). The hall also makes a trickle of Shakes (rules.hallShakeIncome).
    ruin: { hp: 600, capacity: 500, shakeCapacity: 50 },
    levels: [
      { upgradeCost: 100, hp: 1200, capacity: 500, shakeCapacity: 50 },
      { upgradeCost: 300, hp: 1500, capacity: 750, shakeCapacity: 75 },
      { upgradeCost: 1000, hp: 1875, capacity: 1000, shakeCapacity: 100 },
      { upgradeCost: 2500, hp: 2344, capacity: 1500, shakeCapacity: 150 },
      { upgradeCost: 5000, hp: 2930, capacity: 2000, shakeCapacity: 200 },
      { upgradeCost: 10000, hp: 3663, capacity: 2500, shakeCapacity: 250 },
      { upgradeCost: 20000, hp: 4579, capacity: 3000, shakeCapacity: 300 },
      { upgradeCost: 40000, hp: 5724, capacity: 3500, shakeCapacity: 350 },
      { upgradeCost: 80000, hp: 7155, capacity: 4000, shakeCapacity: 400 },
      { upgradeCost: 160000, hp: 8944, capacity: 4500, shakeCapacity: 450 },
      // v0.6: Village Hall 11. 250,000 fits in 5 top storages + the hall (309,500).
      { upgradeCost: 250000, hp: 11180, capacity: 5000, shakeCapacity: 500 },
      // v0.8: Village Halls 12-15 and v0.11: 16-20 (HP x1.25, capacity +500 per level). v0.13.1: upgrades cost more, to
      // match the bigger Storage Levels 11-20 (v0.13). Each one is about 89% of the gold the hall before it can hold with
      // its 6 Storages at its level, plus the hall: 400,000 of 443,000 (VH11), 460,000 / 515,500, 520,000 / 588,000,
      // 590,000 / 660,500, 650,000 / 733,000, 720,000 / 805,500, 780,000 / 878,000, 850,000 / 950,500, 920,000 / 1,023,000
      // (VH19). They were 300k, 340k, 380k, 410k, 450k, 480k, 520k, 550k, 600k.
      { upgradeCost: 400000, hp: 13975, capacity: 5500, shakeCapacity: 550 },
      { upgradeCost: 460000, hp: 17469, capacity: 6000, shakeCapacity: 600 },
      { upgradeCost: 520000, hp: 21836, capacity: 6500, shakeCapacity: 650 },
      { upgradeCost: 590000, hp: 27295, capacity: 7000, shakeCapacity: 700 },
      { upgradeCost: 650000, hp: 34119, capacity: 7500, shakeCapacity: 750 },
      { upgradeCost: 720000, hp: 42649, capacity: 8000, shakeCapacity: 800 },
      { upgradeCost: 780000, hp: 53311, capacity: 8500, shakeCapacity: 850 },
      { upgradeCost: 850000, hp: 66639, capacity: 9000, shakeCapacity: 900 },
      { upgradeCost: 920000, hp: 83299, capacity: 9500, shakeCapacity: 950 }
    ]
  },
  // v0.5: Levels 6-10 make 12-33% more (same fill time): late halls took 2-10 hours of full mines to max out.
  // v0.22.5 (Brady): upgrades (Level 2 and up) cost Shakes, at 1 Shake per 10 Bitcoin of the old price (costCurrency 'rp');
  // building one (Level 1) still costs Bitcoin, so a new village and the tutorial are never stuck. Every level fits the
  // Shake cap of the Village Hall that opens it (tests/v0225-shakePrices.test.js). The Bitcoin Storage is priced the same.
  mine: {
    name: "Bitcoin Mine",
    unlockTownHall: 1,
    levels: [
      { cost: 150, hp: 300, production: 2, stockCap: 120 },
      { cost: 30, costCurrency: 'rp', hp: 375, production: 4, stockCap: 300 },
      { cost: 60, costCurrency: 'rp', hp: 469, production: 6, stockCap: 540 },
      { cost: 120, costCurrency: 'rp', hp: 586, production: 9, stockCap: 900 },
      { cost: 240, costCurrency: 'rp', hp: 732, production: 12, stockCap: 1440 },
      { cost: 480, costCurrency: 'rp', hp: 915, production: 18, stockCap: 2420 },
      { cost: 960, costCurrency: 'rp', hp: 1144, production: 24, stockCap: 3610 },
      { cost: 1920, costCurrency: 'rp', hp: 1430, production: 31, stockCap: 5220 },
      { cost: 3840, costCurrency: 'rp', hp: 1788, production: 39, stockCap: 7360 },
      { cost: 7680, costCurrency: 'rp', hp: 2235, production: 48, stockCap: 10150 }
    ]
  },
  storage: {
    name: "Bitcoin Storage",
    unlockTownHall: 1,
    // v0.13: 20 levels (was 10), 10 pictures (BuildingView ART_TIERS.storage: a new Level 1, the old 5 pictures on
    // Levels 2-3 ... 10-11, new pictures on 12, 13, 14 and 15, which 16-20 keep). Capacity and HP by level number are
    // unchanged for Levels 1-10 (so every "cost fits in storage" sum still holds), then capacity +12,000 and HP x1.25 per
    // level. Upgrades cost about half what they did (Level 10 was 51,200, now 24,000), so a village is quicker to
    // rebuild. Older saves: every Storage moved up one level (migrateV8), so it keeps its picture and holds more.
    // v0.18 (Brady: too cheap): Levels 2-10 cost what a Bitcoin Mine of that level costs (300 ... 76,800, were 100 ...
    // 24,000), then +11,520 a level to 192,000 at Level 20 (were 36,000 ... 150,000). The shop price stays 100.
    levels: [
      { cost: 100, hp: 500, capacity: 1000 },
      { cost: 30, costCurrency: 'rp', hp: 625, capacity: 2000 },
      { cost: 60, costCurrency: 'rp', hp: 781, capacity: 3500 },
      { cost: 120, costCurrency: 'rp', hp: 977, capacity: 5500 },
      { cost: 240, costCurrency: 'rp', hp: 1221, capacity: 8000 },
      { cost: 480, costCurrency: 'rp', hp: 1526, capacity: 12000 },
      { cost: 960, costCurrency: 'rp', hp: 1908, capacity: 18000 },
      { cost: 1920, costCurrency: 'rp', hp: 2385, capacity: 27000 },
      { cost: 3840, costCurrency: 'rp', hp: 2981, capacity: 40500 },
      { cost: 7680, costCurrency: 'rp', hp: 3726, capacity: 61000 },
      { cost: 8832, costCurrency: 'rp', hp: 4658, capacity: 73000 },
      { cost: 9984, costCurrency: 'rp', hp: 5822, capacity: 85000 },
      { cost: 11136, costCurrency: 'rp', hp: 7278, capacity: 97000 },
      { cost: 12288, costCurrency: 'rp', hp: 9097, capacity: 109000 },
      { cost: 13440, costCurrency: 'rp', hp: 11372, capacity: 121000 },
      { cost: 14592, costCurrency: 'rp', hp: 14215, capacity: 133000 },
      { cost: 15744, costCurrency: 'rp', hp: 17768, capacity: 145000 },
      { cost: 16896, costCurrency: 'rp', hp: 22210, capacity: 157000 },
      { cost: 18048, costCurrency: 'rp', hp: 27763, capacity: 169000 },
      { cost: 19200, costCurrency: 'rp', hp: 34704, capacity: 181000 }
    ]
  },
  // Shake Collector (src/logic/shakes.js): makes Shakes over time into its own stock, collected through Info.
  // Production in Shakes per second. v0.16 (1 Shake = 10 Bitcoin): production and stock are a same-level Bitcoin Mine's
  // / 10 (12 a minute at Level 1, 288 at Level 10; were 4.7 and 39.8), so the stock fills in 1-3.5 minutes like a
  // mine's. Gnomes work Collectors too (src/logic/villagers.js).
  // Levels need the usual Village Hall. Count: limits.shakeCollector (1 at VH3, 2 at VH6, 3 at VH10, 4 at VH14).
  shakeCollector: {
    name: "Shake Collector",
    unlockTownHall: 3,
    levels: [
      { cost: 1000, hp: 400, production: 0.2, stockCap: 12 },
      { cost: 2000, hp: 500, production: 0.4, stockCap: 30 },
      { cost: 4000, hp: 625, production: 0.6, stockCap: 54 },
      { cost: 8000, hp: 781, production: 0.9, stockCap: 90 },
      { cost: 15000, hp: 977, production: 1.2, stockCap: 144 },
      { cost: 25000, hp: 1221, production: 1.8, stockCap: 242 },
      { cost: 40000, hp: 1526, production: 2.4, stockCap: 361 },
      { cost: 60000, hp: 1907, production: 3.1, stockCap: 522 },
      { cost: 90000, hp: 2384, production: 3.9, stockCap: 736 },
      { cost: 120000, hp: 2980, production: 4.8, stockCap: 1015 }
    ]
  },
  // Shake Storage (v0.14): raises the Shake cap by its capacity (researchPoints.js rpCap, with the Village Hall's own
  // shakeCapacity). 16 levels, a picture per 2 (bld_shakeStorage_lv1-8, each in 3 fills). Count: limits.shakeStorage
  // (1 at VH3, 2 at VH8). v0.16 (1 Shake = 10 Bitcoin): each level holds a same-level Bitcoin Storage's capacity / 10
  // (100 to 13,300; v0.15.6 was 1,050 to 16,250).
  // Enemies that hit it drain Shakes, as a Storage drains gold.
  shakeStorage: {
    name: "Shake Storage",
    unlockTownHall: 3,
    // v0.18: upgrades cost 1.5x a Bitcoin Storage of the same level, as before, at its new prices (450 ... 218,880).
    levels: [
      { cost: 150, hp: 600, capacity: 100 },
      { cost: 450, hp: 750, capacity: 200 },
      { cost: 900, hp: 940, capacity: 350 },
      { cost: 1800, hp: 1170, capacity: 550 },
      { cost: 3600, hp: 1460, capacity: 800 },
      { cost: 7200, hp: 1830, capacity: 1200 },
      { cost: 14400, hp: 2290, capacity: 1800 },
      { cost: 28800, hp: 2860, capacity: 2700 },
      { cost: 57600, hp: 3570, capacity: 4050 },
      { cost: 115200, hp: 4470, capacity: 6100 },
      { cost: 132480, hp: 5580, capacity: 7300 },
      { cost: 149760, hp: 6980, capacity: 8500 },
      { cost: 167040, hp: 8725, capacity: 9700 },
      { cost: 184320, hp: 10906, capacity: 10900 },
      { cost: 201600, hp: 13633, capacity: 12100 },
      { cost: 218880, hp: 17041, capacity: 13300 },
      // v0.24 (Brady): 20 levels like the Bitcoin Storage (Levels 17-20 at Village Halls 17-20), the same steps on.
      { cost: 236160, hp: 21301, capacity: 14500 },
      { cost: 253440, hp: 26626, capacity: 15700 },
      { cost: 270720, hp: 33283, capacity: 16900 },
      { cost: 288000, hp: 41604, capacity: 18100 }
    ]
  },
  // Each house is home to `gnomes` villagers. Between waves every gnome works a Mine or a Shake Collector (more gold / Shakes); during attacks
  // they repair damaged buildings. See villagers below and src/logic/villagers.js.
  house: {
    name: "Villager House",
    unlockTownHall: 1,
    // Odd levels add a gnome (1 at level 1, 5 at level 9); even levels make every gnome here better:
    // gnomeMine = share of a mine's rate each gnome mines into its sack, gnomeRepair = share of a
    // building's max HP each gnome repairs per second during attacks.
    levels: [
      { cost: 200, hp: 300, gnomes: 1, gnomeMine: 0.25, gnomeRepair: 0.02 },
      { cost: 400, hp: 375, gnomes: 1, gnomeMine: 0.30, gnomeRepair: 0.025 },
      { cost: 800, hp: 469, gnomes: 2, gnomeMine: 0.30, gnomeRepair: 0.025 },
      { cost: 1600, hp: 586, gnomes: 2, gnomeMine: 0.36, gnomeRepair: 0.029 },
      { cost: 3200, hp: 732, gnomes: 3, gnomeMine: 0.36, gnomeRepair: 0.029 },
      { cost: 6400, hp: 915, gnomes: 3, gnomeMine: 0.41, gnomeRepair: 0.034 },
      { cost: 12800, hp: 1144, gnomes: 4, gnomeMine: 0.41, gnomeRepair: 0.034 },
      { cost: 25600, hp: 1430, gnomes: 4, gnomeMine: 0.47, gnomeRepair: 0.038 },
      { cost: 51200, hp: 1788, gnomes: 5, gnomeMine: 0.47, gnomeRepair: 0.038 },
      { cost: 102400, hp: 2235, gnomes: 5, gnomeMine: 0.52, gnomeRepair: 0.0425 }
    ]
  },
  // Research building (src/logic/abilities.js, src/abilityConfig.js): researches the defenses' ability
  // paths. v0.18 (Brady): 10 levels (were 5), one per Village Hall from 4 to 13. The odd levels open the path tiers
  // (tier T at level 2T - 1: a Level 1-2 lab researches Tier 1 only, Level 9 opens Tier 5; labMaxTier) and the even
  // ones opened the Mastery tiers until v0.24 (they follow the Village Hall now, masteryPrices.townHall). A picture per 2 levels (BuildingView).
  // Each level also needs a Village Hall level (`townHall`), on top of the usual "no higher than the Village Hall" rule.
  // Building it (level 1) costs gold; its upgrades cost research points: a level with `costCurrency: 'rp'`
  // charges its `cost` in RP instead of gold (any building or level can do this: the Fuel Station will too).
  rvlab: {
    name: "RV Lab",
    size: 2, // the usual 2x2 (it was 3x3: too big beside the rest of the village)
    unlockTownHall: 4,
    // Shake prices fit the Shake cap of their Village Hall (tests/shakes.test.js). v0.17 had 450 / 1,200 / 1,800 / 5,000.
    levels: [
      { cost: 4000, hp: 1000, townHall: 4 },
      { cost: 500, costCurrency: 'rp', hp: 1250, townHall: 5 },
      { cost: 900, costCurrency: 'rp', hp: 1563, townHall: 6 },
      { cost: 1400, costCurrency: 'rp', hp: 1953, townHall: 7 },
      { cost: 2500, costCurrency: 'rp', hp: 2441, townHall: 8 },
      { cost: 4000, costCurrency: 'rp', hp: 3052, townHall: 9 },
      { cost: 6000, costCurrency: 'rp', hp: 3815, townHall: 10 },
      { cost: 8000, costCurrency: 'rp', hp: 4768, townHall: 11 },
      { cost: 10000, costCurrency: 'rp', hp: 5960, townHall: 12 },
      { cost: 12000, costCurrency: 'rp', hp: 7451, townHall: 13 }
    ]
  },
  // Fuel Station (src/logic/spells.js): an economy building from Village Hall 2 that brews spells with research
  // points in its window. Brewed spells wait on the hotbar; in a wave, click one, then the map, to cast it (each is
  // used up). v0.18 (Brady): 12 levels (were 8), one per Village Hall from 2 to 13. The odd levels open a spell
  // (spells[kind].level 1 / 3 / 5 / 7 / 9 / 11) and the even ones make every spell powerPerStep stronger (spellPower:
  // +12% at Level 2, +72% at Level 12). How many spells the village can carry: spellSlots[Village Hall level - 1].
  // Level 1 costs gold; its upgrades cost RP (costCurrency: 'rp'), priced to fit the Shake cap of their Village Hall
  // (tests/shakes.test.js). radius in tiles, duration in s; brewCost in RP. The first Rage is free while the Fuel Station guide
  // runs (fuelGuide in spells.js).
  fuelStation: {
    name: "Fuel Station",
    size: 2,
    unlockTownHall: 2,
    spellSlots: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    powerPerStep: 0.144, // every even level: x1.72 at Level 10 (v0.18-0.23: 0.12 over 12 levels, the same top power)
    // v0.24 (Brady): 10 levels (was 12), a picture each 2-3 (assetPlan ART_TIERS); each level needs a Village Hall level
    // (VH2 -> VH11). Top price and health kept, the levels between spread evenly. Save 19 moves Levels 11-12 to 10 and
    // gives their Shakes back (save.js migrateV18). v0.17's 8 levels cost 150 ... 4,500 Shakes (VH10 for Level 8).
    levels: [
      { cost: 400, hp: 500, townHall: 2 },
      { cost: 150, costCurrency: 'rp', hp: 657, townHall: 3 },
      { cost: 300, costCurrency: 'rp', hp: 863, townHall: 4 },
      { cost: 500, costCurrency: 'rp', hp: 1133, townHall: 5 },
      { cost: 900, costCurrency: 'rp', hp: 1489, townHall: 6 },
      { cost: 1400, costCurrency: 'rp', hp: 1955, townHall: 7 },
      { cost: 2100, costCurrency: 'rp', hp: 2568, townHall: 8 },
      { cost: 3200, costCurrency: 'rp', hp: 3373, townHall: 9 },
      { cost: 5000, costCurrency: 'rp', hp: 4431, townHall: 10 },
      { cost: 7500, costCurrency: 'rp', hp: 5821, townHall: 11 }
    ],
    // Each spell is an item (`name`, its title everywhere, with its icon art-source/spells/ui_spell_<kind>.png) with an
    // `effect` (shown under the name: "Karuba Coffee" / "Rage: defenses fire faster..."). Ids stay rage, heal, ...
    spells: {
      rage: { name: 'Karuba Coffee', effect: 'Rage', level: 1, brewCost: 60, radius: 4, duration: 8, fireRatePct: 50, damagePct: 30 },
      heal: { name: 'Donut', effect: 'Heal', level: 3, brewCost: 75, radius: 4, duration: 8, healPctPerSec: 4 },
      freeze: { name: 'Ice Bag', effect: 'Freeze', level: 5, brewCost: 120, radius: 3, duration: 4, bossSlow: 0.5 },
      heat: { name: 'Spicy Tornado', effect: 'Heat Field', level: 7, brewCost: 150, radius: 3, duration: 8, dps: 40 },
      invisibility: { name: 'Chocolate Milk', effect: 'Invisibility', level: 9, brewCost: 180, radius: 3.5, duration: 6 },
      lightning: { name: 'Energy Drink', effect: 'Lightning Strike', level: 10, brewCost: 270, radius: 3.5, duration: 0, targets: 3, damage: 600 }
    }
  },
  // DJ Babyface (src/logic/dj.js): a utility building. Gnomes working inside its range go gnomeBoostPct%
  // faster; enemies defeated fill its hype meter (hypeNeeded), and a full meter lets the player Drop the Beat
  // (its hotbar slot during a wave): defenses in range fire beatPct% faster for beatSeconds. At night its
  // light show calms enemies in range (not restless). Each level also needs a Village Hall level.
  dj: {
    name: "DJ Babyface",
    size: 2,
    unlockTownHall: 6, // v0.18: VH6 (was 5), with the Mousetrap; its level gates moved up one hall too
    levels: [
      { cost: 3000, hp: 1200, townHall: 6, range: 4.5, gnomeBoostPct: 25, hypeNeeded: 40, beatSeconds: 6, beatPct: 60 },
      { cost: 7000, hp: 1500, townHall: 7, range: 5, gnomeBoostPct: 35, hypeNeeded: 36, beatSeconds: 7, beatPct: 70 },
      { cost: 15000, hp: 1875, townHall: 8, range: 5.5, gnomeBoostPct: 45, hypeNeeded: 32, beatSeconds: 8, beatPct: 80 },
      { cost: 35000, hp: 2344, townHall: 9, range: 6, gnomeBoostPct: 55, hypeNeeded: 28, beatSeconds: 9, beatPct: 90 },
      { cost: 70000, hp: 2930, townHall: 10, range: 6.5, gnomeBoostPct: 70, hypeNeeded: 24, beatSeconds: 10, beatPct: 100 }
    ]
  },
  // The Village Bell (v0.16, src/logic/bell.js): a utility building, one per village, that every village starts with as a
  // Level 0 ruin (enemies ignore it; it can't move until rebuilt). Rebuilding it is Level 1. Ring the Bell (between waves;
  // v0.22.4, Brady: ready again `cooldown` s of play after it's rung or when a wave is cleared, whichever comes first): Bitcoin Mines and Shake
  // Collectors make ringBoost x as much for ringSeconds. In a wave, while an enemy is within pulseRadius tiles, every pulseEvery s a shockwave pushes enemies
  // pushTiles straight away from it (less each enemy's weight, knockResist). No damage.
  // (The ruin's hp only fills the field: nothing can hit it.)
  bell: {
    name: "Village Bell",
    size: 2,
    unlockTownHall: 3,
    ruinSpot: [25, 29],     // where every village's ruin stands (2 tiles in front of the starting Village Hall), else the nearest free spot
    pushTiles: 1,           // how far a pulse pushes
    // (v0.24: each enemy's weight, CONFIG.enemies[kind].knockResist, decides how far it goes; was bigShare 0.25 for big ones)
    ruin: { hp: 1000 },
    cooldown: 300,          // v0.22.4: seconds of play from a ring until it can ring again (the boost runs inside it); a cleared wave also readies it
    // v0.16.1 (Brady): 10 levels (was 5), a picture per 2 levels, and every upgrade costs Bitcoin (`cost`) AND Shakes
    // (`shakes`, about a third of the Bitcoin's value at 10 Bitcoin a Shake, each within the Shake cap of its Village
    // Hall). The rebuild (Level 1) is Bitcoin only. The old Levels 1-5 are the new 1, 3, 5, 7, 9 (same picture and hall;
    // save.js migrateV10 moves a saved bell there) with the same or better numbers; Level 9 is the old Level 5.
    levels: [
      { cost: 2000, hp: 1000, townHall: 3, ringBoost: 1.5, ringSeconds: 60, pulseEvery: 8, pulseRadius: 4 },
      { cost: 6000, shakes: 200, hp: 1120, townHall: 4, ringBoost: 1.6, ringSeconds: 60, pulseEvery: 8, pulseRadius: 4 },
      { cost: 10000, shakes: 300, hp: 1250, townHall: 5, ringBoost: 1.75, ringSeconds: 60, pulseEvery: 8, pulseRadius: 4 },
      { cost: 20000, shakes: 600, hp: 1400, townHall: 6, ringBoost: 1.85, ringSeconds: 65, pulseEvery: 8, pulseRadius: 4 },
      { cost: 40000, shakes: 1200, hp: 1563, townHall: 8, ringBoost: 2.0, ringSeconds: 70, pulseEvery: 7, pulseRadius: 4 },
      { cost: 70000, shakes: 2000, hp: 1750, townHall: 9, ringBoost: 2.1, ringSeconds: 70, pulseEvery: 7, pulseRadius: 4.5 },
      { cost: 120000, shakes: 3500, hp: 1953, townHall: 11, ringBoost: 2.25, ringSeconds: 75, pulseEvery: 7, pulseRadius: 4.5 },
      { cost: 180000, shakes: 5000, hp: 2200, townHall: 12, ringBoost: 2.35, ringSeconds: 80, pulseEvery: 6.5, pulseRadius: 4.5 },
      { cost: 250000, shakes: 7500, hp: 2441, townHall: 14, ringBoost: 2.5, ringSeconds: 90, pulseEvery: 6, pulseRadius: 5 },
      { cost: 350000, shakes: 10000, hp: 2750, townHall: 16, ringBoost: 2.75, ringSeconds: 100, pulseEvery: 6, pulseRadius: 5 }
    ]
  },
  // Decor (v0.16, src/logic/decor.js): trees, groves and fireflies scattered once per village from its decor seed, on free
  // grass (not within entranceGap tiles of an entrance, nor, in a new village, hallGap tiles of the Village Hall's center).
  // Trees and groves block building until removed (removeCost Bitcoin, `shakes` back; v0.22.5: both times the Village Hall
  // level, decor.js decorRemoval); fireflies never block (hidden by day).
  decor: {
    entranceGap: 3,
    hallGap: 6,
    kinds: {
      tree: { name: 'Tree', size: 1, count: [6, 10], removeCost: 100, shakes: 3, blocks: true },
      grove: { name: 'Tree Grove', size: 2, count: [3, 5], removeCost: 300, shakes: 8, blocks: true },
      fireflies: { name: 'Fireflies', size: 1, count: [4, 6], blocks: false },
      // v0.19.5 (Brady's picture): mossy boulders with mushrooms and flowers, between a tree and a grove.
      rocks: { name: 'Small Rocks', size: 1, count: [4, 6], removeCost: 150, shakes: 4, blocks: true }
    },
    // v0.19.5 (Brady: "all obstacles spawn back in over time", "time based rather than wave based"): every
    // `everySeconds` of play (while the day/night clock runs, saved with the village), one removed tree, grove or rock
    // grows back (a kind below its count's top, decor.js stepDecorRegrow) on free grass at least `buildingGap` tiles from
    // every building and wall, and like new decor away from the entrances and the Village Hall. One due in a wave waits
    // for the wave to end.
    regrow: { everySeconds: 300, buildingGap: 1 }
  },
  // The Brisket King's altar (src/logic/hero.js): the building the hero guards and levels up with (its level
  // is his level; heroHp / heroDamage per level). He walks out to fight ground enemies inside guardRange
  // (tiles from the altar), hits every attackInterval s, and goes back when it's clear. After a wave he
  // sleeps to heal: the share of health he lost x maxSleepSeconds (knocked out: the full time), then takes
  // wakeSeconds to get up. Brisket Feast (feast): from the hotbar during a wave, once per wave.
  altar: {
    name: "Brisket King Altar",
    heroName: "Brisket King",
    size: 2,
    unlockTownHall: 4,
    hero: {
      speed: 1.3, attackInterval: 1, attackRange: 0.75, guardRange: 6, maxSleepSeconds: 120, wakeSeconds: 1.5,
      feast: { healPct: 40, healPctPerMilestone: 2.5, boostSeconds: 6, damagePct: 50, speedPct: 40, slamRadius: 1.5, slamMult: 2, stunSeconds: 1 },
      // v0.19 (Brady): Ground Pound, a second ability that charges during a wave like DJ Babyface's hype. The damage he
      // deals fills it (full at `fillHits` of his swings' damage); full, the hotbar slot stomps every ground enemy within
      // `radius` tiles for `damageMult` x his damage, stuns them `stunSeconds` and throws them `knock` tiles back. It
      // empties when used and at the start of every wave, and can be used as often as it fills.
      pound: { fillHits: 10, radius: 3, damageMult: 4, stunSeconds: 2, knock: 1.5 }
    },
    levels: [
      { cost: 3000, hp: 900, heroHp: 1100, heroDamage: 80 },
      // His upgrades (Levels 2-20; 15 levels since v0.10.1, 20 since v0.11, the user's calls) cost Burgers (RP), like the
      // RV Lab and Fuel Station (user, 2026-11-20); each fits the Shake cap (v0.14: the Village Hall's store plus its
      // allowed Shake Storages at their top level, tests/shakes.test.js) at the Village Hall that level needs (Level N
      // needs VH N). Levels 11-20: x1.15 altar HP, x1.12 his health, x1.1 his damage per level; Levels 16-20 cost
      // 10,000, like Level 15 (the old top Burger cap).
      { cost: 225, costCurrency: 'rp', hp: 1125, heroHp: 1320, heroDamage: 94 },
      { cost: 375, costCurrency: 'rp', hp: 1406, heroHp: 1584, heroDamage: 111 },
      { cost: 600, costCurrency: 'rp', hp: 1758, heroHp: 1901, heroDamage: 131 },
      { cost: 900, costCurrency: 'rp', hp: 2197, heroHp: 2281, heroDamage: 155 },
      { cost: 1300, costCurrency: 'rp', hp: 2747, heroHp: 2737, heroDamage: 183 },
      { cost: 1850, costCurrency: 'rp', hp: 3433, heroHp: 3285, heroDamage: 216 },
      { cost: 3750, costCurrency: 'rp', hp: 4292, heroHp: 3941, heroDamage: 255 },
      { cost: 6000, costCurrency: 'rp', hp: 5364, heroHp: 4730, heroDamage: 301 },
      { cost: 9000, costCurrency: 'rp', hp: 6706, heroHp: 5676, heroDamage: 355 },
      { cost: 10500, costCurrency: 'rp', hp: 7712, heroHp: 6357, heroDamage: 391 },
      { cost: 11250, costCurrency: 'rp', hp: 8869, heroHp: 7120, heroDamage: 430 },
      { cost: 12750, costCurrency: 'rp', hp: 10199, heroHp: 7974, heroDamage: 473 },
      { cost: 13500, costCurrency: 'rp', hp: 11729, heroHp: 8931, heroDamage: 520 },
      { cost: 15000, costCurrency: 'rp', hp: 13488, heroHp: 10003, heroDamage: 572 },
      { cost: 15000, costCurrency: 'rp', hp: 15511, heroHp: 11203, heroDamage: 629 },
      { cost: 15000, costCurrency: 'rp', hp: 17838, heroHp: 12547, heroDamage: 692 },
      { cost: 15000, costCurrency: 'rp', hp: 20514, heroHp: 14053, heroDamage: 761 },
      { cost: 15000, costCurrency: 'rp', hp: 23591, heroHp: 15739, heroDamage: 837 },
      { cost: 15000, costCurrency: 'rp', hp: 27130, heroHp: 17628, heroDamage: 921 }
    ]
  },
  // The Hatsune Queen's altar (src/logic/queen.js, v0.8): the second hero, a crossbow sniper. Her level is the
  // altar's (heroHp / heroDamage per level). She guards guardRange tiles around the altar and shoots ground AND air
  // enemies from attackRange, a bolt every attackInterval s (boltSpeed tiles/s). She stays back: a ground enemy
  // closer than keepAway tiles makes her step away from it (inside her guard area). Sleep, knockouts and waking work
  // like the Brisket King's. Encore Cloak (encore): from the hotbar during a wave, once per wave: for `seconds` she
  // can't be targeted, her bolts deal +damagePct% and pierce `pierce` more enemies, and she heals healPct%.
  // She comes at Village Hall 8 (limits.queenAltar). Level 1 costs gold; Levels 2-20 (15 since v0.10.1, 20 since v0.11)
  // cost Burgers and each needs the `townHall` on its level: like the Brisket King, Level N needs Village Hall N (v0.11,
  // the user's call: both heroes reach the same level at every hall), so Levels 1-8 all open at VH8, where she comes.
  // (v0.8-v0.10: two levels per hall from VH8.) Every price fits the Shake cap at the hall it needs (tests/shakes.test.js;
  // Levels 15-20 cost 10,000, the old top Burger cap). Levels 11-20: x1.15 altar HP, x1.075 her health,
  // x1.067 her damage per level.
  queenAltar: {
    name: "Hatsune Queen Altar",
    heroName: "Hatsune Queen",
    size: 2,
    unlockTownHall: 8,
    hero: {
      speed: 1.4, attackInterval: 0.8, attackRange: 5, guardRange: 8, keepAway: 2.5, boltSpeed: 18,
      maxSleepSeconds: 120, wakeSeconds: 1.5,
      encore: { seconds: 4, secondsPerMilestone: 0.5, damagePct: 150, pierce: 2, healPct: 30 }
    },
    levels: [
      { cost: 25000, townHall: 8, hp: 2400, heroHp: 2400, heroDamage: 160 },
      { cost: 2250, costCurrency: 'rp', townHall: 8, hp: 2760, heroHp: 2580, heroDamage: 171 },
      { cost: 2750, costCurrency: 'rp', townHall: 8, hp: 3174, heroHp: 2774, heroDamage: 182 },
      { cost: 3250, costCurrency: 'rp', townHall: 8, hp: 3650, heroHp: 2982, heroDamage: 195 },
      { cost: 3750, costCurrency: 'rp', townHall: 8, hp: 4198, heroHp: 3205, heroDamage: 208 },
      { cost: 4250, costCurrency: 'rp', townHall: 8, hp: 4827, heroHp: 3446, heroDamage: 222 },
      { cost: 4750, costCurrency: 'rp', townHall: 8, hp: 5551, heroHp: 3704, heroDamage: 237 },
      { cost: 5000, costCurrency: 'rp', townHall: 8, hp: 6384, heroHp: 3982, heroDamage: 253 },
      { cost: 7500, costCurrency: 'rp', townHall: 9, hp: 7342, heroHp: 4281, heroDamage: 270 },
      { cost: 8250, costCurrency: 'rp', townHall: 10, hp: 8443, heroHp: 4602, heroDamage: 288 },
      { cost: 9000, costCurrency: 'rp', townHall: 11, hp: 9709, heroHp: 4947, heroDamage: 307 },
      { cost: 10500, costCurrency: 'rp', townHall: 12, hp: 11165, heroHp: 5318, heroDamage: 328 },
      { cost: 12000, costCurrency: 'rp', townHall: 13, hp: 12840, heroHp: 5717, heroDamage: 350 },
      { cost: 13500, costCurrency: 'rp', townHall: 14, hp: 14766, heroHp: 6146, heroDamage: 373 },
      { cost: 15000, costCurrency: 'rp', townHall: 15, hp: 16981, heroHp: 6607, heroDamage: 398 },
      { cost: 15000, costCurrency: 'rp', townHall: 16, hp: 19528, heroHp: 7103, heroDamage: 425 },
      { cost: 15000, costCurrency: 'rp', townHall: 17, hp: 22457, heroHp: 7636, heroDamage: 453 },
      { cost: 15000, costCurrency: 'rp', townHall: 18, hp: 25826, heroHp: 8209, heroDamage: 483 },
      { cost: 15000, costCurrency: 'rp', townHall: 19, hp: 29700, heroHp: 8825, heroDamage: 515 },
      { cost: 15000, costCurrency: 'rp', townHall: 20, hp: 34155, heroHp: 9487, heroDamage: 550 }
    ]
  },
  // The Locklair Mage (src/logic/mage.js, v0.12, the user's design): the third hero, unlocked at Village Hall 10. Unlike the
  // other two he never moves: the hero and his pedestal are one building and one picture (bld_mageAltar_lv1-5, a picture
  // per 4 levels), and the building's health is his (shown on a hero crown bar). His level is the building's.
  //   - Staff zap: every attackInterval s his staff zaps the nearest enemy within attackRange tiles (ground or air) for
  //     heroDamage, a single target (a purple bolt from the staff's crystal).
  //   (v0.12.2, the user's call: one range for everything: his zap, Sanctuary Aura and Arcane Aegis all reach attackRange.)
  //   - Sanctuary Aura (passive): every building and hero (the Brisket King, the Hatsune Queen) within his range,
  //     but not his own building, heals `heal` HP per second while he's awake in a wave.
  //   - Arcane Aegis (from the hotbar, once per wave): every building inside his aura, his own too, can't be damaged
  //     for aegis.seconds.
  //   - He naps after every raid (at least minSleepSeconds, more the lower his health got: share lost x
  //     maxSleepSeconds); asleep he doesn't zap, heal or cast. Destroyed in a raid he's knocked out: his statue stays on
  //     its tile (not rubble) with knocked-out stars, enemies ignore it, and after the raid he's rebuilt and naps.
  // Level 1 costs gold (fits a Village Hall 10's storage); Levels 2-20 cost Burgers and, like the other heroes, Level N
  // needs Village Hall N (Levels 1-10 at VH10). Per level: hp x1.08, damage x1.06, heal x1.07.
  mageAltar: {
    name: "Locklair Mage",
    heroName: "Locklair Mage",
    size: 2,
    unlockTownHall: 10,
    hero: {
      attackInterval: 1.6, attackRange: 6, maxSleepSeconds: 120, minSleepSeconds: 20, wakeSeconds: 1.5,
      healTick: 0.5,
      aegis: { seconds: 4, secondsPerMilestone: 0.5 }
    },
    levels: [
      { cost: 120000, townHall: 10, hp: 4200, heroDamage: 420, heal: 30 },
      { cost: 3000, costCurrency: 'rp', townHall: 10, hp: 4536, heroDamage: 445, heal: 32 },
      { cost: 3750, costCurrency: 'rp', townHall: 10, hp: 4899, heroDamage: 472, heal: 34 },
      { cost: 4500, costCurrency: 'rp', townHall: 10, hp: 5291, heroDamage: 500, heal: 36 },
      { cost: 5250, costCurrency: 'rp', townHall: 10, hp: 5714, heroDamage: 530, heal: 39 },
      { cost: 6000, costCurrency: 'rp', townHall: 10, hp: 6171, heroDamage: 562, heal: 42 },
      { cost: 6750, costCurrency: 'rp', townHall: 10, hp: 6665, heroDamage: 596, heal: 45 },
      { cost: 7500, costCurrency: 'rp', townHall: 10, hp: 7198, heroDamage: 632, heal: 48 },
      { cost: 8250, costCurrency: 'rp', townHall: 10, hp: 7774, heroDamage: 670, heal: 51 },
      { cost: 9000, costCurrency: 'rp', townHall: 10, hp: 8396, heroDamage: 710, heal: 55 },
      { cost: 9750, costCurrency: 'rp', townHall: 11, hp: 9068, heroDamage: 753, heal: 59 },
      { cost: 10500, costCurrency: 'rp', townHall: 12, hp: 9793, heroDamage: 798, heal: 63 },
      { cost: 11250, costCurrency: 'rp', townHall: 13, hp: 10576, heroDamage: 846, heal: 67 },
      { cost: 12000, costCurrency: 'rp', townHall: 14, hp: 11422, heroDamage: 897, heal: 72 },
      { cost: 12750, costCurrency: 'rp', townHall: 15, hp: 12336, heroDamage: 951, heal: 77 },
      { cost: 13500, costCurrency: 'rp', townHall: 16, hp: 13323, heroDamage: 1008, heal: 82 },
      { cost: 14250, costCurrency: 'rp', townHall: 17, hp: 14389, heroDamage: 1068, heal: 88 },
      { cost: 15000, costCurrency: 'rp', townHall: 18, hp: 15540, heroDamage: 1132, heal: 94 },
      { cost: 15000, costCurrency: 'rp', townHall: 19, hp: 16783, heroDamage: 1200, heal: 101 },
      { cost: 15000, costCurrency: 'rp', townHall: 20, hp: 18126, heroDamage: 1272, heal: 108 }
    ]
  },
  // Captain Case-O (src/logic/caseo.js, v0.18, Brady's design; spec docs/design/astronaut-hero-draft.md): the fourth hero, an
  // astronaut at Village Hall 15 (the hall kept for him). He hovers on his jetpack (the only flying hero: he flies straight
  // over walls and buildings) and guards guardRange tiles around his launch pad like the Hatsune Queen, keeping keepAway
  // tiles from ground enemies.
  //   - Minigun (Brady, December 10): one target, ground or air, attackRange tiles, every bullet hits (heroDamage each).
  //     It spins up while he has a target: the fire rate climbs from minRate to maxRate shots/s over spinUpSeconds, and
  //     winds down by spinDownPerSecond of full spin a second without one. Each bullet adds heatPerShot heat; at heatMax he
  //     overheats and stops for overheatSeconds (then cold, the spin from 0). coolPerSecond heat drains once he hasn't
  //     fired for coolDelay s.
  //   - Zero-G (zeroG, from the hotbar, once per wave): every non-boss enemy within radius tiles floats for `seconds`
  //     (can't move or attack, takes +vulnPct% damage); a floating Steve's and Rizzler's ability timers restart; bosses
  //     are slowed bossSlowPct% instead; his gun vents (heat 0). Drawn as a violet column, never a dome (Brady).
  // Bullet damage is a fifth of the Hatsune Queen's bolt at the same level: at full spin (10 shots/s) that's 1.6x her
  // damage per second, at spin 0 a third of it. Level 1 costs Bitcoin; Levels 2-20 cost Shakes and, like the other heroes,
  // Level N needs Village Hall N (Levels 1-15 at VH15). Per level: his health x1.058, damage x1.067; his pad's health is
  // the Queen's altar's x1.3.
  caseoAltar: {
    name: "Captain Case-O's Launch Pad",
    heroName: 'Captain Case-O',
    size: 2,
    unlockTownHall: 15,
    hero: {
      speed: 1.6, attackRange: 5, guardRange: 8, keepAway: 2, maxSleepSeconds: 120, wakeSeconds: 1.5,
      minigun: { minRate: 2, maxRate: 10, spinUpSeconds: 2.5, spinDownPerSecond: 0.5, heatPerShot: 1, heatMax: 100, coolPerSecond: 20, coolDelay: 0.5, overheatSeconds: 3 },
      zeroG: { seconds: 3, secondsPerMilestone: 0.25, radius: 3, vulnPct: 25, bossSlowPct: 40 }
    },
    levels: [
      { cost: 300000, townHall: 15, hp: 3120, heroHp: 4000, heroDamage: 32 },
      { cost: 4000, costCurrency: 'rp', townHall: 15, hp: 3588, heroHp: 4232, heroDamage: 34 },
      { cost: 4750, costCurrency: 'rp', townHall: 15, hp: 4126, heroHp: 4477, heroDamage: 36 },
      { cost: 5500, costCurrency: 'rp', townHall: 15, hp: 4745, heroHp: 4737, heroDamage: 39 },
      { cost: 6250, costCurrency: 'rp', townHall: 15, hp: 5457, heroHp: 5012, heroDamage: 41 },
      { cost: 7000, costCurrency: 'rp', townHall: 15, hp: 6275, heroHp: 5303, heroDamage: 44 },
      { cost: 7750, costCurrency: 'rp', townHall: 15, hp: 7216, heroHp: 5610, heroDamage: 47 },
      { cost: 8500, costCurrency: 'rp', townHall: 15, hp: 8299, heroHp: 5936, heroDamage: 50 },
      { cost: 9250, costCurrency: 'rp', townHall: 15, hp: 9545, heroHp: 6280, heroDamage: 54 },
      { cost: 10000, costCurrency: 'rp', townHall: 15, hp: 10976, heroHp: 6644, heroDamage: 57 },
      { cost: 11000, costCurrency: 'rp', townHall: 15, hp: 12622, heroHp: 7029, heroDamage: 61 },
      { cost: 12000, costCurrency: 'rp', townHall: 15, hp: 14514, heroHp: 7437, heroDamage: 65 },
      { cost: 13000, costCurrency: 'rp', townHall: 15, hp: 16692, heroHp: 7868, heroDamage: 70 },
      { cost: 14000, costCurrency: 'rp', townHall: 15, hp: 19196, heroHp: 8325, heroDamage: 74 },
      { cost: 15000, costCurrency: 'rp', townHall: 15, hp: 22075, heroHp: 8808, heroDamage: 79 },
      { cost: 15000, costCurrency: 'rp', townHall: 16, hp: 25386, heroHp: 9318, heroDamage: 85 },
      { cost: 15000, costCurrency: 'rp', townHall: 17, hp: 29194, heroHp: 9859, heroDamage: 90 },
      { cost: 15000, costCurrency: 'rp', townHall: 18, hp: 33574, heroHp: 10431, heroDamage: 96 },
      { cost: 15000, costCurrency: 'rp', townHall: 19, hp: 38610, heroHp: 11036, heroDamage: 103 },
      { cost: 15000, costCurrency: 'rp', townHall: 20, hp: 44402, heroHp: 11676, heroDamage: 110 }
    ]
  },
  // Gnome villagers all live in Villager Houses (house.levels[].gnomes; their stats come from the same
  // table). Between waves each works a Mine or (v0.16) a Shake Collector (up to maxPerMine per building), mining its own
  // gold / Shakes into a sack for storage; during an attack they repair damaged buildings (up to maxRepairersPerBuilding each). A gnome
  // whose house is destroyed stops working and shelters in the Village Hall.
  villagers: {
    maxPerMine: 2,
    sackSeconds: 20,      // a gnome's sack is full after this long working (then it carries it to storage)
    walkSpeed: 0.7,       // tiles per second (gold trips are timed at this pace, tripDetour x the straight line)
    tripDetour: 1.25,
    maxRepairersPerBuilding: 2,
    // A building hit within this many seconds is under fire: gnomes wait nearby instead of repairing it.
    repairDelayAfterHit: 3
  },
  // Walls are single tiles (segmentLength 1) that join into a fence with every wall touching them. They
  // used to be 3-tile segments: per wall, the price is a third of a segment's (the same per tile), the HP is
  // a segment's, and 3x as many are allowed. (segmentLength > 1 brings back straight segments rotated with R.)
  // Ten levels, one picture each (bld_wall_lv1..10; v0.11, the user's call: a new Level 6 between the stone blocks and
  // the skull fortress, the old Levels 6-8 moved up to 7-9 (save version 8 renumbers them), and a red skull fortress on
  // top). One wall level every 2 Village Halls: Level N needs Hall 2N - 1 (1, 3, 5 ... 19; townHall). Rebuilding stays
  // free after a wave. Levels 1-7 break in one Wall Breaker blast (2,400); Levels 8-10 take two.
  // Walls all share one level (state.wallLevel): "Upgrade Walls" raises every wall at once for walls placed x
  // the new level's cost, and a new wall costs the sum of the costs up to the current level (buildings.js).
  // v0.24 (Brady): upgrading a full set (limits.wall) when a level unlocks costs 75% of that hall's biggest possible
  // Bitcoin storage (the hall and every Storage at its top level allowed; tests/v024-walls.test.js), so a wall level is a
  // real saving goal: 6,000 (L2, VH3), 19,440 (L3), 56,640 (L4), 154,800 (L5), 331,200 (L6), 441,000 (L7), 549,120 (L8),
  // 658,800 (L9) and 768,000 (L10, VH19; 1,023,000 storage). Before v0.24: 960 ... 288,000. A new Level 10 wall costs
  // 16,320.
  // (Before v0.11: eight levels at Halls 1, 2, 3, 5, 7, 8, 9, 10. A village whose walls are above the new rule keeps
  // them; it just can't upgrade until its hall catches up.)
  walls: {
    name: "Wall",
    segmentLength: 1,
    unlockTownHall: 1,
    levels: [
      { cost: 10, hp: 400, townHall: 1 },
      { cost: 125, hp: 550, townHall: 3 },
      { cost: 270, hp: 800, townHall: 5 },
      { cost: 590, hp: 1150, townHall: 7 },
      { cost: 1290, hp: 1600, townHall: 9 },
      { cost: 2300, hp: 1900, townHall: 11 },  // (v0.11: the new dark stone tower)
      { cost: 2625, hp: 2200, townHall: 13 },  // the skull fortress (Level 6 before v0.11)
      { cost: 2860, hp: 2980, townHall: 15 },  // the lava block (Level 7 before)
      { cost: 3050, hp: 3800, townHall: 17 },  // the lava tower (Level 8 before)
      { cost: 3200, hp: 4800, townHall: 19 }  // (v0.11: the red skull fortress, the top wall)
    ]
  },
  defenses: {
    // v0.5: damage +10% (the weakest per building in the balance runs; 44 still two-shots a Grunt through wave 4).
    cannon: {
      name: "Cannon",
      hitsGround: true,
      hitsAir: false,
      fireInterval: 1.5,
      range: 6,
      minRange: 0,
      splashRadius: 0,
      unlockTownHall: 1,
      levels: [
        { cost: 225, hp: 460, damage: 48 },
        { cost: 450, hp: 575, damage: 61 },
        { cost: 900, hp: 719, damage: 76 },
        { cost: 1800, hp: 898, damage: 95 },
        { cost: 3600, hp: 1124, damage: 119 },
        { cost: 7200, hp: 1404, damage: 148 },
        { cost: 14400, hp: 1755, damage: 186 },
        { cost: 28800, hp: 2194, damage: 233 },
        { cost: 57600, hp: 2743, damage: 292 },
        { cost: 115200, hp: 3428, damage: 364 }
      ]
    },
    // Anti-air only: rockets burst among flyers. Fragile, and only a few allowed. v0.5: damage -10% (the Spear
    // Thrower now hits flyers too).
    firework: {
      name: "Firework Launcher",
      hitsGround: false,
      hitsAir: true,
      fireInterval: 1.5,
      range: 7.5,
      minRange: 0,
      splashRadius: 1,
      unlockTownHall: 5,
      levels: [
        { cost: 450, hp: 288, damage: 89 },
        { cost: 900, hp: 360, damage: 112 },
        { cost: 1800, hp: 450, damage: 140 },
        { cost: 3600, hp: 561, damage: 174 },
        { cost: 7200, hp: 702, damage: 218 },
        { cost: 14400, hp: 877, damage: 273 },
        { cost: 28800, hp: 1097, damage: 340 },
        { cost: 57600, hp: 1371, damage: 425 },
        { cost: 115200, hp: 1713, damage: 530 },
        { cost: 230400, hp: 2142, damage: 664 }
      ]
    },
    // v0.5: damage -10% (air cover is shared with the Spear Thrower now).
    archer: {
      name: "Locklair Tower",
      hitsGround: true,
      hitsAir: true,
      fireInterval: 0.5,
      range: 7,
      minRange: 0,
      splashRadius: 0,
      unlockTownHall: 1,
      levels: [
        { cost: 225, hp: 402, damage: 12 },
        { cost: 450, hp: 504, damage: 15 },
        { cost: 900, hp: 629, damage: 19 },
        { cost: 1800, hp: 787, damage: 23 },
        { cost: 3600, hp: 982, damage: 29 },
        { cost: 7200, hp: 1228, damage: 35 },
        { cost: 14400, hp: 1535, damage: 45 },
        { cost: 28800, hp: 1919, damage: 55 },
        { cost: 57600, hp: 2399, damage: 69 },
        { cost: 115200, hp: 2999, damage: 87 }
      ]
    },
    // v0.5: damage -5% (with Gandolf, the strongest per building in the balance runs).
    mortar: {
      name: "Litman Mortar",
      hitsGround: true,
      hitsAir: false,
      fireInterval: 4,
      range: 10,
      minRange: 3,
      splashRadius: 1.5,
      unlockTownHall: 2,
      levels: [
        { cost: 225, hp: 518, damage: 53 },
        { cost: 450, hp: 647, damage: 66 },
        { cost: 900, hp: 808, damage: 81 },
        { cost: 1800, hp: 1011, damage: 102 },
        { cost: 3600, hp: 1264, damage: 128 },
        { cost: 7200, hp: 1580, damage: 160 },
        { cost: 14400, hp: 1976, damage: 199 },
        { cost: 28800, hp: 2470, damage: 250 },
        { cost: 57600, hp: 3088, damage: 312 },
        { cost: 115200, hp: 3859, damage: 391 }
      ]
    },
    // Long-range lobber with a big dead zone. Light impact, but it leaves a pink pool that hurts ground
    // troops standing in it (poolDps, every POOL_TICK) and slows them. Only 6 levels (3 pictures).
    // Hidden trap (src/logic/traps.js): enemies never see, target or path around it and walk over it.
    // The first ground enemy onto its tile springs it: every ground enemy within `range` tiles takes
    // `damage` and is held in place for `hold` s. Once per wave; it resets when the wave is cleared.
    mousetrap: {
      name: "Mousetrap",
      trap: true,
      size: 1,
      hitsGround: true,
      hitsAir: false,
      range: 1.5,    // catch radius from the trap's center
      minRange: 0,
      unlockTownHall: 6,
      levels: [
        { cost: 300, hp: 345, damage: 150, hold: 3 },
        { cost: 600, hp: 431, damage: 200, hold: 3.2 },
        { cost: 1200, hp: 539, damage: 255, hold: 3.3 },
        { cost: 2400, hp: 674, damage: 315, hold: 3.5 },
        { cost: 4800, hp: 842, damage: 380, hold: 3.7 },
        { cost: 9600, hp: 1052, damage: 450, hold: 3.8 },
        { cost: 19200, hp: 1316, damage: 525, hold: 4 },
        { cost: 38400, hp: 1644, damage: 600, hold: 4.2 },
        { cost: 76800, hp: 2056, damage: 650, hold: 4.3 },
        { cost: 153600, hp: 2570, damage: 700, hold: 4.5 }
      ]
    },
    // v0.5: upgrades cheaper (it was the worst value per gold). Support: never attacks. Marks enemies in range (+markBonus% damage from all defenses, strongest tower
    // wins) and reveals invisible ones. Range grows with level. See src/logic/flock.js.
    flock: {
      name: "F.L.O.C.K Tower",
      support: true,
      size: 1,       // a slim tower: one tile instead of the usual 2x2
      hitsGround: true,
      hitsAir: true,
      range: 6,      // level 1 (each level has its own range below)
      minRange: 0,
      unlockTownHall: 3,
      levels: [
        { cost: 450, hp: 460, range: 6, markBonus: 15 },
        { cost: 900, hp: 575, range: 6.25, markBonus: 17 },
        { cost: 1800, hp: 719, range: 6.5, markBonus: 19 },
        { cost: 3600, hp: 898, range: 6.75, markBonus: 21 },
        { cost: 7200, hp: 1124, range: 7, markBonus: 24 },
        { cost: 14400, hp: 1404, range: 7.25, markBonus: 26 },
        { cost: 28800, hp: 1755, range: 7.5, markBonus: 28 },
        { cost: 57600, hp: 2193, range: 7.75, markBonus: 30 },
        { cost: 115200, hp: 2742, range: 8, markBonus: 32 },
        { cost: 230400, hp: 3428, range: 8.5, markBonus: 35 }
      ]
    },
    // v0.5: upgrades cheaper (it cost about 3x as much per wave held as the other towers). Beam tower
    // (src/logic/beams.js), like the Inferno Tower: locks onto the highest-HP enemy in range and
    // burns it with `dps` damage per second, heating up the longer it stays on that enemy (stages).
    ra: {
      name: "Tower of Rah",
      beam: true,
      hitsGround: true,
      hitsAir: true,
      range: 6.5, // (v0.24.2: 6 -> 6.5, beam +25% more: the boss melter)
      minRange: 0,
      tickInterval: 0.2,
      stages: [{ after: 0, mult: 1 }, { after: 1.5, mult: 3 }, { after: 4, mult: 8 }], // (v0.24 balance: heats sooner, was 2 s / 5 s; beam +35%)
      // Once locked on, the beam holds its target this many tiles past its range (v0.6.3): a flyer hovering at the
      // edge (La Vaca Saturno, nudged by the crowd) kept stepping out and back, so the beam kept starting cold.
      leash: 0.75,
      unlockTownHall: 13,
      // v0.24 (Brady): 10 levels (was 8), so perks unlock on Levels 1/3/5/7/9 like every other defense. Stretched:
      // Level 1 and Level 10 are the old Level 1 and Level 8 (top stats and the merge unchanged), the levels between
      // spread evenly; prices follow the capacity curve (weight 3). Save 19 moves old towers up (save.js migrateV18).
      levels: [
        { cost: 675, hp: 518, dps: 41 },
        { cost: 1350, hp: 615, dps: 47 },
        { cost: 2700, hp: 733, dps: 53 },
        { cost: 5400, hp: 872, dps: 60 },
        { cost: 10800, hp: 1036, dps: 71 },
        { cost: 21600, hp: 1233, dps: 82 },
        { cost: 43200, hp: 1467, dps: 94 },
        { cost: 86400, hp: 1746, dps: 108 },
        { cost: 172800, hp: 2076, dps: 122 },
        { cost: 345600, hp: 2468, dps: 142 }
      ]
    },
    catapult: {
      name: "The Diddypult",
      hitsGround: true,
      hitsAir: false,
      fireInterval: 5,
      range: 16,
      minRange: 4, // (v0.24 balance: 6 -> 4; damage and pools +50%: the weakest per capacity)
      splashRadius: 1,
      pool: { radius: 2, duration: 5, slow: 0.4 }, // (v0.24.2: 1.5 / 0.25 -> 2 / 0.4, pools +25%: area denial)
      unlockTownHall: 14,
      // 5 levels, one picture each (Levels 4 and 5 added in v0.5). Level 1 is the user's (20 impact, 8 pool dps);
      // v0.5 rebalance: x1.7 per level (was x1.25) so Level 5 holds up at Village Hall 10, and cheaper top levels.
      levels: [
        { cost: 28800, hp: 690, damage: 39, poolDps: 15 },
        { cost: 57600, hp: 862, damage: 66, poolDps: 26 },
        { cost: 115200, hp: 1079, damage: 113, poolDps: 42 },
        { cost: 230400, hp: 1348, damage: 191, poolDps: 72 },
        { cost: 460800, hp: 1685, damage: 325, poolDps: 125 }
      ]
    },
    // Long-range sniper (ground and air): slow, hard-hitting spears that pierce. The first enemy takes 100% damage and
    // each further enemy along the line behind it takes pierce.falloff less (100 / 75 / 50 / 25%), up to pierce.max
    // enemies within pierce.length tiles behind the first. The line pierces only the first target's layer (a spear
    // thrown at a flyer hits flyers, one thrown at a ground enemy hits ground enemies: combat.js fireSpear).
    spear: {
      name: "Spear Thrower",
      hitsGround: true,
      hitsAir: true,
      fireInterval: 2.5,
      range: 8.5,
      minRange: 0,
      splashRadius: 0,
      pierce: { max: 3, falloff: 0.25, length: 3 }, // (v0.24 balance: max 4 -> 3, damage -20%: the strongest defense per capacity in scripts/sim-defense-roles.mjs)
      unlockTownHall: 9,
      // 10 levels, a picture per 2 (like the Cannon): cost doubles per level (the top two less, so they fit in the
      // gold a village can hold), HP and damage x1.25 per level.
      levels: [
        { cost: 225, hp: 345, damage: 72 },
        { cost: 450, hp: 431, damage: 90 },
        { cost: 900, hp: 539, damage: 113 },
        { cost: 1800, hp: 674, damage: 141 },
        { cost: 3600, hp: 842, damage: 176 },
        { cost: 7200, hp: 1053, damage: 220 },
        { cost: 14400, hp: 1316, damage: 274 },
        { cost: 28800, hp: 1644, damage: 343 },
        { cost: 57600, hp: 2056, damage: 429 },
        { cost: 115200, hp: 2570, damage: 537 }
      ]
    },
    // MultiTurret (v0.16, src/logic/multiTurret.js): a swarm and flyer killer. Every fireInterval s (volley start to
    // volley start) it fires a volley of volley.balls small cannonballs volley.gap s apart; each ball goes to the nearest
    // enemy in range this volley hasn't shot yet (all shot: it starts over), and the turret turns to face it. Ground and
    // air, no splash. Light Shot: lightShot.mult damage to huge enemies (Space lightShot.space or more; before enemies
    // have a Space, the `kinds` listed). HP and damage x1.25 per level; DPS just under a same-level Cannon's.
    multiTurret: {
      name: "MultiTurret",
      hitsGround: true,
      hitsAir: true,
      fireInterval: 2.5,
      range: 6.5,
      minRange: 0,
      splashRadius: 0,
      volley: { balls: 4, gap: 0.15 },
      lightShot: { space: 10, mult: 0.5, kinds: ['lirili', 'patapim', 'grimace', 'glurbo', 'babycar'] },
      unlockTownHall: 11,
      levels: [
        { cost: 225, hp: 402, damage: 18 },
        { cost: 450, hp: 504, damage: 23 },
        { cost: 900, hp: 629, damage: 28 },
        { cost: 1800, hp: 787, damage: 35 },
        { cost: 3600, hp: 982, damage: 44 },
        { cost: 7200, hp: 1228, damage: 55 },
        { cost: 14400, hp: 1535, damage: 69 },
        { cost: 28800, hp: 1919, damage: 86 },
        { cost: 57600, hp: 2399, damage: 107 },
        { cost: 115200, hp: 2999, damage: 134 }
      ]
    },
    // KSI Tower (v0.6): an ice tower (ground and air). It lobs bottles that burst in a splash, dealing light damage and
    // chilling every enemy hit: `slow` (0.3 = 30% slower) for chill.seconds (combat.js chillEnemy). Slows never stack:
    // the strongest slow on an enemy wins (Catapult pools, glue, Hamstring...). Bosses (Da Baby Car) shrug off half the
    // slow, like the Ice Bag spell's bossSlow. Chilled enemies show icy blue.
    // Balance: about a Gandolf Tower's damage per second (a bit less, with a slower bottle and a wider splash), traded
    // for the slow. Unlocks at Village Hall 5, just before the later raiders (Rahhh Skeleton's rage, La Vaca Saturno),
    // so a slow is there for them. 10 levels, a picture per 2; cost between Gandolf's and the Tower of Rah's.
    ksi: {
      name: "KSI Tower",
      hitsGround: true,
      hitsAir: true,
      fireInterval: 1.6,
      range: 6.5,
      minRange: 0,
      splashRadius: 1.25,
      chill: { seconds: 2.5, bossShare: 0.5 },
      unlockTownHall: 12,
      levels: [
        { cost: 450, hp: 575, damage: 30, slow: 0.3 },
        { cost: 900, hp: 719, damage: 37, slow: 0.32 },
        { cost: 1800, hp: 898, damage: 46, slow: 0.34 },
        { cost: 3600, hp: 1124, damage: 57, slow: 0.36 },
        { cost: 7200, hp: 1404, damage: 72, slow: 0.38 },
        { cost: 14400, hp: 1755, damage: 90, slow: 0.4 },
        { cost: 28800, hp: 2193, damage: 113, slow: 0.42 },
        { cost: 57600, hp: 2742, damage: 140, slow: 0.44 },
        { cost: 115200, hp: 3427, damage: 176, slow: 0.47 },
        { cost: 230400, hp: 4284, damage: 220, slow: 0.5 }
      ]
    },
    // v0.5: damage -7% (splash on ground and air: the strongest per building in the balance runs).
    wizard: {
      name: "Gandolf Tower",
      hitsGround: true,
      hitsAir: true,
      fireInterval: 1,
      range: 4.5,
      minRange: 0,
      splashRadius: 1,
      unlockTownHall: 7,
      levels: [
        { cost: 225, hp: 460, damage: 22 },
        { cost: 450, hp: 575, damage: 29 },
        { cost: 900, hp: 719, damage: 35 },
        { cost: 1800, hp: 898, damage: 44 },
        { cost: 3600, hp: 1124, damage: 55 },
        { cost: 7200, hp: 1404, damage: 69 },
        { cost: 14400, hp: 1755, damage: 87 },
        { cost: 28800, hp: 2194, damage: 109 },
        { cost: 57600, hp: 2743, damage: 136 },
        { cost: 115200, hp: 3428, damage: 169 }
      ]
    },
    // Sniper Tower (v0.22, docs/design/v0.22.0-sniper-tower.md): the boss and tank killer. One target, chosen by the most
    // health left (it starts on Strong priority, `defaultPriority`), the hardest single hit and the longest direct range,
    // the slowest shots. No splash, no pierce: a swarm walks past it. Opens at Village Hall 13, before the Diddypult (Brady).
    // 10 levels like the other towers, a picture every 2 (v0.22.1, Brady; v0.22.0 had 5, saves move up 5: save.js
    // migrateV16, so Levels 6-10 are v0.22.0's Levels 1-5 exactly, and Levels 1-5 work down from Level 6 by 1.25); its
    // picture's rifle points right and stays that way (v0.23.3, Brady: one picture, never mirrored; v0.22 mirrored it toward
    // its target with `mirrorToward`). HP and damage x1.25 a level. Prices: its weight (2) times the
    // doubling curve's top five levels, like every defense (capacity design, section 7).
    sniper: {
      name: "Sniper Tower",
      hitsGround: true,
      hitsAir: true,
      fireInterval: 4,
      range: 11,
      minRange: 0,
      splashRadius: 0,
      defaultPriority: 'strong',
      unlockTownHall: 13,
      levels: [
        { cost: 450, hp: 622, damage: 328 },
        { cost: 900, hp: 777, damage: 410 },
        { cost: 1800, hp: 971, damage: 512 },
        { cost: 3600, hp: 1214, damage: 640 },
        { cost: 7200, hp: 1518, damage: 800 },
        { cost: 14400, hp: 1897, damage: 1000 },
        { cost: 28800, hp: 2371, damage: 1250 },
        { cost: 57600, hp: 2967, damage: 1560 },
        { cost: 115200, hp: 3709, damage: 1950 },
        { cost: 230400, hp: 4632, damage: 2440 }
      ]
    },
    // Blade Tower (v0.23, docs/design/v0.23.0-blade-tower.md; type `boomerang`, shown as the Blade Tower, Brady): the pack
    // sweeper. Blade throws a boomerang at the enemy furthest back in range (it starts on Last priority,
    // `defaultPriority`) and it flies an oval loop out to `past` tiles beyond that enemy and back: every enemy it passes is
    // hit once on the way out and once on the way back, up to `perPass` each way (src/logic/boomerang.js). Its loop is
    // `width` tiles across, `hitRadius` the boomerang's reach (never under half the loop's width, so the enemy it was thrown
    // at is hit both ways however wide the loop), a throw `flight` s in the air (shorter throws come back sooner) and the next one
    // fireInterval s after the last. Ground and air, no splash: a lone tank or boss only takes two small hits. Opens at
    // Village Hall 16, the first defense after the Diddypult (halls 15-20 had none). One front-facing picture per 2
    // levels, no facings. HP and damage x1.25 a level; prices: its weight (2) times the doubling curve, like the Sniper Tower.
    boomerang: {
      name: "Blade Tower",
      hitsGround: true,
      hitsAir: true,
      fireInterval: 2.2,
      range: 6.5,
      minRange: 0,
      splashRadius: 0,
      defaultPriority: 'last',
      boomerang: { flight: 1.4, past: 1, width: 1.2, hitRadius: 0.6, perPass: 6, guardEvery: 1 }, // (guardEvery: Bodyguard, a shot knocked down every 1 s)
      unlockTownHall: 16,
      levels: [
        { cost: 450, hp: 690, damage: 40 },
        { cost: 900, hp: 862, damage: 50 },
        { cost: 1800, hp: 1079, damage: 63 },
        { cost: 3600, hp: 1348, damage: 78 },
        { cost: 7200, hp: 1685, damage: 98 },
        { cost: 14400, hp: 2106, damage: 123 },
        { cost: 28800, hp: 2632, damage: 153 },
        { cost: 57600, hp: 3290, damage: 192 },
        { cost: 115200, hp: 4112, damage: 240 },
        { cost: 230400, hp: 5140, damage: 300 }
      ]
    }
  },
  // Defense merging (v0.8, user 2026-11-22; src/logic/merge.js). Two max-level copies of a type listed here combine
  // into ONE merged building (b.merged) at the selected one's spot; the other copy is removed (no rubble). It counts as
  // 2 toward the type's limit (countOwned: merging frees no slot), so its stats are about two max-level copies'
  // worth (damage per second ~2x, health ~2x) plus its ability, and it can't merge again (one merge level).
  //   cost        Burgers (rp, about a top RV Lab perk: 3,000) AND gold (about the type's own last upgrade); between
  //               waves only. Both fit a Village Hall 10 village (Shake cap 8,600 with two top Shake Storages; ~309,500 gold).
  //   hpMult / rangeAdd   health and range of the merged building.
  //   damageMult  damage of each regular shot; fireIntervalMult  time between shots. Timed perk specials (Flak,
  //               Broadside, Volley Lock, Earthquake...) get damageMult / fireIntervalMult, the shots' DPS gain, so
  //               nothing goes past two buildings' worth (see mergeDpsMult in buildings.js).
  //   ability     the merged ability's own numbers (roll / bolt / triple below; read by combat.js).
  //   mastery     a 5-tier track in the RV Lab that only upgrades the merged ability: Shakes and gold per tier, tier N
  //               needs Village Hall `townHall[N - 1]` (v0.24); it is not part of the perks' one-path lock. Tiers add up (each
  //               tier's fx merges with the ones before, a later tier's value winning). Researched per type, like perks
  //               (state.mastery). v0.19: two paths, `pathName` (Path A, the tiers) and `pathB` { name, tiers }; the
  //               first tier picks one (state.masteryPath[type] = 'b', missing for A) and Reset path switches it for
  //               CONFIG.rules.respecShare of the tiers' Shakes, no refund (merge.js masteryRespecCost).
  //   art         the merged picture (key); until it exists the max-level picture stands in, drawn standInScale bigger
  //               with a gold glow. scale: the real picture's size against the max-level one,
  //               chosen from each picture's visible pixels so the merged building looks 25% bigger than the Level 10 one.
  merges: {
    // Mega Cannon: 3.2x damage per shot at 1.6x the interval (2x DPS, two Cannons' worth). Rolling Thunder: every shot rolls on past its
    // target `length` tiles at `speed`, hitting every ground enemy within hitRadius of its path for full damage, then
    // bursts (burstRadius, burstDamage x the shot's damage, ground only). Heavy Shot's pierce perks extend the roll
    // instead (pierceLengthShare x their pierceLength); their knockback and stun hit everything it rolls through.
    cannon: {
      name: 'Mega Cannon',
      ability: 'Rolling Thunder',
      abilityIcon: 'ui_ability_rolling_thunder',
      abilityShort: 'Shots roll on through every ground enemy in their path.',
      abilityText: 'Every shot is a huge cannonball that keeps rolling 4 tiles past its target, hitting every ground enemy in its path for full damage, then bursts at the end.',
      cost: { gold: 115200, rp: 4500 },
      hpMult: 2, rangeAdd: 0.5, damageMult: 3.2, fireIntervalMult: 1.6,
      roll: { length: 4, speed: 7, hitRadius: 0.55, burstRadius: 1.25, burstDamage: 0.5, pierceLengthShare: 0.4, bossSlow: 0.5 },
      mastery: {
        ...masteryPrices,
        pathName: 'Scorched Earth',
        tiers: [
          { name: 'Heavier Ball', desc: 'The cannonball rolls 2 tiles further.', fx: { rollAdd: 2 } },
          { name: 'Shockwave', desc: 'The burst at the end of the roll stuns every ground enemy in it for 0.5 s. Bosses are slowed instead.', fx: { burstStun: 0.5 } },
          { name: 'Scorched Path', desc: 'The ball leaves a burning trail: ground enemies on it burn for 15% of its damage every second for 3 s.', fx: { trailDps: 0.15, trailSeconds: 3, trailRadius: 0.5 } },
          { name: 'Long Ember', desc: 'The burning trail is 50% wider and burns for 5 s.', fx: { trailRadius: 0.75, trailSeconds: 5 } },
          { name: 'Hot Coals', desc: "The trail burns for 30% of the ball's damage every second, up from 15%.", fx: { trailDps: 0.3 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Bowling Ball',
          tiers: [
            { name: 'Wide Ball', desc: 'The cannonball is 50% wider, so it hits more of a crowd.', fx: { rollWidthMult: 1.5 } },
            { name: 'Strike!', desc: "Ground enemies the ball rolls through are knocked back 0.75 tile. Bosses aren't.", fx: { rollKnock: 0.75 } },
            { name: 'Pinfall', desc: 'Enemies the ball rolls through take 20% more damage from everything for 3 s.', fx: { rollVuln: 0.2, rollVulnSeconds: 3 } },
            { name: 'Big Finish', desc: "The burst at the end is 2 tiles wide and hits for the shot's full damage.", fx: { rollBurstRadius: 2, rollBurstDamage: 1 } },
            { name: 'Perfect Game', desc: 'The ball is twice as wide, knocks enemies back 1.5 tiles, and they take 35% more damage.', fx: { rollWidthMult: 2, rollKnock: 1.5, rollVuln: 0.35 } }
          ]
        }
      },
      // Four facings like the Cannon's own (turned toward its target; down-left is the plain picture for windows).
      art: {
        key: 'bld_cannon_merged_dl', scale: 1.08, standInScale: 1.08, // v0.8.3: 1.15 -> 1.08 (a little smaller)
        facings: { dl: 'bld_cannon_merged_dl', dr: 'bld_cannon_merged_dr', ul: 'bld_cannon_merged_ul', ur: 'bld_cannon_merged_ur' }
      }
    },
    // Locklair Citadel: fast arrows at 2x damage (2x DPS). Ballista Bolt: every `every`th shot is a bolt for `mult` x damage
    // that pins its target for pinSeconds (held: no moving or attacking, flyers too; a pinned dasher's dash ends with
    // no impact). Bosses (Da Baby Car) are slowed by bossSlow instead, never pinned.
    archer: {
      name: 'Locklair Citadel',
      ability: 'Ballista Bolt',
      abilityIcon: 'ui_ability_ballista_bolt',
      abilityShort: 'Every 5th shot is a 4x bolt that pins its target.',
      abilityText: 'Every 5th shot is a big ballista bolt for 4x damage that pins its target for 1 s, flyers too. Bosses are only slowed.',
      cost: { gold: 115200, rp: 4500 },
      hpMult: 2, rangeAdd: 0.5, damageMult: 2, fireIntervalMult: 1,
      bolt: { every: 5, mult: 4, pinSeconds: 1, bossSlow: 0.5, skewerLength: 3 },
      mastery: {
        ...masteryPrices,
        pathName: "Hunter's Pin",
        tiers: [
          { name: 'Quick Crank', desc: 'A Ballista Bolt every 4th shot.', fx: { boltEvery: 4 } },
          { name: 'Barbed Bolt', desc: 'Bolts pin for 1.5 s, and pinned enemies take 20% more damage from everything.', fx: { pinSeconds: 1.5, pinVuln: 0.2 } },
          { name: 'Skewer', desc: 'The bolt passes through its target and pins one more enemy behind it.', fx: { skewer: 1 } },
          { name: 'Deep Barbs', desc: 'Bolts pin for 2.5 s.', fx: { pinSeconds: 2.5 } },
          { name: 'Exposed Target', desc: 'Pinned enemies take 40% more damage from everything, up from 20%.', fx: { pinVuln: 0.4 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Heavy Ballista',
          tiers: [
            { name: 'Heavy Head', desc: 'Bolts hit for 6x damage instead of 4x.', fx: { boltMult: 6 } },
            { name: 'Splitting Bolt', desc: 'The bolt bursts where it hits: every other enemy within 1 tile takes half its damage.', fx: { boltSplash: 1, boltSplashShare: 0.5 } },
            { name: 'Twin Bolts', desc: 'Each Ballista Bolt comes with a second one at the toughest other enemy in range.', fx: { bolts: 2 } },
            { name: 'Giant Head', desc: 'Bolts hit for 7x damage.', fx: { boltMult: 7 } },
            { name: 'Siege Bolt', desc: "The bolt's burst reaches 2 tiles and hits for its full damage.", fx: { boltSplash: 2, boltSplashShare: 1 } }
          ]
        }
      },
      art: { key: 'bld_archer_merged', scale: 1.15, standInScale: 1.15 }
    },
    // Litman Triple Mortar (the user's picture: three barrels). Triple Strike: every volley is `shells` shells, each
    // shellMult x a max-level shell's damage (about 2x when all three hit), same interval and splash. One lands on the
    // target; the others on the next enemies in range (not already under a shell, spread out), else `spread` tiles around
    // the target. Heavy once-per-shot perks (Cluster Shell, Seismic Charge, Fault Line, Aftershock, Craters, fire patches:
    // sideShellDrops) only come with the main shell; Barrage / Ready Rack add single full shells, as on any Mortar.
    mortar: {
      name: 'Litman Triple Mortar',
      ability: 'Triple Strike',
      abilityIcon: 'ui_ability_triple_strike',
      abilityShort: 'Fires three shells at once, at three enemies.',
      abilityText: 'Every volley fires three shells at once, one on its target and two on the next enemies in range, each at 67% damage with the full splash.',
      cost: { gold: 115200, rp: 4500 },
      hpMult: 2, rangeAdd: 1, damageMult: 1, fireIntervalMult: 1,
      triple: { shells: 3, shellMult: 0.8, spread: 1.2, spreadApart: 1.1, sideShellDrops: ['cluster', 'bounce', 'crack', 'aftershock', 'craterSlow', 'fireRadius'] },
      mastery: {
        ...masteryPrices,
        pathName: 'Shock Barrage',
        tiers: [
          { name: 'Quick Reload', desc: 'Fires 15% more often.', fx: { fireIntervalMult: 0.85 } },
          { name: 'Concussion', desc: 'Each shell slows the enemies it hits by 30% for 2 s.', fx: { slowOnHit: 0.3, slowSeconds: 2 } },
          { name: 'Synchronized Impact', desc: 'When 2 or more shells of a volley land within 1.5 tiles of each other, a combined blast hits for 50% of a shell\'s damage and stuns for 0.5 s.', fx: { syncRadius: 1.5, syncDamage: 0.5, syncStun: 0.5 } },
          { name: 'Blast Pattern', desc: 'Shells within 2.25 tiles of each other set off the combined blast, and it stuns for 1 s.', fx: { syncRadius: 2.25, syncStun: 1 } },
          { name: 'Heavy Payload', desc: "The combined blast hits for a full shell's damage, up from 50%.", fx: { syncDamage: 1 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Carpet Bomb',
          tiers: [
            { name: 'Fourth Shell', desc: 'Every volley fires 4 shells.', fx: { tripleShells: 4 } },
            { name: 'Heavier Shells', desc: "Each shell hits for 90% of a shell's damage, up from 80%.", fx: { tripleShellMult: 0.9 } },
            { name: 'Firebombs', desc: 'Every shell leaves a fire patch 1 tile wide that burns for 20% of its damage every second for 3 s.', fx: { shellFire: 0.2, shellFireSeconds: 3, shellFireRadius: 1 } },
            { name: 'Fifth Shell', desc: 'Every volley fires 5 shells.', fx: { tripleShells: 5 } },
            { name: 'Inferno', desc: "The fire patches burn for 40% of the shell's damage every second, for 4 s.", fx: { shellFire: 0.4, shellFireSeconds: 4 } }
          ]
        }
      },
      art: { key: 'bld_mortar_merged', scale: 1.24, standInScale: 1.15 }
    },
    // Missile Silo: 2x damage (normal splash bursts). Sky Net: every `every` s, on top of its rockets, a net rocket
    // (flightTime s) flies to the spot in range covering the most flyers (and ground troops with Ground Show); it opens
    // there for `seconds`: everything inside `radius` is slowed `slow` (the strongest slow wins, like pools) and pulled
    // toward the middle (at most `pull` tiles over the whole net). Bosses are slowed, never pulled.
    // art: two pictures, aiming left / right (facings), turned toward its target like the Cannon's facings, drawn
    // `scale` x the max-level picture's size.
    firework: {
      name: 'Missile Silo',
      ability: 'Sky Net',
      abilityIcon: 'ui_ability_sky_net',
      abilityShort: 'Every 6 s a net rocket pulls a group of flyers together and slows them.',
      abilityText: 'Every 6 s it fires a net rocket at the biggest group of flyers in range. For 3 s the net pulls them together and slows them 50%.',
      cost: { gold: 230400, rp: 4500 },
      hpMult: 2, rangeAdd: 0.5, damageMult: 2, fireIntervalMult: 1,
      net: { every: 6, flightTime: 0.5, radius: 1.5, seconds: 3, pull: 1.5, slow: 0.5, linger: 0.25, coreRadius: 0.2 },
      mastery: {
        ...masteryPrices,
        pathName: 'Wide Net',
        tiers: [
          { name: 'Wider Net', desc: 'The net is 1 tile wider.', fx: { netRadiusAdd: 1 } },
          { name: 'Tangled', desc: 'Enemies in the net take 20% more damage from everything.', fx: { netVuln: 0.2 } },
          { name: 'Double Net', desc: 'Fires two nets, at the two biggest groups.', fx: { nets: 2 } },
          { name: 'Wide Mesh', desc: 'The net is another 0.75 tile wider.', fx: { netRadiusAdd: 1.75 } },
          { name: 'Triple Net', desc: 'Fires three nets, at the three biggest groups.', fx: { nets: 3 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Flak Net',
          tiers: [
            { name: 'Quick Launch', desc: 'A net rocket every 4.5 s instead of 6 s.', fx: { netEvery: 4.5 } },
            { name: 'Flak Burst', desc: "The net bursts as it opens, hitting everything in it for 3x a rocket's damage.", fx: { netBurst: 3 } },
            { name: 'Barbed Mesh', desc: "Enemies in the net take 50% of a rocket's damage every second.", fx: { netDps: 0.5 } },
            { name: 'Rapid Launch', desc: 'A net rocket every 3 s.', fx: { netEvery: 3 } },
            { name: 'Heavy Flak', desc: "The burst hits for 6x a rocket's damage, and the mesh for 100% every second.", fx: { netBurst: 6, netDps: 1 } }
          ]
        }
      },
      art: { key: 'bld_firework_merged_left', facings: { left: 'bld_firework_merged_left', right: 'bld_firework_merged_right' }, scale: 1.32, standInScale: 1.15 }
    },
    // Gandolf the Grand (v0.8.2): 2x damage (his normal splash fireballs, 2x DPS). You Shall Not Pass (wizardWall.js): every
    // `every` s, when a ground enemy is in range, a glowing wall `length` tiles long for `seconds`, `ahead` tiles in front of
    // the biggest ground crowd in range (at least minFromTower from the tower). Ground troops within `thickness` of it are
    // held there (renewed every step with `linger`), bosses only slowed (bossSlow); flyers and burrowed tunnelers pass.
    wizard: {
      name: 'Gandolf the Grand',
      ability: 'You Shall Not Pass',
      abilityIcon: 'ui_ability_shall_not_pass',
      abilityShort: 'Every 10 s a magic wall stops ground enemies in their tracks.',
      abilityText: 'Every 10 s he raises a magic wall in front of the biggest group of ground enemies in range. For 3 s nothing on the ground gets through, so they pile up for his fireballs.',
      cost: { gold: 115200, rp: 4500 },
      hpMult: 2, rangeAdd: 0.5, damageMult: 2, fireIntervalMult: 1,
      wall: { every: 10, seconds: 3, length: 3, thickness: 0.45, ahead: 1, minFromTower: 1.5, linger: 0.2, bossSlow: 0.5 },
      mastery: {
        ...masteryPrices,
        pathName: 'Iron Wall',
        tiers: [
          { name: 'Wider Wall', desc: 'The wall is 1.5 tiles longer and stands 1 s longer.', fx: { wallLengthAdd: 1.5, wallSecondsAdd: 1 } },
          { name: 'Searing Ward', desc: 'Enemies held at the wall burn for 30% of his fireball damage every second.', fx: { wallBurn: 0.3 } },
          { name: 'Double Cast', desc: 'A second wall rises behind the crowd, trapping it between the two.', fx: { walls: 2 } },
          { name: 'Stone Seal', desc: 'The walls are another tile longer and stand another second.', fx: { wallLengthAdd: 2.5, wallSecondsAdd: 2 } },
          { name: 'White Flame', desc: 'Enemies held at a wall burn for 60% of his fireball damage every second, up from 30%.', fx: { wallBurn: 0.6 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Arcane Ward',
          tiers: [
            { name: 'Quick Cast', desc: 'He raises a wall every 7 s instead of 10 s.', fx: { wallEvery: 7 } },
            { name: 'Sapping Ward', desc: 'Enemies held at the wall take 25% more damage from everything.', fx: { wallVuln: 0.25 } },
            { name: 'Arcane Blast', desc: 'When the wall fades it blasts every enemy within 1 tile of it for 3x his fireball damage.', fx: { wallBlast: 3 } },
            { name: 'Rapid Cast', desc: 'He raises a wall every 5 s.', fx: { wallEvery: 5 } },
            { name: 'Grand Finale', desc: 'The blast hits for 6x his fireball damage, and held enemies take 40% more damage.', fx: { wallBlast: 6, wallVuln: 0.4 } }
          ]
        }
      },
      art: { key: 'bld_wizard_merged', scale: 1.2, standInScale: 1.15 }
    },
    // F.L.O.C.K Mothership (v0.8.2): the support tower that fights back, like a tesla coil. It keeps marking (markAdd: +5% on
    // its marks; +0.5 mark range) and Triple Zap (flockZap.js): every `every` s it zaps the `targets` closest enemies within
    // zap `range` tiles (ground and air, shorter than its marking range), `damage` each (its own mark adds to that).
    flock: {
      name: 'F.L.O.C.K Mothership',
      ability: 'Triple Zap',
      abilityIcon: 'ui_ability_triple_zap',
      abilityShort: 'Zaps the 3 closest enemies at once, every second.',
      description: 'The F.L.O.C.K fights back. It still marks every enemy in its range so your defenses hit them harder, and reveals invisible ones, but now it zaps them too.',
      abilityText: 'The F.L.O.C.K fights back: every second it zaps the 3 closest enemies within 5.5 tiles, ground or air, for 60 damage each. It still marks enemies, a little stronger.',
      cost: { gold: 230400, rp: 4500 },
      hpMult: 2, rangeAdd: 0.5, markAdd: 5,
      zap: { every: 1, range: 5.5, damage: 60, targets: 3, bossSlow: 0.5 },
      mastery: {
        ...masteryPrices,
        pathName: 'Storm Network',
        tiers: [
          { name: 'Fourth Bolt', desc: 'Zaps 4 enemies at once instead of 3.', fx: { zapTargets: 4 } },
          { name: 'Overcharge', desc: 'Zaps deal 50% more damage to enemies under half health.', fx: { zapLowMult: 1.5 } },
          { name: 'EMP Pulse', desc: 'Every 12 s, a pulse stuns every enemy in zap range for 0.75 s. Bosses are slowed.', fx: { empEvery: 12, empSeconds: 0.75 } },
          { name: 'Long Pulse', desc: 'The EMP Pulse stuns for 1.25 s.', fx: { empSeconds: 1.25 } },
          { name: 'Fifth Bolt', desc: 'Zaps 5 enemies at once.', fx: { zapTargets: 5 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Power Surge',
          tiers: [
            { name: 'Overvolt', desc: 'Zaps deal 50% more damage.', fx: { zapMult: 1.5 } },
            { name: 'Rapid Zap', desc: 'Zaps every 0.75 s instead of every second.', fx: { zapEvery: 0.75 } },
            { name: 'Static', desc: 'Zapped enemies are slowed 30% for 1 s, bosses 15%.', fx: { zapSlow: 0.3 } },
            { name: 'High Voltage', desc: 'Zaps deal double damage.', fx: { zapMult: 2 } },
            { name: 'Storm Core', desc: 'Zaps every 0.6 s.', fx: { zapEvery: 0.6 } }
          ]
        }
      },
      // Its base is a diamond whose side corners are 16% of the way up the picture and span its full width, so it stands by
      // them (`ground` 0.16 goes on the tile's center, BuildingView). The user's pick (v0.9.1): the base's corners on the
      // tile's edge (1.02 tiles wide). The F.L.O.C.K Tower was then drawn smaller (SPRITE_SCALE.flock 1.15 -> 0.9) so a
      // Level 10 one stands clearly below it; 1.15 keeps the Mothership the same size (0.9 x 1.15 = 1.15 x 0.9): at zoom 2
      // it's 66 x 95 px against a Level 10 F.L.O.C.K Tower's 57 x 87.
      art: { key: 'bld_flock_merged', scale: 1.15, standInScale: 1.25, ground: 0.16 }
    },
    // Harpoon Ballista (v0.8.3): spears at 2x damage (2x DPS). Reel In (harpoon.js): every `every`th throw is a harpoon at
    // the toughest enemy in range (most current health, ground or air) that drags it `pull` tiles back the way it came
    // over pullSeconds (away from the tower if it's standing still); ground enemies stop at walls and buildings. Bosses
    // are only slowed (bossSlow for bossSlowSeconds). No pierce, bleed, vulnerability, slow or stun: its perks have those.
    spear: {
      name: 'Harpoon Ballista',
      ability: 'Reel In',
      abilityIcon: 'ui_ability_reel_in',
      abilityShort: 'Every 3rd throw harpoons the toughest enemy and drags it 3 tiles back.',
      description: 'Two Spear Throwers bolted into one giant ballista. Its spears hit twice as hard, and every few throws it harpoons the toughest enemy in range and hauls it back.',
      abilityText: 'Every 3rd throw is a harpoon at the toughest enemy in range that drags it 3 tiles back the way it came. Bosses are only slowed.',
      cost: { gold: 115200, rp: 4500 },
      hpMult: 2, damageMult: 2, fireIntervalMult: 1, rangeAdd: 0.5,
      harpoon: { every: 3, pull: 3, pullSeconds: 0.4, bossSlow: 0.5, bossSlowSeconds: 2, dragRadius: 0.6 },
      mastery: {
        ...masteryPrices,
        pathName: 'Long Chain',
        tiers: [
          { name: 'Longer Chain', desc: 'The harpoon drags enemies 2 tiles further.', fx: { harpoonPullAdd: 2 } },
          { name: 'Dragnet', desc: 'Enemies the harpooned one is dragged through take 25% of the harpoon\'s hit.', fx: { harpoonDrag: 0.25 } },
          { name: 'Double Hook', desc: 'Harpoons the two toughest enemies in range at once.', fx: { harpoonHooks: 2 } },
          { name: 'Winch Drum', desc: 'The harpoon drags enemies another 1.5 tiles.', fx: { harpoonPullAdd: 3.5 } },
          { name: 'Triple Hook', desc: 'Harpoons the three toughest enemies in range at once.', fx: { harpoonHooks: 3 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Barbed Harpoon',
          tiers: [
            { name: 'Quick Reel', desc: 'Every 2nd throw is a harpoon.', fx: { harpoonEvery: 2 } },
            { name: 'Barbed Tip', desc: "Harpoons hit for 2x a spear's damage.", fx: { harpoonMult: 2 } },
            { name: 'Anchor', desc: 'A dragged enemy is held 1 s after the drag. Bosses stay slowed 1 s longer.', fx: { harpoonHold: 1 } },
            { name: 'Serrated Tip', desc: "Harpoons hit for 3.5x a spear's damage.", fx: { harpoonMult: 3.5 } },
            { name: 'Deep Anchor', desc: 'Hooked enemies are held 2.5 s after the drag, and harpoons hit for 5x.', fx: { harpoonHold: 2.5, harpoonMult: 5 } }
          ]
        }
      },
      // Four facings like the Spear Thrower's own (turned toward its target; down-left is the plain picture for windows).
      art: {
        key: 'bld_spear_merged_dl', scale: 1.05, standInScale: 1.25, // v0.8.7: 1.25 -> 1.15; v0.8.10: 1.05, so its tile's outline shows
        facings: { dl: 'bld_spear_merged_dl', dr: 'bld_spear_merged_dr', ul: 'bld_spear_merged_ul', ur: 'bld_spear_merged_ur' }
      }
    },
    // KSI Frost Fortress (v0.8.11): bottles at 2x damage (2x DPS). Shatter (shatter.js): an enemy its bottles chilled
    // that dies while still chilled (whatever kills it) bursts into ice shards: `radius` tiles around it, `mult` x one of
    // its bottles' damage to every enemy there, ground and air. A shard kill on another enemy it chilled shatters that
    // one too (a chain through a crowd), one step later. No slow, freeze, ice patch, blizzard, splash or bounce: its
    // perks have those.
    ksi: {
      name: 'KSI Frost Fortress',
      ability: 'Shatter',
      abilityIcon: 'ui_ability_shatter',
      abilityShort: 'Enemies it chilled burst into ice shards when they die.',
      description: 'Two KSI Towers frozen into one fortress. Its bottles hit twice as hard, and anything it has chilled shatters into ice shards when it falls, hurting everything around it.',
      abilityText: 'A chilled enemy that dies shatters, and its ice shards hit every enemy within 1.5 tiles for a full bottle\'s damage. Shards can set off more shatters.',
      cost: { gold: 230400, rp: 4500 },
      hpMult: 2, damageMult: 2, fireIntervalMult: 1, rangeAdd: 0.5,
      shatter: { radius: 1.5, mult: 1 },
      mastery: {
        ...masteryPrices,
        pathName: 'Shard Storm',
        tiers: [
          { name: 'Bigger Burst', desc: 'Ice shards fly 0.5 tile further.', fx: { shatterRadiusAdd: 0.5 } },
          { name: 'Sharp Shards', desc: 'Ice shards deal 150% of a bottle\'s damage.', fx: { shatterMult: 1.5 } },
          { name: 'Splinter', desc: 'Ice shards chill everything they hit, so those enemies can shatter too.', fx: { shatterChill: 1 } },
          { name: 'Fracture Ring', desc: 'Ice shards fly another 0.5 tile.', fx: { shatterRadiusAdd: 1 } },
          { name: 'Dense Shards', desc: "Ice shards deal 200% of a bottle's damage.", fx: { shatterMult: 2 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Deep Freeze',
          tiers: [
            { name: 'Bitter Cold', desc: 'Its chill slows 15% more.', fx: { frostSlowAdd: 0.15 } },
            { name: 'Brittle', desc: 'Enemies it chilled take 15% more damage from everything while chilled.', fx: { chillVuln: 0.15 } },
            { name: 'Flash Freeze', desc: 'Every 5th bottle freezes what it hits solid for 1 s. Bosses are only chilled.', fx: { freezeEvery: 5, freezeSeconds: 1 } },
            { name: 'Glacial', desc: 'Chilled enemies take 30% more damage.', fx: { chillVuln: 0.3 } },
            { name: 'Absolute Zero', desc: 'Every 3rd bottle freezes for 1.5 s.', fx: { freezeEvery: 3, freezeSeconds: 1.5 } }
          ]
        }
      },
      // Its base is a round ice mound, widest 15-20% of the way up the picture (Level 10's is widest at 8-13%), so it stands
      // by its side corners (`ground` 0.18: that height goes on the footprint's center, BuildingView), sitting on its tile
      // like a Level 10 one (its bottom 28 px below the tile's center at zoom 1, Level 10's 25). Measured on the trimmed
      // picture: at 1.35 it's 12% taller and 8% wider than Level 10, and its base's sides stop 6 px inside the tile
      // outline's side corners. (v0.8.11's 1.45 with its bottom 40% of the way to the front corner stood 12 px too far back.)
      art: { key: 'bld_ksi_merged', scale: 1.35, standInScale: 1.25, ground: 0.18 }
    },
    // Diddy Trebuchet (v0.9.1): two Level 5 Diddypults. Barrel Burst (barrelBurst.js): every shot is a giant barrel at x2
    // damage (impact and pool); where it lands it bursts and throws `jugs` oil jugs `distance` tiles out (on the grid's
    // diagonals: a + on screen), which land `delay` s later for `mult` of the barrel's hit (Splash Zone counts) and leave
    // `poolRadius`-tile pools with its pool's damage and slow. The jugs' pools and the barrel's own never stack: an enemy
    // standing in several takes one pool's damage per tick (combat.js stepPools, pool `group`). Boulders don't burst; Big
    // Jug doubles only the barrel; Hangover, Concussion and Pressure Cap come only from the barrel's impact.
    catapult: {
      name: 'Diddy Trebuchet',
      ability: 'Barrel Burst',
      abilityIcon: 'ui_ability_barrel_burst',
      abilityShort: 'Its barrel bursts into oil jugs that splash all around.',
      description: 'Two Diddypults lashed into one siege engine. It hurls a giant barrel that hits twice as hard and bursts on impact, flinging oil jugs that cover the area in slick pools.',
      abilityText: "Every shot is a giant barrel that bursts into 4 oil jugs. Each jug lands 2 tiles out for half the barrel's hit and leaves its own oil pool.",
      cost: { gold: 460800, rp: 5250 }, // gold: the Diddypult's own last upgrade, like every merge
      hpMult: 2, damageMult: 2, fireIntervalMult: 1, rangeAdd: 0.5,
      barrelBurst: { jugs: 4, distance: 2, delay: 0.4, mult: 0.5, poolRadius: 1 },
      mastery: {
        ...masteryPrices,
        pathName: 'Slick Spread',
        tiers: [
          { name: 'More Jugs', desc: 'The barrel bursts into 6 jugs.', fx: { barrelJugs: 6 } },
          { name: 'Wide Spray', desc: 'Jugs fly 3 tiles and their pools are 1.25 tiles wide.', fx: { jugDistance: 3, jugPoolRadius: 1.25 } },
          { name: 'Tar Pit', desc: "The barrel's own pool slows 60% and lasts 10 s.", fx: { tarSlow: 0.6, tarSeconds: 10 } },
          { name: 'Oil Slick', desc: 'The barrel bursts into 8 jugs, and their pools are 1.5 tiles wide.', fx: { barrelJugs: 8, jugPoolRadius: 1.5 } },
          { name: 'Thick Tar', desc: "The barrel's own pool slows 75% and lasts 15 s.", fx: { tarSlow: 0.75, tarSeconds: 15 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Firebarrel',
          tiers: [
            { name: 'Heavy Jugs', desc: "Each jug hits for 75% of the barrel's hit, up from half.", fx: { jugMult: 0.75 } },
            { name: 'Hot Oil', desc: 'Jug pools deal 50% more damage.', fx: { jugPoolDps: 1.5 } },
            { name: 'Full Jugs', desc: 'Each jug hits as hard as the barrel.', fx: { jugMult: 1 } },
            { name: 'Long Burn', desc: 'Jug pools last 50% longer.', fx: { jugPoolTime: 1.5 } },
            { name: 'Napalm', desc: 'Jug pools deal double damage and last twice as long.', fx: { jugPoolDps: 2, jugPoolTime: 2 } }
          ]
        }
      },
      // The user's "Merged Diddypult building image v2": its base is widest (the crystals at its sides) 25% of the way up the
      // picture, so it stands by that line (`ground` 0.25 on the footprint's center). At 1.3 it's ~30% wider and ~20% taller
      // than a Level 5 Diddypult, and its widest row stays inside the 2 x 2 tile's outline (GameScene drawPlots).
      art: { key: 'bld_catapult_merged', scale: 1.3, standInScale: 1.15, ground: 0.25 }
    },
    // Great Pyramid of Rah (v0.10.2): two Level 8 Towers of Rah. Its beam burns at 2x dps (heat stages, perks and marks as
    // usual). Solar Lance (solarLance.js, run by beams.js stepBeams): a beam at heat stage `lance.stage` or hotter (2 =
    // x8, the top) becomes a lance from the tower's center through its target out to the tower's range; every other
    // enemy (ground and air) whose center is within `halfWidth` tiles of that line takes `mult` x the beam's tick (heat,
    // Hotter Peak, damage perks; the enemy's own mark in damageEnemy). Once per tick per enemy, even where two Prism
    // lances cross. Chained beams never lance; Afterburn, Cauterize and Supernova come only from the beam's own target.
    // Blinding Light slows what the lance touches (bossShare of it on bosses, like a KSI chill), renewed every step
    // for slowLinger s.
    ra: {
      name: 'Great Pyramid of Rah',
      ability: 'Solar Lance',
      abilityIcon: 'ui_ability_solar_lance',
      abilityShort: 'At full heat its beam becomes a lance that burns everything in its path.',
      description: 'Two Towers of Rah raised into one great pyramid. Its beam burns twice as hot, and once it reaches full heat it becomes a solar lance that pierces through every enemy in a line.',
      abilityText: "At top heat its beam becomes a lance to the end of its range, and every other enemy along it takes 50% of the beam's damage. A new target starts the beam cold again.",
      cost: { gold: 345600, rp: 4500 }, // gold: the Tower of Rah's own last upgrade (Level 8), like every merge
      hpMult: 2, damageMult: 2, fireIntervalMult: 1, rangeAdd: 0.5,
      lance: { stage: 2, halfWidth: 0.5, mult: 0.5, bossShare: 0.5, slowLinger: 0.25 },
      mastery: {
        ...masteryPrices, // (v0.18: the shared prices again; v0.16 trimmed Tiers 4-5 to 4,750 and 5,000 for the VH8 Shake cap,
        pathName: 'Prism',
        // but the Tower of Rah now opens at Village Hall 13)
        tiers: [
          { name: 'Early Lance', desc: 'The lance starts at x3 heat instead of full heat.', fx: { lanceStage: 1 } },
          { name: 'Wide Lance', desc: "The lance is twice as wide and deals 75% of the beam's damage.", fx: { lanceHalfWidth: 1, lanceMult: 0.75 } },
          { name: 'Blinding Light', desc: 'Enemies the lance touches are slowed 30%, bosses 15%.', fx: { lanceSlow: 0.3 } },
          { name: 'Prism Lens', desc: 'The lance is 3 times as wide, 1.5 tiles on each side.', fx: { lanceHalfWidth: 1.5 } },
          { name: 'Solar Focus', desc: "The lance deals the beam's full damage and slows 45%, bosses half that.", fx: { lanceMult: 1, lanceSlow: 0.45 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Sunfire',
          tiers: [
            { name: 'Searing Lance', desc: "The lance deals 75% of the beam's damage.", fx: { lanceMult: 0.75 } },
            { name: 'Long Lance', desc: 'The lance reaches 2 tiles past its range.', fx: { lanceReachAdd: 2 } },
            { name: 'Sunburn', desc: 'Enemies the lance touches take 20% more damage from everything for 2 s.', fx: { lanceVuln: 0.2, lanceVulnSeconds: 2 } },
            { name: 'Solar Flare', desc: "The lance deals 125% of the beam's damage.", fx: { lanceMult: 1.25 } },
            { name: 'Zenith', desc: "The lance deals 150% of the beam's damage, and touched enemies take 35% more damage.", fx: { lanceMult: 1.5, lanceVuln: 0.35 } }
          ]
        }
      },
      // The user's picture: a short tower on a wide round stone base. The base's ground ring is 97% of the picture's width
      // and its middle is 17.5% of the way up the picture, so `ground` 0.175 puts the ring's middle on the tile's center
      // (BuildingView). v0.10.2 stood it on Level 8's spot at 1.7: the ring's middle was 11 px behind the tile's center
      // and its back stones hung over the tile's back edges. Centered, the whole ring has to fit the tile's outline
      // (GameScene drawPlots, inset 0.08): at 1.52 x a Level 8 Tower of Rah (SPRITE_SCALE.ra 0.40 with TIER_GROWTH.ra) it's
      // 77 x 117 px at zoom 1 against Level 8's 55 x 111 (1.39x wider, 1.06x taller); the ring's edge stays about 10% inside
      // the outline all round (its front 20 px below the tile's center, the outline's front corner 32 px).
      art: { key: 'bld_ra_merged', scale: 1.52, standInScale: 1.15, ground: 0.175 }
    },
    // Barrage Bastion (v0.16): two Level 10 MultiTurrets. Its cannonballs hit 2x (2x DPS before Spin-Up). Spin-Up
    // (multiTurret.js): every volley it fires while an enemy is in range adds a step (up to spinUp.steps); each step cuts
    // the time between volleys by spinUp.cut (abilities.js towerFireInterval: 4 steps = 60% faster, 2.5 s -> 1.0 s). With
    // nothing in range it loses a step every spinUp.coolSeconds. The barrels glow hotter per step (BuildingView).
    multiTurret: {
      name: 'Barrage Bastion',
      ability: 'Spin-Up',
      abilityIcon: 'ui_ability_spin_up',
      abilityShort: 'Every volley spins it up: up to 60% faster after 4 volleys.',
      description: 'Two MultiTurrets bolted onto one spinning gun deck. Its cannonballs hit twice as hard, and the longer it keeps firing, the faster its barrels spin.',
      abilityText: 'Every volley spins its barrels up a step, firing 15% faster each step, up to 60%. With nothing in range it slows down again.',
      cost: { gold: 115200, rp: 4500 }, // gold: the MultiTurret's own last upgrade, like every merge
      hpMult: 2, rangeAdd: 0.5, damageMult: 1.7, fireIntervalMult: 1,
      spinUp: { steps: 4, cut: 0.15, coolSeconds: 1 },
      mastery: {
        ...masteryPrices,
        pathName: 'Firestorm',
        tiers: [
          { name: 'Belt Feed', desc: 'Volleys fire 6 balls.', fx: { volleyBalls: 6 } },
          { name: 'Hot Start', desc: 'Each wave starts at 2 Spin-Up steps, and it cools down 1 step every 2 s instead of every 1 s.', fx: { spinStart: 2, spinCoolSeconds: 2 } },
          { name: 'Incendiary Rounds', desc: 'At full Spin-Up, balls set enemies burning for 10% of the hit every second for 3 s.', fx: { fullSpinBurn: 0.1, fullSpinBurnSeconds: 3 } },
          { name: 'Flak Curtain', desc: 'At full Spin-Up, a flyer hit is pulled down for 2 s, so ground-only defenses can hit it.', fx: { fullSpinGround: 2 } },
          { name: 'Meltdown', desc: 'At full Spin-Up, every 6 s it sweeps 12 balls across every enemy in range.', fx: { meltdownEvery: 6, meltdownBalls: 12 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Gatling',
          tiers: [
            { name: 'Quick Spin', desc: 'Each volley spins it up 2 steps.', fx: { spinPerVolley: 2 } },
            { name: 'Flywheel', desc: 'It cools down 1 step every 3 s instead of every 1 s.', fx: { spinCoolSeconds: 3 } },
            { name: 'Overclock', desc: 'Spin-Up goes to 5 steps at 13% each, up to 65% faster.', fx: { spinSteps: 5, spinCut: 0.13 } },
            { name: 'Hot Barrels', desc: 'At full Spin-Up, balls hit 25% harder.', fx: { fullSpinMult: 1.25 } },
            { name: 'Full Barrage', desc: 'At full Spin-Up, balls hit 50% harder.', fx: { fullSpinMult: 1.5 } }
          ]
        }
      },
      // The user's merged picture: a spinning drum on a round plinth, widest 15% of the way up the picture, so it stands by
      // that line (`ground` 0.15 on the footprint's center, like the KSI Frost Fortress). At 1.15 x a Level 10 MultiTurret
      // it's 1.15x wider (and much taller: a drum on a plinth); its plinth stays inside the tile's outline.
      art: {
        key: 'bld_multiTurret_merged_dl', scale: 1.15, standInScale: 1.15, ground: 0.15,
        facings: { dl: 'bld_multiTurret_merged_dl', dr: 'bld_multiTurret_merged_dr', ul: 'bld_multiTurret_merged_ul', ur: 'bld_multiTurret_merged_ur' }
      }
    },
    // Railgun Spire (v0.22): two Level 10 Sniper Towers, shots at 2x. Rail Shot (railShot.js): every `rail.every` s it locks
    // a laser on the toughest enemy in range (Twin Rails: the 2 toughest) for `rail.aim` s, then a rail slug hits it for
    // `rail.mult` x a shot. Ground and air; bosses take it in full. It never pierces (the Spear Thrower and the Great
    // Pyramid own lines) and never finishes enemies off (the Sniper's own Path A does). Mastery B, Disruptor: the slug
    // shuts the target's abilities off (e.disruptT: enemies.js / specialEnemies.js skip a Disrupted enemy's ability rows),
    // bosses for `rail.bossDisrupt` of the time.
    sniper: {
      name: 'Railgun Spire',
      ability: 'Rail Shot',
      abilityIcon: 'ui_ability_rail_shot',
      abilityShort: 'Every 10 s a laser locks onto the toughest enemy, then a rail slug hits it for 4x.',
      description: 'Two Sniper Towers bolted into one spire. Its shots hit twice as hard, and every few seconds it locks a laser onto the toughest enemy and fires a rail slug.',
      abilityText: 'Every 10 s it locks a red laser onto the toughest enemy in range, then fires a rail slug that hits it for 4x a shot. Ground and air, bosses take it in full.',
      cost: { gold: 230400, rp: 4500 }, // gold: the Sniper Tower's own last upgrade (Level 10), like every merge
      hpMult: 2, damageMult: 2, fireIntervalMult: 1, rangeAdd: 1,
      rail: { every: 10, aim: 1.2, mult: 4, targets: 1, bossDisrupt: 0.5 },
      mastery: {
        ...masteryPrices,
        pathName: 'Capacitor',
        tiers: [
          { name: 'Quick Charge', desc: 'A Rail Shot every 8 s.', fx: { railEveryCut: 2 } },
          { name: 'Dense Slug', desc: 'The Rail Shot hits for 5x.', fx: { railMult: 5 } },
          { name: 'Twin Rails', desc: 'Locks onto the 2 toughest enemies and fires at both.', fx: { railTargets: 2 } },
          { name: 'Supercapacitor', desc: 'A Rail Shot every 6 s.', fx: { railEveryCut: 4 } },
          { name: 'Annihilator', desc: 'The Rail Shot hits for 7x.', fx: { railMult: 7 } }
        ],
        // v0.19: the second Mastery path (Path B; the first Mastery tier picks a path, merge.js masteryPathOf).
        pathB: {
          name: 'Disruptor',
          tiers: [
            { name: 'Static Slug', desc: "The target is Disrupted for 4 s: it can't use its ability. Bosses half as long.", fx: { disruptSeconds: 4 } },
            { name: 'Scatter Charge', desc: 'Enemies within 2 tiles of the target are Disrupted too.', fx: { disruptRadius: 2 } },
            { name: 'Long Blackout', desc: 'Disrupted lasts 8 s.', fx: { disruptSeconds: 8 } },
            { name: 'Overload Round', desc: 'Disrupted enemies take 30% more damage.', fx: { disruptVuln: 0.3 } },
            { name: 'Total Shutdown', desc: 'Disrupted lasts 12 s, and the slug stuns for 1.5 s. Bosses are slowed instead.', fx: { disruptSeconds: 12, disruptStun: 1.5 } }
          ]
        }
      },
      // Brady's picture: an armored green spire with a red laser eye on its right; one picture, mirrored toward its target.
      // scale 1.3: about as wide as a Level 10 tower (0.58 of its plot) and 18% taller, its base inside the tile's border.
      art: { key: 'bld_sniper_merged', scale: 1.42, standInScale: 1.4 } // (v0.22.5, Brady: a little smaller, still bigger than a Level 10 Sniper Tower; v0.23.3: never mirrored)
    },
    // Cyclone Glaive (v0.23): two Level 10 Blade Towers, boomerangs at 2x. Full Circle (boomerang.js): every `glaive.every` s
    // with an enemy in range, Blade throws his great glaive once around the tower at the edge of its range, `glaive.lap` s a
    // lap: every enemy in the ring's band, `width` tiles wide, takes `mult` x a hit, ground and air, once a lap. Mastery A,
    // Tempest: more laps, a wider ring, sooner, slows, harder. Mastery B, Seeker: after its laps the glaive bounces from
    // enemy to enemy in range, `bounceMult` x a hit each.
    boomerang: {
      name: 'Cyclone Glaive',
      ability: 'Full Circle',
      abilityIcon: 'ui_ability_full_circle',
      abilityShort: 'Every 8 s its glaive circles the tower once, hitting everything on the ring for 2x.',
      description: 'Two Blade Towers joined into one. Its boomerangs hit twice as hard, and every few seconds Blade throws his great glaive in a full circle around the tower.',
      abilityText: 'Every 8 s Blade throws his great glaive in a full circle around the tower at the edge of its range. Every enemy on the ring takes 2x a hit. Ground and air.',
      cost: { gold: 230400, rp: 4500 }, // gold: the Blade Tower's own last upgrade (Level 10), like every merge
      hpMult: 2, damageMult: 2, fireIntervalMult: 1, rangeAdd: 0.5,
      glaive: { every: 8, lap: 1.2, mult: 2, width: 1.2, bounceMult: 2, slowSeconds: 3 },
      mastery: {
        ...masteryPrices,
        pathName: 'Tempest',
        tiers: [
          { name: 'Second Lap', desc: 'The glaive goes around twice.', fx: { glaiveLaps: 2 } },
          { name: 'Gale Ring', desc: 'The ring is twice as wide.', fx: { glaiveWidthMult: 2 } },
          { name: 'Fast Orbit', desc: 'A Full Circle every 6 s.', fx: { glaiveEveryCut: 2 } },
          { name: 'Eye of the Storm', desc: 'Enemies the glaive hits are slowed 30% for 3 s.', fx: { glaiveSlow: 0.3 } },
          { name: 'Hurricane', desc: 'Three laps, and the glaive hits for 4x.', fx: { glaiveMult: 4, glaiveLaps: 3 } }
        ],
        pathB: {
          name: 'Seeker',
          tiers: [
            { name: 'Bounce Back', desc: 'After its lap the glaive bounces between 3 enemies in range, 2x a hit each.', fx: { seekBounces: 3 } },
            { name: 'Lucky Bounce', desc: 'The glaive bounces 5 times.', fx: { seekBounces: 5 } },
            { name: 'Building Speed', desc: 'Each bounce hits 20% harder than the last.', fx: { seekRampPct: 20 } },
            { name: 'Keen Edge', desc: 'Bounces deal double damage to armor.', fx: { seekArmor: 2 } },
            { name: 'Never Misses', desc: 'The glaive bounces 8 times, and a knockout gives it a free bounce.', fx: { seekBounces: 8, seekKillBonus: 1 } }
          ]
        }
      },
      // Brady's picture: Blade holding his spinning golden glaive overhead in a gold-trimmed wooden lookout on six legs, a
      // crown banner in front; one front-facing picture, no facings. scale: measured against a Level 10 Blade Tower (BuildingView).
      art: { key: 'bld_boomerang_merged', scale: 1.25, standInScale: 1.4 } // (v0.24: 1.36 -> 1.25, 8% smaller with the tower)
    }
  },
  // v0.18 (docs/design/v0.18.0-design-capacity.md): Village Halls no longer give a set number of each defense. Each hall
  // opens types (their unlockTownHall) and raises three capacities; every capacity building takes its `weights` points
  // (levels don't change it; a merged defense counts twice) and the player builds any mix of open types that fits
  // (buildings.js capacityUsed / capacityFor). Per Village Hall level 1-20. Defense: today's (v0.17) maximum village in
  // these weights, smoothed so every hall adds some, a few points over it at VH6-9 (the new unlock order opens the
  // MultiTurret, KSI and Tower of Rah later), 147 at VH20. Economy: Mines + Shake Collectors + 2 x Houses, the same way.
  // Trap: the Mousetrap limits, from VH6 where it now opens. v0.17's per-type rows: tests/fixtures/limits-v0.17.json.
  capacity: {
    defense: [2, 4, 11, 16, 22, 31, 37, 43, 49, 54, 67, 79, 90, 101, 111, 121, 129, 136, 142, 147],
    economy: [3, 4, 8, 9, 11, 12, 15, 16, 18, 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 32],
    trap: [0, 0, 0, 0, 0, 3, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 7, 7],
    // Points per building, tuned by simulation (the design doc's section 9): each point is worth about the same.
    weights: {
      cannon: 1, archer: 1, mortar: 1, wizard: 1, spear: 1, multiTurret: 1, firework: 2, ksi: 2, flock: 2, sniper: 2, boomerang: 2, ra: 3, catapult: 4,
      mousetrap: 1,
      mine: 1, shakeCollector: 1, house: 2
    }
  },
  // Per Village Hall level (1-20) for the buildings outside the capacities: Storages, walls (+12 a hall) and the one-of
  // buildings. A village over a cap keeps those buildings (checkBuy just won't add more).
  limits: {
    // Storage (v0.13.1): stays at 6 from Village Hall 11 (it went on to 10 at VH19). Since v0.13 Storage Levels 11-20 hold
    // far more (73,000 ... 181,000), so 6 hold every purchase (tests/costs.test.js), and the Village Hall upgrades were
    // raised to match (VH12: 515,500 for the 460,000 upgrade; VH19: 1,023,000 for 920,000). A village that already has
    // more keeps them (checkBuy just won't add another).
    storage: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
    shakeStorage: [0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],     // v0.14: 1 at VH3, 2 at VH8 (max 2)
    townHall: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    wall: [24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168, 180, 192, 204, 216, 228, 240, 252],
    rvlab: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    dj: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // v0.18: from Village Hall 6 (was 5)
    bell: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // the Village Bell (v0.16): every village has its one (a ruin until rebuilt)
    fuelStation: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    altar: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    queenAltar: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // the Hatsune Queen: from Village Hall 8
    mageAltar: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // the Locklair Mage: from Village Hall 10 (v0.12)
    caseoAltar: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1] // Captain Case-O: from Village Hall 15 (v0.18)
  },
  // radius (tiles): body size; enemies push apart so they never stack on top of each other.
  // name: shown to players; role: the enemy's job, shown as subtext under the name.
  enemies: {
    grunt: {
      name: "Tung Tung Tung Sahur",
      role: "Grunt",
      space: 1,
      knockResist: 0, // v0.24 weight: light
      radius: 0.22,
      type: "ground",
      hp: 75,
      speed: 0.9,
      damage: 8,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 3
    },
    slinger: {
      name: "Cappuccino Assasino",
      role: "Slinger",
      space: 2,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.25,
      type: "ranged",
      hp: 150,
      speed: 1.1,
      damage: 15,
      attackInterval: 1.5,
      attackRange: 5,
      bounty: 10
    },
    bomber: {
      name: "Bombadillo Crocadillo",
      role: "Bomber",
      space: 3,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.35,
      type: "air",
      hp: 220,
      speed: 1.6,
      damage: 40,
      attackInterval: 2,
      attackRange: 0,
      bounty: 15,
      // F.L.O.C.K Frequency Jam stops its bombs while it's in range (v0.12.5: only Bombers, as the perk says; Neegy
      // Balloons' troop drops are checked in stepBalloon). It used to stop every flyer, so a La Vaca Saturno hovering in
      // a jamming F.L.O.C.K's range, out of every air defense's reach, could never throw and the wave never ended.
      jammable: true
    },
    tank: {
      name: "Tripi Tropi Tropi Tripa",
      role: "Tank",
      space: 5,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.4,
      type: "ground",
      hp: 900,
      speed: 0.6,
      damage: 30,
      attackInterval: 2,
      attackRange: 0.5,
      bounty: 25
    },
    // Fast raider that leaps over walls (never attacks them). Other buildings still block it.
    shark: {
      name: "Tralalero Tralala",
      role: "Wall Jumper",
      space: 2,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.3,
      type: "ground",
      jumpsWalls: true,
      hp: 180,
      speed: 1.3,
      damage: 18,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 12
    },
    // Gold raider: goes only for money buildings (prefers) until none are standing, hits them hard,
    // and barely scratches anything else (walls in its way included).
    thief: {
      name: "Mr. Least",
      role: "Sneaky thief",
      space: 1,
      knockResist: 0, // v0.24 weight: light
      radius: 0.22,
      type: "ground",
      prefers: ["mine", "storage", "shakeCollector", "shakeStorage"], // (v0.14: the Shake buildings too, like the gold ones)
      jumpsWalls: true, // hops over walls like the Sneaker Shark
      // Spawns invisible: defenses can't aim at it (splash and pools still hurt) until its first wall
      // jump or its first hit on a building reveals it.
      invisibleUntilJump: true,
      preferredDamageMultiplier: 3,
      otherDamageMultiplier: 0.4,
      hp: 60,
      speed: 1.4,
      damage: 10,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 8
    },
    // Runs for the nearest wall and blows itself up: x48 vs walls (2,400: one blast breaks walls up to Level 6,
    // Levels 7-8 take two), and the blast also hits every building and wall within blastRadius (1.75 tiles). With no walls left it goes for
    // defenses (thenPrefers), then anything. Dies in its own blast (no bounty for that).
    breaker: {
      name: "Boneca Ambalabu",
      role: "Wall Breaker",
      space: 2,
      knockResist: 0, // v0.24 weight: light
      radius: 0.28,
      type: "ground",
      prefers: ["wall"],
      thenPrefers: ["defense"],
      preferredDamageMultiplier: 48, // was 60 (3,000 vs walls); nerfed with the blast radius
      otherDamageMultiplier: 1,
      explodes: true,
      blastRadius: 1.75,             // was 2
      hp: 90,
      speed: 1.2,
      damage: 50,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 10
    },
    // Raid boss, mixed into normal waves from wave 18 (rules.babyCar). It drives in a straight line
    // from the map edge to the Village Hall (no path, no detours) and rams through everything in its way:
    // a wall breaks in one hit, any other building takes ramDamage and stalls it ramPause s. At the hall it
    // batters away (damage every attackInterval s). Destroyed, it bursts into a mix of the wave's ground
    // troops (deathSpawn: base, +1 every perWaves waves after fromWave).
    babycar: {
      name: "Da Baby Car",
      role: "Raid Boss",
      space: 30,
      knockResist: 1, // v0.24 weight: immovable (every boss)
      radius: 0.5,
      type: "ground",
      boss: true,
      prefers: ["townHall"],
      ramsToHall: true,
      ramDamage: 300,
      ramPause: 0.6,
      // maxCount: past it (very late waves) the burst keeps maxCount troops, each packed to stand for the rest.
      deathSpawn: BOSS_DEATH_SPAWN,
      hp: 5400,         // about 6 Tanks
      speed: 0.55,
      damage: 120,
      attackInterval: 2,
      attackRange: 0.6,
      bounty: 150
    },
    // Burrower, in waves from wave `fromWave` (baseCount from the stage that wave is in, growing like the others).
    // It tunnels underground, straight under walls and buildings, to the nearest building, surfaces next to it
    // (surfaceSeconds, then it attacks) and, when that building falls, burrows to the next. Underground
    // nothing can target or hurt it (splash, pools and traps included) unless a F.L.O.C.K Tower sees it.
    toilet: {
      name: "Skibidi Toilet",
      role: "Burrower",
      space: 3,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.26,
      type: "ground",
      burrows: true,
      surfaceSeconds: 0.5,
      fromWave: 14,
      baseCount: 4,
      hp: 280,
      speed: 1.15,
      damage: 20,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 12
    },
    // A slow flyer that never attacks itself. Targets: the nearest air defense (defenses that can shoot
    // flyers), else any defense, else any building. Over its target it drops `perDrop` Neegies after
    // `dropHover` s, then again every `dropInterval` s until that target is destroyed, then moves on.
    // When it's destroyed it drops `deathDrop` Neegies where it falls. With nothing left at all it drifts
    // off for `leaveSeconds` and pops (no bounty).
    balloon: {
      name: "Neegy Balloon",
      role: "Air Drop",
      space: 6,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.4,
      type: "air",
      prefers: ["airDefense"],
      thenPrefers: ["defense"],
      perDrop: 2,
      dropInterval: 4,
      deathDrop: 2,
      dropHover: 0.8,
      leaveSeconds: 3,
      drops: "neegy",
      hp: 700,          // a tough airship: about 3x a Bomber
      speed: 0.8,
      damage: 0,
      attackInterval: 1,
      attackRange: 0,
      bounty: 30
    },
    // Dropped by Neegy Balloons (never in a wave's queue). Hits air defenses twice as hard.
    neegy: {
      name: "Neegy",
      role: "Summoned Paratrooper",
      space: 2,
      knockResist: 0, // v0.24 weight: light
      radius: 0.22,
      type: "ground",
      droppedBy: "balloon",
      prefers: ["airDefense"],
      thenPrefers: ["defense"],
      preferredDamageMultiplier: 2,
      otherDamageMultiplier: 1,
      hp: 180,
      speed: 1.1,
      damage: 24,       // x2 = 48 per hit on air defenses
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 7
    },
    // ---------- v0.6 enemies (src/logic/specialEnemies.js). Each joins the waves from its fromWave (baseCount
    // there, growing like the Skibidi Toilet's); waves.js takes rules.lateKindOffset of its health back out of the
    // regular troops so a wave's strength only creeps up. ----------
    // A melee bruiser (sturdier than Tung Tung Sahur). Whenever a standing F.L.O.C.K Tower's range covers him, he stops
    // and makes a call (call.poseSeconds): the towers that see him and every other F.L.O.C.K Tower within call.radius
    // tiles of him go silent for call.seconds (no marks, no reveals, no auras); he can call again call.cooldown s later.
    pork: {
      name: "John Pork",
      role: "Phone Jammer",
      space: 4,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.28,
      type: "ground",
      call: { radius: 5, seconds: 6, cooldown: 14, poseSeconds: 1.2 },
      fromWave: 11, // (v0.16: 10 -> 11, so wave 10 is a Boss Wave for a player going in order)
      baseCount: 2,
      hp: 420,
      speed: 1,
      damage: 22,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 18
    },
    // Melee summoner. The first time he gets within summon.range tiles of the building he's after he bashes his
    // shield (summon.poseSeconds, standing still) and summon.count Skeletons (summon.kind) climb out of the ground
    // around him (summon.riseSeconds: they can't move or attack yet); then again every summon.cooldown s, as long as
    // fewer than summon.maxAlive of his are still standing. They're as tough as he is for the wave (his health
    // multiplier and crowd-cap pack).
    skeleton: {
      name: "Rahhh Skeleton",
      role: "Skeleton Summoner",
      space: 5,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.26,
      type: "ground",
      summon: { kind: "bones", count: 3, range: 4, cooldown: 10, maxAlive: 6, poseSeconds: 0.8, riseSeconds: 0.6 },
      fromWave: 18,
      baseCount: 2,
      hp: 520,
      speed: 0.85,
      damage: 28,
      attackInterval: 1.2,
      attackRange: 0.5,
      bounty: 20
    },
    // Raised by Rahhh Skeletons (never in a wave's queue): weak, quick sword fighters that come in threes.
    bones: {
      name: "Skeleton",
      role: "Summoned Minion",
      space: 1,
      knockResist: 0, // v0.24 weight: light
      radius: 0.2,
      type: "ground",
      droppedBy: "skeleton",
      hp: 80,
      speed: 1.2,
      damage: 10,
      attackInterval: 0.9,
      attackRange: 0.5,
      bounty: 2
    },
    // Tanky ranged flyer: hovers attackRange tiles from its target and throws a boulder (projectiles.vaca). It lands on
    // the target for full damage, then bounces on bounce.count times, each bounce.step tiles further along the throw,
    // hitting every building and wall within bounce.radius of where it lands for bounce.falloff less each time
    // (100 / 70 / 49 / 34%), like a Bowler. Only air-capable defenses can hit it.
    vaca: {
      name: "La Vaca Saturno",
      role: "Boulder Flyer",
      space: 8,
      knockResist: 0.75, // v0.24 weight: heavy
      radius: 0.45,
      type: "air",
      bounce: { count: 3, step: 1.5, radius: 1, falloff: 0.3 },
      fromWave: 23,
      baseCount: 1,
      hp: 1500,
      speed: 0.6,
      damage: 70,
      attackInterval: 3,
      attackRange: 3.5,
      bounty: 45
    },
    // Ranged artillery: from attackRange tiles away it calls a missile down on its target. A red target ring shows
    // where it will land for projectiles.missile.fallTime s, then it hits only that building (missileStrike; since
    // v0.7.1, before that a 1.25-tile blast). Never outranges a defense that can shoot it (attackRangeVs).
    yahu: {
      name: "Big Yahu",
      role: "Missile Caller",
      space: 6,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.26,
      type: "ranged",
      missileStrike: true,
      fromWave: 28,
      baseCount: 2,
      hp: 650,
      speed: 0.8,
      damage: 110,
      attackInterval: 4.5,
      attackRange: 6,
      bounty: 32
    },
    // Tank with an earthquake (Brr Brr Patapim's ability until v0.7): every quake.every s, while a building or wall is
    // within quake.radius tiles, it stomps (quake.stompSeconds, standing still) and every building within quake.radius
    // takes quake.damage (walls quake.wallMult x). Strong, not an instant win: Level 1 walls break in one quake,
    // Level 8 walls take 7. Uses Patapim's quake sound.
    // v0.22.3 (Brady): a boss, like Brr Brr Patapim in v0.19. It left the normal waves (it joined them at wave 34) and
    // debuts leading the Boss Wave at wave 40 (the first Boss Wave without a debut; Siege 75 blocks 70 and 80), then
    // joins the boss rotation. Bigger quakes, and Time Stop (src/logic/lirili.js): `first` s after it reaches the grass
    // and every `every` s after, with a defense within `radius` tiles, every defense there (not traps or heroes) is
    // stopped for `seconds`, stunned like Quandale's impact (b.stunT), while it holds its pose (`poseSeconds`).
    lirili: {
      name: "Lirili Larila",
      role: "Time Boss",
      space: 35,
      knockResist: 1, // v0.24 weight: immovable (every boss)
      radius: 0.6,
      type: "ground",
      boss: true,
      quake: { radius: 3, every: 5, damage: 200, wallMult: 4, stompSeconds: 0.5 },
      timeStop: { first: 4, every: 14, radius: 4.5, seconds: 2.5, poseSeconds: 0.8 },
      fromWave: 40,
      hp: 6000,
      speed: 0.42,
      damage: 120,
      attackInterval: 2.2,
      attackRange: 0.6,
      bounty: 200
    },
    // v0.7: a big, slow summoner. While he walks in (not while he's attacking, nor on the path in from the map edge)
    // he drops Chimpanzini Bananinis (spawn.kind, spawn.count at a time) every spawn.every s, as long as fewer than
    // spawn.maxAlive of his are left. They're as tough as he is for the wave (his health multiplier).
    // v0.19 (Brady): the third boss, after Da Baby Car and Tropy. He left the normal waves (he joined them at wave 41) and
    // debuts leading the Boss Wave at wave 90 (fromWave, bossSchedule.js), then joins the boss rotation and the Sieges
    // from wave 100. Tougher, with more and stronger Chimpanzinis, and a Jungle Roar (spawn.roar): each time his health
    // falls below one of `at` (shares of it), he calls roar.count of them at once, over his limit.
    patapim: {
      name: "Brr Brr Patapim",
      role: "Jungle Boss",
      space: 40,
      knockResist: 1, // v0.24 weight: immovable (every boss)
      radius: 0.6,
      type: "ground",
      boss: true,
      spawn: { kind: "chimp", every: 2.5, count: 2, maxAlive: 12, roar: { at: [0.66, 0.33], count: 6 } },
      fromWave: 90,
      hp: 10000,
      speed: 0.42,
      damage: 150,
      attackInterval: 2,
      attackRange: 0.6,
      bounty: 300
    },
    // Dropped by Brr Brr Patapim (never in a wave's queue): runs at the nearest building (never walls), leaping over
    // walls on the way, and hits the first building it reaches once (`kamikaze`: damage, then it's gone, no bounty).
    chimp: {
      name: "Chimpanzini Bananini",
      role: "Banana Diver",
      space: 1,
      knockResist: 0, // v0.24 weight: light
      radius: 0.22,
      type: "ground",
      droppedBy: "patapim",
      jumpsWalls: true,
      kamikaze: true,
      hp: 200,    // (v0.19: 110 -> 200, 90 -> 140 damage and a little faster, now that a boss drops them)
      speed: 1.7,
      damage: 140,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 3
    },
    // v0.7: a melee legionary in armor. `armor` (scaled like its health) takes every hit first; only once it's broken
    // does its health go down, and the hit that breaks it is spent on the armor (its leftover damage is lost). Its
    // health bar shows a steel armor bar and a shield while the armor holds. While the armor holds, incoming damage
    // is also cut by `armorReduction` (0.3 = 30% less); the reduced amount is what the armor loses. No reduction once broken.
    bicus: {
      name: "Bri Bri Bicus Dicus",
      role: "Armored Legionary",
      space: 4,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.27,
      type: "ground",
      armor: 450,
      armorReduction: 0.3,
      fromWave: 14,
      baseCount: 2,
      hp: 300,
      speed: 0.8,
      damage: 26,
      attackInterval: 1.2,
      attackRange: 0.5,
      bounty: 22
    },
    // v0.7: a slow walker in a cold aura. Every defense (and the Brisket King) within chillAura.radius tiles of it
    // attacks chillAura.slowPct% slower (the strongest aura wins; they don't stack). Its footsteps play the Freeze
    // spell's sound now and then.
    frigo: {
      name: "Frigo Camillo",
      role: "Frost Walker",
      space: 6,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.3,
      type: "ground",
      chillAura: { radius: 2.5, slowPct: 35 },
      fromWave: 18,
      baseCount: 1,
      hp: 750,
      speed: 0.6,
      damage: 22,
      attackInterval: 1.2,
      attackRange: 0.5,
      bounty: 26
    },
    // v0.7: a fire-breathing flyer (like Clash's Dragon). From attackRange tiles it breathes fire on its target for full
    // damage, and the flames lick breath.splashPct% of that onto every building and wall within breath.splashRadius
    // tiles of the target. Only air-capable defenses can hit it.
    bombo: {
      name: "Bombombini Gusini",
      role: "Fire Breather",
      space: 8,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.42,
      type: "air",
      breath: { splashRadius: 1, splashPct: 35 },
      fromWave: 28,
      baseCount: 1,
      hp: 1100,
      speed: 0.75,
      damage: 55,
      attackInterval: 1.6,
      attackRange: 2.5,
      bounty: 40
    },
    // v0.8: a fast street fighter. When the building he's going for is dash.minRange..dash.range tiles away (and no wall
    // is in his way: his route doesn't need breaking one) he dashes at dash.speed tiles/s, at most every dash.cooldown
    // s and for at most dash.maxSeconds. Reaching it, he lands an impact hit of dash.impactMult x his damage, then
    // punches normally. A wall in the way ends the dash with no impact (walls still protect). After a kill he walks to
    // a building that's close (under dash.minRange) and dashes to one further off.
    quandale: {
      name: "Quandale Dingle",
      role: "Dash Striker",
      space: 4,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.26,
      type: "ground",
      dash: { minRange: 1.5, range: 4, speed: 4.5, maxSeconds: 1.4, cooldown: 2, impactMult: 3, stunSeconds: 1.5 },
      fromWave: 23,
      baseCount: 2,
      hp: 380,
      speed: 1.35,
      damage: 24,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 22
    },
    // v0.8: a big slow tank that leaves purple goo behind. Every goo.every tiles he walks he drops a puddle (goo.radius,
    // lasting goo.seconds); any other enemy standing in goo is enraged for goo.rageSeconds: goo.speedMult x speed and
    // goo.damageMult x damage (it doesn't stack, and doesn't affect Grimaces). Where he dies, one big puddle
    // (goo.deathRadius, goo.deathSeconds).
    grimace: {
      name: "Grimace Golem",
      role: "Goo Tank",
      space: 12,
      knockResist: 0.75, // v0.24 weight: heavy
      radius: 0.4,
      type: "ground",
      goo: { every: 1, radius: 0.55, seconds: 6, rageSeconds: 4, speedMult: 1.3, damageMult: 1.3, deathRadius: 2, deathSeconds: 8 },
      fromWave: 48,
      baseCount: 1,
      hp: 3200,
      speed: 0.5,
      damage: 50,
      attackInterval: 2,
      attackRange: 0.5,
      bounty: 60
    },
    // ---------- v0.16 enemies (docs/design/v0.16.0-design.md sections 1, 5, 6, 6b) ----------
    // A fast, fragile dancer. Pirouette (src/logic/specialEnemies.js stepPirouette): every pirouette.every s she spins
    // for pirouette.seconds (the first spin pirouette.firstMin..firstMax s after she spawns), still walking and
    // attacking. While she spins every single-target hit aimed at her misses (combat.js dodges: no damage, no on-hit
    // effects, a "MISS!" float); area, chain, pierce-extra, spell, trap and pool damage still hits.
    ballerina: {
      name: "Ballerina Cappuccina",
      role: "Spinning Dodger",
      space: 2,
      knockResist: 0, // v0.24 weight: light
      radius: 0.26,
      type: "ground",
      pirouette: { every: 5, seconds: 2, firstMin: 1, firstMax: 3 },
      fromWave: 8,
      baseCount: 2,
      hp: 140,
      speed: 1.35,
      damage: 12,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 10
    },
    // The first air swarm: a flying melee troop (melee: it hits its building directly, no bomb) that comes in packs of
    // pack.min..pack.max (random per pack), spawning together from one entrance pack.gap s apart (waves.js).
    fruli: {
      name: "Fruli Frula",
      role: "Air Swarm",
      space: 1,
      knockResist: 0, // v0.24 weight: light
      radius: 0.2,
      type: "air",
      melee: true,
      pack: { min: 4, max: 6, gap: 0.15 },
      fromWave: 9,
      baseCount: 5,
      hp: 70,
      speed: 1.5,
      damage: 9,
      attackInterval: 0.6,
      attackRange: 0,
      bounty: 4 // (0.4 Shakes a kill: researchPoints.js killResearchPoints carries the fraction)
    },
    // v0.19: the first ground swarm, a pack of walking keys (Brady). Packs of pack.min..pack.max like Fruli Frula.
    // Key Ring (specialEnemies.js stepKeyRings): a key with at least ring.links other keys within ring.radius tiles is
    // linked (a gold chain shows) and takes ring.reduction less damage; a key cut off from its pack takes full damage.
    keys: {
      name: "Keys O Algo",
      role: "Ground Swarm",
      space: 1,
      knockResist: 0, // v0.24 weight: light
      radius: 0.2,
      type: "ground",
      pack: { min: 5, max: 7, gap: 0.12 },
      ring: { radius: 2, links: 3, reduction: 0.4 },
      fromWave: 21,
      baseCount: 6,
      hp: 70,
      speed: 1.25,
      damage: 7,
      attackInterval: 1,
      attackRange: 0.5,
      bounty: 4
    },
    // v0.19.5: the 67 Kid (Brady's art and sound), a ranged debuffer. Stays back and throws 67s (shot: 'six7') at
    // defenses first. Every charge.every-th throw is charged (he glows as the next one is ready): charge.damageMult x
    // damage, and where it lands it splits into a 6 and a 7 that fly to the split.count nearest other buildings within
    // split.radius tiles (defenses first, never walls) for split.damageMult x damage. Every building those three hit is
    // Brainrotted for brainrot.seconds: a defense attacks brainrot.slowPct% slower (b.brainrotT; with Frigo Camillo's
    // chill the stronger one counts). His niche: the one enemy that weakens a whole group of defenses from range, and
    // it lasts after he's gone, so the rest of the wave walks into a slower base. Fragile like a support (100 HP per
    // Space): reach him before the seventh throw (sixSeven.js).
    sixseven: {
      name: "67 Kid",
      role: "Brainrot Thrower",
      space: 4,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.27,
      type: "ranged",
      shot: "six7",
      prefers: ["cannon", "archer", "mortar", "wizard", "firework", "spear", "multiTurret", "ksi", "flock", "ra", "catapult"],
      charge: { every: 7, damageMult: 2, poseSeconds: 0.6, split: { count: 2, radius: 3, damageMult: 1 }, brainrot: { seconds: 6.7, slowPct: 40 } },
      fromWave: 38,
      baseCount: 1,
      hp: 400,
      speed: 0.9,
      damage: 20,
      attackInterval: 1.3,
      attackRange: 5,
      bounty: 20
    },
    // A pure damage tank: slow, 300 per hit, and it goes for the nearest building of any kind, walls included when a
    // wall is the closest (targetsWalls).
    glurbo: {
      name: "Glurbo Fruttodrillo",
      role: "Damage Tank",
      space: 15,
      knockResist: 0.75, // v0.24 weight: heavy
      radius: 0.45,
      type: "ground",
      targetsWalls: true,
      fromWave: 31,
      baseCount: 1,
      hp: 2400,
      speed: 0.5,
      damage: 300,
      attackInterval: 2.5,
      attackRange: 0.6,
      bounty: 60
    },
    // A support healer. Coconut Water (specialEnemies.js coconutWater): each of its attacks heals every enemy within
    // heal.radius tiles (itself included) for heal.pct of that enemy's max health (bosses heal.bossPct); armor isn't
    // restored.
    bobrini: {
      name: "Bobrini Cocosini",
      role: "Coconut Healer",
      space: 5,
      knockResist: 0.5, // v0.24 weight: large
      radius: 0.3,
      type: "ground",
      heal: { radius: 2.5, pct: 0.04, bossPct: 0.01 },
      fromWave: 16,
      baseCount: 1,
      hp: 650,
      speed: 0.8,
      damage: 16,
      attackInterval: 1.5,
      attackRange: 0.5,
      bounty: 20
    },
    // ---------- v0.17 enemies (Brady's characters; logic in src/logic/levelUp.js and src/logic/dazzle.js) ----------
    // Steve, a support brawler: every levelUp.every s (the first firstMin..firstMax s after he spawns) he raises every
    // non-boss enemy within levelUp.radius tiles, himself too, one level, up to maxLevel. Each level: +hpPer of its
    // health (healed by the same amount), +damagePer damage, +speedPer speed (enrage.js enrageFactor reads e.boosts).
    // A support: a plain melee troop otherwise, and fragile (107 HP per Space, Bobrini's 130), so the answer is to
    // pick him out of the crowd before he shouts again. (Wave 42: in wave stage 10, where his Space rounds cleanly.)
    // v0.22.2: Tim Cheese (Brady's art and sound; John Pork's business partner in the brainrot lore), a mouse in a suit
    // and the Trap Saboteur, melee. Cheese Heist (cheese.js stepHeist): he smells set Mousetraps within heist.radius tiles
    // and walks to the nearest (the Cheese Bait lure walk), steals its cheese and leaves it sprung for the rest of the
    // wave, with nothing caught (a heist.poseSeconds pose). trapProof: he never springs a trap by stepping on it and is
    // never caught. Business Partners (stepPartner): within partner.radius tiles of a John Pork he moves partner.speedPct%
    // faster. Fragile and quick: kill him before he reaches your traps.
    cheese: {
      name: "Tim Cheese",
      role: "Trap Saboteur",
      space: 3,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.24,
      type: "ground",
      heist: { radius: 6, poseSeconds: 0.8 },
      partner: { kind: "pork", radius: 5, speedPct: 30 },
      trapProof: true,
      fromWave: 26,
      baseCount: 1,
      hp: 350,
      speed: 1.3,
      damage: 12,
      attackInterval: 0.8,
      attackRange: 0.5,
      bounty: 14
    },
    steve: {
      name: "Steve",
      role: "Level-Up Support",
      space: 3,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.3,
      type: "ground",
      levelUp: { every: 8, firstMin: 3, firstMax: 5, radius: 3, maxLevel: 3, hpPer: 0.2, damagePer: 0.15, speedPer: 0.05, poseSeconds: 0.9 },
      fromWave: 42,
      baseCount: 1,
      hp: 320,
      speed: 0.8,
      damage: 18,
      attackInterval: 1.2,
      attackRange: 0.5,
      bounty: 15
    },
    // The Rizzler, a ranged dazzler: throws cookies (shot: 'cookie') and goes for defenses first. Every dazzle.every s
    // (the first firstMin..firstMax s after he starts attacking) he dazzles the defense he's throwing at for
    // dazzle.seconds: it stops defending and shoots the nearest other defense in its range for damageMult of its
    // damage (combat.js stepDefenses -> stepDazzled). A support: fragile (93 HP per Space) and
    // hangs back at range, so the answer is a defense that reaches him first.
    rizzler: {
      name: "Rizzler",
      role: "Dazzle Support",
      space: 3,
      knockResist: 0.25, // v0.24 weight: medium
      radius: 0.28,
      type: "ranged",
      shot: "cookie",
      prefers: ["cannon", "archer", "mortar", "wizard", "firework", "spear", "multiTurret", "ksi", "flock", "ra", "catapult"],
      dazzle: { every: 9, firstMin: 3, firstMax: 5, seconds: 5, damageMult: 0.4, poseSeconds: 0.9 },
      fromWave: 45,
      baseCount: 1,
      hp: 280,
      speed: 0.9,
      damage: 25,
      attackInterval: 1.6,
      attackRange: 5.5,
      bounty: 15
    },
    // ---------- v0.17 boss (docs/design/v0.17.0-design-bosses.md; logic in src/logic/bosses.js, schedule in
    // src/logic/bossSchedule.js). Like Da Baby Car: `boss: true` (added on top of the wave's capacity, never packed,
    // half effect from slows, never frozen / pinned / pulled / dragged, never stop for heroes), health x the wave's health
    // multiplier, hits not scaled by the wave. It debuts leading the Boss Wave at its fromWave (no baseCount: it
    // never fills capacity). ----------
    // Tropy, a flying cat lobster (built as the Brainrot Blimp, same rules; art enemy_tropy / _attack / _death).
    // Flies in a straight line from its entrance to the Village Hall over everything (only air-capable defenses hit it)
    // and bombs the hall (damage every attackInterval s, dropped like a Bomber's bomb). A dashed route line shows its
    // path for routeSeconds as it appears. Destroyed, it crashes: crash.damage to every building and wall within
    // crash.radius tiles, then drops an army where it fell (deathSpawn, Da Baby Car's rule; water -> nearest grass).
    tropy: {
      name: "Tropy",
      role: "Sky Boss",
      space: 35,
      knockResist: 1, // v0.24 weight: immovable (every boss)
      radius: 0.6,
      type: "air",
      boss: true,
      prefers: ["townHall"],
      fliesToHall: true,
      routeSeconds: 4,
      crash: { damage: 500, radius: 2 },
      deathSpawn: BOSS_DEATH_SPAWN,
      fromWave: 60,
      hp: 7000,
      speed: 0.35,
      damage: 250,
      attackInterval: 2.5,
      attackRange: 0,
      bounty: 200
    },
    // v0.19.6 (Brady's art and sounds): Nick Eh 30, the fourth boss, the Family Friendly Boss. A melee walker who hits
    // defenses first with a giant censor bar. Family Friendly Filter (src/logic/nick.js): every censor.every s (the
    // first censor.first s after he reaches the grass) the censor.count strongest defenses within censor.radius tiles
    // (by base damage per second; traps, heroes and defenses without damage never) are Censored for censor.seconds
    // (b.censorT): they can't attack, like a Quandale stun. Below censor.hurtAt of his health it's censor.hurtCount
    // at once ("Let's go!"). Heroes and spells are never censored, so they're the answer, with damage spread over many
    // defenses. He debuts leading the Boss Wave at wave 110 (the first free one after Brr Brr Patapim's 90: 100 is a
    // Siege and Boss Waves stay 5 waves clear of the Sieges at 75 and 125), joins the Warpath and the Final Siege.
    nick: {
      name: "Nick Eh 30",
      role: "Family Friendly Boss",
      space: 40,
      knockResist: 1, // v0.24 weight: immovable (every boss)
      radius: 0.55,
      type: "ground",
      boss: true,
      prefers: ["cannon", "archer", "mortar", "wizard", "firework", "spear", "multiTurret", "ksi", "flock", "ra", "catapult"],
      censor: { first: 3, every: 10, radius: 5, count: 3, seconds: 4, hurtAt: 0.5, hurtCount: 5, poseSeconds: 0.8 },
      fromWave: 110,
      hp: 9000,
      speed: 0.5,
      damage: 160,
      attackInterval: 1.6,
      attackRange: 0.6,
      bounty: 300
    }
  },
  // Themed waves (v0.7, src/logic/waves.js; replaced v0.6's special wave every 3rd wave). From wave `fromWave` every
  // wave has a theme, rotating through `order` and skipping themes whose `needs` kinds aren't in that wave stage's
  // base wave yet, so back-to-back waves differ. Each keeps about the strength of the normal wave it re-mixes (its
  // total enemy HP x `strength`, default 1):
  //   - a headliner theme gives `share` of that strength to its `mix` (weights over the kinds the wave has) and keeps
  //     the rest of the normal mix at (1 - share);
  //   - a `pure` theme is only its mix (null = every ground kind of the normal wave) and pays `bonusBounty` x the
  //     wave's bounty on top when cleared (the old special waves).
  // Above `maxEnemiesFactor` x the normal wave's enemy count the counts shrink and the health grows to match.
  // Two waves come first: a debut (the first wave at which an enemy that joins later (fromWave) can come, if the
  // village hasn't had its debut: `debut.share` of the wave is that enemy), then every boss.every-th wave, the
  // Boss Wave (the boss.headliners toughest kinds the wave has, Da Baby Car(s) once the waves have them, and
  // boss.bonusBounty x the bounty on top). Da Baby Cars also keep their own schedule (rules.babyCar) on headliner
  // and debut waves; pure themes never have them. v0.17 (src/logic/bossSchedule.js): a theme's `boss` is the boss it
  // brings once met: Air Raid one Tropy on the boss schedule (a pure theme, no bosses before).
  waveThemes: {
    fromWave: 2,
    bonusBounty: 0.5,
    maxEnemiesFactor: 2,
    debut: { share: 0.45 },
    // Enemies with abilities that pile up badly (auras, summoners, artillery...): a theme never brings more than
    // `mult` x the normal wave's count of one (or `extra` more, whichever is higher); the health budget it would have
    // had goes to the wave's other troops instead, so the strength stays the same.
    headlinerCap: { mult: 3, extra: 2, kinds: ['toilet', 'pork', 'cheese', 'skeleton', 'vaca', 'yahu', 'bicus', 'frigo', 'bombo', 'quandale', 'grimace', 'ballerina', 'bobrini', 'glurbo', 'steve', 'rizzler'] },
    boss: { every: 10, name: 'Boss Wave', hint: 'The toughest enemies you have met, led by the raid boss', headliners: 4, share: 0.6, strength: 1.15, bonusBounty: 1,
      // v0.16 (kept within 10% of v0.15's strength: tests/v016enemies.test.js): Glurbo Fruttodrillo (120 damage per
      // second) is never a headliner, and a Boss Wave's headliner cap is capMult x (headlinerCap.mult for the others).
      skip: ['glurbo'], capMult: 3.5 },
    order: ['swarm', 'sneak', 'ironLegion', 'air', 'boneMarch', 'heist', 'frozenFront', 'bombSquad', 'skyFire', 'ground',
      'signalLost', 'underground', 'artillery', 'siege', 'dashGang', 'gooParade'], // (v0.19: Jungle Stampede went with Patapim's move to a boss; v0.22.3: Earthshaker with Lirili Larila's)
    types: {
      swarm: { name: 'Swarm', hint: 'Hordes of weak enemies', pure: true, mix: { grunt: 0.6, thief: 0.4 }, needs: ['thief'], strength: 0.8 },
      sneak: { name: 'Sneak Attack', hint: 'Sharks and thieves leap your walls', mix: { shark: 0.6, thief: 0.4 }, needs: ['shark'], share: 0.55 },
      ironLegion: { name: 'Iron Legion', hint: 'Armored legionaries and Tanks: heavy hitters break armor', mix: { bicus: 0.6, tank: 0.25, bobrini: 0.15 }, needs: ['bicus'], share: 0.55 },
      air: { name: 'Air Raid', hint: 'Flyers only: build anti-air', pure: true, boss: 'tropy', mix: { bomber: 0.45, fruli: 0.08, balloon: 0.24, vaca: 0.1, bombo: 0.13 }, needs: ['bomber'], strength: 0.7 },
      boneMarch: { name: 'Bone March', hint: 'Rahhh Skeletons raise the dead beside armored legionaries', mix: { skeleton: 0.5, bicus: 0.3, bobrini: 0.2 }, needs: ['skeleton'], share: 0.55 },
      heist: { name: 'Heist', hint: 'A gang of Mr. Leasts after your Bitcoin', pure: true, mix: { thief: 0.85, grunt: 0.15 }, needs: ['thief'], strength: 0.6 },
      frozenFront: { name: 'Frozen Front', hint: 'Frigo Camillo slows your defenses as Tanks push in', mix: { frigo: 0.4, tank: 0.4, bicus: 0.2 }, needs: ['frigo'], share: 0.55 },
      bombSquad: { name: 'Bomb Squad', hint: 'Wall Breakers blow a way in for the horde', mix: { breaker: 0.45, grunt: 0.55 }, needs: ['breaker'], share: 0.5 },
      skyFire: { name: 'Sky Fire', hint: 'Fire-breathing geese and boulder-throwing cows', mix: { bombo: 0.5, vaca: 0.3, bomber: 0.2 }, needs: ['bombo'], share: 0.55 },
      ground: { name: 'Ground Assault', hint: 'No flyers: more troops instead', pure: true, mix: null, needs: ['bomber'], strength: 1 },
      signalLost: { name: 'Signal Lost', hint: 'John Pork jams your F.L.O.C.K Towers as thieves slip in', mix: { pork: 0.6, thief: 0.4 }, needs: ['pork'], share: 0.5 },
      underground: { name: 'Underground', hint: 'Skibidi Toilets tunnel under everything', mix: { toilet: 0.7, grunt: 0.3 }, needs: ['toilet'], share: 0.55 },
      artillery: { name: 'Artillery', hint: 'Missiles and stones from long range', mix: { yahu: 0.5, slinger: 0.5 }, needs: ['yahu'], share: 0.55 },
      dashGang: { name: 'Dash Gang', hint: 'Quandale Dingles dash from building to building as Sharks leap your walls', mix: { quandale: 0.6, shark: 0.4 }, needs: ['quandale'], share: 0.55 },
      gooParade: { name: 'Goo Parade', hint: 'Grimace Golems leave goo that enrages the troops behind them', mix: { grimace: 0.45, glurbo: 0.15, grunt: 0.25, tank: 0.15 }, needs: ['grimace'], share: 0.55 },
      siege: { name: 'Siege', hint: 'Tanks and Wall Breakers', pure: true, mix: { tank: 0.7, glurbo: 0.12, breaker: 0.065 }, needs: ['tank'], strength: 1 } // (v0.22.3: Lirili Larila's 0.1 left with it: it's a boss)
    }
  },
  // Rebalanced in v0.5 (R group, from headless runs of a maxed base per hall: scratch sim): VH2-4 were far harder
  // than the defenses those halls allow (a maxed VH4 base fell by wave 5), and Village Hall 5 is a big jump in
  // defenses (DJ, a 2nd Spear / Gandolf / Firework...), so it has a scripted base wave of its own; the endless
  // formula (rules.endlessCountGrowth / endlessHpGrowth) grows from it for Village Halls 6-10.
  waves: [
    { grunt: 7, slinger: 0, bomber: 0, tank: 0, shark: 0, thief: 0, breaker: 0, balloon: 0, neegy: 0, hpMultiplier: 1 },
    { grunt: 11, slinger: 2, bomber: 0, tank: 0, shark: 0, thief: 2, breaker: 0, balloon: 0, neegy: 0, hpMultiplier: 1 },
    { grunt: 18, slinger: 4, bomber: 2, tank: 0, shark: 2, thief: 4, breaker: 2, balloon: 1, neegy: 0, hpMultiplier: 1 },
    { grunt: 22, slinger: 5, bomber: 3, tank: 1, shark: 3, thief: 4, breaker: 3, balloon: 1, neegy: 0, hpMultiplier: 1 },
    { grunt: 45, slinger: 10, bomber: 8, tank: 3, shark: 6, thief: 8, breaker: 5, balloon: 2, neegy: 0, hpMultiplier: 1.15 }
  ]
};

// v0.19.3: each tier of a merge's Mastery costs this share of the merge's own Bitcoin fee (cost.gold), like the merge
// fee follows the type's last upgrade: a 115,200 merge pays 17,280 ... 184,320, the Diddypult's 460,800 one 69,120 ... 737,280.
// v0.24.3 (Brady): steeper, 3.65x the fee for all five (was 0.15 / 0.25 / 0.4 / 0.6 / 0.85, 2.25x).
export const MASTERY_GOLD_SHARES = [0.15, 0.3, 0.6, 1, 1.6];
for (const m of Object.values(CONFIG.merges)) m.mastery.goldCosts = MASTERY_GOLD_SHARES.map((s) => Math.round(m.cost.gold * s));

export default CONFIG;
