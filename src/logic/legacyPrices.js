// v0.17's defense prices, frozen (v0.18 re-priced every defense by its capacity weight: config.js `defenses`).
// Save version 13 (save.js migrateV12) stamps every capacity building with `paid` (what it cost) from these, so a
// building bought before v0.18 sells for 50% of what the player really paid (sell.js). Only the re-priced types are
// here: the Mousetrap, Shake Collector and Villager House kept their prices, so their `paid` comes from today's config.
// v0.22.5: the Bitcoin Mine's upgrades went to Shakes, so its old Bitcoin prices are frozen here too. Never change these numbers.
export const V017_LEVEL_COSTS = Object.freeze({
  cannon: [150, 300, 600, 1200, 2400, 4800, 9600, 19200, 38400, 76800],
  archer: [250, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000],
  mortar: [400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 102400, 204800],
  wizard: [600, 1200, 2400, 4800, 9600, 19200, 38400, 76800, 153600, 307200],
  firework: [500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000, 256000],
  spear: [900, 1800, 3600, 7200, 14400, 28800, 57600, 100000, 180000, 280000],
  multiTurret: [1000, 2000, 4000, 8000, 16000, 30000, 55000, 100000, 160000, 240000],
  ksi: [3000, 4500, 6500, 9500, 14000, 21000, 32000, 50000, 80000, 120000],
  flock: [600, 1200, 2400, 4800, 9600, 16000, 28000, 50000, 90000, 150000],
  ra: [5000, 6000, 8000, 11000, 15000, 20000, 35000, 50000],
  catapult: [30000, 50000, 80000, 120000, 170000],
  mine: [150, 300, 600, 1200, 2400, 4800, 9600, 19200, 38400, 76800] // (v0.22.5)
});

/** v0.17's merge fees in Bitcoin (the Shakes part of every merge fee is unchanged). */
export const V017_MERGE_GOLD = Object.freeze({
  cannon: 76800, archer: 128000, mortar: 204800, firework: 256000, wizard: 307200, flock: 150000, spear: 280000,
  ksi: 120000, catapult: 170000, ra: 50000, multiTurret: 240000
});
