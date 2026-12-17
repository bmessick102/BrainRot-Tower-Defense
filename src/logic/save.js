// Save format (versioned JSON), validation, and safe localStorage access.
// `storage` is passed in (window.localStorage in the game, a fake in tests). Every access is try/catch.
import { validHeroSleep } from './hero.js';
import { CONFIG } from '../config.js';
import { BUILDING_TYPES, COLLECTOR_TYPES, HERO_TYPES, WALL_ORIENTS, footprintDims, buildingSize, maxLevel, levelStats, isDefense, maxHp, wallLevel, commonWallLevel, capacityGroupOf, totalSpent } from './buildings.js';
import { V017_LEVEL_COSTS, V017_MERGE_GOLD } from './legacyPrices.js';
import { collectorStockCap } from './shakes.js';
import { isRectOnGrass, footprintsOverlap } from './grid.js';
import { MAP } from '../mapTiles.js';
import { validDecorSeed, newDecorSeed, generateDecor, validDecorList, cleanDecor, validRegrow, decorKind } from './decor.js';
import { validStreak } from './waveStars.js';
import { bellRuinSpot, serializeBell, validBellState, deserializeBell } from './bell.js';
import { GRID_SIZE, LEGACY_GRID, GRID_40 } from '../gridConfig.js';
import { serializeResearch, validResearch, deserializeResearch, hasAbilities, convertOldResearch, convertMixedResearch, picksFor } from './abilities.js';
import { validLabGuide } from './labGuide.js';
import { validHype } from './dj.js';
import { mineStockCap } from './economy.js';
import { serializeTips, validTips, deserializeTips } from './tips.js';
import { validResearchPoints } from './researchPoints.js';
import { serializeSpells, validSpells, deserializeSpells, isSpellKind } from './spells.js';
import { validFuelGuide } from './fuelGuide.js';
import { validOdGuide } from './overdriveGuide.js';
import { PATHS } from './waves.js';
import { isMergeable, serializeMastery, serializeMasteryPath, validMastery, validMasteryPath, validFreeRespecs } from './merge.js';

// Version 2 adds the day/night clock and nightsAtMaxTownHall (waves come at night).
// Version 1 saves (waves on Town Hall upgrade) still load: see migrateV1.
// Version 4: walls went from 10 levels (a picture per 2) to 6 (a picture each); see migrateV3.
// Version 5: the RV Lab's research applies to every building (one pick per tier per type); see migrateV4.
// Version 6: a type's research is locked to one path (A, B or C); see migrateV5.
// Version 7: the Spear Thrower (5 -> 10 levels) and Fuel Station (4 -> 8) got a picture per 2 levels; see migrateV6.
// Version 8 (v0.11): walls went from 8 levels to 10, with a new Level 6; see migrateV7.
// Version 9 (v0.13): the Storage went from 10 levels to 20, with a new Level 1; see migrateV8.
// Version 10 (v0.16): the Village Bell (a level 0 ruin every village has), its saved state, and the decor list; see migrateV9.
// Version 11 (v0.16.1): the Village Bell went from 5 levels to 10 (a picture per 2 levels); see migrateV10.
import { emptyEndless, validEndless } from './endless.js';
import { validTracks, overdrivePower, isTrack } from './overdrive.js';
import { validPriority } from './targeting.js';
import { validBattleNumber } from './battleStats.js';

// Version 12 (v0.17): the late game (finaleBeaten, endless, overdrive); see migrateV11.
// Version 13 (v0.18): capacity buildings record what they cost (`paid`, for selling); see migrateV12.
// Version 14 (v0.18): the RV Lab went from 5 levels to 10 and the Fuel Station from 8 to 12; see migrateV13.
// Version 15 (v0.19): Brr Brr Patapim became a boss, met afresh when he leads a Boss Wave; see migrateV14.
// Version 16 (v0.19.5): the decor list may hold Small Rocks (`rocks`), so an older game says "saved by a newer version"
// instead of "can't be read"; see migrateV15.
// Version 17 (v0.22.1): the Sniper Tower's 10 levels; see migrateV16.
// Version 18 (v0.22.3): Lirili Larila became a boss, met afresh when it leads a Boss Wave; see migrateV17.
// Version 19 (v0.24): the Tower of Rah went from 8 levels to 10 and the Fuel Station from 12 to 10; see migrateV18.
export const SAVE_VERSION = 19;

// v0.18 (save 14): where older RV Lab and Fuel Station levels land, so a village keeps every perk tier and spell it
// could use. The lab's Level L (it researched tier L) becomes 2L - 1 (tier L opens there); the station's Level L becomes
// the level that opens the same spells with at least the same strength (v0.17: +8% a level; v0.18: +12% every even level).
const LAB_V14 = (level) => 2 * level - 1;
const FUEL_V14 = [1, 3, 5, 7, 9, 10, 11, 12];
// The Village Hall each older level needed (v0.17), for the levels an older village could have reached (levelAllowance).
const OLD_LAB_HALLS = [4, 5, 6, 7, 8], OLD_FUEL_HALLS = [2, 3, 4, 5, 6, 7, 8, 10];

/**
 * The highest level migrateV13 can give a type at Village Hall `hall` (0 for every other type): it may be past the hall's
 * level (a Level 5 lab at Village Hall 8 becomes Level 9), which validateSave allows for these two types only. Upgrades
 * still follow the levels' own Village Hall rules.
 */
export function levelAllowance(type, hall) {
  const old = (halls) => halls.filter((h) => h <= hall).length;
  if (type === 'rvlab') { const o = old(OLD_LAB_HALLS); return o ? LAB_V14(o) : 0; }
  if (type === 'fuelStation') { const o = old(OLD_FUEL_HALLS); return o ? Math.min(maxLevel('fuelStation'), FUEL_V14[o - 1]) : 0; } // (v0.24: 10 at most)
  return 0;
}

/** Version 13 -> 14 (v0.18): RV Lab and Fuel Station levels move up (LAB_V14, FUEL_V14). Nothing else changes. */
/**
 * Version 14 -> 15 (v0.19): Brr Brr Patapim left the normal waves to become a boss. A village that met him in a wave
 * forgets him (`debuted`), so he debuts leading its next Boss Wave from wave 90 like a new boss.
 */
/**
 * Version 16 -> 17 (v0.22.1): the Sniper Tower went from 5 levels to 10 (Brady: like the other towers). v0.22.0's Level n
 * has new Level n + 5's damage and health exactly (Level 5 is Level 10, and a Railgun Spire stays merged at the top).
 */
/**
 * Version 17 -> 18 (v0.22.3): Lirili Larila left the normal waves to become a boss (Brady), like Brr Brr Patapim in save
 * 15. A village that met it in a wave forgets it (`debuted`), so it debuts leading its next Boss Wave from wave 40.
 */
