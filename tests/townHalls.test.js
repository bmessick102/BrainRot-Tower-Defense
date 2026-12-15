// Village Halls 1-20. v0.18: each hall opens defense types and raises Defense, Economy and Trap Capacity (every capacity
// building takes its weight in points); Storages, walls and the one-of buildings keep fixed caps. A village over a
// capacity keeps every building; it just can't build more in that group until it's under.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import {
  BUILDING_TYPES, DEFENSE_TYPES, limitFor, checkBuy, checkUpgrade, roomFor, overCap, buildableCount, hallUnlocks, maxLevel,
  upgradeCost, createBuilding, footprintDims, countOwned, CAPACITY_GROUPS, capacityGroupOf, capacityFor, capacityUsed,
  capacityWeight, unlockTownHall
} from '../src/logic/buildings.js';
import { canPlaceRect } from '../src/logic/grid.js';
import { serializeGame, validateSave } from '../src/logic/save.js';
import { waveComposition, scaledWaveComposition, waveStrength, themesAt, debutKindsAt, nextWaveComposition } from '../src/logic/waves.js';
import { ENEMY_KINDS, hallWaveGrowth } from '../src/logic/enemies.js';
import { GameState } from '../src/state/GameState.js';
import { MAP } from '../src/mapTiles.js';
import { makeStateWithTownHall, legacyLimit } from './helpers.js';

const MAX = 20; // (v0.11: Village Halls 16-20)
const halls = Array.from({ length: MAX }, (_, i) => i + 1);
// Wave stages (rules.waveStages): 15, by wave number since v0.9.5 (they were the Village Halls before).
const STAGES = 15;
const stages = Array.from({ length: STAGES }, (_, i) => i + 1);

/** Put `n` buildings of `type` on free grass around the Village Hall (each with a tile of space around it). */
function place(s, type, n, level = 1) {
  const [hc, hr] = MAP.townHallAnchor;
  const { w, h } = footprintDims(type);
  for (let i = 0; i < n; i++) {
    let done = false;
    for (let rad = 2; rad < 40 && !done; rad++) {
      for (let dc = -rad; dc <= rad && !done; dc++) for (let dr = -rad; dr <= rad && !done; dr++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
        const c = hc + 1 + dc * 2, r = hr + 1 + dr * 2;
        if (canPlaceRect(s.buildings, c - 1, r - 1, w + 2, h + 2).ok) { s.buildings.push(createBuilding(s, type, c, r, level)); done = true; }
      }
    }
    if (!done) throw new Error(`no room for ${type}`);
  }
}

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

