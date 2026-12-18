// v0.24 (Brady): every defense has 5 or 10 levels, so perks unlock evenly. The Tower of Rah went 8 -> 10 (stretched, same
// top), the Fuel Station 12 -> 10 (spells on 1/3/5/7/9/10, the same top power) and the Shake Storage 16 -> 20.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { maxLevel, levelStats, DEFENSE_TYPES } from '../src/logic/buildings.js';
import { migrateV18, parseSave, RAH_V19, FUEL_V18_SHAKES, SAVE_VERSION } from '../src/logic/save.js';
import { levelPower } from '../src/logic/spells.js';
import { artTier } from '../src/objects/BuildingView.js';

describe('top levels', () => {
  it('every defense and the trap has 5 or 10 levels', () => {
    for (const t of DEFENSE_TYPES) expect([5, 10], t).toContain(maxLevel(t));
  });

  it("the Tower of Rah's Level 10 is the old Level 8 (its beam +35% in v0.24's balance), and every level is stronger than the last", () => {
    expect(maxLevel('ra')).toBe(10);
    expect(levelStats('ra', 10)).toMatchObject({ hp: 2146, dps: 94 }); // (70 x 1.35)
    for (let l = 2; l <= 10; l++) {
      expect(levelStats('ra', l).hp).toBeGreaterThan(levelStats('ra', l - 1).hp);
      expect(levelStats('ra', l).dps).toBeGreaterThan(levelStats('ra', l - 1).dps);
    }
    expect(CONFIG.merges.ra.cost.gold).toBe(levelStats('ra', 10).cost);
    expect([1, 2, 3, 6, 9, 10].map((l) => artTier(l, 'ra'))).toEqual([1, 1, 2, 3, 4, 4]);
  });

  it('the Fuel Station has 10 levels with the same top spell power', () => {
    expect(maxLevel('fuelStation')).toBe(10);
    expect(levelPower(10)).toBeCloseTo(1.72);
    expect(CONFIG.fuelStation.spells.lightning.level).toBe(10);
  });

  it('the Shake Storage has 20 levels, one per Village Hall, each holding more', () => {
    expect(maxLevel('shakeStorage')).toBe(20);
    for (let l = 2; l <= 20; l++) expect(levelStats('shakeStorage', l).capacity).toBeGreaterThan(levelStats('shakeStorage', l - 1).capacity);
    expect(artTier(20, 'shakeStorage')).toBe(8); // Levels 17-20 keep Level 16's picture
  });
});

describe('save 19 (migrateV18)', () => {
  const save = (buildings, rp = 100) => ({ version: 18, researchPoints: rp, buildings });

  it('moves Towers of Rah up the stretched levels; a merged Level 8 lands on 10', () => {
    expect(SAVE_VERSION).toBe(19);
    const out = migrateV18(save([1, 2, 3, 4, 5, 6, 7, 8].map((level) => ({ type: 'ra', level })).concat([{ type: 'ra', level: 8, merged: true }])));
    expect(out.version).toBe(19);
    expect(out.buildings.map((b) => b.level)).toEqual([1, 2, 4, 5, 6, 7, 9, 10, 10]);
    expect(out.buildings[8].merged).toBe(true);
    expect(RAH_V19[8]).toBe(10);
  });

  it('moves a Fuel Station at Level 11 or 12 to 10 and gives back the Shakes those levels cost, past the cap', () => {
    const at12 = migrateV18(save([{ type: 'fuelStation', level: 12 }], 100));
    expect(at12.buildings[0].level).toBe(10);
    expect(at12.researchPoints).toBe(100 + FUEL_V18_SHAKES[11] + FUEL_V18_SHAKES[12]);
    const at11 = migrateV18(save([{ type: 'fuelStation', level: 11 }], 0));
    expect(at11.researchPoints).toBe(FUEL_V18_SHAKES[11]);
    const at9 = migrateV18(save([{ type: 'fuelStation', level: 9 }], 50));
    expect(at9.buildings[0].level).toBe(9);
    expect(at9.researchPoints).toBe(50);
  });

  it('leaves everything else alone', () => {
    const before = save([{ type: 'cannon', level: 8 }, { type: 'shakeStorage', level: 16 }]);
    expect(migrateV18(before).buildings).toEqual(before.buildings);
  });

  it('a save that fails to parse stays invalid rather than crashing', () => {
    expect(parseSave('{"version":18,"buildings":"x"}').status).toBe('invalid');
  });
});