/**
 * Version 18 -> 19 (v0.24, Brady: every defense has 5 or 10 levels): the Tower of Rah's 8 levels were stretched to 10
 * (old Level L -> RAH_V19[L], Level 8 -> 10, so a Great Pyramid stays merged at the top), and the Fuel Station's 12 were
 * cut to 10: Levels 11 and 12 become 10 (it keeps every spell) and the Shakes paid for them come back, even past the cap.
 */
export const RAH_V19 = [0, 1, 2, 4, 5, 6, 7, 9, 10];
export const FUEL_V18_SHAKES = { 11: 6000, 12: 7500 }; // what Fuel Station Levels 11 and 12 cost in v0.18-0.23
export function migrateV18(obj) {
  let refund = 0;
  const buildings = Array.isArray(obj.buildings) ? obj.buildings.map((b) => {
    if (!b || typeof b !== 'object' || !isInt(b.level)) return b;
    if (b.type === 'ra' && b.level >= 1 && b.level <= 8) return { ...b, level: RAH_V19[b.level] };
    if (b.type === 'fuelStation' && b.level > 10 && b.level <= 12) {
      for (let l = 11; l <= b.level; l++) refund += FUEL_V18_SHAKES[l];
      return { ...b, level: 10 };
    }
    return b;
  }) : obj.buildings;
  const rp = isInt(obj.researchPoints) && obj.researchPoints >= 0 ? obj.researchPoints : 0;
  return { ...obj, version: 19, buildings, ...(refund ? { researchPoints: rp + refund } : {}) };
}

export function migrateV17(obj) {
  const debuted = Array.isArray(obj.debuted) ? obj.debuted.filter((k) => k !== 'lirili') : obj.debuted;
  return { ...obj, version: 18, ...(debuted !== undefined ? { debuted } : {}) };
}

export function migrateV16(obj) {
  const buildings = Array.isArray(obj.buildings) ? obj.buildings.map((b) =>
    b && typeof b === 'object' && b.type === 'sniper' && isInt(b.level) && b.level >= 1 ? { ...b, level: Math.min(10, b.level + 5) } : b) : obj.buildings;
  return { ...obj, version: 17, buildings };
}

/** Version 15 -> 16 (v0.19.5): nothing changes; rocks come later, as obstacles grow back (decor.js stepDecorRegrow), with the optional decorRegrow timer. */
export function migrateV15(obj) {
  return { ...obj, version: 16 };
}

export function migrateV14(obj) {
  const debuted = Array.isArray(obj.debuted) ? obj.debuted.filter((k) => k !== 'patapim') : obj.debuted;
  return { ...obj, version: 15, ...(debuted !== undefined ? { debuted } : {}) };
}

export function migrateV13(obj) {
  const buildings = Array.isArray(obj.buildings) ? obj.buildings.map((b) => {
    if (!b || typeof b !== 'object' || !isInt(b.level) || b.level < 1) return b;
    if (b.type === 'rvlab' && b.level <= OLD_LAB_HALLS.length) return { ...b, level: LAB_V14(b.level) };
    if (b.type === 'fuelStation' && b.level <= FUEL_V14.length) return { ...b, level: FUEL_V14[b.level - 1] };
    return b;
  }) : obj.buildings;
  return { ...obj, version: 14, buildings };
}

/**
 * Version 12 -> 13 (v0.18). Every capacity building gets `paid` (what it cost, so it sells for 50% of that) from v0.17's
 * prices (legacyPrices.js; merged: both copies plus v0.17's merge fee), and the tutorial's steps from the old Step 8 move
 * up one (a new Step 8 spends the last Defense Capacity point). Nothing else changes: every building stays, even past
 * the new capacities (buildings.js overCap).
 */
export function migrateV12(obj) {
  const v017 = (type, level) => V017_LEVEL_COSTS[type] ? V017_LEVEL_COSTS[type].slice(0, level).reduce((a, c) => a + c, 0) : totalSpent(type, level);
  const buildings = Array.isArray(obj.buildings) ? obj.buildings.map((b) => {
    if (!b || typeof b !== 'object' || !capacityGroupOf(b.type) || !isInt(b.level) || b.level < 1) return b;
    const one = v017(b.type, Math.min(b.level, maxLevel(b.type)));
    const fee = CONFIG.merges[b.type]?.cost;
    const paid = b.merged === true && fee ? { gold: one * 2 + (V017_MERGE_GOLD[b.type] ?? fee.gold), rp: fee.rp } : { gold: one, rp: 0 };
    return { ...b, paid };
  }) : obj.buildings;
  const step = isInt(obj.tutorialStep) && obj.tutorialStep >= 8 ? obj.tutorialStep + 1 : obj.tutorialStep;
  return { ...obj, version: 13, tutorialStep: step, buildings };
}

export function migrateV11(obj) {
  return { ...obj, version: 12, finaleBeaten: false, endless: emptyEndless(), overdrive: {} };
}
// Wall segments were 3 tiles long up to save version 2.
const V2_WALL_LENGTH = 3;
export const SAVE_KEYS = {
  save: 'ibtd.save', checkpoint: 'ibtd.checkpoint', settings: 'ibtd.settings',
  // New Game moves the old save and checkpoint here instead of deleting them, so a village can be recovered
  // (e.g. a save the game failed to read because of a bug). One slot each: the most recent replaced game.
  backup: 'ibtd.save.backup', checkpointBackup: 'ibtd.checkpoint.backup',
  // The last release whose patch notes this device has seen (PatchNotesWindow.js): its own key, since saveSettings
  // rewrites the settings object.
  patchNotes: 'ibtd.patchNotes',
  // The pause menu's Tips switch (v0.18): '0' when off. Its own key, like patchNotes.
  tips: 'ibtd.tips'
};
export const DEFAULT_SETTINGS = { music: 0.7, sfx: 0.7 };
const CLOCK_PHASES = ['day', 'dusk', 'night', 'dawn'];
// A grace period longer than a day stores a negative day time; anything beyond this is corrupt.
const MAX_GRACE_SECONDS = 3600;

