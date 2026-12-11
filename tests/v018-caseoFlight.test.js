// Captain Case-O flies (v0.18): straight over buildings and walls, never pathing around them like the other heroes;
// knocked out over one, he drops onto open ground.
import { describe, it, expect } from 'vitest';
import { ensureCaseo, stepCaseo, damageCaseo } from '../src/logic/caseo.js';
import { heroStep } from '../src/logic/hero.js';
import { getNav } from '../src/logic/pathfinding.js';
import { MAP } from '../src/mapTiles.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

function village() {
  const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, clock: { phase: 'day', t: 0 } }, 15);
  const altar = addBuilding(s, 'caseoAltar', 10, 10, 10);
  return { s, altar, h: ensureCaseo(s) };
}
const tileAt = (s, x, y) => getNav(s).occ[Math.floor(y) * MAP.cols + Math.floor(x)];

describe('Captain Case-O flies', () => {
  it('goes straight over a wall line and a defense instead of around them', () => {
    const { s, altar, h } = village();
    for (let r = 0; r < MAP.rows; r++) addBuilding(s, 'wall', 15, r, 1);
    addBuilding(s, 'cannon', 17, 11, 1);
    h.x = 12.5; h.y = 12.5;
    const seen = new Set();
    let overSomething = false;
    for (let i = 0; i < 400 && Math.hypot(h.x - 21.5, h.y - 12.5) > 0.01; i++) {
      heroStep(s, h, 21.5, 12.5, 0.05, altar.id);
      expect(h.y).toBeCloseTo(12.5, 6); // a straight line: no detour
      const o = tileAt(s, h.x, h.y);
      if (o) seen.add(o.type);
      overSomething ||= !!h.overBuilding;
    }
    expect(h.x).toBeCloseTo(21.5, 2);
    expect([...seen].sort()).toEqual(['cannon', 'wall']);
    expect(overSomething).toBe(true);
    expect(h.overBuilding).toBe(false); // (landed past them on open ground)
  });

  it('flies out over a closed wall ring to shoot an enemy outside it', () => {
    const { s, h } = village();
    // (His pad is tiles 10-11; the ring hugs it. The enemy is 7.8 tiles out: inside his 8-tile guard, so he must fly past the wall to get it in his 5-tile reach.)
    for (let c = 9; c <= 12; c++) { addBuilding(s, 'wall', c, 9, 1); addBuilding(s, 'wall', c, 12, 1); }
    for (let r = 10; r <= 11; r++) { addBuilding(s, 'wall', 9, r, 1); addBuilding(s, 'wall', 12, r, 1); }
    s.wave = { ...s.wave, phase: 'active', number: 3, queues: {}, paths: [], bountyEarned: 0 };
    const e = addEnemy(s, 'tank', 18.8, 11, { hp: 1e9, maxHp: 1e9 });
    let farthest = 0;
    for (let t = 0; t < 20; t += 0.05) { e.x = 18.8; e.y = 11; stepCaseo(s, 0.05); farthest = Math.max(farthest, h.x); }
    expect(farthest).toBeGreaterThan(13); // (past the wall at column 12)
    expect(s.events.some((ev) => ev.name === 'caseoShot')).toBe(true);
  });

  it('knocked out over a building, he drops onto the nearest open tile', () => {
    const { s, h } = village();
    addBuilding(s, 'cannon', 14, 10, 1);
    h.x = 14.9; h.y = 10.9;
    expect(tileAt(s, h.x, h.y).type).toBe('cannon');
    damageCaseo(s, 1e12);
    expect(h.status).toBe('down');
    expect(tileAt(s, h.x, h.y)).toBeFalsy();
    expect(Math.hypot(h.x - 14.9, h.y - 10.9)).toBeLessThan(2);
  });
});
