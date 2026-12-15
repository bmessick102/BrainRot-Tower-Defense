// v0.16: trees, groves and fireflies (src/logic/decor.js) and save version 10 (src/logic/save.js migrateV9).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { PATHS } from '../src/gridConfig.js';
import { GameState } from '../src/state/GameState.js';
import { isGrass, canPlaceRect, footprintsOverlap, fpW, fpH } from '../src/logic/grid.js';
import { generateDecor, decorBlockers, decorId, cleanDecor, withDecor, decorKind } from '../src/logic/decor.js';
import { createLayoutDraft, checkDraftPlacement, shiftLayout, storeAll, checkLayout } from '../src/logic/layout.js';
import { serializeGame, parseSave, validateSave, SAVE_VERSION, migrateV9 } from '../src/logic/save.js';
import { getBell, bellRuinSpot } from '../src/logic/bell.js';
import { GRID_SIZE } from '../src/gridConfig.js';
import { isBellRuin, buildCost } from '../src/logic/buildings.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

const tiles = (d) => { const n = decorKind(d.kind).size, out = []; for (let c = d.col; c < d.col + n; c++) for (let r = d.row; r < d.row + n; r++) out.push([c, r]); return out; };

describe('decor placement', () => {
  it('6-10 trees, 3-5 groves and 4-6 firefly groups, on free grass, away from entrances and (new villages) the hall', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const gs = new GameState({ storage: memoryStorage() });
      gs.startNew();
      const list = generateDecor(seed * 7919, gs.buildings, { nearHall: true });
      const count = (k) => list.filter((d) => d.kind === k).length;
      expect(count('tree')).toBeGreaterThanOrEqual(6); expect(count('tree')).toBeLessThanOrEqual(10);
      expect(count('grove')).toBeGreaterThanOrEqual(3); expect(count('grove')).toBeLessThanOrEqual(5);
      expect(count('fireflies')).toBeGreaterThanOrEqual(4); expect(count('fireflies')).toBeLessThanOrEqual(6);
      const seen = new Set();
      for (const d of list) {
        for (const [c, r] of tiles(d)) {
          expect(isGrass(c, r)).toBe(true);
          expect(seen.has(`${c},${r}`)).toBe(false); // never on other decor
          seen.add(`${c},${r}`);
          for (const p of Object.values(PATHS)) expect(Math.hypot(c + 0.5 - p.entrance[0], r + 0.5 - p.entrance[1])).toBeGreaterThanOrEqual(CONFIG.decor.entranceGap);
          expect(Math.hypot(c + 0.5 - 26.5, r + 0.5 - 26.5)).toBeGreaterThanOrEqual(CONFIG.decor.hallGap);
        }
        for (const b of gs.buildings) expect(footprintsOverlap({ col: d.col, row: d.row, w: decorKind(d.kind).size, h: decorKind(d.kind).size }, b)).toBe(false);
      }
    }
  });

  it('the same seed gives the same decor; the skip-tutorial starter base never lands on it', () => {
    expect(generateDecor(99, [])).toEqual(generateDecor(99, []));
    for (let i = 0; i < 20; i++) {
      const gs = new GameState({ storage: memoryStorage() });
      gs.startNew();
      gs.skipTutorial();
      const trees = decorBlockers(gs.decor);
      for (const b of gs.buildings) for (const t of trees) expect(footprintsOverlap(b, t)).toBe(false);
      expect(validateSave(JSON.parse(JSON.stringify(serializeGame(gs))))).toBe(true);
    }
  });
});

