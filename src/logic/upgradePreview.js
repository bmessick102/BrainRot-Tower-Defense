// What the upgrade window (src/objects/UpgradeWindow.js) shows about buying a building's next level: its price, and
// every reason it can't be bought right now, as whole sentences for the window's red "Note!" band. No Phaser here.
import { checkUpgrade, hallUnlocks, limitFor, townHallLevel, upgradeHallRequirement, wallLevel, CAPACITY_NAMES } from './buildings.js';
import { researchPoints } from './researchPoints.js';
import { isWaveActive } from './util.js';
import { tutorialAllows } from './tutorial.js';
import { CONFIG } from '../config.js';

/** "10,790 more Bitcoin" / "1 more Shake". */
export function shortText(amount, currency) {
  const n = Math.ceil(amount);
  return `${n.toLocaleString('en-US')} more ${currency === 'rp' ? (n === 1 ? 'Shake' : 'Shakes') : 'Bitcoin'}`;
}

/**
 * The next level of `building` (walls: the village's wall level, all walls together):
 * { ok, cost, currency, shakes, level, nextLevel, short, mainShort, shakesShort, notes, count, each } (shakes: Shakes on
 * top of the Bitcoin, the Village Bell's upgrades; mainShort / shakesShort: which part can't be paid). `notes` lists everything in the way ("You need to
 * upgrade your Village Hall to level 6!"), empty when it can be bought; `short` is true when the price can't be paid.
 * cost is null at the top level.
 */
export function previewUpgrade(state, building) {
  const check = checkUpgrade(state, building);
  if (check.cost === null) return { ...check, notes: [], short: false };
  const level = building.type === 'wall' ? wallLevel(state) : building.level;
  const nextLevel = level + 1;
  const hall = upgradeHallRequirement(building.type, nextLevel);
  const balance = check.currency === 'rp' ? researchPoints(state) : state.gold;
  const shortMain = balance < check.cost;
  // A level that costs Bitcoin and Shakes (the Village Bell, v0.16.1): short of either one.
  const shakesShort = check.shakes > 0 && researchPoints(state) < check.shakes;
  const short = shortMain || shakesShort;
  const notes = [];
  if (state.gameOver) notes.push('Finish the current raid first.');
  else if (isWaveActive(state)) notes.push('Upgrades are only available between raids.');
  if (hall && townHallLevel(state) < hall) notes.push(`You need to upgrade your Village Hall to level ${hall}!`);
  if (building.destroyed && building.type !== 'wall') notes.push('Rebuild this building first.');
  if (!tutorialAllows(state, 'upgrade', building.type)) notes.push('Follow the guide first.');
  if (shortMain) notes.push(`You need ${shortText(check.cost - balance, check.currency)}!`);
  if (shakesShort) notes.push(`You need ${shortText(check.shakes - researchPoints(state), 'rp')}!`);
  if (!check.ok && !notes.length) notes.push(`${check.reason}.`);
  return { ...check, level, nextLevel, short, mainShort: shortMain, shakesShort, notes, ok: check.ok && !notes.length };
}

/**
 * What Village Hall `level` adds over the one before (buildings.js hallUnlocks): { capacity, name, add, isNew: false }
 * for each capacity that grows (v0.18), { type, add: 1, isNew: true } for each defense or economy type it opens,
 * { type, add, isNew } for every other type whose cap goes up, plus the Fuel Station's spell slots as
 * { type: 'fuelStation', name: 'Spell slots', add } when they grow.
 */
export function hallUpgradeUnlocks(level) {
  const list = hallUnlocks(level, level - 1).map((item) => (item.capacity
    ? { capacity: item.capacity, name: CAPACITY_NAMES[item.capacity], add: item.add, isNew: false }
    : { ...item, isNew: item.isNew ?? limitFor(item.type, level - 1) === 0 }));
  const slots = CONFIG.fuelStation.spellSlots;
  const addedSlots = (slots[level - 1] || 0) - (slots[level - 2] || 0);
  if (addedSlots > 0 && level > 1) list.push({ type: 'fuelStation', name: 'Spell slots', add: addedSlots, isNew: false, slots: true });
  return list;
}