/** Game state -> plain save object (version 2 format). */
export function serializeGame(state, now = new Date()) {
  const th = state.buildings.find((b) => b.type === 'townHall');
  const clock = state.clock || { phase: 'day', t: 0 };
  return {
    version: SAVE_VERSION,
    finaleBeaten: !!state.finaleBeaten, endless: { ...(state.endless || emptyEndless()) }, overdrive: { ...state.overdrive },
    grid: GRID_SIZE, // the grid it was saved on (52 since v0.9.2; 40 in v0.9.0-0.9.1; none: the 32 x 31 map; see migrateGrid)
    savedAt: now.toISOString(),
    gold: Math.floor(state.gold),
    townHallLevel: th ? th.level : 1,
    wavesCleared: state.wavesCleared,
    nightsAtMaxTownHall: state.nightsAtMaxTownHall || 0,
    clock: { phase: clock.phase, t: Math.round(clock.t * 100) / 100 },
    tutorialStep: state.tutorialStep,
    tutorialDone: !!state.tutorialDone,
    // RV Lab research: { type: "aba" }, the pick at each tier (left out when nothing is researched). Every
    // building of that type has those tiers, so buildings don't store them.
    research: serializeResearch(state.research),
    labGuide: state.labGuideStep || 0, // RV Lab guide step (labGuide.js); missing in older saves
    wavePlan: state.wavePlan ? { number: state.wavePlan.number, paths: [...state.wavePlan.paths] } : null, // next wave's corners (waves.js); missing in older saves
    tips: serializeTips(state),        // first-time tips already shown (tips.js); missing in older saves
    researchPoints: Math.floor(state.researchPoints || 0), // RP for RV Lab abilities; missing in older saves
    spells: serializeSpells(state),    // Fuel Station spells brewed and waiting ("rage,heal"); missing in older saves
    fuelGuide: state.fuelGuide || 0,   // Fuel Station guide step (fuelGuide.js); missing in older saves
    odGuide: state.odGuide || 0,       // v0.19: Overdrive guide step (overdriveGuide.js); missing in older saves
    wallLevel: wallLevel(state), // every wall's level (walls upgrade all at once); missing in older saves
    ...(validDecorSeed(state.decorSeed) ? { decorSeed: state.decorSeed } : {}), // where its grass tufts grow (decor.js); v0.9.1
    ...(state.retired ? { retired: state.retired } : {}), // v0.19.9: content this version doesn't have, kept as it was
    debuted: [...(state.debuted || [])], // enemies whose debut wave this village has had (waves.js); missing in older saves
    ...(state.starStreak > 0 ? { streak: state.starStreak } : {}), // v0.19: 3-star waves in a row (waveStars.js); missing in older saves
    mastery: serializeMastery(state),           // merged defenses' Mastery tiers per type ({ cannon: 2 }, merge.js); missing in older saves
    masteryPath: serializeMasteryPath(state),   // v0.19: types on Mastery Path B ({ cannon: 'b' }); missing in older saves (Path A)
    bell: serializeBell(state),                 // the Village Bell's ring and guide (bell.js); v0.16
    decor: (state.decor || []).map((d) => ({ kind: d.kind, col: d.col, row: d.row })), // trees, groves, fireflies left (decor.js); v0.16
    ...(validRegrow(state.decorRegrow) && state.decorRegrow ? { decorRegrow: { t: Math.round(state.decorRegrow.t * 10) / 10, n: state.decorRegrow.n } } : {}), // v0.19.5: obstacles growing back (decor.js)
    buildings: state.buildings.map((b) => {
      const out = { id: b.id, type: b.type, level: b.level, col: b.col, row: b.row };
      if (COLLECTOR_TYPES.includes(b.type)) out.stock = Math.round((b.stock || 0) * 100) / 100; // a mine's gold, a Shake Collector's Shakes (v0.14)
      if (HERO_TYPES.includes(b.type) && b.heroSleep > 0) out.heroSleep = b.heroSleep;
      if (b.type === 'wall') out.orient = b.orient || 'x';
      if (b.merged) out.merged = true; // a merged defense (merge.js): its Mastery comes from `mastery`, by type
      if (b.paid && capacityGroupOf(b.type)) out.paid = { gold: Math.floor(b.paid.gold || 0), rp: Math.floor(b.paid.rp || 0) }; // v0.18: what it cost (sell.js)
      // v0.19: its target priority (targeting.js) and its damage and kills in all (battleStats.js); missing in older saves.
      if (b.priority && validPriority(b.type, b.priority)) out.priority = b.priority;
      if (b.dmg > 0) out.dmg = Math.min(Number.MAX_SAFE_INTEGER, Math.floor(b.dmg));
      if (b.kills > 0) out.kills = Math.min(Number.MAX_SAFE_INTEGER, Math.floor(b.kills));
      // Ruins only exist mid-night (everything is rebuilt free when the wave is beaten).
      if (b.destroyed && b.type !== 'townHall') out.destroyed = true;
      return out;
    })
  };
}

const isInt = (v) => Number.isInteger(v);
const SINGLE_PATH_RE = /^(a+|b+|c+)$/;

/** The next wave's saved entrances: missing / null (planned on load) or { number: wave >= 1, paths: 1 to all of PATHS }. */
export function validWavePlan(p) {
  if (p === undefined || p === null) return true;
  return typeof p === 'object' && isInt(p.number) && p.number >= 1 && Array.isArray(p.paths)
    && p.paths.length >= 1 && p.paths.length <= PATHS.length && p.paths.every((x) => PATHS.includes(x));
}

/**
 * Version 1 -> version 2. v1 had no clock (start at morning) and a 10-step tutorial whose
 * steps 8-10 were "upgrade Town Hall / wave incoming / you did it" (now: night falls / you survived).
 */
export function migrateV1(obj) {
  const stepMap = { 8: 8, 9: 8, 10: 9, 11: 10 };
  const step = stepMap[obj.tutorialStep] ?? Math.min(obj.tutorialStep, 10);
  return { ...obj, version: 2, nightsAtMaxTownHall: 0, clock: { phase: 'day', t: 0 }, tutorialStep: step, tutorialDone: obj.tutorialDone || step >= 10 };
}

/**
 * Version 2 -> version 3: walls became single tiles. Each old 3-tile segment becomes one wall per tile
 * (same level; the first keeps the segment's id), so the same fence stands where it stood.
 */
export function migrateV2(obj) {
  if (!Array.isArray(obj.buildings)) return { ...obj, version: 3 };
  let maxId = 0;
  for (const b of obj.buildings) {
    const n = parseInt(String(b && b.id).replace(/\D/g, ''), 10);
    if (Number.isFinite(n)) maxId = Math.max(maxId, n);
  }
  const buildings = [];
  for (const b of obj.buildings) {
    if (!b || b.type !== 'wall' || CONFIG.walls.segmentLength >= V2_WALL_LENGTH) { buildings.push(b); continue; }
    for (let i = 0; i < V2_WALL_LENGTH; i++) {
      const col = b.orient === 'y' ? b.col : b.col + i;
      const row = b.orient === 'y' ? b.row + i : b.row;
      buildings.push({ ...b, id: i === 0 ? b.id : `b${++maxId}`, col, row });
    }
  }
  return { ...obj, version: 3, buildings };
}

/**
 * Version 3 -> version 4: walls went from 10 levels to 6, one picture per level. An old wall keeps its picture:
 * old Level L showed picture ceil(L / 2), which is now Level ceil(L / 2).
 */
export function migrateV3(obj) {
  if (!Array.isArray(obj.buildings)) return { ...obj, version: 4 };
  const buildings = obj.buildings.map((b) => (b && b.type === 'wall' && Number.isInteger(b.level)
    ? { ...b, level: Math.max(1, Math.ceil(b.level / 2)) } : b));
  return { ...obj, version: 4, buildings };
}

