// Building types, stats by level, costs, limits and capacities (v0.18), and upgrade rules. Every number comes from CONFIG.
// v0.17 late game
import { overdriveMult } from './overdrive.js';
import { CONFIG } from '../config.js';
import { orderedKeys } from './registry.js';
import { HERO_ALTARS } from '../heroList.js';
import { FOOTPRINTS } from '../gridConfig.js';
import { isWaveActive, nextId } from './util.js';
import { canPlaceRect, footprintsOverlap, fpW, fpH } from './grid.js';
import { ABILITIES, picksFor } from '../abilityConfig.js';
import { researchPoints, needRpReason } from './researchPoints.js';

// Every building type (saves only accept these). A new defense in CONFIG.defenses joins on its own; another new type
// is added here too. tests/v0199-registry.test.js checks every type has a category, picture and text.
const LISTED_BUILDINGS = ['townHall', 'mine', 'storage', 'house', 'shakeCollector', 'shakeStorage', 'cannon', 'archer', 'mortar', 'wizard', 'firework', 'spear', 'multiTurret', 'ksi', 'mousetrap', 'flock', 'catapult', 'ra', 'sniper', 'boomerang', 'rvlab', 'dj', 'altar', 'queenAltar', 'mageAltar', 'caseoAltar', 'fuelStation', 'wall', 'bell'];
// (v0.19.9) plus any defense only the config has, at the end (registry.js).
export const BUILDING_TYPES = orderedKeys(LISTED_BUILDINGS, [...LISTED_BUILDINGS, ...Object.keys(CONFIG.defenses)]);
// Shop order = unlock order (v0.18's: Cannon and Locklair Tower at VH1 ... the Diddypult at VH14; v0.22: the Sniper Tower
// at VH13, just before it; v0.23: the Blade Tower at VH16, now last).
export const DEFENSE_TYPES = orderedKeys(['cannon', 'archer', 'mortar', 'flock', 'firework', 'mousetrap', 'wizard', 'spear', 'multiTurret', 'ksi', 'ra', 'sniper', 'catapult', 'boomerang'], CONFIG.defenses); // (v0.19.9: a defense only the config has joins at the end)
// (v0.14: the Shake Collector and Shake Storage, Village Hall 3, after the gold buildings: see shakes.js.)
export const ECONOMY_TYPES = ['mine', 'storage', 'house', 'shakeCollector', 'shakeStorage'];
/** Buildings that fill a stock to be clicked and collected: the Bitcoin Mine (gold) and the Shake Collector (Shakes). */
export const COLLECTOR_TYPES = ['mine', 'shakeCollector'];
export const WALL_TYPES = ['wall'];
// Research buildings (the RV Lab: researches the defenses' ability paths, see abilities.js).
export const RESEARCH_TYPES = ['rvlab'];
// Utility buildings (DJ Babyface: boosts gnomes and defenses nearby, see dj.js).
export const UTILITY_TYPES = ['dj', 'bell']; // (v0.16: the Village Bell, bell.js: every village has its one, a ruin until rebuilt)
// Spell buildings (the Fuel Station: brews spells for the hotbar with RP, see spells.js). In the shop's Economy tab.
export const SPELL_TYPES = ['fuelStation'];
// Hero altars: the Brisket King's (hero.js), from Village Hall 8 the Hatsune Queen's (queen.js) and from Village Hall 10
// the Locklair Mage (mage.js; he and his pedestal are one building), and from Village Hall 15 Captain Case-O (caseo.js,
// v0.18). Each hero levels up with his or her building.
export const HERO_TYPES = HERO_ALTARS; // (v0.19.10: from src/heroList.js)
/** Wall orientations: 'x' runs along columns (N wide, 1 tall), 'y' along rows (1 wide, N tall). */
export const WALL_ORIENTS = ['x', 'y'];

export function isDefense(type) {
  return DEFENSE_TYPES.includes(type);
}

