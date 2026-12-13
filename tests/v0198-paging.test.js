// v0.19.8 (scalability audit, stage 1): every card grid pages through src/logic/paging.js, so any number of items
// lands on a page and nothing spills out of its window.
import { describe, it, expect } from 'vitest';
import { paginate, pageOf, pageOfIndex, gridSlot, gridRows, fitCount } from '../src/logic/paging.js';
import { readFileSync } from 'node:fs';

const COUNTS = [0, 1, 3, 7, 10, 11, 50, 100, 500, 1000];

describe('paginate', () => {
  it('shows every item exactly once across the pages, for any count', () => {
    for (const n of COUNTS) {
      for (const per of [1, 6, 10, 12]) {
        const { pages } = paginate(n, per);
        expect(pages).toBe(Math.max(1, Math.ceil(n / per)));
        const seen = [];
        for (let p = 0; p < pages; p++) {
          const r = paginate(n, per, p);
          expect(r.end - r.start).toBeLessThanOrEqual(per);
          for (let i = r.start; i < r.end; i++) seen.push(i);
        }
        expect(seen).toEqual([...Array(n).keys()]);
      }
    }
  });

  it('an empty list is one empty page; out-of-range and bad pages clamp', () => {
    expect(paginate(0, 10)).toMatchObject({ pages: 1, page: 0, start: 0, end: 0 });
    expect(paginate(25, 10, 99)).toMatchObject({ page: 2, start: 20, end: 25 });
    expect(paginate(25, 10, -4).page).toBe(0);
    expect(paginate(25, 10, NaN).page).toBe(0);
    expect(paginate(25, 0).perPage).toBe(1);
  });

  it('pageOf slices the items; the last page keeps its partial row', () => {
    const items = [...Array(23).keys()].map((i) => `item${i}`);
    const last = pageOf(items, 10, 2);
    expect(last.items).toEqual(['item20', 'item21', 'item22']);
    expect(pageOfIndex(22, 10)).toBe(2);
    expect(pageOfIndex(-1, 10)).toBe(0);
  });
});

describe('grid slots', () => {
  it('fills rows left to right, incomplete last row included', () => {
    expect([0, 1, 2, 3, 4].map((i) => gridSlot(i, 2))).toEqual([
      { col: 0, row: 0 }, { col: 1, row: 0 }, { col: 0, row: 1 }, { col: 1, row: 1 }, { col: 0, row: 2 }]);
    expect(gridRows(0, 3)).toBe(0);
    expect(gridRows(7, 3)).toBe(3);
    expect(gridRows(1000, 2)).toBe(500);
  });

  it('fitCount always fits at least one', () => {
    expect(fitCount(500, 120, 10)).toBe(3);
    expect(fitCount(10, 120, 10)).toBe(1);
  });
});

describe('windows page instead of spilling', () => {
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

  it('Achievements, Fuel Station, Profile stats, credits and What\'s New tabs use the shared paging', () => {
    expect(src('objects/AchievementsWindow.js')).toMatch(/pageOf\(ACHIEVEMENTS\.filter/);
    expect(src('objects/FuelStationWindow.js')).toMatch(/pageOf\(SPELL_KINDS/);
    expect(src('objects/ProfileWindow.js')).toMatch(/pageOf\(STATS/);
    expect(src('objects/SettingsWindow.js')).toMatch(/addPager\(/);
    expect(src('objects/PatchNotesWindow.js')).toMatch(/MAX_TABS/);
  });

  it('every pager is the shared component', () => {
    for (const f of ['scenes/HowToPlayScene.js', 'objects/PatchNotesWindow.js', 'objects/AchievementsWindow.js', 'objects/ProfileWindow.js']) {
      expect(src(f)).toMatch(/addPager\(/);
    }
  });
});
