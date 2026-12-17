import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { limitFor, checkBuy, checkUpgrade, upgradeCost, buildCost, totalSpent, maxLevel, buildableCount, BUILDING_TYPES, capacityGroupOf, capacityWeight, unlockTownHall } from '../src/logic/buildings.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';
import { artTier } from '../src/objects/BuildingView.js';

describe('buildings.js', () => {
  it('limits per town hall level match config (fixed types) or what the capacity holds (capacity types, v0.18)', () => {
    for (const type of BUILDING_TYPES) {
      const g = capacityGroupOf(type);
      for (let th = 1; th <= CONFIG.rules.maxTownHallLevel; th++) {
        const want = g ? (th >= unlockTownHall(type) ? Math.floor(CONFIG.capacity[g][th - 1] / capacityWeight(type)) : 0) : CONFIG.limits[type][th - 1];
        expect(limitFor(type, th), `${type} VH${th}`).toBe(want);
      }
    }
  });

  it('enforces the capacity and fixed limits when buying', () => {
    const state = makeStateWithTownHall({ gold: 500 }); // VH1: 3 Economy Capacity
    expect(checkBuy(state, 'mine').ok).toBe(true);
    addBuilding(state, 'house', 13, 15); // 2 points
    expect(checkBuy(state, 'mine').ok).toBe(true);
    addBuilding(state, 'mine', 17, 15);
    expect(checkBuy(state, 'mine')).toMatchObject({ ok: false, reason: 'Economy Capacity full' });
    addBuilding(state, 'storage', 21, 15);
    expect(checkBuy(state, 'storage')).toEqual({ ok: false, reason: 'Limit reached' });
  });

  it('locks buildings until their town hall level', () => {
    const state = makeStateWithTownHall({ gold: 5000 });
    expect(checkBuy(state, 'archer').ok).toBe(true); // (v0.18: the Locklair Tower opens at VH1, the day-1 choice)
    expect(checkBuy(state, 'mortar')).toEqual({ ok: false, reason: 'Requires VH2' });
    expect(checkBuy(state, 'wizard')).toEqual({ ok: false, reason: 'Requires VH7' });
  });

  it('explains missing Bitcoin', () => {
    const state = makeStateWithTownHall({ gold: 50 });
    expect(checkBuy(state, 'mine')).toEqual({ ok: false, reason: 'Need 100 more Bitcoin' });
  });

  it('reads shop and upgrade prices from config', () => {
    expect(buildCost('cannon')).toBe(CONFIG.defenses.cannon.levels[0].cost);
    expect(upgradeCost('cannon', 1)).toBe(CONFIG.defenses.cannon.levels[1].cost);
    expect(upgradeCost('townHall', 1)).toBe(CONFIG.townHall.levels[1].upgradeCost);
    const m = CONFIG.mine.levels;
    expect(totalSpent('mine', 3)).toBe(m[0].cost); // (Bitcoin only: v0.22.5's Mine upgrades cost Shakes)
    expect([m[1].costCurrency, m[2].costCurrency]).toEqual(['rp', 'rp']);
  });

  it('blocks upgrades above the town hall level', () => {
    const state = makeStateWithTownHall({ gold: 99999 }, 2);
    const cannon = addBuilding(state, 'cannon', 13, 15, 1);
    expect(checkUpgrade(state, cannon).ok).toBe(true);
    cannon.level = 2;
    expect(checkUpgrade(state, cannon)).toMatchObject({ ok: false, reason: 'Requires VH3' });
  });

  it('has 10 levels (the Catapult 5, walls 10, the Tower of Rah 10 (v0.24), the RV Lab 10 and DJ Babyface 5 (v0.18), the Fuel Station 10 (v0.24), the four heroes, the Storage and Shake Storage 20) and blocks upgrades at the top level', () => {
    const max = CONFIG.rules.maxTownHallLevel;
    expect(max).toBe(20); // v0.8: Village Halls 12-15; v0.11: 16-20
    for (const type of BUILDING_TYPES) expect(maxLevel(type)).toBe({ townHall: 20, catapult: 5, wall: 10, rvlab: 10, dj: 5, bell: 10, altar: 20, queenAltar: 20, mageAltar: 20, caseoAltar: 20, storage: 20, shakeStorage: 20 }[type] ?? 10); // (v0.24: Rah 10, Fuel Station 10, Shake Storage 20)
    const s6 = makeStateWithTownHall({ gold: 9999999 }, max);
    const cat = addBuilding(s6, 'catapult', 8, 8, 5);
    expect(checkUpgrade(s6, cat)).toMatchObject({ ok: false, reason: 'Max level' });
    const state = makeStateWithTownHall({ gold: 9999999 }, max);
    const cannon = addBuilding(state, 'cannon', 13, 15, maxLevel('cannon'));
    expect(checkUpgrade(state, cannon)).toMatchObject({ ok: false, reason: 'Max level' });
    expect(checkUpgrade(state, state.buildings[0])).toMatchObject({ ok: false, reason: 'Max level' });
  });

  it('counts free capacity points, walls and buildings still allowed (shop badge)', () => {
    const state = makeStateWithTownHall({ gold: 0 });
    const points = CONFIG.capacity.defense[0] + CONFIG.capacity.economy[0] + CONFIG.capacity.trap[0];
    const th1 = points + Object.entries(CONFIG.limits).filter(([t]) => t !== 'townHall').reduce((n, [, l]) => n + l[0], 0);
    expect(buildableCount(state)).toBe(th1);
    addBuilding(state, 'mine', 13, 15);
    addBuilding(state, 'wall', 2, 8);
    expect(buildableCount(state)).toBe(th1 - 2);
    addBuilding(state, 'house', 17, 15); // (2 points)
    expect(buildableCount(state)).toBe(th1 - 4);
    state.buildings.pop();
    state.buildings[0].level = 2; // a Town Hall upgrade opens new slots
    expect(buildableCount(state)).toBeGreaterThan(th1 - 2);
  });

  it('a new picture every two levels (1-2 -> 1, 3-4 -> 2 ... 9-10 -> 5)', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(artTier)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });

  it('blocks upgrades only while enemies are on the field', () => {
    const state = makeStateWithTownHall({ gold: 99999 }, 2);
    const cannon = addBuilding(state, 'cannon', 13, 15, 1);
    state.wave.phase = 'countdown';
    expect(checkUpgrade(state, cannon).ok).toBe(true);
    expect(checkUpgrade(state, state.buildings[0]).ok).toBe(true);
    state.wave.phase = 'active';
    expect(checkUpgrade(state, cannon).reason).toBe('Not during a wave');
    expect(checkUpgrade(state, state.buildings[0]).reason).toBe('Not during a wave');
  });
});