/**
 * Version 4 -> version 5: research was options per path and each building bought its own tiers; now the
 * RV Lab picks one option per tier for a type and every building of that type gets it. The kept pick at
 * each tier is the one most buildings bought (convertOldResearch); research that isn't kept is refunded in RP.
 * The RV Lab guide lost its "open Abilities" and "buy" steps (4, 5): those villages finish it.
 */
export function migrateV4(obj) {
  const { research, refund } = convertOldResearch(obj.research, obj.buildings);
  const buildings = Array.isArray(obj.buildings) ? obj.buildings.map((b) => {
    if (!b || typeof b !== 'object') return b;
    const rest = { ...b };
    delete rest.picks; // old per-building tiers (now from the research)
    delete rest.paths;
    return rest;
  }) : obj.buildings;
  const rp = Number.isInteger(obj.researchPoints) && obj.researchPoints >= 0 ? obj.researchPoints : 0;
  const labGuide = Number.isInteger(obj.labGuide) && obj.labGuide >= 4 && obj.labGuide < 99 ? 99 : obj.labGuide;
  return { ...obj, version: 5, research, researchPoints: rp + refund, labGuide, buildings };
}

/**
 * Version 5 -> version 6: the first RV Lab pick for a type now locks its path. A type with picks on several
 * paths keeps the path with the most picks (convertMixedResearch) and the RP it paid beyond that is refunded.
 */
export function migrateV5(obj) {
  const { research, refund } = convertMixedResearch(obj.research);
  const rp = Number.isInteger(obj.researchPoints) && obj.researchPoints >= 0 ? obj.researchPoints : 0;
  // The Diddypult (catapult) went from 6 levels to 5: a saved level 6 becomes 5.
  const buildings = Array.isArray(obj.buildings)
    ? obj.buildings.map((b) => (b && b.type === 'catapult' && Number.isInteger(b.level) && b.level > 5 ? { ...b, level: 5 } : b))
    : obj.buildings;
  return { ...obj, version: 6, research: obj.research === undefined ? obj.research : research, researchPoints: rp + refund, buildings };
}

/**
 * Version 6 -> version 7: the Spear Thrower went from 5 levels (a picture each) to 10 and the Fuel Station from 4 to
 * 8 (a picture per 2 levels). Old level L becomes 2L - 1, the first level that shows the same picture (and, for the
 * Fuel Station, opens the same spells), kept no higher than the Village Hall allows.
 */
export function migrateV6(obj) {
  const cap = Number.isInteger(obj.townHallLevel) ? Math.max(1, obj.townHallLevel) : 1;
  const buildings = Array.isArray(obj.buildings)
    ? obj.buildings.map((b) => (b && (b.type === 'spear' || b.type === 'fuelStation') && Number.isInteger(b.level) && b.level >= 1
      ? { ...b, level: Math.max(1, Math.min(2 * b.level - 1, cap)) } : b))
    : obj.buildings;
  return { ...obj, version: 7, buildings };
}

/**
 * Version 7 -> version 8 (v0.11): walls went from 8 levels to 10, with a new picture as Level 6, so the old Levels 6-8
 * are now 7-9. A wall keeps its picture and strength: a saved wall level (wallLevel and each wall's own level) of 6 or
 * more goes up by one. That stays within the Village Hall level (the old Levels 6-8 needed Halls 8-10), so the save
 * stays valid; walls above the new hall rule (Level N at Hall 2N - 1) are kept, they just can't upgrade yet.
 */
export function migrateV7(obj) {
  const up = (l) => (Number.isInteger(l) && l >= 6 ? l + 1 : l);
  const buildings = Array.isArray(obj.buildings)
    ? obj.buildings.map((b) => (b && b.type === 'wall' ? { ...b, level: up(b.level) } : b))
    : obj.buildings;
  return { ...obj, version: 8, buildings, ...(obj.wallLevel !== undefined ? { wallLevel: up(obj.wallLevel) } : {}) };
}

/**
 * Version 8 -> version 9 (v0.13): the Storage went from 10 levels to 20, with a new picture as Level 1, so every old
 * level is now one higher (old Level 1 is Level 2 ... old Level 10 is Level 11). Each Storage moves up one level: it
 * keeps its picture, and since capacity by level number didn't change for Levels 1-10, it now holds a little more. That
 * can put a Storage one level above its Village Hall (an old Level 10 at Hall 10 is now Level 11), which validateSave
 * allows for Storages only; it just can't upgrade until the hall catches up.
 */
export function migrateV8(obj) {
  const buildings = Array.isArray(obj.buildings)
    ? obj.buildings.map((b) => (b && b.type === 'storage' && Number.isInteger(b.level) && b.level >= 1 && b.level < maxLevel('storage')
      ? { ...b, level: b.level + 1 } : b))
    : obj.buildings;
  return { ...obj, version: 9, buildings };
}

/**
 * Version 9 -> version 10 (v0.16): every village gets the Village Bell as a level 0 ruin at CONFIG.bell.ruinSpot (25, 29),
 * or the nearest free 2 x 2 grass spot when that's taken (bell.js bellRuinSpot), and its decor (decor.js generateDecor:
 * trees, groves and fireflies from its decor seed, only on free grass around what it has built, so nothing it has moves
 * or stops fitting). A save without a decor seed (from before v0.9.1) gets one now. Everything else is kept.
 */
export function migrateV9(obj) {
  if (!Array.isArray(obj.buildings)) return { ...obj, version: 10 };
  const fps = obj.buildings.filter((b) => b && BUILDING_TYPES.includes(b.type) && isInt(b.col) && isInt(b.row))
    .map((b) => ({ type: b.type, col: b.col, row: b.row, ...footprintDims(b.type, b.orient || 'x') }));
  let buildings = obj.buildings;
  if (!fps.some((b) => b.type === 'bell')) {
    const spot = bellRuinSpot(fps);
    if (spot) {
      let maxId = 0;
      for (const b of obj.buildings) { const n = parseInt(String(b && b.id).replace(/\D/g, ''), 10); if (Number.isFinite(n)) maxId = Math.max(maxId, n); }
      const id = obj.buildings.some((b) => b && b.id === 'bell') ? `b${maxId + 1}` : 'bell'; // (its own id, as GameState.ensureBell)
      const bell = { id, type: 'bell', level: 0, col: spot.col, row: spot.row };
      buildings = [...obj.buildings, bell];
      fps.push({ type: 'bell', col: spot.col, row: spot.row, ...footprintDims('bell') });
    }
  }
  const decorSeed = validDecorSeed(obj.decorSeed) ? obj.decorSeed : newDecorSeed();
  const decor = Array.isArray(obj.decor) ? obj.decor : generateDecor(decorSeed, fps);
  return { ...obj, version: 10, buildings, decorSeed, decor };
}

/**
 * Version 10 -> 11 (v0.16.1): the Village Bell went from 5 levels to 10, its 5 pictures now 2 levels each. A bell at old
 * Level n moves to Level 2n - 1 (1, 3, 5, 7, 9): the same picture, the same Village Hall it needed, and at least the
 * ring, pulse and health it had (Level 9 is the old Level 5 exactly). The ruin (level 0) stays a ruin.
 */
