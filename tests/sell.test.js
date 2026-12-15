// v0.18: selling (src/logic/sell.js). Capacity buildings only, whenever no enemies are on the map, for 50% of what was
// actually paid (`paid`, stamped on purchase, upgrade and merge; older saves from v0.17's prices).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { GameState } from '../src/state/GameState.js';
import { checkSell, sellRefund, sellBuilding, paidFor } from '../src/logic/sell.js';
import { capacityUsed, capacityFor, totalSpent, maxLevel, checkBuy, footprintDims } from '../src/logic/buildings.js';
import { getCapacity, spendGold } from '../src/logic/economy.js';
import { serializeGame, parseSave, migrateV12 } from '../src/logic/save.js';
import { V017_LEVEL_COSTS } from '../src/logic/legacyPrices.js';
import { mergeBuildings } from '../src/logic/merge.js';
import { MAP } from '../src/mapTiles.js';
import { canPlaceRect, isRectOnGrass } from '../src/logic/grid.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const noStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const [HC, HR] = MAP.townHallAnchor;

/** A fresh game past the tutorial at Village Hall `vh`, with plenty of Bitcoin. */
function game(vh = 5) {
  const gs = new GameState({ storage: noStorage, rng: () => 0.5 });
  gs.startNew();
  gs.skipTutorial();
  const hall = gs.buildings.find((b) => b.type === 'townHall');
  hall.level = vh;
  gs.gold = getCapacity(gs);
  return gs;
}
/** Put a building of `type` on the first free grass (with a tile of space) around the hall. */
function put(s, type, level = 1) {
  const { w, h } = footprintDims(type);
  for (let rad = 2; rad < 30; rad++) for (let dc = -rad; dc <= rad; dc++) for (let dr = -rad; dr <= rad; dr++) {
    const c = HC + dc * 2, r = HR + dr * 2;
    if (isRectOnGrass(c, r, w, h) && canPlaceRect(s.buildings, c - 1, r - 1, w + 2, h + 2).ok) return addBuilding(s, type, c, r, level);
  }
  throw new Error(`no room for ${type}`);
}
/** Buy and place one building of `type` near the hall; returns it. */
function buy(gs, type) {
  for (let dc = -12; dc <= 12; dc++) for (let dr = -12; dr <= 12; dr++) {
    const r = gs.placeNew(type, HC + dc * 2, HR + dr * 2);
    if (r.ok) return gs.getBuilding(r.id);
  }
  throw new Error(`no room for ${type}`);
}

describe('selling: what it gives back', () => {
  it('50% of each currency paid, rounded down; purchase and every upgrade are recorded', () => {
    const gs = game(5);
    const c = buy(gs, 'cannon');
    expect(c.paid).toEqual({ gold: 225, rp: 0 });
    expect(sellRefund(c)).toEqual({ gold: 112, rp: 0 });
    gs.gold = getCapacity(gs);
    expect(gs.upgradeBuilding(c.id).ok).toBe(true);
    expect(c.paid).toEqual({ gold: 225 + 450, rp: 0 });
    expect(paidFor(c).gold).toBe(totalSpent('cannon', 2));
    const before = gs.gold, used = capacityUsed(gs, 'defense');
    const r = gs.sellBuilding(c.id);
    expect(r).toMatchObject({ ok: true, refund: { gold: 337, rp: 0 } });
    expect(gs.gold).toBe(before + 337);
    expect(gs.getBuilding(c.id)).toBeNull();
    expect(capacityUsed(gs, 'defense')).toBe(used - 1); // its point is free again
  });

  it('a building with no record (made outside a purchase) refunds half its levels at today\'s prices', () => {
    const s = makeStateWithTownHall({ gold: 0, tutorialDone: true, tutorialStep: 99 }, 10);
    const b = addBuilding(s, 'ksi', 5, 5, 3);
    expect(sellRefund(b)).toEqual({ gold: Math.floor(totalSpent('ksi', 3) / 2), rp: 0 });
  });

  it('a merged defense sells whole: half of both copies and half of the merge fee (Bitcoin and Shakes)', () => {
    const s = makeStateWithTownHall({ gold: 1e6, researchPoints: 9000, tutorialDone: true, tutorialStep: 99 }, 10);
    s.capacity = 1e7;
    const top = maxLevel('cannon');
    const a = addBuilding(s, 'cannon', 13, 15, top), b = addBuilding(s, 'cannon', 21, 15, top);
    a.paid = { gold: 1000, rp: 0 }; b.paid = { gold: 3001, rp: 0 };
    expect(mergeBuildings(s, a.id, b.id).ok).toBe(true);
    const fee = CONFIG.merges.cannon.cost;
    expect(a.paid).toEqual({ gold: 4001 + fee.gold, rp: fee.rp });
    expect(sellRefund(a)).toEqual({ gold: Math.floor((4001 + fee.gold) / 2), rp: Math.floor(fee.rp / 2) });
    const used = capacityUsed(s, 'defense');
    expect(sellBuilding(s, a.id).ok).toBe(true);
    expect(capacityUsed(s, 'defense')).toBe(used - 2); // (a merged one takes 2 points)
  });
});