describe('blocking and removal', () => {
  function village() {
    const gs = new GameState({ storage: memoryStorage() });
    gs.startNew();
    gs.townHall.level = 5;
    gs.tutorialDone = true; gs.tutorialStep = TUTORIAL_DONE_STEP;
    gs.decor = [{ kind: 'tree', col: 40, row: 20 }, { kind: 'grove', col: 40, row: 24 }, { kind: 'fireflies', col: 40, row: 30 }];
    gs.gold = 1000;
    return gs;
  }

  it('trees and groves block building ("Clear the tree first"); fireflies never do', () => {
    const gs = village();
    expect(canPlaceRect(withDecor(gs), 39, 19, 2, 2)).toMatchObject({ ok: false, reason: 'Clear the tree first' });
    expect(gs.placeNew('cannon', 39, 19)).toMatchObject({ ok: false, reason: 'Clear the tree first' });
    expect(gs.placeNew('cannon', 41, 25).reason).toBe('Clear the tree first');
    expect(gs.placeNew('cannon', 40, 30).ok).toBe(true); // on the fireflies: they hide under it
    const cannon = gs.buildings.find((b) => b.type === 'cannon');
    expect(gs.moveBuilding(cannon.id, 40, 19).reason).toBe('Clear the tree first');
    const draft = createLayoutDraft(gs);
    expect(checkDraftPlacement(gs, draft, cannon.id, 40, 24)).toMatchObject({ ok: false, reason: 'Clear the tree first' });
    // Shift: the whole layout can't slide onto a tree.
    gs.decor.push({ kind: 'tree', col: 42, row: 30 });
    expect(shiftLayout(gs, draft, 1, 0)).toMatchObject({ ok: false, reason: 'Clear the tree first' });
    storeAll(gs, draft);
    expect(checkLayout(gs, draft).ok).toBe(false);
  });

  it('remove a tree for 100 Bitcoin (+3 Shakes), a grove for 300 (+8), each x the Village Hall level (v0.22.5); fireflies stay; gone for good (saved)', () => {
    const gs = village();
    const L = gs.townHallLevel;
    gs.researchPoints = 0; gs.gold = 1000 * L;
    const tree = decorId(gs.decor[0]), grove = decorId(gs.decor[1]);
    expect(gs.removeDecor(decorId(gs.decor[2])).ok).toBe(false);
    gs.wave.phase = 'active';
    expect(gs.removeDecor(tree).reason).toBe('Between waves only');
    gs.wave.phase = 'idle';
    expect(gs.removeDecor(tree)).toMatchObject({ ok: true, shakes: 3 * L });
    expect(gs.gold).toBe(1000 * L - 100 * L);
    expect(gs.researchPoints).toBe(3 * L);
    gs.gold = 300 * L - 1;
    expect(gs.removeDecor(grove).ok).toBe(false);
    gs.gold = 300 * L;
    expect(gs.removeDecor(grove)).toMatchObject({ ok: true, shakes: 8 * L });
    expect(gs.gold).toBe(0);
    expect(gs.researchPoints).toBe(11 * L);
    expect(gs.placeNew('mine', 40, 20).reason).not.toBe('Clear the tree first');
    const back = new GameState({ storage: memoryStorage() });
    back.loadFromSave(parseSave(JSON.stringify(serializeGame(gs))).data);
    expect(back.decor).toEqual([{ kind: 'fireflies', col: 40, row: 30 }]);
    expect([CONFIG.decor.kinds.tree.removeCost, CONFIG.decor.kinds.grove.removeCost]).toEqual([100, 300]);
  });

  it("a saved list is cleaned, so a save never fails over its decor: trees under buildings and off the grass drop", () => {
    const blds = [{ type: 'cannon', col: 30, row: 30, w: 2, h: 2 }];
    expect(cleanDecor([{ kind: 'tree', col: 31, row: 31 }, { kind: 'fireflies', col: 30, row: 30 }, { kind: 'tree', col: 0, row: 0 }, { kind: 'tree', col: 35, row: 35 }], blds))
      .toEqual([{ kind: 'fireflies', col: 30, row: 30 }, { kind: 'tree', col: 35, row: 35 }]);
  });
});

