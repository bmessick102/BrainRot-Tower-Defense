// v0.24 (Brady): a player's aura or spell reaches a building only when at least half its footprint is inside the circle
// (src/logic/coverage.js, CONFIG.rules.auraCoverage). Walls still count any part; enemy effects keep their own rules.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { coverageShare, auraCovers, auraCoversFrom } from '../src/logic/coverage.js';
import { buildingsInDjRange } from '../src/logic/dj.js';
import { buildingsIn } from '../src/logic/spells.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const box = (col, row, size = 2, type = 'cannon') => ({ type, col, row, size });

describe('coverageShare', () => {
  it('is 1 fully inside, 0 fully outside, and about half when the center sits on the ring', () => {
    expect(coverageShare(box(0, 0), 1, 1, 5)).toBe(1);
    expect(coverageShare(box(10, 0), 1, 1, 3)).toBe(0);
    // Center (11, 1) exactly 10 tiles from (1, 1): half of a 2x2 sits inside a big circle's edge.
    const half = coverageShare(box(10, 0), 1, 1, 10);
    expect(half).toBeGreaterThan(0.4);
    expect(half).toBeLessThan(0.6);
  });

  it('grows as the circle grows (no jumps back)', () => {
    let last = 0;
    for (let r = 0; r <= 14; r += 0.25) {
      const s = coverageShare(box(8, 3), 0, 0, r);
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
    expect(last).toBe(1);
  });

  it('handles 1x1, 2x2 and the 3x3 hall', () => {
    expect(coverageShare(box(0, 0, 1), 0.5, 0.5, 0.6)).toBe(1);
    expect(coverageShare(box(0, 0, 3, 'townHall'), 1.5, 1.5, 1)).toBeGreaterThan(0.2);
  });
});

describe('auraCovers', () => {
  it('uses the configured threshold: a building with a corner inside is out, one mostly inside is in', () => {
    expect(CONFIG.rules.auraCoverage).toBe(0.5);
    // A corner just inside: touches, but far less than half.
    expect(auraCovers(box(4, 4), 0, 0, 6)).toBe(false);
    expect(auraCovers(box(4, 4), 0, 0, 7.5)).toBe(true);
  });

  it('counts any part of a wall (segments can be long)', () => {
    const wall = { type: 'wall', col: 3, row: 0, w: 8, h: 1 };
    expect(coverageShare(wall, 0, 0.5, 4)).toBeLessThan(0.5);
    expect(auraCovers(wall, 0, 0.5, 4)).toBe(true);
  });

  it('measures from a source building center', () => {
    expect(auraCoversFrom(box(0, 0), box(2, 0), 2.5)).toBe(true);  // center 2 tiles off
    expect(auraCoversFrom(box(0, 0), box(2, 0), 2)).toBe(false);   // center right on the ring: a hair under half
    expect(auraCoversFrom(box(0, 0), box(4, 0), 2.5)).toBe(false);
  });
});

describe('the auras use it', () => {
  it('a DJ booth reaches only buildings mostly inside its range', () => {
    const s = makeStateWithTownHall({ tutorialDone: true }, 10);
    const dj = addBuilding(s, 'dj', 10, 10, 1);
    const range = 4.5; // DJ Level 1
    const inside = addBuilding(s, 'cannon', 13, 10, 1);   // center 3 tiles off
    const edge = addBuilding(s, 'cannon', 15, 10, 1);     // center 5 tiles off: only its near edge inside
    const list = buildingsInDjRange(dj, s.buildings);
    expect(list).toContain(inside);
    expect(list).not.toContain(edge);
    expect(range).toBeLessThan(5);
  });

  it('spells reach a building only when half of it is inside', () => {
    const s = makeStateWithTownHall({ tutorialDone: true }, 10);
    const a = addBuilding(s, 'cannon', 10, 10, 1), b = addBuilding(s, 'cannon', 14, 10, 1);
    const hit = buildingsIn(s, 11, 11, 3, { walls: false });
    expect(hit).toContain(a);
    expect(hit).not.toContain(b); // its near edge is 3 tiles off: touching, but not half
  });
});