/** Support defenses (the F.L.O.C.K Tower) count as defenses but never attack. */
export function isSupport(type) {
  return isDefense(type) && !!typeConfig(type).support;
}

/** A defense's range at a level: its level's own range if it has one (F.L.O.C.K Tower), else the type's. */
export function defenseRange(type, level = 1) {
  const cfg = typeConfig(type);
  const l = cfg.levels[level - 1];
  return l && l.range !== undefined ? l.range : cfg.range;
}

export function typeConfig(type) {
  if (type === 'townHall') return CONFIG.townHall;
  if (type === 'mine') return CONFIG.mine;
  if (type === 'storage') return CONFIG.storage;
  if (type === 'house') return CONFIG.house;
  if (type === 'shakeCollector') return CONFIG.shakeCollector;
  if (type === 'shakeStorage') return CONFIG.shakeStorage;
  if (type === 'wall') return CONFIG.walls;
  if (type === 'rvlab') return CONFIG.rvlab;
  if (type === 'dj') return CONFIG.dj;
  if (type === 'bell') return CONFIG.bell;
  if (HERO_ALTARS.includes(type)) return CONFIG[type]; // every hero's altar has its own section (src/heroList.js)
  if (type === 'fuelStation') return CONFIG.fuelStation;
  return CONFIG.defenses[type];
}

export function buildingName(type) {
  return typeConfig(type).name;
}

/** Square footprint size (walls are 1 x segmentLength, a single tile by default; use footprintDims for them). */
export function buildingSize(type) {
  if (type === 'wall') return 1;
  if (type === 'townHall') return FOOTPRINTS.townHall;
  return typeConfig(type).size ?? FOOTPRINTS.default; // a type can set its own (F.L.O.C.K Tower, Mousetrap: 1)
}

/** Footprint width and height for a type (and wall orientation). */
export function footprintDims(type, orient = 'x') {
  if (type === 'wall') {
    const n = CONFIG.walls.segmentLength;
    return orient === 'y' ? { w: 1, h: n } : { w: n, h: 1 };
  }
  const s = buildingSize(type);
  return { w: s, h: s };
}

/**
 * Edit mode swap: `mover` dropped at (col, row) on top of exactly one other building trades places
 * with it. Each lands centered where the other was (identical spots when they're the same size), and
 * both new spots must be clear and on grass. Returns { ok, reason, otherId, to: {col,row}, otherTo: {col,row} }
 * or null when the drop isn't on exactly one building.
 */
export function planSwap(buildings, mover, col, row, orient = null) {
  const newOrient = mover.type === 'wall' ? (orient || mover.orient) : undefined;
  const dims = footprintDims(mover.type, newOrient);
  const dropped = { col, row, w: dims.w, h: dims.h };
  const hit = buildings.filter((b) => b.id !== mover.id && footprintsOverlap(dropped, b));
  if (hit.length !== 1 || hit[0].decor || isBellRuin(hit[0])) return null; // (a tree can't swap; the bell ruin can't move)
  const other = hit[0];
  const to = {
    col: Math.round(other.col + fpW(other) / 2 - dims.w / 2),
    row: Math.round(other.row + fpH(other) / 2 - dims.h / 2)
  };
  const otherTo = {
    col: Math.round(mover.col + fpW(mover) / 2 - fpW(other) / 2),
    row: Math.round(mover.row + fpH(mover) / 2 - fpH(other) / 2)
  };
  const rest = buildings.filter((b) => b.id !== mover.id && b.id !== other.id);
  const a = canPlaceRect(rest, to.col, to.row, dims.w, dims.h);
  if (!a.ok) return { ok: false, reason: a.reason, otherId: other.id, to, otherTo };
  const b = canPlaceRect([...rest, { id: mover.id, ...to, w: dims.w, h: dims.h }], otherTo.col, otherTo.row, fpW(other), fpH(other));
  if (!b.ok) return { ok: false, reason: b.reason, otherId: other.id, to, otherTo };
  return { ok: true, reason: '', otherId: other.id, to, otherTo };
}

