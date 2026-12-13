// Scalability audit stage 4: a perk tree may have fewer paths than three and a path fewer tiers than five. These tests
// swap the Cannon's tree for a smaller one (two paths of 3 and 2 tiers), then put the real one back.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ABILITIES, registerPerkTree, pathKeysOf, tierCountOf, maxTierOf, MAX_TIER } from '../src/abilityConfig.js';
import { checkResearch, canResearchFor, nextResearchTier, validResearch } from '../src/logic/abilities.js';
import { perkBars } from '../src/logic/perkStats.js';
import { createBuilding } from '../src/logic/buildings.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

let real;
beforeEach(() => {
  real = ABILITIES.cannon;
  registerPerkTree('cannon', {
    a: { name: real.a.name, tiers: real.a.tiers.slice(0, 3) },
    b: { name: real.b.name, tiers: real.b.tiers.slice(0, 2) }
  });
});
afterEach(() => { ABILITIES.cannon = real; });

const lab = () => {
  const s = makeStateWithTownHall({ gold: 1e7, researchPoints: 1e7 }, 15);
  addBuilding(s, 'rvlab', 5, 5, 10);
  return s;
};

describe('perk trees of any size (v0.19.9)', () => {
  it('the helpers read the tree it has', () => {
    expect(pathKeysOf('cannon')).toEqual(['a', 'b']);
    expect([tierCountOf('cannon', 'a'), tierCountOf('cannon', 'b'), tierCountOf('cannon', 'c')]).toEqual([3, 2, 0]);
    expect(maxTierOf('cannon')).toBe(3);
    // The shipped trees still have three paths of five.
    expect(pathKeysOf('archer')).toEqual(['a', 'b', 'c']);
    expect(maxTierOf('archer')).toBe(MAX_TIER);
  });

  it('research stops at the end of the chosen path', () => {
    const s = lab();
    expect(checkResearch(s, 'cannon', 'c')).toMatchObject({ ok: false, reason: 'No such path' });
    expect(checkResearch(s, 'cannon', 'b').ok).toBe(true);
    s.research = { cannon: ['b', 'b'] };
    expect(nextResearchTier(s, 'cannon')).toBe(null);
    expect(checkResearch(s, 'cannon', 'b').reason).toBe('Fully researched');
    expect(canResearchFor(s, 'cannon')).toBe(false);
    s.research = { cannon: ['a', 'a'] };
    expect(nextResearchTier(s, 'cannon')).toBe(3);
    expect(checkResearch(s, 'cannon', 'a')).toMatchObject({ ok: true, tier: 3 });
    s.research = { cannon: ['a', 'a', 'a'] };
    expect(checkResearch(s, 'cannon', 'a').reason).toBe('Fully researched');
  });

  it('a save only keeps picks the tree has room for', () => {
    expect(validResearch({ cannon: 'aaa' })).toBe(true);
    expect(validResearch({ cannon: 'aaaa' })).toBe(false);
    expect(validResearch({ cannon: 'bbb' })).toBe(false);
    expect(validResearch({ cannon: 'c' })).toBe(false);
    expect(validResearch({ archer: 'ccccc' })).toBe(true);
  });

  it('the stat bars measure up to the path\'s own last tier', () => {
    const s = lab();
    const sample = createBuilding(s, 'cannon', 20, 20, 1);
    s.research = { cannon: ['b'] };
    const rows = perkBars(s, sample, 'b');
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(Number.isFinite(r.value) && Number.isFinite(r.next) && Number.isFinite(r.max)).toBe(true);
  });

  it('a malformed tree fails loudly', () => {
    expect(() => registerPerkTree('mockTower', {})).toThrow(/at least one path/);
    expect(() => registerPerkTree('mockTower', { d: real.a })).toThrow(/unknown path d/);
    expect(() => registerPerkTree('mockTower', { a: { name: 'X', tiers: [...real.a.tiers, real.a.tiers[0]] } })).toThrow(/1-5 tiers/);
    expect(ABILITIES.mockTower).toBe(undefined);
  });
});
