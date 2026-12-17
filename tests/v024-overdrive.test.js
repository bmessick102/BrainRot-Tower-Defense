// v0.24 (Brady): Overdrive needs a type's perk path finished and, for a type that merges, its Mastery too. It stays
// bought once per type and applies to every copy at any level.
import { describe, it, expect } from 'vitest';
import { overdriveOffer, overdriveTreesReason, purchaseOverdrive } from '../src/logic/overdrive.js';
import { maxTierOf } from '../src/abilityConfig.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const full = (type, path = 'a') => Array(maxTierOf(type)).fill(path);
const late = () => {
  const s = makeStateWithTownHall({ gold: 1e8, researchPoints: 1e6, finaleBeaten: true, overdrive: {}, research: {}, mastery: {} }, 20);
  s.save = () => {};
  s.emit = () => {};
  s.getBuilding = (id) => s.buildings.find((b) => b.id === id);
  return s;
};

describe('Overdrive gate', () => {
  it('a mergeable type needs its perks, then its Mastery', () => {
    const s = late();
    const c = addBuilding(s, 'cannon', 10, 10, 10);
    expect(overdriveOffer(s, c).reason).toBe('Finish its perks first');
    s.research.cannon = full('cannon');
    expect(overdriveOffer(s, c).reason).toBe('Finish its Mastery first');
    s.mastery.cannon = 4;
    expect(overdriveTreesReason(s, 'cannon')).toBe('Finish its Mastery first');
    s.mastery.cannon = 5;
    expect(overdriveOffer(s, c).reason).toBe('');
  });

  it('the Mousetrap cannot merge, so it needs its perks only', () => {
    const s = late();
    const m = addBuilding(s, 'mousetrap', 10, 10, 10);
    expect(overdriveOffer(s, m).reason).toBe('Finish its perks first');
    s.research.mousetrap = full('mousetrap', 'b');
    expect(overdriveOffer(s, m).reason).toBe('');
  });

  it('a bought level goes onto every copy of the type, whatever its level', () => {
    const s = late();
    s.research.mousetrap = full('mousetrap');
    const a = addBuilding(s, 'mousetrap', 10, 10, 10), low = addBuilding(s, 'mousetrap', 14, 10, 1);
    expect(purchaseOverdrive(s, a.id, 0)).toBe(true);
    expect([a.overdrive, low.overdrive]).toEqual([1, 1]);
  });
});
