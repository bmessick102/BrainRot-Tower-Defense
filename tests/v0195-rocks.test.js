// v0.19.5: Small Rocks (a new obstacle) and obstacles growing back every few minutes of play (src/logic/decor.js
// stepDecorRegrow, called by simulate.js while the day/night clock runs), save version 16 (src/logic/save.js migrateV15).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { PATHS } from '../src/gridConfig.js';
import { GameState } from '../src/state/GameState.js';
import { isGrass, canPlaceRect, footprintsOverlap } from '../src/logic/grid.js';
import { generateDecor, decorId, decorKind, withDecor, growDecor, stepDecorRegrow, validDecorList, validRegrow } from '../src/logic/decor.js';
import { createLayoutDraft, shiftLayout } from '../src/logic/layout.js';
import { serializeGame, parseSave, SAVE_VERSION } from '../src/logic/save.js';
import { startNextWave } from '../src/logic/dayNight.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

function village() {
  const gs = new GameState({ storage: memoryStorage() });
  gs.startNew();
  gs.skipTutorial();
  gs.tutorialDone = true; gs.tutorialStep = TUTORIAL_DONE_STEP;
  gs.townHall.level = 5;
  return gs;
}

const count = (list, k) => list.filter((d) => d.kind === k).length;

describe('Small Rocks', () => {
  it('a new village has 4-6 rocks; the trees, groves and fireflies of a seed are the same as before', () => {
    expect(CONFIG.decor.kinds.rocks).toMatchObject({ size: 1, count: [4, 6], removeCost: 150, shakes: 4, blocks: true });
    for (let seed = 1; seed <= 30; seed++) {
      const list = generateDecor(seed * 7919, []);
      expect(count(list, 'rocks')).toBeGreaterThanOrEqual(4);
      expect(count(list, 'rocks')).toBeLessThanOrEqual(6);
      // Rocks are placed last, so the older kinds land where they always did.
      expect(list.filter((d) => d.kind !== 'rocks')).toEqual(list.slice(0, list.length - count(list, 'rocks')));
    }
  });

  it('rocks block building ("Clear the rocks first") and come off for 150 Bitcoin, +4 Shakes', () => {
    const gs = village();
    gs.decor = [{ kind: 'rocks', col: 40, row: 20 }];
    gs.gold = 100000;
    expect(canPlaceRect(withDecor(gs), 39, 19, 2, 2)).toMatchObject({ ok: false, reason: 'Clear the rocks first' });
    expect(gs.placeNew('cannon', 39, 19).reason).toBe('Clear the rocks first');
    gs.decor.push({ kind: 'tree', col: 44, row: 20 });
    expect(gs.placeNew('cannon', 43, 19).reason).toBe('Clear the tree first');
    const draft = createLayoutDraft(gs);
    const near = gs.buildings.find((b) => b.type !== 'townHall');
    gs.decor.push({ kind: 'rocks', col: near.col + 1, row: near.row });
    gs.decor = gs.decor.filter((d) => !gs.buildings.some((b) => footprintsOverlap(b, { col: d.col, row: d.row, w: 1, h: 1 })) || d.col === near.col + 1);
    expect(['Clear the rocks first', 'Clear the tree first']).toContain(shiftLayout(gs, draft, 1, 0).reason);
    const L = gs.townHallLevel; // (v0.22.5: cost and Shakes x the Village Hall level)
    gs.gold = 1000 * L; gs.researchPoints = 0;
    expect(gs.removeDecor(decorId(gs.decor[0]))).toMatchObject({ ok: true, shakes: 4 * L });
    expect(gs.gold).toBe(1000 * L - 150 * L);
    expect(gs.researchPoints).toBe(4 * L);
  });

  it('save version 16: a save with rocks loads, and a version 15 save still loads', () => {
    expect(SAVE_VERSION).toBe(19); // (v0.22.1: the Sniper Tower's 10 levels; v0.22.3: Lirili Larila a boss; v0.24: Rah and Fuel Station levels)
    const gs = village();
    gs.decor.push({ kind: 'rocks', col: 40, row: 20 });
    const back = parseSave(JSON.stringify(serializeGame(gs)));
    expect(back.status).toBe('ok');
    expect(back.data.decor).toContainEqual({ kind: 'rocks', col: 40, row: 20 });
    const old = JSON.parse(JSON.stringify(serializeGame(gs)));
    old.version = 15;
    old.decor = old.decor.filter((d) => d.kind !== 'rocks');
    const v15 = parseSave(JSON.stringify(old));
    expect(v15.status).toBe('ok');
    expect(v15.data.version).toBe(SAVE_VERSION); // (migrated on through every later version)
    expect(validDecorList([{ kind: 'rocks', col: 3, row: 4 }])).toBe(true);
    expect(validDecorList([{ kind: 'boulder', col: 3, row: 4 }])).toBe(false);
  });
});