export function migrateV10(obj) {
  if (!Array.isArray(obj.buildings)) return { ...obj, version: 11 };
  const buildings = obj.buildings.map((b) => (b && b.type === 'bell' && isInt(b.level) && b.level >= 2 ? { ...b, level: 2 * b.level - 1 } : b));
  return { ...obj, version: 11, buildings };
}

/**
 * Older grids. Saves from before v0.9.0 have no `grid` field: their buildings sit on the old 32 x 31 grid (Village Hall
 * at (17, 15)), and every building moves by the same shift, so the old hall lands on the new one's anchor (25, 25).
 * v0.9.0-0.9.1 saves say `grid: 40`: that grid is the middle of today's 52 x 52 one, so everything moves GRID_EXTEND (6)
 * tiles down and right. Either way the layout keeps its exact shape; a building that then isn't on the playable grass
 * (the old grids' corners lie over today's scenery) moves to the nearest free grass spot (onGrass).
 */
export function migrateGrid(obj) {
  if (!obj || !Array.isArray(obj.buildings)) return obj;
  const from40 = obj.grid === GRID_40.size;
  const dc = from40 ? GRID_40.shift : MAP.townHallAnchor[0] - LEGACY_GRID.townHallAnchor[0];
  const dr = from40 ? GRID_40.shift : MAP.townHallAnchor[1] - LEGACY_GRID.townHallAnchor[1];
  const moved = obj.buildings.map((b) => (b && Number.isInteger(b.col) && Number.isInteger(b.row) ? { ...b, col: b.col + dc, row: b.row + dr } : b));
  return { ...obj, grid: GRID_SIZE, buildings: onGrass(moved) };
}

/**
 * v0.9.2: the playable grass isn't the whole grid (tiles touching a bridge aren't playable), so a building a migrated save
 * left on a tile that isn't grass moves to the nearest free spot that is (walls and buildings alike); everything else
 * stays put. Malformed entries are left for validateSave to judge.
 */
function onGrass(buildings) {
  const ok = (b) => b && typeof b.type === 'string' && BUILDING_TYPES.includes(b.type) && Number.isInteger(b.col) && Number.isInteger(b.row);
  const dims = (b) => footprintDims(b.type, b.orient || 'x');
  const placed = buildings.filter((b) => ok(b) && isRectOnGrass(b.col, b.row, dims(b).w, dims(b).h));
  const fits = (b, c, r) => {
    const { w, h } = dims(b);
    if (!isRectOnGrass(c, r, w, h)) return false;
    return placed.every((o) => !footprintsOverlap({ col: c, row: r, w, h }, { col: o.col, row: o.row, ...dims(o) }));
  };
  return buildings.map((b) => {
    if (!ok(b) || placed.includes(b)) return b;
    for (let d = 1; d < GRID_SIZE; d++) {
      for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== d || !fits(b, b.col + dc, b.row + dr)) continue;
        const nb = { ...b, col: b.col + dc, row: b.row + dr };
        placed.push(nb);
        return nb;
      }
    }
    return b;
  });
}

/** True only for a well-formed version 7 save whose buildings all sit on grass without overlapping. */
export function validateSave(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (obj.version !== SAVE_VERSION || !validEndless(obj) || !validTracks(obj.overdrive)) return false;
  if (!obj.finaleBeaten && overdrivePower(obj.overdrive) > 0) return false;
  if (!isInt(obj.nightsAtMaxTownHall) || obj.nightsAtMaxTownHall < 0) return false;
  if (!obj.clock || !CLOCK_PHASES.includes(obj.clock.phase) || typeof obj.clock.t !== 'number' || !Number.isFinite(obj.clock.t) || obj.clock.t < -MAX_GRACE_SECONDS) return false;
  if (typeof obj.gold !== 'number' || !Number.isFinite(obj.gold) || obj.gold < 0) return false;
  if (!isInt(obj.townHallLevel) || obj.townHallLevel < 0 || obj.townHallLevel > maxLevel('townHall')) return false;
  if (!isInt(obj.wavesCleared) || obj.wavesCleared < 0) return false;
  if (!isInt(obj.tutorialStep) || obj.tutorialStep < 1) return false;
  if (typeof obj.tutorialDone !== 'boolean') return false;
  if (!Array.isArray(obj.buildings)) return false;
  if (!validResearch(obj.research)) return false;
  // Since version 6 a type's research follows one path ("aaa", never "aba"; migrateV5 converts older ones).
  if (obj.research && Object.values(obj.research).some((v) => !SINGLE_PATH_RE.test(v))) return false;
  if (!validWavePlan(obj.wavePlan)) return false;
  if (!validLabGuide(obj.labGuide)) return false;
  if (!validTips(obj.tips)) return false;
  if (!validResearchPoints(obj.researchPoints)) return false;
  if (!validSpells(obj.spells)) return false;
  if (!validFuelGuide(obj.fuelGuide)) return false;
  if (!validOdGuide(obj.odGuide)) return false;
  // freeRespecs: v0.8.0-0.8.2 saves list the types with a merge's free path reset. Still checked as before, so no save
  // changes validity, but ignored on load (v0.8.3 removed free resets; an unused one is dropped).
  if (!validMastery(obj.mastery) || !validMasteryPath(obj.masteryPath) || !validFreeRespecs(obj.freeRespecs)) return false;
  if (obj.decorSeed !== undefined && !validDecorSeed(obj.decorSeed)) return false;
  if (!validBellState(obj.bell) || !validDecorList(obj.decor) || !validRegrow(obj.decorRegrow)) return false; // v0.16; v0.19.5 decorRegrow
  if (!validStreak(obj.streak)) return false; // v0.19
  if (!validRetired(obj.retired)) return false; // v0.19.9
  if (obj.wallLevel !== undefined && (!isInt(obj.wallLevel) || obj.wallLevel < 1 || obj.wallLevel > Math.min(maxLevel('wall'), Math.max(1, obj.townHallLevel)))) return false;

  const seen = new Set();
  const placed = [];
  let townHalls = 0;
  for (const b of obj.buildings) {
    if (!b || typeof b !== 'object' || typeof b.id !== 'string' || seen.has(b.id)) return false;
    seen.add(b.id);
    if (!BUILDING_TYPES.includes(b.type)) return false;
    if (!isInt(b.level) || b.level < (b.type === 'townHall' || b.type === 'bell' ? 0 : 1) || b.level > maxLevel(b.type)) return false; // (the Village Bell's ruin: level 0, v0.16)
    if (!isInt(b.col) || !isInt(b.row)) return false;
    if (b.type === 'wall' && !WALL_ORIENTS.includes(b.orient)) return false;
    const fp = { col: b.col, row: b.row, ...footprintDims(b.type, b.orient) };
    if (!isRectOnGrass(fp.col, fp.row, fp.w, fp.h)) return false;
    if (placed.some((p) => footprintsOverlap(p, fp))) return false;
    placed.push(fp);
    if (b.type === 'townHall') {
      townHalls++;
      if (b.level !== obj.townHallLevel) return false;
    }
    if (b.stock !== undefined && (!COLLECTOR_TYPES.includes(b.type) || typeof b.stock !== 'number' || !Number.isFinite(b.stock) || b.stock < 0)) return false;
    if (b.hype !== undefined && (b.type !== 'dj' || !validHype(b.hype))) return false;
    if (b.heroSleep !== undefined && (!HERO_TYPES.includes(b.type) || !validHeroSleep(b.heroSleep))) return false;
    if (b.destroyed !== undefined && (b.destroyed !== true || b.type === 'townHall')) return false;
    // Merged (v0.8): only a mergeable type, at its top level.
    if (b.merged !== undefined && (b.merged !== true || !isMergeable(b.type) || b.level !== maxLevel(b.type))) return false;
    // Paid (v0.18): only a capacity building, whole non-negative Bitcoin and Shakes.
    if (b.paid !== undefined && (!capacityGroupOf(b.type) || !b.paid || typeof b.paid !== 'object'
      || !isInt(b.paid.gold) || b.paid.gold < 0 || !isInt(b.paid.rp) || b.paid.rp < 0)) return false;
    // v0.19: a target priority only on a type that aims; damage and kills whole and not negative.
    if (b.priority !== undefined && !validPriority(b.type, b.priority)) return false;
    if (!validBattleNumber(b.dmg) || !validBattleNumber(b.kills)) return false;
  }
  if (townHalls !== 1) return false;
  if (HERO_TYPES.some(type => obj.overdrive[type] > 0 && !obj.buildings.some(b => b.type === type && b.level === maxLevel(type)))) return false;
  if (obj.buildings.filter((b) => b.type === 'bell').length > 1) return false; // one Village Bell per village
  // Level 1 buildings are allowed beside the ruined level 0 hall (the skip-tutorial starter base). A Storage may be one
  // level above the hall: migrateV8 moved every Storage up one level (v0.13), even one already at its hall's level.
  // The RV Lab and Fuel Station may be as high as migrateV13 moved them (levelAllowance, v0.18).
  return obj.buildings.every((b) => b.level <= Math.max(Math.max(1, obj.townHallLevel) + (b.type === 'storage' ? 1 : 0), levelAllowance(b.type, obj.townHallLevel)));
}

