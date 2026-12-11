// v0.18 (Brady): the RV Lab has its own perk tree. Grant Money makes perks cheaper, Master Class makes Mastery cheaper
// (Shakes and Bitcoin), Health is health. The discounts come from the research, so a destroyed lab keeps them.
import { describe, it, expect } from 'vitest';
import { ABILITIES, ABILITY_COSTS, ECONOMY_ABILITY_TYPES } from '../src/abilityConfig.js';
import { checkResearch, labFx, perkPrice } from '../src/logic/abilities.js';
import { masteryTier, masteryPrice, checkMastery } from '../src/logic/merge.js';
import { maxHp } from '../src/logic/buildings.js';
import { syncAbilityPicks } from '../src/logic/abilities.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const lab = (s, level = 10) => addBuilding(s, 'rvlab', 30, 30, level);

describe('RV Lab perks', () => {
  it('has three paths of five tiers and sits right after the Village Hall in the Economy tab', () => {
    expect(Object.keys(ABILITIES.rvlab).sort()).toEqual(['a', 'b', 'c']);
    for (const p of ['a', 'b', 'c']) expect(ABILITIES.rvlab[p].tiers).toHaveLength(5);
    expect(ECONOMY_ABILITY_TYPES.slice(0, 2)).toEqual(['townHall', 'rvlab']);
  });

  it('Grant Money takes 5 / 10 / 15 / 20 / 30% off every perk', () => {
    const s = makeStateWithTownHall({ researchPoints: 0 }, 13);
    lab(s);
    s.freeResearchUsed = true; s.labFreeUsed = true;
    expect(perkPrice(s, 3)).toBe(ABILITY_COSTS.research[2]);
    const want = [5, 10, 15, 20, 30];
    for (let n = 1; n <= 5; n++) {
      s.research = { rvlab: Array(n).fill('a') };
      expect(labFx(s).researchDiscountPct).toBe(want[n - 1]);
      expect(perkPrice(s, 3)).toBe(Math.round(ABILITY_COSTS.research[2] * (1 - want[n - 1] / 100)));
    }
    const c = checkResearch(s, 'cannon', 'a', 1);
    if (c.cost) expect(c.cost).toBe(perkPrice(s, 1));
  });

  it('Master Class takes the same off both Mastery prices; a destroyed lab keeps it', () => {
    const s = makeStateWithTownHall({}, 13);
    const b = lab(s);
    s.research = { rvlab: ['b', 'b', 'b', 'b', 'b'] };
    const base = masteryTier('cannon', 2), p = masteryPrice(s, 'cannon', 2);
    expect(p.cost).toBe(Math.round(base.cost * 0.7));
    expect(p.goldCost).toBe(Math.round(base.goldCost * 0.7));
    b.destroyed = true;
    expect(masteryPrice(s, 'cannon', 2).cost).toBe(p.cost);
    const m = checkMastery(s, 'cannon', 1);
    if (m.cost !== null) expect(m.cost).toBe(masteryPrice(s, 'cannon', 1).cost);
  });

  it('Health raises the RV Lab\'s health', () => {
    const s = makeStateWithTownHall({}, 13);
    const b = lab(s);
    const before = maxHp(b);
    s.research = { rvlab: ['c', 'c', 'c', 'c', 'c'] };
    syncAbilityPicks(s);
    expect(maxHp(b)).toBe(Math.round(before * 1.72));
  });
});