describe('Village Halls 1-20: capacities and caps', () => {
  it('Village Hall 20 is the top level; every per-hall table has 20 entries', () => {
    expect(CONFIG.rules.maxTownHallLevel).toBe(MAX);
    expect(maxLevel('townHall')).toBe(MAX);
    expect(CONFIG.townHall.levels).toHaveLength(MAX);
    expect(upgradeCost('townHall', MAX)).toBeNull();
    for (const t of Object.keys(CONFIG.limits)) expect(CONFIG.limits[t], t).toHaveLength(MAX);
    for (const g of CAPACITY_GROUPS) expect(CONFIG.capacity[g], g).toHaveLength(MAX);
    // Every building type is either a capacity building or has its own fixed cap.
    for (const t of BUILDING_TYPES) expect(!!capacityGroupOf(t) !== !!CONFIG.limits[t], t).toBe(true);
    expect(CONFIG.fuelStation.spellSlots).toHaveLength(MAX);
    expect(CONFIG.rules.bonusSlots).toBeUndefined(); // (Bonus Slots are gone)
    const s = makeStateWithTownHall({ gold: 1e9 }, MAX);
    expect(checkUpgrade(s, s.buildings[0])).toMatchObject({ ok: false, reason: 'Max level' });
  });

  it('the capacities and fixed caps per hall are exactly the agreed ones (v0.18 design, section 5)', () => {
    expect(CONFIG.capacity.defense).toEqual([2, 4, 11, 16, 22, 31, 37, 43, 49, 54, 67, 79, 90, 101, 111, 121, 129, 136, 142, 147]);
    expect(CONFIG.capacity.economy).toEqual([3, 4, 8, 9, 11, 12, 15, 16, 18, 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 32]);
    expect(CONFIG.capacity.trap).toEqual([0, 0, 0, 0, 0, 3, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 7, 7]);
    const one = Array(11).fill(1);
    const expected = {
      storage: [5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6], // v0.13.1: stays at 6 from VH11 (Levels 12-20 hold far more)
      shakeStorage: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],   // v0.14
      wall: [132, 144, 156, 168, 180, 192, 204, 216, 228, 240, 252],
      townHall: one, rvlab: one, dj: one, fuelStation: one, altar: one, queenAltar: one, mageAltar: one, bell: one,
      caseoAltar: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1] // v0.18: Captain Case-O from Village Hall 15
    };
    expect(Object.keys(expected).sort()).toEqual(Object.keys(CONFIG.limits).sort());
    for (const [t, caps] of Object.entries(expected)) expect([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((th) => limitFor(t, th)), t).toEqual(caps);
  });

  it('every hall raises Defense and Economy Capacity; Halls 11-20 add a steadily smaller share of Defense', () => {
    for (let th = 2; th <= MAX; th++) for (const g of ['defense', 'economy']) expect(capacityFor(g, th), `${g} VH${th}`).toBeGreaterThan(capacityFor(g, th - 1));
    const gains = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((th) => capacityFor('defense', th) - capacityFor('defense', th - 1));
    expect(gains).toEqual([13, 12, 11, 11, 10, 10, 8, 7, 6, 5]);
  });

  it("capacity is never below v0.17's maximum village at any hall, counted in the weights (so waves stay fair)", () => {
    for (let th = 1; th <= MAX; th++) {
      const used = { defense: 0, economy: 0, trap: 0 };
      for (const t of BUILDING_TYPES) { const g = capacityGroupOf(t); if (g) used[g] += capacityWeight(t) * legacyLimit(t, th); }
      // (Trap Capacity starts at VH6, where the Mousetrap now opens: before that v0.17 allowed a few.)
      for (const g of CAPACITY_GROUPS) if (g !== 'trap' || th >= unlockTownHall('mousetrap')) expect(capacityFor(g, th), `${g} VH${th}`).toBeGreaterThanOrEqual(used[g]);
      if (th === MAX) expect(used.defense).toBe(capacityFor('defense', MAX)); // (147: exactly today's VH20 defense set)
    }
  });

  it('what each new hall adds (hallUnlocks: the Village Hall panel lists it)', () => {
    const list = (th) => hallUnlocks(th).map((u) => (u.capacity ? `${u.capacity}+${u.add}` : u.isNew ? `new ${u.type}` : `${u.type}+${u.add}`));
    expect(list(2)).toEqual(['defense+2', 'economy+1', 'new mortar', 'fuelStation+1', 'wall+12']);
    expect(list(3)).toEqual(['defense+7', 'economy+4', 'new flock', 'new shakeCollector', 'storage+1', 'shakeStorage+1', 'wall+12']);
    expect(list(6)).toEqual(['defense+9', 'economy+1', 'trap+3', 'new mousetrap', 'dj+1', 'wall+12']);
    expect(list(14)).toEqual(['defense+11', 'economy+1', 'new catapult', 'wall+12']);
    expect(list(15)).toEqual(['defense+10', 'economy+1', 'caseoAltar+1', 'wall+12']); // (v0.18: Captain Case-O's pad)
    expect(hallUnlocks(21)).toEqual([]);
    expect(hallUnlocks(1)).toEqual([]);
    // Every non-hero hall from 2 to 14 opens something new (decision 13); hero halls open no defense.
    for (let th = 2; th <= 14; th++) if (![4, 8, 10].includes(th)) expect(hallUnlocks(th).some((u) => u.isNew), `VH${th}`).toBe(true);
    for (const th of [4, 8, 10, 15]) expect(DEFENSE_TYPES.filter((t) => unlockTownHall(t) === th), `VH${th}`).toEqual([]);
  });

  it('the unlock order: counters first, power late (v0.18 design, section 4)', () => {
    const at = Object.fromEntries(DEFENSE_TYPES.map((t) => [t, unlockTownHall(t)]));
    expect(at).toEqual({ cannon: 1, archer: 1, mortar: 2, flock: 3, firework: 5, mousetrap: 6, wizard: 7, spear: 9, multiTurret: 11, ksi: 12, ra: 13, catapult: 14, sniper: 13, boomerang: 16 }); // (v0.22: the Sniper Tower, before the Diddypult; v0.23: the Blade Tower)
    expect(DEFENSE_TYPES.map((t) => at[t])).toEqual([...DEFENSE_TYPES.map((t) => at[t])].sort((x, y) => x - y)); // (shop order = unlock order)
    expect(unlockTownHall('dj')).toBe(6);
  });

  it('caps never go down from one hall to the next', () => {
    for (const t of BUILDING_TYPES) for (let th = 2; th <= MAX; th++) expect(limitFor(t, th), `${t} VH${th}`).toBeGreaterThanOrEqual(limitFor(t, th - 1));
  });

  it("a Village Hall 20 village built to v0.17's limits fits on the map, with a tile of space between buildings", () => {
    const s = makeStateWithTownHall({ gold: 1e9, tutorialDone: true }, MAX);
    // Each building takes the first spot (row by row) whose footprint plus a one-tile margin is free grass.
    const pack = (type, n) => {
      const { w, h } = footprintDims(type);
      for (let r = 0; r < 60 && n > 0; r++) for (let c = 0; c < 60 && n > 0; c++) {
        if (canPlaceRect(s.buildings, c - 1, r - 1, w + 2, h + 2).ok) { s.buildings.push(createBuilding(s, type, c, r, 1)); n--; }
      }
      return n;
    };
    for (const t of BUILDING_TYPES) {
      if (t === 'townHall' || t === 'wall') continue;
      expect(pack(t, legacyLimit(t, MAX)), `no room for ${t}`).toBe(0);
    }
    for (const t of BUILDING_TYPES) if (t !== 'wall') expect(countOwned(s.buildings, t), t).toBe(legacyLimit(t, MAX));
    for (const g of CAPACITY_GROUPS) expect(overCap(s, g === 'trap' ? 'mousetrap' : g === 'defense' ? 'cannon' : 'mine'), g).toBe(0);
    // ...and its 252 walls still have room on what's left.
    let free = 0;
    for (let c = 0; c < 60; c++) for (let r = 0; r < 60; r++) if (canPlaceRect(s.buildings, c, r, 1, 1).ok) free++;
    expect(free).toBeGreaterThan(limitFor('wall', MAX) * 2);
  });

  it('the shop allows any mix that fits the Defense Capacity, then says what is missing', () => {
    const s = makeStateWithTownHall({ gold: 1e9, tutorialDone: true }, 13); // (90 points)
    place(s, 'ra', 29); // 87 points: 3 free
    expect(capacityUsed(s, 'defense')).toBe(87);
    expect(roomFor(s, 'ra')).toBe(1);
    expect(checkBuy(s, 'ra').ok).toBe(true);
    place(s, 'cannon', 1); // 88: 2 free
    expect(roomFor(s, 'ra')).toBe(0);
    expect(checkBuy(s, 'ra')).toMatchObject({ ok: false, reason: 'Needs 3 · 2 free' });
    expect(checkBuy(s, 'ksi').ok).toBe(true); // (weight 2 still fits)
    place(s, 'ksi', 1);
    expect(checkBuy(s, 'cannon')).toMatchObject({ ok: false, reason: 'Defense Capacity full' });
    expect(checkBuy(s, 'catapult')).toMatchObject({ ok: false, reason: 'Requires VH14' }); // (not open yet)
    expect(checkBuy(s, 'mine').ok).toBe(true); // (its own capacity)
  });
});