/** Save object -> fresh game data (buildings at full HP, ruins at 0). Assumes validateSave passed. */
export function deserializeGame(obj) {
  let maxId = 0;
  const research = deserializeResearch(obj.research);
  const mastery = obj.mastery && validMastery(obj.mastery) ? { ...obj.mastery } : {};
  const masteryPath = obj.masteryPath && validMasteryPath(obj.masteryPath) ? { ...obj.masteryPath } : {};
  // Walls all share one level. Saves from before that (no wallLevel) take their walls' most common level
  // (ties: the higher one; commonWallLevel), and every wall is brought to it, up or down.
  const walls = obj.wallLevel !== undefined ? obj.wallLevel : commonWallLevel(obj.buildings);
  const buildings = obj.buildings.map((s) => {
    const n = parseInt(String(s.id).replace(/\D/g, ''), 10);
    if (Number.isFinite(n)) maxId = Math.max(maxId, n);
    const level = s.type === 'wall' ? walls : s.level;
    const b = { id: s.id, type: s.type, level, col: s.col, row: s.row, ...footprintDims(s.type, s.orient), hp: levelStats(s.type, level).hp, destroyed: false };
    if (s.type === 'wall') b.orient = s.orient;
    else b.size = buildingSize(s.type);
    if (COLLECTOR_TYPES.includes(s.type)) b.stock = s.stock || 0; // clamped below, once its perks (Deep Vault) are known
    if (s.type === 'dj') b.hype = 0; // (a saved charge from before v0.11.1 is dropped: the meter empties between waves)
    if (HERO_TYPES.includes(s.type)) b.heroSleep = s.heroSleep || 0;
    if (isDefense(s.type)) { b.cooldown = 0; b.targetId = null; }
    if (hasAbilities(s.type)) b.picks = picksFor(research, s.type, b.level); // (v0.24: a defense's level gates its tiers)
    if (obj.overdrive?.[s.type]) b.overdrive = obj.overdrive[s.type];
    if (s.merged) { b.merged = true; if (mastery[s.type]) { b.mastery = mastery[s.type]; if (masteryPath[s.type] === 'b') b.masteryPath = 'b'; } } // a merged defense, with its type's Mastery and path
    if (s.paid) b.paid = { gold: s.paid.gold, rp: s.paid.rp }; // v0.18: what it cost (sell.js)
    if (s.priority) b.priority = s.priority; // v0.19 (targeting.js)
    if (s.dmg) b.dmg = s.dmg;                // v0.19 (battleStats.js)
    if (s.kills) b.kills = s.kills;
    b.hp = maxHp(b); // with any health tiers (and a merged one's extra health)
    if (s.type === 'mine') b.stock = Math.min(b.stock, mineStockCap(b));
    if (s.type === 'shakeCollector') b.stock = Math.min(b.stock, collectorStockCap(b)); // (v0.16: caps are ~10x smaller)
    if (s.destroyed) { b.destroyed = true; b.hp = 0; }
    return b;
  });
  return {
    gold: obj.gold,
    wavesCleared: obj.wavesCleared,
    finaleBeaten: !!obj.finaleBeaten, endless: { ...(obj.endless || emptyEndless()) }, overdrive: { ...obj.overdrive },
    nightsAtMaxTownHall: obj.nightsAtMaxTownHall,
    clock: { phase: obj.clock.phase, t: obj.clock.t },
    tutorialStep: obj.tutorialStep,
    tutorialDone: obj.tutorialDone,
    research,
    mastery,
    masteryPath,
    labGuideStep: obj.labGuide || 0,
    tipsSeen: deserializeTips(obj.tips),
    wavePlan: obj.wavePlan && validWavePlan(obj.wavePlan) ? { number: obj.wavePlan.number, paths: [...new Set(obj.wavePlan.paths)] } : null,
    researchPoints: obj.researchPoints || 0,
    spells: deserializeSpells(obj.spells),
    fuelGuide: obj.fuelGuide || 0,
    odGuide: obj.odGuide || 0,
    bell: deserializeBell(obj.bell), // v0.16: the Village Bell's ring and guide
    decor: Array.isArray(obj.decor) ? cleanDecor(obj.decor, buildings) : null, // v0.16 (null: GameState makes it)
    decorRegrow: obj.decorRegrow ? { t: obj.decorRegrow.t, n: obj.decorRegrow.n } : null, // v0.19.5 (null: a new timer)
    wallLevel: walls,
    decorSeed: validDecorSeed(obj.decorSeed) ? obj.decorSeed : null, // null: a save from before v0.9.1 (GameState makes one)
    // null = a save from before debut waves (GameState fills it in for its hall: waves.js legacyDebuted).
    starStreak: obj.streak || 0, // v0.19
    retired: validRetired(obj.retired) && obj.retired ? obj.retired : null, // v0.19.9
    debuted: Array.isArray(obj.debuted) ? obj.debuted.filter((k) => typeof k === 'string' && CONFIG.enemies[k]) : null,
    buildings,
    nextId: maxId + 1
  };
}

