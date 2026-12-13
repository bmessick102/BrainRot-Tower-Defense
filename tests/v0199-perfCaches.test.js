// Scalability audit stage 5: the two hot-path caches must still notice every change they used to.
import { describe, it, expect } from 'vitest';
import { abilityFx, mergeFx, tierInfo } from '../src/logic/abilities.js';
import { getNav, navSignature } from '../src/logic/pathfinding.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const fxFor = (type, picks) => mergeFx(picks.map((p, i) => tierInfo(type, p, i + 1).fx));

describe('abilityFx cache (v0.19.9)', () => {
  it('follows new picks, picks changed in place, and a changed type', () => {
    const s = makeStateWithTownHall({}, 10);
    const b = addBuilding(s, 'cannon', 20, 20, 1);
    b.picks = ['a'];
    expect(abilityFx(b)).toEqual(fxFor('cannon', ['a']));
    b.picks.push('a');
    expect(abilityFx(b)).toEqual(fxFor('cannon', ['a', 'a']));
    b.picks[1] = 'b';
    expect(abilityFx(b)).toEqual(fxFor('cannon', ['a', 'b']));
    b.picks = ['c'];
    expect(abilityFx(b)).toEqual(fxFor('cannon', ['c']));
    const archer = { ...b, type: 'archer' };
    expect(abilityFx(archer)).toEqual(fxFor('archer', ['c']));
    expect(abilityFx(b)).toBe(abilityFx(b));
  });
});

describe('navigation cache (v0.19.9)', () => {
  it('is reused while nothing changes and rebuilt on every change the signature names', () => {
    const s = makeStateWithTownHall({}, 10);
    const b = addBuilding(s, 'cannon', 20, 20, 1);
    const first = getNav(s);
    expect(getNav(s)).toBe(first);
    expect(first.sig).toBe(navSignature(s));
    const changes = [
      () => { b.col += 1; }, () => { b.row += 1; }, () => { b.level += 1; }, () => { b.destroyed = true; },
      () => { b.destroyed = false; }, () => { addBuilding(s, 'archer', 26, 26, 1); }, () => { s.buildings.pop(); },
      () => { b.w = (b.w ?? b.size) + 1; }, () => { b.h = (b.h ?? b.size) + 1; }
    ];
    let last = getNav(s);
    for (const change of changes) {
      change();
      const next = getNav(s);
      expect(next).not.toBe(last);
      expect(next.sig).toBe(navSignature(s));
      expect(getNav(s)).toBe(next);
      last = next;
    }
  });
});