describe('Village Hall upgrades: cost, health, capacity', () => {
  const L = CONFIG.townHall.levels;
  // The most gold a village can hold at a hall: every storage it may build at the hall's level (a building can't go above
  // it; v0.13: Storages have 20 levels), plus the hall.
  const storageAt = (th) => CONFIG.storage.levels[Math.min(th, CONFIG.storage.levels.length) - 1].capacity;
  const maxGold = (th) => limitFor('storage', th) * storageAt(th) + L[th - 1].capacity;

  it('every level costs more, holds more and is tougher than the one before', () => {
    for (let th = 2; th <= MAX; th++) {
      expect(L[th - 1].upgradeCost).toBeGreaterThan(L[th - 2].upgradeCost);
      expect(L[th - 1].hp).toBeGreaterThan(L[th - 2].hp);
      expect(L[th - 1].capacity).toBeGreaterThan(L[th - 2].capacity);
    }
    expect(L.slice(10).map((l) => l.upgradeCost)).toEqual([250000, 400000, 460000, 520000, 590000, 650000, 720000, 780000, 850000, 920000]);
    expect(L.slice(10).map((l) => l.hp)).toEqual([11180, 13975, 17469, 21836, 27295, 34119, 42649, 53311, 66639, 83299]);
    expect(L.slice(10).map((l) => l.capacity)).toEqual([5000, 5500, 6000, 6500, 7000, 7500, 8000, 8500, 9000, 9500]);
  });

  it('each upgrade fits in the gold the hall before it can hold (Village Halls 11-20)', () => {
    for (let th = 11; th <= MAX; th++) expect(L[th - 1].upgradeCost, `VH${th}`).toBeLessThanOrEqual(maxGold(th - 1));
    // v0.13.1: and they keep up with the bigger Storages (at least 75% of that gold from Village Hall 12).
    for (let th = 12; th <= MAX; th++) expect(L[th - 1].upgradeCost, `VH${th}`).toBeGreaterThanOrEqual(0.75 * maxGold(th - 1));
  });
});

