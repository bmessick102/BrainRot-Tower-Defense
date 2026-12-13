// v0.21: the loading screen's lines (lore and tips taking turns) and the title menu hub's layout.
import { describe, it, expect } from 'vitest';
import { LOADING_LORE, LOADING_TIPS, pickLoadingLine } from '../src/loadingTips.js';
import { rowSlots, columnSlots, leagueProgress } from '../src/logic/menuLayout.js';
import { LEAGUES } from '../src/logic/leagues.js';

describe('v0.21 loading lines', () => {
  it('lore and tips follow the writing rules: short, no parentheses, Bitcoin not gold', () => {
    for (const line of [...LOADING_LORE, ...LOADING_TIPS]) {
      expect(/[()]/.test(line), line).toBe(false);
      expect(line.length, line).toBeLessThanOrEqual(230);
      expect(/\bgold\b/i.test(line), line).toBe(false);
    }
  });

  it('lore and tips take turns, and a line never repeats straight away', () => {
    expect(LOADING_LORE).toContain(pickLoadingLine(0));
    expect(LOADING_TIPS).toContain(pickLoadingLine(1));
    let prev = null;
    for (let i = 0; i < 40; i++) {
      const line = pickLoadingLine(i, prev);
      expect(line).not.toBe(prev);
      prev = line;
    }
  });
});

describe('v0.21 menu hub layout', () => {
  it('the row is symmetric around PLAY, its neighbours clear of it', () => {
    const r = rowSlots(2, 2, { cx: 640, clear: 172, step: 152 });
    expect(r.play).toBe(640);
    expect(r.left).toEqual([316, 468]);
    expect(r.right).toEqual([812, 964]);
    expect(rowSlots(1, 1).left).toEqual([468]);
    expect(rowSlots(0, 0)).toEqual({ play: 640, left: [], right: [] });
  });

  it('the column stacks down from its top', () => {
    expect(columnSlots(3, { top: 232, step: 116 })).toEqual([232, 348, 464]);
    expect(columnSlots(0)).toEqual([]);
  });

  it('the league bar runs from this league to the next, full at the top', () => {
    expect(leagueProgress(0)).toMatchObject({ league: null, frac: 0, text: 'Wave 0 / 5' });
    expect(leagueProgress(undefined).frac).toBe(0);
    const silver = LEAGUES.find((l) => l.key === 'silver'), gold = LEAGUES.find((l) => l.key === 'gold');
    const mid = leagueProgress((silver.minWave + gold.minWave) / 2);
    expect(mid.league).toBe(silver);
    expect(mid.next).toBe(gold);
    expect(mid.frac).toBeCloseTo(0.5);
    const top = leagueProgress(LEAGUES[LEAGUES.length - 1].minWave + 40);
    expect(top.next).toBeNull();
    expect(top.frac).toBe(1);
  });
});