describe('obstacles grow back', () => {
  const EVERY = 300;

  it('one piece every 5 minutes of play, the same one for the same village and count', () => {
    expect(CONFIG.decor.regrow).toEqual({ everySeconds: EVERY, buildingGap: 1 });
    const a = village(), b = village();
    a.decor = []; b.decor = []; b.decorSeed = a.decorSeed; b.buildings = a.buildings;
    for (let i = 0; i < 1196; i++) expect(stepDecorRegrow(a, 0.25)).toBe(null); // 299 s
    expect(a.decor).toEqual([]);
    const grown = stepDecorRegrow(a, 1);
    expect(grown).not.toBe(null);
    expect(a.decor).toEqual([grown]);
    expect(a.decorRegrow).toEqual({ t: 0, n: 1 });
    expect(growDecor(b, 0)).toEqual(grown);
    expect(decorKind(grown.kind).blocks).toBe(true); // a tree, grove or rock: never fireflies
  });

  it('one due in a wave waits for the wave to end; with every kind full the timer waits, full', () => {
    const gs = village();
    gs.decor = [];
    expect(stepDecorRegrow(gs, EVERY + 50, true)).toBe(null);
    expect(gs.decorRegrow.t).toBe(EVERY);
    expect(stepDecorRegrow(gs, 0.1, false)).not.toBe(null);
    for (let n = 1; n < 40; n++) growDecor(gs, n);
    for (const k of ['tree', 'grove', 'rocks']) expect(gs.decor.filter((d) => d.kind === k).length).toBe(CONFIG.decor.kinds[k].count[1]);
    expect(gs.decor.filter((d) => d.kind === 'fireflies').length).toBe(0);
    gs.decorRegrow = { t: 0, n: 3 };
    expect(stepDecorRegrow(gs, EVERY, false)).toBe(null);
    expect(gs.decorRegrow.t).toBe(EVERY);
    gs.decor.splice(gs.decor.findIndex((d) => d.kind === 'tree'), 1); // one removed: the next step grows one
    expect(stepDecorRegrow(gs, 0.1, false)).not.toBe(null);
  });

  it('on free grass, a tile clear of buildings and walls, away from entrances, the hall and other decor', () => {
    for (let i = 0; i < 12; i++) {
      const gs = village();
      gs.decor = [];
      for (let n = 0; n < 30; n++) {
        const d = growDecor(gs, n);
        if (!d) continue;
        const size = decorKind(d.kind).size;
        const fp = { col: d.col, row: d.row, w: size, h: size };
        for (let c = d.col; c < d.col + size; c++) for (let r = d.row; r < d.row + size; r++) {
          expect(isGrass(c, r)).toBe(true);
          for (const p of Object.values(PATHS)) expect(Math.hypot(c + 0.5 - p.entrance[0], r + 0.5 - p.entrance[1])).toBeGreaterThanOrEqual(CONFIG.decor.entranceGap);
        }
        for (const bl of gs.buildings) {
          const w = bl.w ?? bl.size ?? 1, h = bl.h ?? bl.size ?? 1;
          expect(footprintsOverlap({ col: bl.col - 1, row: bl.row - 1, w: w + 2, h: h + 2 }, fp)).toBe(false);
        }
        for (const o of gs.decor) if (o !== d) expect(footprintsOverlap(fp, { col: o.col, row: o.row, w: decorKind(o.kind).size, h: decorKind(o.kind).size })).toBe(false);
      }
    }
  });

  it('in the game: the clock runs it, the scene hears "decorGrown", and the timer and piece are saved', () => {
    const gs = village();
    gs.decor = [];
    const seen = [];
    gs.on('decorGrown', (d) => seen.push(d));
    for (let i = 0; i < 3005; i++) gs.update(0.1);
    expect(seen.length).toBe(1);
    expect(gs.decor).toEqual([{ kind: seen[0].kind, col: seen[0].col, row: seen[0].row }]);
    expect(seen[0].size).toBe(decorKind(seen[0].kind).size);
    const back = parseSave(JSON.stringify(serializeGame(gs)));
    expect(back.status).toBe('ok');
    expect(back.data.decorRegrow.n).toBe(1);
    const again = new GameState({ storage: memoryStorage() });
    again.loadFromSave(back.data);
    expect(again.decorRegrow).toMatchObject({ n: 1 });
    expect(again.decor).toEqual(gs.decor);
    expect(validRegrow({ t: -1, n: 0 })).toBe(false);
    expect(validRegrow({ t: 5, n: 1.5 })).toBe(false);
    expect(validRegrow(undefined)).toBe(true);
  });

  it('the clock stops in the early tutorial, and so does the timer', () => {
    const gs = new GameState({ storage: memoryStorage() });
    gs.startNew();
    gs.decor = [];
    for (let i = 0; i < 3500; i++) gs.update(0.1);
    expect(gs.decor).toEqual([]);
  });
});
