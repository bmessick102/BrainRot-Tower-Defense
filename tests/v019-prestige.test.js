import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { prestigeFrom, prestigeBonusPct, prestigeMult, prestigeIconKey } from '../src/logic/prestige.js';
import { Session } from '../src/net/session.js';
import { GameState } from '../src/state/GameState.js';
import { mineProduction } from '../src/logic/economy.js';
import { serializeGame } from '../src/logic/save.js';

describe('v0.19 Prestige', () => {
  it('counts villages that beat the Final Siege, up to the cap', () => {
    expect(prestigeFrom([])).toBe(0);
    expect(prestigeFrom([{ finaleBeaten: true }, { finaleBeaten: false }, { finaleBeaten: true }])).toBe(2);
    expect(prestigeFrom(Array.from({ length: 9 }, () => ({ finaleBeaten: true })))).toBe(CONFIG.prestige.max);
    expect(CONFIG.prestige.max).toBe(5);
  });

  it('gives 5% Bitcoin and Shakes a level', () => {
    expect(prestigeBonusPct(0)).toBe(0);
    expect(prestigeBonusPct(2)).toBe(10);
    expect(prestigeBonusPct(9)).toBe(25);
    expect(prestigeMult({ prestige: 3 })).toBeCloseTo(1.15);
    expect(prestigeMult({})).toBe(1);
    expect(prestigeIconKey(1)).toBe('ui_prestige_1');
    expect(prestigeIconKey(7)).toBe('ui_prestige_5');
  });

  it('the account counts the village being played as it is now', () => {
    const s = Object.create(Session.prototype);
    s.bases = [{ id: 'a', save: { finaleBeaten: true } }, { id: 'b', save: JSON.stringify({ finaleBeaten: true }) }, { id: 'c', save: {} }];
    s.activeId = 'c';
    const gs = { finaleBeaten: false };
    expect(s.prestigeLevel(gs)).toBe(2);
    gs.finaleBeaten = true;
    expect(s.prestigeLevel(gs)).toBe(3);
    s.bases = [];
    expect(s.prestigeLevel(gs)).toBe(1);
  });

  it('raises mine income and is not saved with the village', () => {
    const gs = new GameState();
    const mine = gs.buildings.find((b) => b.type === 'mine') || { id: 'm', type: 'mine', level: 1, x: 0, y: 0 };
    const base = mineProduction(gs, mine);
    gs.prestige = 2;
    expect(mineProduction(gs, mine)).toBeCloseTo(base * 1.1);
    expect(serializeGame(gs).prestige).toBeUndefined();
  });
});