// ---------- content that was renamed or removed (v0.19.9, the scalability audit) ----------
// A save names its content by id (building types, spell kinds, decor kinds, research / Mastery / Overdrive types).
// RENAMED maps an old id to its new one, applied when a save loads; add an entry whenever content is renamed.
export const RENAMED = { building: {}, spell: {}, decor: {} };
// Anything a save names that this version doesn't have (removed content, or a typo in a hand-edited save) is set aside
// in the save's `retired` record instead of making the whole village unreadable: the rest of the village opens, and
// the retired entries are saved back as they were (never deleted), so a later version can bring them back.
const RETIRED_MAX = 50000; // characters of JSON: a sanity cap, far past anything real
const renamed = (map, id) => (typeof id === 'string' && Object.hasOwn(map, id) ? map[id] : id);

/** Rename old ids and set aside the content this version doesn't have (see above). Returns a new save object. */
export function retireUnknownContent(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.buildings)) return obj;
  const prev = obj.retired && typeof obj.retired === 'object' && !Array.isArray(obj.retired) ? obj.retired : {};
  const retired = { ...prev };
  const put = (field, item) => { retired[field] = [...(retired[field] || []), item]; };
  const out = { ...obj };
  out.buildings = [];
  for (const b of obj.buildings) {
    const type = b && typeof b === 'object' ? renamed(RENAMED.building, b.type) : null;
    if (type && BUILDING_TYPES.includes(type)) out.buildings.push(type === b.type ? b : { ...b, type });
    else if (b && typeof b === 'object' && typeof b.type === 'string') put('buildings', b);
    else out.buildings.push(b); // (not a building at all: left for validateSave to reject)
  }
  if (typeof obj.spells === 'string' && obj.spells) {
    const kinds = obj.spells.split(',').map((k) => renamed(RENAMED.spell, k));
    kinds.filter((k) => !isSpellKind(k)).forEach((k) => put('spells', k));
    out.spells = kinds.filter(isSpellKind).join(',');
  }
  if (Array.isArray(obj.decor)) {
    out.decor = [];
    for (const d of obj.decor) {
      const kind = d && typeof d === 'object' ? renamed(RENAMED.decor, d.kind) : null;
      if (kind && decorKind(kind)) out.decor.push(kind === d.kind ? d : { ...d, kind });
      else if (d && typeof d === 'object' && typeof d.kind === 'string') put('decor', d);
      else out.decor.push(d);
    }
  }
  // Per-type records: a type the game no longer has (or that lost research, merging or Overdrive) is set aside.
  for (const [field, keep] of [['research', hasAbilities], ['mastery', isMergeable], ['masteryPath', isMergeable], ['overdrive', isTrack]]) {
    const rec = obj[field];
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
    const kept = {};
    for (const [t, v] of Object.entries(rec)) {
      const type = renamed(RENAMED.building, t);
      if (keep(type)) kept[type] = v;
      else retired[field] = { ...(retired[field] || {}), [t]: v };
    }
    out[field] = kept;
  }
  if (Object.keys(retired).length) out.retired = retired;
  return out;
}

/** A save's `retired` record: missing, or a plain object of reasonable size. */
export function validRetired(v) {
  if (v === undefined) return true;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  try { return JSON.stringify(v).length <= RETIRED_MAX; } catch { return false; }
}

/** JSON text -> { status: 'none' | 'ok' | 'invalid', data }. Never throws. */
export function parseSave(text) {
  if (text === null || text === undefined || text === '') return { status: 'none', data: null };
  let obj;
  try { obj = JSON.parse(text); } catch { return { status: 'invalid', data: null }; }
  if (obj && typeof obj === 'object' && obj.version === 1 && Number.isInteger(obj.tutorialStep)) obj = migrateV1(obj);
  if (obj && typeof obj === 'object' && obj.version === 2) obj = migrateV2(obj);
  if (obj && typeof obj === 'object' && obj.version === 3) obj = migrateV3(obj);
  if (obj && typeof obj === 'object' && obj.version === 4) obj = migrateV4(obj);
  if (obj && typeof obj === 'object' && obj.version === 5) obj = migrateV5(obj);
  if (obj && typeof obj === 'object' && obj.version === 6) obj = migrateV6(obj);
  if (obj && typeof obj === 'object' && obj.version === 7) obj = migrateV7(obj);
  if (obj && typeof obj === 'object' && obj.version === 8) obj = migrateV8(obj);
  if (obj && typeof obj === 'object' && (obj.grid === undefined || obj.grid === GRID_40.size)) obj = migrateGrid(obj);
  // v0.16 (after the grid moves, so the bell and decor land on today's grid): the Village Bell's ruin and the decor.
  if (obj && typeof obj === 'object' && obj.version === 9) obj = migrateV9(obj);
  if (obj && typeof obj === 'object' && obj.version === 10) obj = migrateV10(obj); // v0.16.1: the bell's 10 levels
  if (obj && obj.version === 11) obj = migrateV11(obj);
  if (obj && typeof obj === 'object' && obj.version === 12) obj = migrateV12(obj); // v0.18: `paid` from v0.17's prices
  if (obj && typeof obj === 'object' && obj.version === 13) obj = migrateV13(obj); // v0.18: 10 lab levels, 12 station levels
  if (obj && typeof obj === 'object' && obj.version === 14) obj = migrateV14(obj); // v0.19: Brr Brr Patapim is a boss
  if (obj && typeof obj === 'object' && obj.version === 15) obj = migrateV15(obj); // v0.19.5: Small Rocks in the decor
  if (obj && typeof obj === 'object' && obj.version === 16) obj = migrateV16(obj); // v0.22.1: the Sniper Tower's 10 levels
  if (obj && typeof obj === 'object' && obj.version === 17) obj = migrateV17(obj); // v0.22.3: Lirili Larila is a boss
  if (obj && typeof obj === 'object' && obj.version === 18) obj = migrateV18(obj); // v0.24: Rah 10 levels, Fuel Station 10
  // A planned wave from an entrance the map no longer has (v0.9.1 dropped the left waterfall): plan it again on load.
  if (obj && typeof obj === 'object' && obj.wavePlan && Array.isArray(obj.wavePlan.paths) && !obj.wavePlan.paths.every((x) => PATHS.includes(x))) obj = { ...obj, wavePlan: null };
  obj = retireUnknownContent(obj); // v0.19.9: renamed and removed content (see RENAMED)
  if (!validateSave(obj)) return { status: 'invalid', data: null };
  return { status: 'ok', data: obj };
}