describe('a village over its Defense Capacity (v0.18 keeps every building, decision 14)', () => {
  // A Village Hall 11 village (67 points) with 23 Level 8 Towers of Rah (69 points): 2 over.
  function overVillage(th = 11) {
    const s = makeStateWithTownHall({ gold: 1e6, tutorialDone: true, tutorialStep: 99, wavesCleared: 40 }, th);
    s.capacity = 1e7;
    place(s, 'ra', 23, 8);
    place(s, 'storage', 6, 10);
    return s;
  }

  it('loads intact: the save is valid and every building comes back', () => {
    const save = serializeGame(overVillage());
    expect(validateSave(save)).toBe(true);
    const gs = new GameState({ storage: memoryStorage() });
    gs.loadFromSave(JSON.parse(JSON.stringify(save)));
    expect(countOwned(gs.buildings, 'ra')).toBe(23);
    expect(gs.buildings.filter((b) => b.type === 'ra').every((b) => b.level === 8 && !b.destroyed)).toBe(true);
    expect(gs.buildings.filter((b) => b.type !== 'bell')).toHaveLength(save.buildings.length); // (+ the Village Bell's ruin, v0.16)
  });

  it("can't build another defense until under capacity; upgrading, moving and the economy still work", () => {
    const save = serializeGame(overVillage());
    const gs = new GameState({ storage: memoryStorage() });
    gs.loadFromSave(JSON.parse(JSON.stringify(save)));
    gs.gold = 900000;
    expect(overCap(gs, 'ra')).toBe(2);
    expect(overCap(gs, 'cannon')).toBe(2); // (one Defense Capacity for every defense)
    expect(roomFor(gs, 'cannon')).toBe(0);
    expect(checkBuy(gs, 'cannon')).toMatchObject({ ok: false, reason: 'Defense Capacity full' });
    expect(checkBuy(gs, 'mine').ok).toBe(true);
    expect(buildableCount(gs)).toBeGreaterThanOrEqual(0);
    const ra = gs.buildings.find((b) => b.type === 'ra');
    ra.level = 7;
    expect(checkUpgrade(gs, ra).ok).toBe(true);
    expect(gs.upgradeBuilding(ra.id).ok).toBe(true);
    expect(ra.level).toBe(8);
    const [hc, hr] = MAP.townHallAnchor;
    let moved = false;
    for (let dc = -14; dc <= 14 && !moved; dc++) for (let dr = -14; dr <= 14 && !moved; dr++) moved = gs.moveBuilding(ra.id, hc + dc, hr + dr).ok;
    expect(moved).toBe(true);
    // Selling one brings it to 66 of 67: a Cannon fits, a F.L.O.C.K Tower (2 points) doesn't. (The Tower of Rah itself
    // opens at VH13 now: this village keeps its own, but the shop can't sell it more yet.)
    expect(gs.sellBuilding(ra.id).ok).toBe(true);
    expect(checkBuy(gs, 'cannon').ok).toBe(true);
    expect(checkBuy(gs, 'flock')).toMatchObject({ ok: false, reason: 'Needs 2 · 1 free' });
    expect(checkBuy(gs, 'ra')).toMatchObject({ ok: false, reason: 'Requires VH13' });
  });

  it('a higher hall raises the capacity: at Village Hall 15 (111 points) it is under again', () => {
    const s = overVillage(15);
    expect(validateSave(serializeGame(s))).toBe(true);
    expect(overCap(s, 'ra')).toBe(0);
    expect(checkBuy(s, 'ra').ok).toBe(true); // (open from VH13)
  });
});