/** Stats for a level (1-based; the Village Hall and the Village Bell also have level 0, their starting ruin). */
export function levelStats(type, level) {
  if (type === 'townHall' && level === 0) return CONFIG.townHall.ruin;
  if (type === 'bell' && level === 0) return CONFIG.bell.ruin;
  return typeConfig(type).levels[level - 1];
}

/** Health multiplier from ability tiers (Cannon Thick Walls: hpPct). Read straight from the trees (no import loop). */
function hpBonus(b) {
  const tree = ABILITIES[b.type];
  if (!tree || !b.picks || !b.picks.length) return 1;
  let pct = 0;
  b.picks.forEach((p, i) => { pct += (tree[p] && tree[p].tiers[i] && tree[p].tiers[i].fx.hpPct) || 0; });
  return 1 + pct / 100;
}

/** Types that start as a level 0 ruin: the Village Hall, and (v0.16) the Village Bell. */
export const RUIN_TYPES = ['townHall', 'bell'];

/**
 * The Village Bell's ruin (level 0, v0.16): enemies ignore it (not a target, walked over like rubble, never damaged), and
 * it can't be moved or stored in Edit Mode until it's rebuilt.
 */
export const isBellRuin = (b) => !!b && b.type === 'bell' && b.level === 0;

export function maxHp(b) {
  const hp = levelStats(b.type, b.level).hp;
  const k = (isDefense(b.type) || b.type === 'mageAltar' ? overdriveMult(b) : 1) * hpBonus(b) * (b.merged ? mergedConfigOf(b)?.hpMult || 1 : 1); // a merged defense: CONFIG.merges[type].hpMult
  return k === 1 ? hp : Math.round(hp * k);
}

// ---------- merged defenses (CONFIG.merges; the merge itself is in merge.js) ----------
/** The merge block for a type (CONFIG.merges[type]), or null when the type can't merge. */
export function mergeConfig(type) {
  return (CONFIG.merges && CONFIG.merges[type]) || null;
}

/** A merged building's merge block, or null (not merged, or its type can no longer merge). */
export function mergedConfigOf(b) {
  return b && b.merged ? mergeConfig(b.type) : null;
}

/** What a building is called: a merged one has its own name ("Mega Cannon"). */
export function displayName(b) {
  const m = mergedConfigOf(b);
  return m ? m.name : buildingName(b.type);
}

/**
 * Timed perk specials (Flak Burst, Broadside, Volley Lock, Earthquake...) on a merged defense hit as much harder as its
 * shots' damage per second went up: damageMult / fireIntervalMult (Mega Cannon 1.5, Locklair Citadel 1.4). 1 if not merged.
 */
export function mergeDpsMult(b) {
  const m = mergedConfigOf(b);
  return m ? (m.damageMult || 1) / (m.fireIntervalMult || 1) : 1;
}

/** Extra on each regular shot on top of mergeDpsMult, so a shot hits for damageMult in all (Mega Cannon: 1.6). */
export function mergeShotMult(b) {
  const m = mergedConfigOf(b);
  return m ? m.fireIntervalMult || 1 : 1;
}

/**
 * A merged building's Mastery effects (its type's researched Mastery tiers and path, kept on the building as b.mastery
 * and b.masteryPath by syncMastery in merge.js): the path's tiers' fx merged, a later tier's value replacing an earlier
 * one's (v0.19: Path B lowers some numbers, like the time between nets; every Path A number only rises, so it's the
 * same as before). {} if none.
 */
export function masteryFxOf(b) {
  const m = mergedConfigOf(b);
  const n = m ? Math.min(b.mastery || 0, m.mastery.tiers.length) : 0;
  if (!n) return NO_FX;
  const path = b.masteryPath === 'b' && m.mastery.pathB ? 'b' : 'a';
  const key = `${b.type}|${path}|${n}`;
  let fx = masteryCache.get(key);
  if (!fx) {
    fx = {};
    for (const t of (path === 'b' ? m.mastery.pathB.tiers : m.mastery.tiers).slice(0, n)) Object.assign(fx, t.fx);
    masteryCache.set(key, Object.freeze(fx));
  }
  return fx;
}
const NO_FX = Object.freeze({});
const masteryCache = new Map();

