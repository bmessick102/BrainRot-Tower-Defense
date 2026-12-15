// v0.18: Defense, Economy and Trap Capacity (buildings.js). The tables per hall are checked in townHalls.test.js.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import {
  BUILDING_TYPES, DEFENSE_TYPES, capacityGroupOf, capacityWeight, buildingWeight, capacityUsed, capacityFree, maxLevel,
  typeConfig, unlockTownHall
} from '../src/logic/buildings.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const CURVE = [225, 450, 900, 1800, 3600, 7200, 14400, 28800, 57600, 115200];

describe('capacity weights and groups', () => {
  it('the final weights (design section 2): every defense, the Mousetrap and the three economy buildings', () => {
    expect(CONFIG.capacity.weights).toEqual({
      cannon: 1, archer: 1, mortar: 1, wizard: 1, spear: 1, multiTurret: 1, firework: 2, ksi: 2, flock: 2, sniper: 2, boomerang: 2, ra: 3, catapult: 4,
      mousetrap: 1, mine: 1, shakeCollector: 1, house: 2
    });
    for (const t of DEFENSE_TYPES) expect(capacityGroupOf(t), t).toBe(t === 'mousetrap' ? 'trap' : 'defense');
    for (const t of ['mine', 'shakeCollector', 'house']) expect(capacityGroupOf(t), t).toBe('economy');
    for (const t of BUILDING_TYPES) if (!CONFIG.capacity.weights[t]) expect(capacityGroupOf(t), t).toBeNull();
  });

  it('levels never change a weight; a merged defense takes its weight twice', () => {
    const s = makeStateWithTownHall({ gold: 0 }, 20);
    const a = addBuilding(s, 'ra', 5, 5, 1), b = addBuilding(s, 'ra', 9, 5, 8);
    expect(buildingWeight(a)).toBe(buildingWeight(b));
    b.merged = true;
    expect(buildingWeight(b)).toBe(6);
    addBuilding(s, 'mine', 13, 5); addBuilding(s, 'house', 17, 5); addBuilding(s, 'mousetrap', 21, 5);
    expect(capacityUsed(s, 'defense')).toBe(9);
    expect(capacityUsed(s, 'economy')).toBe(3);
    expect(capacityUsed(s, 'trap')).toBe(1);
    expect(capacityFree(s, 'defense')).toBe(147 - 9);
  });
});

describe('defense prices by strength (design section 7)', () => {
  it("each defense pays its weight times one doubling curve (8 and 5 levels: the curve's top levels)", () => {
    for (const t of DEFENSE_TYPES) {
      if (t === 'mousetrap') continue; // (a trap: today's prices)
      const n = maxLevel(t), w = capacityWeight(t);
      expect(typeConfig(t).levels.map((l) => l.cost), t).toEqual(CURVE.slice(10 - n).map((c) => c * w));
      expect(CONFIG.merges[t] ? CONFIG.merges[t].cost.gold : null, t).toBe(CONFIG.merges[t] ? typeConfig(t).levels[n - 1].cost : null);
    }
  });

  it('the first Cannon costs 225 and the tutorial starts with enough to rebuild the hall and buy a Mine', () => {
    expect(typeConfig('cannon').levels[0].cost).toBe(225);
    expect(CONFIG.startingGold).toBeGreaterThanOrEqual(CONFIG.townHall.levels[0].upgradeCost + typeConfig('mine').levels[0].cost);
    expect(unlockTownHall('archer')).toBe(1);
  });
});
