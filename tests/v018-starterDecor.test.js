// v0.18: the starter village's Locklair Tower (HALL + 4, -4) sat just inside the trees' keep-clear ring, so about 1 new
// village in 125 had a tree or grove under it when the tutorial was skipped. New villages keep every starter spot clear,
// and placing the starter village clears any blocking decor still under it (a village whose trees came from before).
import { describe, it, expect } from 'vitest';
import { GameState } from '../src/state/GameState.js';
import { decorBlockers } from '../src/logic/decor.js';
import { footprintsOverlap } from '../src/logic/grid.js';
import { STARTER_BASE } from '../src/logic/tutorial.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

describe('starter village and decor (v0.18)', () => {
  it('new villages never grow a tree or grove on a starter spot (600 villages)', () => {
    for (let i = 0; i < 600; i++) {
      const gs = new GameState({ storage: memoryStorage() });
      gs.startNew();
      const before = gs.decor.length;
      gs.skipTutorial();
      expect(gs.decor.length).toBe(before); // nothing had to be cleared
      const trees = decorBlockers(gs.decor);
      for (const b of gs.buildings) for (const t of trees) expect(footprintsOverlap(b, t)).toBe(false);
    }
  });

  it('decor already under a starter spot is cleared when the starter village is placed', () => {
    const gs = new GameState({ storage: memoryStorage() });
    gs.startNew();
    const archer = STARTER_BASE.find((s) => s.type === 'archer');
    gs.decor = [...gs.decor, { kind: 'tree', col: archer.col + 1, row: archer.row }];
    gs.skipTutorial();
    expect(gs.decor.some((d) => d.col === archer.col + 1 && d.row === archer.row)).toBe(false);
    const trees = decorBlockers(gs.decor);
    for (const b of gs.buildings) for (const t of trees) expect(footprintsOverlap(b, t)).toBe(false);
  });
});