describe('waves at Village Halls 12-15', () => {
  const strength = (c) => waveStrength(c) * c.hpMultiplier;

  it('every base wave is valid: whole counts, its entrances, a finite health multiplier', () => {
    for (const th of stages) {
      const c = waveComposition(th);
      for (const k of ENEMY_KINDS) expect(Number.isInteger(c[k] || 0) && (c[k] || 0) >= 0, `${k} VH${th}`).toBe(true);
      expect(Number.isFinite(c.hpMultiplier) && c.hpMultiplier > 0).toBe(true);
      expect(c.spawnPaths).toBe([1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 8, 8][th - 1]);
    }
  });

  it('each hall is tougher than the one before, gently past Village Hall 11 (topHallGrowth)', () => {
    for (let th = 2; th <= STAGES; th++) expect(strength(waveComposition(th)), `VH${th}`).toBeGreaterThan(strength(waveComposition(th - 1)));
    const G = CONFIG.rules.topHallGrowth;
    expect(G.from).toBe(12);
    for (let th = 12; th <= STAGES; th++) {
      const ratio = strength(waveComposition(th)) / strength(waveComposition(th - 1));
      expect(ratio, `VH${th}`).toBeGreaterThan(1.02);
      expect(ratio, `VH${th}`).toBeLessThan(1.15); // well under the x1.35 of Village Halls 6-11
    }
    // Village Halls up to 11 are what they were (the endless formula from the scripted Village Hall 5 wave).
    expect(hallWaveGrowth(5, 11)).toBeCloseTo(CONFIG.rules.endlessCountGrowth ** 6, 10);
    expect(hallWaveGrowth(5, 11, 'hp')).toBeCloseTo(CONFIG.rules.endlessHpGrowth ** 6, 10);
    expect(hallWaveGrowth(5, 15)).toBeCloseTo(CONFIG.rules.endlessCountGrowth ** 6 * G.count ** 4, 10);
    expect(hallWaveGrowth(11, 15, 'hp')).toBeCloseTo(G.hp ** 4, 10);
    expect(waveComposition(15).hpMultiplier).toBe(Math.round(waveComposition(11).hpMultiplier * G.hp ** 4 * 100) / 100);
  });

  it('no new enemies past wave stage 11 (wave 48): same themes and debut waves; higher stages are capped at 15', () => {
    const S = CONFIG.rules.waveStages;
    for (let st = 12; st <= STAGES; st++) {
      expect(themesAt(st)).toEqual(themesAt(11));
      expect(debutKindsAt(S[st - 1])).toEqual(debutKindsAt(S[10]));
    }
    expect(scaledWaveComposition(20, 1)).toEqual(scaledWaveComposition(15, 1));
  });

  it('late waves stay under the crowd cap (plain, themed and Boss Waves)', () => {
    for (const n of [1, 9, 10, 25, 50, 100, 200]) {
      const s = makeStateWithTownHall({ wavesCleared: n - 1, debuted: debutKindsAt(1000) }, 15);
      const c = nextWaveComposition(s);
      const troops = ENEMY_KINDS.filter((k) => !CONFIG.enemies[k].boss).reduce((a, k) => a + (c[k] || 0), 0);
      expect(troops).toBeLessThanOrEqual(CONFIG.rules.crowdCap.maxEnemies + 5);
      expect(Number.isFinite(c.hpMultiplier) && Number.isFinite(c.pack)).toBe(true);
    }
  });
});
