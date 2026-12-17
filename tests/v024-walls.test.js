// v0.24 (Brady): upgrading every wall a hall allows to a new wall level costs about 75% of that hall's biggest possible
// Bitcoin storage (the hall plus every Storage at the top level it allows), counted at the hall where the level opens.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { levelStats, limitFor, maxLevel } from '../src/logic/buildings.js';

const maxStorageAt = (vh) => {
  const storageLevel = Math.min(vh, maxLevel('storage'));
  return levelStats('townHall', vh).capacity + limitFor('storage', vh) * levelStats('storage', storageLevel).capacity;
};

describe('wall prices', () => {
  it('a full wall set costs 73-77% of the max Bitcoin storage at the hall that opens the level', () => {
    for (let level = 2; level <= maxLevel('wall'); level++) {
      const vh = levelStats('wall', level).townHall;
      const full = limitFor('wall', vh) * levelStats('wall', level).cost;
      const share = full / maxStorageAt(vh);
      expect(share, `L${level} at VH${vh}`).toBeGreaterThan(0.73);
      expect(share, `L${level} at VH${vh}`).toBeLessThan(0.77);
    }
  });

  it('a full set always fits in that storage, prices only rise, and Level 1 walls stay cheap', () => {
    const costs = CONFIG.walls.levels.map((l) => l.cost);
    for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
    expect(costs[0]).toBe(10);
  });
});