describe('perks by building level (v0.24, defenses and traps)', async () => {
  const { perkLevelFor, perkTiersAt, picksFor } = await import('../src/abilityConfig.js');
  it('10-level defenses: tiers at Levels 1/3/5/7/9; the Diddypult one a level; the Mousetrap too', () => {
    for (const t of DEFENSE_TYPES) {
      const want = maxLevel(t) === 10 ? [1, 3, 5, 7, 9] : [1, 2, 3, 4, 5];
      expect([1, 2, 3, 4, 5].map((n) => perkLevelFor(t, n)), t).toEqual(want);
    }
    expect(perkLevelFor('mousetrap', 3)).toBe(5);
  });
  it('other buildings use every tier at any level', () => {
    for (const t of ['mine', 'storage', 'dj', 'townHall', 'rvlab', 'fuelStation', 'altar']) expect(perkLevelFor(t, 5), t).toBe(1);
    expect(picksFor({ dj: ['a', 'a', 'a', 'a', 'a'] }, 'dj', 1)).toHaveLength(5);
  });
  it('a merged (max-level) building has every tier; the RV Lab view (no level) has every researched tier', () => {
    expect(perkTiersAt('cannon', maxLevel('cannon'), 5)).toBe(5);
    expect(picksFor({ cannon: ['c', 'c', 'c'] }, 'cannon')).toEqual(['c', 'c', 'c']);
    expect(picksFor({ cannon: ['c', 'c', 'c'] }, 'cannon', 4)).toEqual(['c', 'c']);
  });
});

describe('spell prices grow with the Fuel Station (v0.24)', async () => {
  const { brewCost, spellConfig } = await import('../src/logic/spells.js');
  const { makeStateWithTownHall, addBuilding } = await import('./helpers.js');
  it('a spell costs its base price x the station level\'s power, so Shakes per point of power stay the same', () => {
    const at = (level) => { const s = makeStateWithTownHall({ fuelGuide: 99 }, 13); addBuilding(s, 'fuelStation', 5, 5, level); return s; };
    expect(brewCost(at(1), 'heat')).toBe(spellConfig('heat').brewCost);
    expect(brewCost(at(10), 'heat')).toBe(Math.round(spellConfig('heat').brewCost * levelPower(10)));
    expect(brewCost(at(10), 'heat') / levelPower(10)).toBeCloseTo(brewCost(at(1), 'heat'), 0);
  });
});

describe('RV Lab levels (v0.24): odd levels open every other tree, even levels the lab\'s own', async () => {
  const { labLevelForTier, labMaxTier, checkResearch } = await import('../src/logic/abilities.js');
  const { makeStateWithTownHall, addBuilding } = await import('./helpers.js');
  it('every level from 1 to 10 opens a tier of one tree or the other', () => {
    expect([1, 2, 3, 4, 5].map((t) => labLevelForTier(t))).toEqual([1, 3, 5, 7, 9]);
    expect([1, 2, 3, 4, 5].map((t) => labLevelForTier(t, 'rvlab'))).toEqual([2, 4, 6, 8, 10]);
    for (let l = 2; l <= 10; l++) {
      const opens = labMaxTier(l) > labMaxTier(l - 1) || labMaxTier(l, 'rvlab') > labMaxTier(l - 1, 'rvlab');
      expect(opens, `lab level ${l}`).toBe(true);
    }
  });
  it('the lab\'s own Tier 1 waits for lab Level 2; a cannon\'s does not', () => {
    const s = makeStateWithTownHall({ researchPoints: 1e6, labGuideStep: 99 }, 10);
    addBuilding(s, 'rvlab', 5, 5, 1);
    expect(checkResearch(s, 'rvlab', 'a')).toMatchObject({ ok: false, reason: 'Needs RV Lab level 2' });
    expect(checkResearch(s, 'cannon', 'a').ok).toBe(true);
    s.buildings.find((b) => b.type === 'rvlab').level = 2;
    expect(checkResearch(s, 'rvlab', 'a').ok).toBe(true);
  });
});