/**
 * A save made by a newer version of the game than this one (its `version` is past SAVE_VERSION): it can't be read
 * here, but an update can. `save`: the parsed object, or its JSON text. Never throws.
 */
export function isNewerSave(save) {
  let obj = save;
  if (typeof save === 'string') { try { obj = JSON.parse(save); } catch { return false; } }
  return !!obj && typeof obj === 'object' && Number.isInteger(obj.version) && obj.version > SAVE_VERSION;
}

export function readKey(storage, key) {
  try { return storage ? storage.getItem(key) : null; } catch { return null; }
}

export function writeKey(storage, key, value) {
  try { if (!storage) return false; storage.setItem(key, value); return true; } catch { return false; }
}

export function removeKey(storage, key) {
  try { if (storage) storage.removeItem(key); return true; } catch { return false; }
}

/** Load and validate a save slot. */
export function loadGame(storage, key = SAVE_KEYS.save) {
  return parseSave(readKey(storage, key));
}

export function writeGame(storage, state, key = SAVE_KEYS.save) {
  return writeKey(storage, key, JSON.stringify(serializeGame(state)));
}

/** The save and checkpoint share the open village's pinned Storage. Only accept the exact boundary. */
export function matchingEndlessBase(storage, state) {
  const { data } = loadGame(storage, SAVE_KEYS.checkpoint);
  return data?.finaleBeaten && data.decorSeed === state.decorSeed && data.endless.start === state.endless.start
    && data.wavesCleared === state.endless.checkpoint && data.endless.checkpoint === data.wavesCleared ? data : null;
}

export function rewindEndless(storage, state) {
  const base = state.endlessBase || matchingEndlessBase(storage, state);
  if (!base || base.decorSeed !== state.decorSeed || base.wavesCleared !== state.endless.checkpoint || base.endless.start !== state.endless.start) return false;
  const restored = { ...base, savedAt: new Date().toISOString(), endless: { ...base.endless, best: state.endless.best } };
  return writeKey(storage, SAVE_KEYS.save, JSON.stringify(restored));
}

/** Retry after game over: copy the checkpoint into the save slot. Returns true if a checkpoint existed. */
export function restoreCheckpoint(storage) {
  const text = readKey(storage, SAVE_KEYS.checkpoint);
  if (!text) return false;
  return writeKey(storage, SAVE_KEYS.save, text);
}

/**
 * New Game clears the save and checkpoint (settings stay). The old ones are kept in the backup slots
 * first, so the previous village is never lost for good; restoreBackup() brings it back.
 */
export function deleteGame(storage) {
  const save = readKey(storage, SAVE_KEYS.save);
  const checkpoint = readKey(storage, SAVE_KEYS.checkpoint);
  if (save) writeKey(storage, SAVE_KEYS.backup, save);
  if (checkpoint) writeKey(storage, SAVE_KEYS.checkpointBackup, checkpoint);
  removeKey(storage, SAVE_KEYS.save);
  removeKey(storage, SAVE_KEYS.checkpoint);
}

/** Put the backed-up game (from the last New Game) back into the save slots. Returns true if there was one. */
export function restoreBackup(storage) {
  const save = readKey(storage, SAVE_KEYS.backup);
  if (!save) return false;
  writeKey(storage, SAVE_KEYS.save, save);
  const checkpoint = readKey(storage, SAVE_KEYS.checkpointBackup);
  if (checkpoint) writeKey(storage, SAVE_KEYS.checkpoint, checkpoint);
  return true;
}

/**
 * Music and SFX volume (0-1). Older settings stored one shared `volume`; it seeds both levels.
 */
export function loadSettings(storage) {
  try {
    const obj = JSON.parse(readKey(storage, SAVE_KEYS.settings) || 'null') || {};
    const level = (v, fallback) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : fallback);
    const legacy = level(obj.volume, null);
    return {
      music: level(obj.music, legacy ?? DEFAULT_SETTINGS.music),
      sfx: level(obj.sfx, legacy ?? DEFAULT_SETTINGS.sfx)
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage, settings) {
  const graphics = loadGraphicsSetting(storage); // kept: it's saved on its own (saveGraphicsSetting)
  return writeKey(storage, SAVE_KEYS.settings, JSON.stringify(withFast({ music: settings.music, sfx: settings.sfx, graphics }, loadWaveSpeed(storage))));
}

// The wave speed button (src/logic/fastForward.js) lives in the same settings object: `fast` is written only when
// sped up (true for 2x, as before v0.8.9; 4 for 4x), and kept by every other settings save.
const withFast = (obj, speed) => (speed === 4 ? { ...obj, fast: 4 } : speed > 1 ? { ...obj, fast: true } : obj);

/** The saved wave speed: 1, 2 or 4. */
export function loadWaveSpeed(storage) {
  try {
    const fast = JSON.parse(readKey(storage, SAVE_KEYS.settings) || 'null')?.fast;
    return fast === 4 ? 4 : fast === true ? 2 : 1;
  } catch {
    return 1;
  }
}

/** Is the saved wave speed above 1x? */
export const loadFastSetting = (storage) => loadWaveSpeed(storage) > 1;

/** Save the wave speed: 1, 2 or 4 (true = 2x, false = 1x). */
export function saveFastSetting(storage, fast) {
  const speed = fast === true ? 2 : fast === 4 || fast === 2 ? fast : 1;
  const { music, sfx } = loadSettings(storage);
  return writeKey(storage, SAVE_KEYS.settings, JSON.stringify(withFast({ music, sfx, graphics: loadGraphicsSetting(storage) }, speed)));
}

/** The pause menu's Tips switch (v0.18): true (the default) unless it was turned off on this device. */
export function loadTipsSetting(storage) {
  return readKey(storage, SAVE_KEYS.tips) !== '0';
}

export function saveTipsSetting(storage, on) {
  return writeKey(storage, SAVE_KEYS.tips, on ? '1' : '0');
}

/** Graphics quality saved with the settings (src/quality.js): 'auto' (the default), 'high' or 'low'. */
export const GRAPHICS_SETTINGS = ['auto', 'high', 'low'];

export function loadGraphicsSetting(storage) {
  try {
    const obj = JSON.parse(readKey(storage, SAVE_KEYS.settings) || 'null') || {};
    return GRAPHICS_SETTINGS.includes(obj.graphics) ? obj.graphics : 'auto';
  } catch {
    return 'auto';
  }
}

/** Save the graphics quality, keeping the volume levels. */
export function saveGraphicsSetting(storage, graphics) {
  const { music, sfx } = loadSettings(storage);
  const g = GRAPHICS_SETTINGS.includes(graphics) ? graphics : 'auto';
  return writeKey(storage, SAVE_KEYS.settings, JSON.stringify(withFast({ music, sfx, graphics: g }, loadWaveSpeed(storage))));
}