describe('selling: when and what', () => {
  it('between waves and during the countdown, never mid-wave; never during the guide', () => {
    const gs = game(5);
    const [m, c] = [buy(gs, 'mine'), buy(gs, 'cannon')];
    gs.startWave();
    expect(gs.wave.phase).toBe('countdown');
    expect(checkSell(gs, m).ok).toBe(true);
    gs.startWaveNow();
    gs.update(0.05);
    expect(gs.wave.phase).toBe('active');
    expect(gs.sellBuilding(c.id)).toMatchObject({ ok: false, reason: 'Not during a wave' });
    const t = makeStateWithTownHall({ gold: 0, tutorialStep: 5 }, 1);
    const mine = addBuilding(t, 'mine', 5, 5);
    expect(checkSell(t, mine)).toMatchObject({ ok: false, reason: 'Follow the guide first' });
  });

  it('capacity buildings only: no Storage, wall, hero, RV Lab or Village Hall', () => {
    const s = makeStateWithTownHall({ gold: 0, tutorialDone: true, tutorialStep: 99 }, 10);
    for (const type of ['storage', 'shakeStorage', 'wall', 'altar', 'rvlab', 'dj', 'fuelStation']) {
      expect(checkSell(s, addBuilding(s, type, 2 + s.buildings.length * 3, 40)).reason, type).toBe("Can't be sold");
    }
    expect(checkSell(s, s.buildings[0]).reason).toBe("Can't be sold"); // (the hall)
    for (const type of ['cannon', 'mousetrap', 'mine', 'shakeCollector', 'house']) {
      expect(checkSell(s, addBuilding(s, type, 2 + s.buildings.length * 3, 44)).ok, type).toBe(true);
    }
  });

  it('a refund past the storage cap is kept and can be spent; nothing more comes in until under (the window warns)', () => {
    const gs = game(5);
    const c = buy(gs, 'cannon');
    c.paid = { gold: 40000, rp: 0 };
    gs.gold = getCapacity(gs);
    expect(checkSell(gs, c).over.gold).toBe(20000);
    expect(gs.sellBuilding(c.id).ok).toBe(true);
    const cap = getCapacity(gs);
    expect(gs.gold).toBe(cap + 20000);
    expect(spendGold(gs, 5000)).toBe(true);
    expect(gs.gold).toBe(cap + 15000); // (spending doesn't cut it to the cap)
  });

  it('Retry after a countdown sale brings the building back (the countdown checkpoint)', () => {
    const store = new Map();
    const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    const gs = new GameState({ storage, rng: () => 0.5 });
    gs.startNew();
    gs.skipTutorial();
    gs.buildings.find((b) => b.type === 'townHall').level = 5;
    gs.gold = getCapacity(gs);
    const c = buy(gs, 'cannon');
    gs.save();
    gs.startWave();
    expect(gs.sellBuilding(c.id).ok).toBe(true);
    const checkpoint = parseSave(storage.getItem('ibtd.checkpoint'));
    expect(checkpoint.status).toBe('ok');
    expect(checkpoint.data.buildings.some((b) => b.id === c.id)).toBe(true);
  });
});

describe('save version 13: `paid` for older villages', () => {
  it('stamps every capacity building from v0.17 prices (merged: both copies plus the old fee); other buildings get none', () => {
    const s = makeStateWithTownHall({ gold: 0, tutorialDone: true, tutorialStep: 99 }, 20);
    put(s, 'cannon', 10);
    const merged = put(s, 'ra', 8);
    merged.merged = true;
    put(s, 'mine', 4);
    put(s, 'storage', 4);
    const v12 = serializeGame(s);
    v12.version = 12;
    for (const b of v12.buildings) delete b.paid;
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    const out = migrateV12(v12);
    const by = (t) => out.buildings.find((b) => b.type === t);
    expect(by('cannon').paid).toEqual({ gold: sum(V017_LEVEL_COSTS.cannon), rp: 0 }); // 153,450 (today: 230,175)
    expect(by('cannon').paid.gold).toBe(153450);
    expect(by('ra').paid).toEqual({ gold: sum(V017_LEVEL_COSTS.ra) * 2 + 50000, rp: CONFIG.merges.ra.cost.rp });
    expect(by('mine').paid).toEqual({ gold: 150 + 300 + 600 + 1200, rp: 0 }); // (v0.22.5: the Mine's old Bitcoin prices, frozen in legacyPrices.js, now its upgrades cost Shakes)
    expect(by('storage').paid).toBeUndefined();
    const loaded = parseSave(JSON.stringify(v12));
    expect(loaded.status).toBe('ok');
    expect(loaded.data.buildings.find((b) => b.type === 'cannon').paid.gold).toBe(153450);
  });

  it('the tutorial steps from the old Step 8 move up one; earlier ones stay', () => {
    const s = makeStateWithTownHall({ gold: 0 }, 1);
    const v12 = { ...serializeGame(s), version: 12 };
    expect(migrateV12({ ...v12, tutorialStep: 7 }).tutorialStep).toBe(7);
    expect(migrateV12({ ...v12, tutorialStep: 8 }).tutorialStep).toBe(9);
    expect(migrateV12({ ...v12, tutorialStep: 10, tutorialDone: true }).tutorialStep).toBe(11);
  });

  it('a village over the new capacities loads with every building', () => {
    const s = makeStateWithTownHall({ gold: 0, tutorialDone: true, tutorialStep: 99 }, 4);
    for (let i = 0; i < 12; i++) put(s, 'multiTurret', 4);
    for (let i = 0; i < 3; i++) put(s, 'cannon', 4);
    for (let i = 0; i < 2; i++) put(s, 'archer', 4);
    const v12 = { ...serializeGame(s), version: 12 };
    const loaded = parseSave(JSON.stringify(v12));
    expect(loaded.status).toBe('ok');
    expect(loaded.data.buildings.filter((b) => b.type === 'multiTurret')).toHaveLength(12);
    const gs = new GameState({ storage: noStorage });
    gs.loadFromSave(loaded.data);
    expect(capacityUsed(gs, 'defense')).toBe(17);
    expect(capacityUsed(gs, 'defense')).toBeGreaterThan(capacityFor('defense', 4)); // (16: one over)
    expect(checkBuy(gs, 'cannon')).toMatchObject({ ok: false, reason: 'Defense Capacity full' });
  });
});
