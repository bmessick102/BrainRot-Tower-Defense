// v0.22.5 (Brady): Bitcoin Mine and Bitcoin Storage upgrades cost Shakes (building one still costs Bitcoin), and every
// economy building's levels stay affordable at the Village Hall that opens them, low halls included.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { V017_LEVEL_COSTS } from '../src/logic/legacyPrices.js';
import { buildCost, upgradeCurrency, maxLevel, levelStats, limitFor, checkUpgrade } from '../src/logic/buildings.js';
import { decorRemoval } from '../src/logic/decor.js';
import { shakeCapAt, firstHallFor, topLevelAt, makeStateWithTownHall, addBuilding } from './helpers.js';

/** The most Bitcoin a village can hold at Village Hall `vh`: the hall's own store plus every Bitcoin Storage at its top level there. */
const bitcoinCapAt = (vh) => {
  const n = limitFor('storage', vh), lvl = topLevelAt('storage', vh);
  return CONFIG.townHall.levels[vh - 1].capacity + (n && lvl ? n * levelStats('storage', lvl).capacity : 0);
};

describe('Bitcoin Mine and Storage upgrades cost Shakes', () => {
  it('building one costs Bitcoin; every upgrade costs Shakes, a tenth of the old Bitcoin price', () => {
    for (const type of ['mine', 'storage']) {
      expect(upgradeCurrency(type, 0)).toBe('gold');
      expect(buildCost(type)).toBe(CONFIG[type].levels[0].cost);
      for (let l = 2; l <= maxLevel(type); l++) expect(levelStats(type, l).costCurrency, `${type} ${l}`).toBe('rp');
    }
    CONFIG.mine.levels.forEach((l, i) => { if (i > 0) expect(l.cost).toBe(V017_LEVEL_COSTS.mine[i] / 10); });
  });

  it('every Mine and Storage level fits the Shake cap of the Village Hall that opens it', () => {
    for (const type of ['mine', 'storage']) {
      for (let l = 2; l <= maxLevel(type); l++) {
        const vh = firstHallFor(type, l);
        expect(levelStats(type, l).cost, `${type} ${l} at VH${vh}`).toBeLessThanOrEqual(shakeCapAt(vh));
      }
    }
  });

  it('every Shake Collector and Shake Storage level (Bitcoin) fits the Bitcoin cap of the hall that opens it', () => {
    for (const type of ['shakeCollector', 'shakeStorage']) {
      for (let l = 1; l <= maxLevel(type); l++) {
        const vh = firstHallFor(type, l);
        expect(levelStats(type, l).costCurrency || 'gold').toBe('gold');
        expect(levelStats(type, l).cost, `${type} ${l} at VH${vh}`).toBeLessThanOrEqual(bitcoinCapAt(vh));
      }
    }
  });

  it('at Village Halls 2-4 a village can really upgrade its Mine and Storage with the Shakes it can hold', () => {
    for (const vh of [2, 3, 4]) {
      const s = makeStateWithTownHall({ researchPoints: shakeCapAt(vh), gold: 0 }, vh);
      for (const type of ['mine', 'storage']) {
        const b = addBuilding(s, type, 30, 30, topLevelAt(type, vh) - 1);
        const c = checkUpgrade(s, b);
        expect(c, `${type} at VH${vh}`).toMatchObject({ ok: true, currency: 'rp' });
        s.buildings = s.buildings.filter((x) => x !== b);
      }
    }
  });
});

describe('removing obstacles scales with the Village Hall', () => {
  it('cost and Shakes are the base times the hall level', () => {
    for (const vh of [1, 5, 10]) {
      const s = makeStateWithTownHall({}, vh);
      expect(decorRemoval(s, 'tree')).toEqual({ cost: 100 * vh, shakes: 3 * vh });
      expect(decorRemoval(s, 'grove')).toEqual({ cost: 300 * vh, shakes: 8 * vh });
      expect(decorRemoval(s, 'rocks')).toEqual({ cost: 150 * vh, shakes: 4 * vh });
    }
  });
});
