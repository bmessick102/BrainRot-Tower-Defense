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

  it("the Tower of Rah's Level 10 is the old Level 8, and every level is stronger than the last", () => {
    expect(maxLevel('ra')).toBe(10);
    expect(levelStats('ra', 10)).toMatchObject({ hp: 2146, dps: 70 });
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