export function maxLevel(type) {
  const n = typeConfig(type).levels.length;
  return type === 'townHall' ? Math.min(n, CONFIG.rules.maxTownHallLevel) : n;
}

export function unlockTownHall(type) {
  return type === 'townHall' ? 1 : typeConfig(type).unlockTownHall;
}

/**
 * Shop price = level 1 cost. Walls, given the state, cost what one wall at the village's wall level has cost
 * (wallBuildCost: they're placed at that level).
 */
export function buildCost(type, state = null) {
  if (type === 'wall' && state) return wallBuildCost(state);
  if (type === 'townHall') return 0;
  return typeConfig(type).levels[0].cost;
}

/** Price to go from `level` to `level + 1`, or null at max level. */
export function upgradeCost(type, level) {
  if (level >= maxLevel(type)) return null;
  const next = typeConfig(type).levels[level];
  return type === 'townHall' ? next.upgradeCost : next.cost;
}

/** Everything spent on a building of this level: build cost plus every upgrade. */
export function totalSpent(type, level) {
  if (type === 'townHall') return 0;
  return typeConfig(type).levels.slice(0, level).reduce((sum, l) => sum + (l.costCurrency === 'rp' ? 0 : l.cost), 0); // gold only
}

/**
 * Shakes going from `level` to `level + 1` costs on top of its Bitcoin (a level's `shakes`: the Village Bell's upgrades,
 * v0.16.1), or 0.
 */
export function upgradeShakes(type, level) {
  const next = typeConfig(type).levels[level];
  return next && next.costCurrency !== 'rp' && next.shakes > 0 ? next.shakes : 0;
}

/**
 * Everything the next level costs, as [{ currency: 'gold' | 'rp', amount }]: its price, plus its Shakes when it costs
 * both (upgradeShakes). Empty at the top level.
 */
export function upgradeCosts(type, level) {
  const cost = upgradeCost(type, level);
  if (cost === null) return [];
  const shakes = upgradeShakes(type, level);
  return [{ currency: upgradeCurrency(type, level), amount: cost }, ...(shakes ? [{ currency: 'rp', amount: shakes }] : [])];
}

/** 'gold' or 'rp': what going from `level` to `level + 1` is paid with (a level's `costCurrency`). */
export function upgradeCurrency(type, level) {
  const next = typeConfig(type).levels[level];
  return (next && next.costCurrency) || 'gold';
}

// ---------- v0.18: Defense, Economy and Trap Capacity ----------
// Each Village Hall raises three capacities (CONFIG.capacity); every capacity building takes its weight in points
// (levels don't change it; a merged defense counts twice, as it took two copies). The player builds any mix of open
// types that fits. Storages, walls and the one-of buildings keep a fixed number per hall (CONFIG.limits).
export const CAPACITY_GROUPS = ['defense', 'economy', 'trap'];
export const CAPACITY_NAMES = { defense: 'Defense Capacity', economy: 'Economy Capacity', trap: 'Trap Capacity' };
export const TRAP_TYPES = ['mousetrap'];

/** 'defense' | 'economy' | 'trap' for a capacity building type, null for the rest. */
export function capacityGroupOf(type) {
  if (!CONFIG.capacity.weights[type]) return null;
  return TRAP_TYPES.includes(type) ? 'trap' : isDefense(type) ? 'defense' : 'economy';
}

/** A type's capacity points per building (0 for buildings outside the capacities). */
export function capacityWeight(type) {
  return CONFIG.capacity.weights[type] || 0;
}

/** The points one building takes: its type's weight, twice over when merged. */
export function buildingWeight(b) {
  return capacityWeight(b.type) * (b.merged ? 2 : 1);
}