describe('save version 10', () => {
  /** A real v0.15 (save version 9) save: today's format without the bell, its state or decor. */
  function v15Save() {
    const gs = new GameState({ storage: memoryStorage() });
    gs.startNew();
    gs.skipTutorial();
    gs.townHall.level = 6;
    gs.gold = 1234;
    gs.researchPoints = 77;
    gs.wavesCleared = 12;
    gs.research = { cannon: ['a', 'a'] };
    gs.decorSeed = 424242;
    const s = JSON.parse(JSON.stringify(serializeGame(gs)));
    s.version = 9;
    s.townHallLevel = 6;
    delete s.bell; delete s.decor;
    s.buildings = s.buildings.filter((b) => b.type !== 'bell');
    return s;
  }

  it('migrates a v0.15 save: the bell ruin at (25, 29), decor around what it built, everything else kept', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(10);
    const old = v15Save();
    const r = parseSave(JSON.stringify(old));
    expect(r.status).toBe('ok');
    const d = r.data;
    expect(d.version).toBe(SAVE_VERSION); // (then migrateV10)
    expect(d.buildings.find((b) => b.type === 'bell')).toMatchObject({ id: 'bell', level: 0, col: 25, row: 29 });
    expect(d.buildings.filter((b) => b.type !== 'bell').map(({ paid, ...b }) => b)).toEqual(old.buildings.map(({ paid, ...b }) => b)); // (`paid`: v0.18, restamped on load)
    expect(d.decor.length).toBeGreaterThanOrEqual(13);
    expect(d.decor).toEqual(generateDecor(424242, d.buildings.map((b) => ({ ...b, w: b.type === 'townHall' ? 3 : 2, h: b.type === 'townHall' ? 3 : 2 })).filter((b) => b.type !== 'bell').concat([{ type: 'bell', col: 25, row: 29, w: 2, h: 2 }])));
    for (const k of ['gold', 'researchPoints', 'wavesCleared', 'research', 'decorSeed', 'townHallLevel', 'clock']) expect(d[k]).toEqual(old[k]);
    const gs = new GameState({ storage: memoryStorage() });
    gs.loadFromSave(d);
    expect(getBell(gs).level).toBe(0);
    expect(gs.gold).toBe(1234);
    expect(gs.bell).toEqual({ cooldownT: 0, boostT: 0, guide: 4 }); // (v0.16.1: its hall is 3+, so the "rebuild it" guide starts)
    const trees = decorBlockers(gs.decor);
    for (const b of gs.buildings) for (const t of trees) expect(footprintsOverlap(b, t)).toBe(false);
    // Loaded again: the same decor (saved now, never made again).
    const again = parseSave(JSON.stringify(serializeGame(gs))).data;
    expect(again.decor).toEqual(d.decor);
  });

  it('a village whose (25, 29) is taken gets the bell on the nearest free spot', () => {
    const old = v15Save();
    old.buildings.push({ id: 'b77', type: 'mine', level: 1, col: 26, row: 30, stock: 0 });
    const d = parseSave(JSON.stringify(old)).data;
    const bell = d.buildings.find((b) => b.type === 'bell');
    expect([bell.col, bell.row]).not.toEqual([25, 29]);
    const fp = (b) => ({ col: b.col, row: b.row, w: b.type === 'townHall' ? 3 : 2, h: b.type === 'townHall' ? 3 : 2 });
    for (const b of d.buildings) if (b !== bell) expect(footprintsOverlap(fp(b), fp(bell))).toBe(false);
  });

  it('fail-safe: walls and a building over the ruin spot: the bell lands clear of all of them, on grass, nothing moves', () => {
    const old = v15Save();
    let n = 900;
    for (const [c, r] of [[25, 29], [26, 29], [25, 30], [26, 30], [27, 29], [24, 30]]) old.buildings.push({ id: `b${n++}`, type: 'wall', level: 1, col: c, row: r, orient: 'x' });
    old.buildings.push({ id: `b${n++}`, type: 'cannon', level: 1, col: 23, row: 28 });
    const before = JSON.parse(JSON.stringify(old.buildings));
    const r = parseSave(JSON.stringify(old));
    expect(r.status).toBe('ok');
    const d = r.data;
    const bell = d.buildings.find((b) => b.type === 'bell');
    expect(bell).toMatchObject({ level: 0 });
    expect(d.buildings.filter((b) => b !== bell).map(({ paid, ...b }) => b)).toEqual(before.map(({ paid, ...b }) => b)); // nothing it had is moved (`paid`: v0.18, restamped on load)
    const fp = (b) => ({ col: b.col, row: b.row, w: b.type === 'townHall' ? 3 : b.type === 'wall' ? 1 : 2, h: b.type === 'townHall' ? 3 : b.type === 'wall' ? 1 : 2 });
    for (const b of d.buildings) if (b !== bell) expect(footprintsOverlap(fp(b), fp(bell))).toBe(false);
    for (const [c, r2] of [[0, 0], [1, 0], [0, 1], [1, 1]]) expect(isGrass(bell.col + c, bell.row + r2)).toBe(true);
    for (const t of decorBlockers(d.decor)) expect(footprintsOverlap(fp(bell), t)).toBe(false); // decor keeps off it
    const gs = new GameState({ storage: memoryStorage() });
    gs.loadFromSave(d);
    expect(getBell(gs)).toMatchObject({ level: 0, col: bell.col, row: bell.row });
  });

  it('fail-safe: a village with no free 2x2 grass anywhere still loads (no ruin yet), and can still get its bell', () => {
    // Every grass tile walled: no room for a 2x2 ruin anywhere.
    const old = v15Save();
    const taken = new Set();
    const fp = (b) => ({ col: b.col, row: b.row, w: b.type === 'townHall' ? 3 : b.type === 'wall' ? 1 : 2, h: b.type === 'townHall' ? 3 : b.type === 'wall' ? 1 : 2 });
    for (const b of old.buildings) { const f = fp(b); for (let c = f.col; c < f.col + f.w; c++) for (let r = f.row; r < f.row + f.h; r++) taken.add(`${c},${r}`); }
    let n = 2000;
    for (let c = 0; c < GRID_SIZE; c++) for (let r = 0; r < GRID_SIZE; r++) {
      if (isGrass(c, r) && !taken.has(`${c},${r}`)) old.buildings.push({ id: `b${n++}`, type: 'wall', level: 1, col: c, row: r, orient: 'x' });
    }
    const fps = old.buildings.map(fp);
    expect(bellRuinSpot(fps)).toBeNull();
    const m = migrateV9(JSON.parse(JSON.stringify(old)));
    expect(m.version).toBe(10);
    expect(m.buildings.some((b) => b.type === 'bell')).toBe(false); // no ruin, but nothing else touched
    expect(m.buildings).toEqual(old.buildings);
    expect(Array.isArray(m.decor)).toBe(true);

    // Once there's room again (here: a fresh village without its bell, as such a save would load), the next load
    // gives it its ruin, and until then the player can build the bell by hand from Village Hall 3.
    const gs = new GameState({ storage: memoryStorage() });
    gs.startNew(); gs.skipTutorial();
    gs.buildings = gs.buildings.filter((b) => b.type !== 'bell');
    gs.townHall.level = 3;
    const spot = bellRuinSpot(gs.buildings, withDecor(gs, []));
    const cost = buildCost('bell', gs);
    expect(cost).toBe(CONFIG.bell.levels[0].cost);
    gs.gold = cost;
    const gold = gs.gold;
    expect(gs.placeNew('bell', spot.col, spot.row).ok).toBe(true);
    expect(getBell(gs)).toMatchObject({ level: 1 });
    expect(gs.gold).toBe(gold - cost);
    expect(gs.placeNew('bell', spot.col + 4, spot.row).ok).toBe(false); // still one per village

    const gs2 = new GameState({ storage: memoryStorage() });
    gs2.startNew(); gs2.skipTutorial();
    gs2.buildings = gs2.buildings.filter((b) => b.type !== 'bell');
    const saved = JSON.parse(JSON.stringify(serializeGame(gs2)));
    expect(saved.buildings.some((b) => b.type === 'bell')).toBe(false);
    const gs3 = new GameState({ storage: memoryStorage() });
    gs3.loadFromSave(parseSave(JSON.stringify(saved)).data);
    expect(isBellRuin(getBell(gs3))).toBe(true);
  });

  it('allows level 0 only for the hall and the bell, and one bell per village', () => {
    const d = parseSave(JSON.stringify(v15Save())).data;
    expect(validateSave(d)).toBe(true);
    const two = { ...d, buildings: [...d.buildings, { id: 'b99', type: 'bell', level: 1, col: 35, row: 35 }] };
    expect(validateSave(two)).toBe(false);
    const ruinedCannon = { ...d, buildings: d.buildings.map((b) => (b.type === 'cannon' ? { ...b, level: 0 } : b)) };
    expect(validateSave(ruinedCannon)).toBe(false);
    expect(validateSave({ ...d, bell: { rungThisBreak: 'yes', boostT: 0, guide: 0 } })).toBe(false);
    expect(validateSave({ ...d, decor: [{ kind: 'castle', col: 1, row: 1 }] })).toBe(false);
    expect(migrateV9({ version: 9 }).version).toBe(10);
    expect(fpW({ w: 2 }) + fpH({ h: 2 })).toBe(4);
  });
});