/** A group's capacity at a Village Hall level (0 below Level 1: the starting hall's ruin). */
export function capacityFor(group, hallLevel) {
  return hallLevel >= 1 ? CONFIG.capacity[group][Math.min(hallLevel, CONFIG.capacity[group].length) - 1] : 0;
}

/** Points the village's buildings take in a group (buildings stored in edit mode's hotbar still count). */
export function capacityUsed(state, group) {
  let n = 0;
  for (const b of state.buildings) if (capacityGroupOf(b.type) === group) n += buildingWeight(b);
  return n;
}

/** Points left in a group (0 when full or over). */
export function capacityFree(state, group) {
  return Math.max(0, capacityFor(group, townHallLevel(state)) - capacityUsed(state, group));
}

/**
 * How many of a type are allowed at a town hall level (its cap). A capacity type: as many as its group's capacity
 * holds of it alone (0 before the hall that opens it).
 */
export function limitFor(type, townHallLevel) {
  const group = capacityGroupOf(type);
  if (group) return townHallLevel >= unlockTownHall(type) ? Math.floor(capacityFor(group, townHallLevel) / capacityWeight(type)) : 0;
  return CONFIG.limits[type]?.[townHallLevel - 1] ?? 0;
}

/** How many of a type count toward its limit: a merged building counts as 2 (it took two slots and keeps them). */
export function countOwned(buildings, type) {
  let n = 0;
  for (const b of buildings) if (b.type === type) n += b.merged ? 2 : 1;
  return n;
}

/**
 * How far over its cap this village is for `type` (0 normally). A capacity type: the points its group is over (v0.18;
 * a village from before the capacities keeps every building, decision 14). Other types: the extra buildings of that
 * type. Either way the buildings work, upgrade and move as usual; no more can be built until back under.
 */
export function overCap(state, type) {
  const group = capacityGroupOf(type);
  if (group) return Math.max(0, capacityUsed(state, group) - capacityFor(group, townHallLevel(state)));
  return Math.max(0, countOwned(state.buildings, type) - limitFor(type, townHallLevel(state)));
}

/** How many more of `type` this village may build now (0 at or over the cap; a capacity type: what its free points hold). */
export function roomFor(state, type) {
  const group = capacityGroupOf(type);
  if (group) return townHallLevel(state) >= unlockTownHall(type) ? Math.floor(capacityFree(state, group) / capacityWeight(type)) : 0;
  return Math.max(0, limitFor(type, townHallLevel(state)) - countOwned(state.buildings, type));
}

/**
 * The shop badge: free Defense + Economy + Trap Capacity points, plus every unbuilt wall segment and one-of building
 * (Storages, the RV Lab, heroes...) the Village Hall allows.
 */
export function buildableCount(state) {
  const points = CAPACITY_GROUPS.reduce((n, g) => n + capacityFree(state, g), 0);
  return points + BUILDING_TYPES.filter((t) => t !== 'townHall' && !capacityGroupOf(t)).reduce((n, t) => n + roomFor(state, t), 0);
}

/**
 * What a Village Hall level adds over `fromLevel` (the one before it by default), in this order:
 * - { capacity: 'defense' | 'economy' | 'trap', add } for each capacity that grows;
 * - { type, add: 1, isNew: true } for each capacity type it opens (shop order);
 * - { type, add } for every other type whose cap goes up (the economy and the rest; walls last).
 * Empty for levels past the top.
 */
export function hallUnlocks(level, fromLevel = Math.max(1, level - 1)) {
  if (level < 1 || level > CONFIG.rules.maxTownHallLevel) return [];
  const caps = CAPACITY_GROUPS.map((g) => ({ capacity: g, add: capacityFor(g, level) - capacityFor(g, fromLevel) })).filter((u) => u.add > 0);
  const order = [...DEFENSE_TYPES, ...ECONOMY_TYPES, ...SPELL_TYPES, ...RESEARCH_TYPES, ...UTILITY_TYPES, ...HERO_TYPES, ...WALL_TYPES];
  const opened = order.filter((t) => capacityGroupOf(t) && unlockTownHall(t) > fromLevel && unlockTownHall(t) <= level)
    .map((type) => ({ type, add: 1, isNew: true }));
  const fixed = order.filter((t) => !capacityGroupOf(t)).map((type) => ({ type, add: limitFor(type, level) - limitFor(type, fromLevel) })).filter((u) => u.add > 0);
  return [...caps, ...opened, ...fixed];
}

export function getTownHall(state) {
  return state.buildings.find((b) => b.type === 'townHall') || null;
}

export function townHallLevel(state) {
  const th = getTownHall(state);
  return th ? th.level : 1; // 0 while the starting hall is still in ruins
}

export function needGoldReason(cost, gold) {
  return `Need ${(cost - gold).toLocaleString('en-US')} more Bitcoin`;
}

/** Hall gate shared by purchases and upgrade previews. */
export function upgradeHallRequirement(type, nextLevel) {
  if (type === 'townHall') return 0;
  return Math.max(nextLevel, levelStats(type, nextLevel).townHall || 0);
}

/** Can the player buy one more of this type right now? Reasons match the shop card text. */
export function checkBuy(state, type) {
  const th = townHallLevel(state);
  const unlock = unlockTownHall(type);
  if (th < unlock) return { ok: false, reason: `Requires VH${unlock}` };
  const group = capacityGroupOf(type);
  if (group && roomFor(state, type) <= 0) {
    // v0.18: not enough free points in its capacity ("Needs 3 · 1 free"), or none at all.
    const free = capacityFree(state, group);
    return { ok: false, reason: free > 0 ? `Needs ${capacityWeight(type)} · ${free} free` : `${CAPACITY_NAMES[group]} full`, capacity: group };
  }
  if (!group && roomFor(state, type) <= 0) {
    // Limit is 0 at this TH level even though the type is "unlocked": point at the next TH that allows one.
    if (limitFor(type, th) === 0) return { ok: false, reason: `Requires VH${th + 1}` };
    return { ok: false, reason: 'Limit reached' }; // (over the cap too: see overCap)
  }
  if (isWaveActive(state)) return { ok: false, reason: 'Not during a wave' };
  const cost = buildCost(type, state);
  if (state.gold < cost) return { ok: false, reason: needGoldReason(cost, state.gold) };
  return { ok: true, reason: '' };
}

/**
 * Can this building be upgraded right now? Returns { ok, reason, cost, currency, shakes } (shakes: the Shakes it costs
 * on top of its Bitcoin, 0 for most levels; v0.16.1). Walls: Upgrade Walls (all of them).
 */
export function checkUpgrade(state, b) {
  if (b.type === 'wall') return checkWallUpgrade(state);
  const cost = upgradeCost(b.type, b.level);
  if (cost === null) return { ok: false, reason: 'Max level', cost: null };
  // Every answer names the currency, so a locked Shake-priced level still reads "600 Shakes", not "600".
  const currency = upgradeCurrency(b.type, b.level);
  const shakes = upgradeShakes(b.type, b.level);
  const out = (ok, reason) => ({ ok, reason, cost, currency, shakes });
  const needVH = upgradeHallRequirement(b.type, b.level + 1);
  if (needVH && townHallLevel(state) < needVH) return out(false, `Requires VH${needVH}`);
  if (isWaveActive(state)) return out(false, 'Not during a wave');
  if (b.destroyed) return out(false, 'Destroyed');
  if (currency === 'rp') {
    const have = researchPoints(state);
    if (have < cost) return out(false, needRpReason(cost, have));
    return out(true, '');
  }
  if (state.gold < cost) return out(false, needGoldReason(cost, state.gold));
  if (shakes && researchPoints(state) < shakes) return out(false, needRpReason(shakes, researchPoints(state)));
  return out(true, '');
}

/** Make a new building object (not yet added to state). */
export function createBuilding(state, type, col, row, level = 1, id = null, orient = 'x') {
  const { w, h } = footprintDims(type, orient);
  const b = {
    id: id || nextId(state, 'b'),
    type,
    level,
    col,
    row,
    w,
    h,
    hp: levelStats(type, level).hp,
    destroyed: false
  };
  if (type === 'wall') b.orient = orient;
  else b.size = buildingSize(type); // square buildings keep `size` too (w = h = size)
  if (COLLECTOR_TYPES.includes(type)) b.stock = 0;
  if (isDefense(type)) { b.cooldown = 0; b.targetId = null; }
  // RV Lab perks: every building of a type gets its type's picks (a defense or trap: those its level has reached, v0.24).
  if (ABILITIES[type]) b.picks = picksFor(state && state.research, type, level);
  if (state?.overdrive?.[type]) { b.overdrive = state.overdrive[type]; b.hp = maxHp(b); } // v0.17 late game
  return b;
}

/** Raise a building's level by one. HP scales so the same fraction of health is kept. */
export function applyLevelUp(b) {
  const oldMax = maxHp(b);
  b.level += 1;
  const newMax = maxHp(b);
  b.hp = b.destroyed ? 0 : Math.round((b.hp / oldMax) * newMax);
}

// ---------- walls: one level for the whole village ----------
// Walls are never upgraded one by one: "Upgrade Walls" raises every wall one level at once, for
// (walls placed) x (the new level's price), and new walls are placed at the village's wall level
// (state.wallLevel, saved). Each level still needs its Village Hall (`townHall` on CONFIG.walls.levels).

/**
 * The wall level a village without a saved one gets (older saves, see deserializeGame): the most common
 * level among its walls, ties going to the higher level. 1 with no walls.
 */
export function commonWallLevel(buildings) {
  const counts = new Map();
  for (const b of buildings || []) if (b && b.type === 'wall' && Number.isInteger(b.level)) counts.set(b.level, (counts.get(b.level) || 0) + 1);
  let best = 1, most = 0;
  for (const [level, n] of counts) if (n > most || (n === most && level > best)) { best = level; most = n; }
  return Math.max(1, Math.min(maxLevel('wall'), best));
}

/** The village's wall level: every wall is at it, and new walls are placed at it. */
export function wallLevel(state) {
  const l = state && state.wallLevel;
  return Number.isInteger(l) && l >= 1 ? Math.min(l, maxLevel('wall')) : commonWallLevel(state && state.buildings);
}

/**
 * A new wall's price: what one wall at the village's wall level has cost (level 1 + every upgrade), so a wall
 * bought late costs the same as one bought early and upgraded.
 */
export function wallBuildCost(state) {
  return totalSpent('wall', wallLevel(state));
}

/**
 * Upgrade Walls: can every wall go up one level now? { ok, reason, cost, currency, count, each, level }:
 * cost = count (walls placed) x each (the new level's price); level = the level they'd go to.
 */
export function checkWallUpgrade(state) {
  const from = wallLevel(state);
  const count = countOwned(state.buildings, 'wall');
  const base = { count, level: from + 1, currency: 'gold' };
  if (from >= maxLevel('wall')) return { ok: false, reason: 'Max level', cost: null, each: null, ...base, level: from };
  const each = upgradeCost('wall', from);
  const cost = count * each;
  const out = { ...base, cost, each };
  const needVH = upgradeHallRequirement('wall', from + 1);
  if (townHallLevel(state) < needVH) return { ...out, ok: false, reason: `Requires VH${needVH}` };
  if (isWaveActive(state)) return { ...out, ok: false, reason: 'Not during a wave' };
  if (count === 0) return { ...out, ok: false, reason: 'No walls yet' };
  if (state.gold < cost) return { ...out, ok: false, reason: needGoldReason(cost, state.gold) };
  return { ...out, ok: true, reason: '' };
}
