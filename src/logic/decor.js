// Ground decoration (v0.9.1, pure): grass tufts scattered over a village's field, purely visual (they never block,
// cost or count anything). Where they grow comes from the village's own `decorSeed` (saved with it), so a village shows
// the same tufts every time it opens, for its owner and for visitors. A tuft under a building or wall is hidden
// (src/objects/Ground.js): build or move something onto it and it's gone; move the building away and it grows back.
import { GRID_SIZE, PATHS } from '../gridConfig.js';
import { CONFIG } from '../config.js';
import { isGrass } from './grid.js';
import { isWaveActive } from './util.js';
import { townHallLevel } from './buildings.js';

export const DECOR = {
  tufts: 100,      // tufts per village (1,943 playable tiles: about one tile in 20)
  edge: 1,         // none in the grid's outermost tile ring (never grass anyway)
  scale: [0.72, 1] // each tuft a little bigger or smaller
};

/** A fresh seed for a new village (or an older save that has none yet). */
export const newDecorSeed = () => Math.floor(Math.random() * 2147483647);

/** Is v a usable seed (what a save may hold)? */
export const validDecorSeed = (v) => Number.isInteger(v) && v >= 0 && v <= 2147483647;

/** A small seeded random number generator (mulberry32): the same seed gives the same tufts. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Where a village's tufts grow: `DECOR.tufts` different playable grass tiles, each with a size and a facing. Same seed,
 * same tufts.
 */
export function grassSpots(seed, count = DECOR.tufts) {
  const r = rng(validDecorSeed(seed) ? seed : 12345);
  const lo = DECOR.edge, span = GRID_SIZE - 2 * DECOR.edge;
  const used = new Set(), out = [];
  for (let tries = 0; out.length < count && tries < count * 20; tries++) {
    const col = lo + Math.floor(r() * span), row = lo + Math.floor(r() * span);
    const k = col * 100 + row;
    if (used.has(k) || !isGrass(col, row)) continue; // (only on playable grass)
    used.add(k);
    out.push({ col, row, scale: DECOR.scale[0] + r() * (DECOR.scale[1] - DECOR.scale[0]), flip: r() < 0.5 });
  }
  return out;
}

/** Every tile a building or wall stands on, as col * 100 + row (for hiding the tufts under them). */
export function coveredTiles(buildings) {
  const out = new Set();
  for (const b of buildings || []) {
    const w = b.w || b.size || 1, h = b.h || b.size || 1;
    for (let c = b.col; c < b.col + w; c++) for (let r = b.row; r < b.row + h; r++) out.add(c * 100 + r);
  }
  return out;
}

// ---------- v0.16: trees, groves and fireflies (CONFIG.decor) ----------
// A village's decor is a saved list of { kind, col, row } (state.decor), made once from its decor seed (a new village in
// GameState.startNew, an older one on its first v0.16 load: save.js migrateV9) on free grass, and only ever shortened
// (a tree or grove removed stays gone; v0.19.5: until one grows back, stepDecorRegrow). Trees and groves block building (grid.js canPlaceRect, through decorBlockers);
// fireflies never block and hide under a building put on them. Enemies walk through all of it (it isn't on the nav map).
const DK = () => CONFIG.decor;
export const DECOR_KINDS = ['grove', 'tree', 'fireflies', 'rocks']; // placing order: the biggest first (v0.19.5: rocks
// last, so an existing seed still places its trees, groves and fireflies where it always did)

/** A decor kind's numbers (CONFIG.decor.kinds), or null. */
export const decorKind = (kind) => DK().kinds[kind] || null;

/** One decor piece's id (kind and tile: two pieces never share a tile). */
export const decorId = (d) => `${d.kind}:${d.col},${d.row}`;

/** Does this kind block building (trees, groves)? */
export const decorBlocks = (kind) => !!(decorKind(kind) && decorKind(kind).blocks);

/** A decor piece as a footprint ({ col, row, w, h }). */
export const decorFootprint = (d) => ({ col: d.col, row: d.row, w: decorKind(d.kind).size, h: decorKind(d.kind).size });

/**
 * The village's blocking decor (trees and groves) as footprints to put beside the buildings when checking a spot
 * (canPlaceRect says "Clear the tree first" when one is in the way): { id, decor: true, kind, col, row, w, h }.
 */
export function decorBlockers(list) {
  return (list || []).filter((d) => decorBlocks(d.kind)).map((d) => ({ id: `decor:${decorId(d)}`, decor: true, kind: d.kind, ...decorFootprint(d) }));
}

/** The buildings plus the blocking decor (state.decor), for placement checks. */
export function withDecor(state, list = state.buildings) {
  return state && state.decor && state.decor.length ? [...list, ...decorBlockers(state.decor)] : list;
}

/** The decor piece standing on tile (col, row) (blocking ones only unless `all`), or null. */
export function decorAt(list, col, row, all = false) {
  return (list || []).find((d) => (all || decorBlocks(d.kind)) && col >= d.col && col < d.col + decorKind(d.kind).size
    && row >= d.row && row < d.row + decorKind(d.kind).size) || null;
}

const rectHits = (a, b) => a.col < b.col + b.w && b.col < a.col + a.w && a.row < b.row + b.h && b.row < a.row + a.h;
const fpOf = (b) => ({ col: b.col, row: b.row, w: b.w ?? b.size ?? 1, h: b.h ?? b.size ?? 1 });

/** Is every tile of a w x h rectangle free grass, at least `gap` tiles (center to center) from each point in `away`? */
function spotOk(col, row, size, taken, away) {
  for (let c = col; c < col + size; c++) for (let r = row; r < row + size; r++) {
    if (!isGrass(c, r)) return false;
    for (const p of away) if (Math.hypot(c + 0.5 - p.x, r + 0.5 - p.y) < p.gap) return false;
  }
  const fp = { col, row, w: size, h: size };
  return !taken.some((t) => rectHits(fp, t));
}

/**
 * Make a village's decor from its seed (the same seed and buildings give the same list): CONFIG.decor.kinds' counts
 * (a number in each range), each on free grass, never on a building, wall or other decor, never within entranceGap tiles
 * of an entrance (gridConfig PATHS) and, with `nearHall` (a new village), not within hallGap tiles of the Village Hall's
 * center. An older village gets its decor around what it has built.
 */
export function generateDecor(seed, buildings = [], { nearHall = false } = {}) {
  const r = rng((validDecorSeed(seed) ? seed : 12345) ^ 0x5bd1e995);
  const away = Object.values(PATHS).map((p) => ({ x: p.entrance[0], y: p.entrance[1], gap: DK().entranceGap }));
  const hall = (buildings || []).find((b) => b && b.type === 'townHall');
  if (nearHall && hall) { const f = fpOf(hall); away.push({ x: f.col + f.w / 2, y: f.row + f.h / 2, gap: DK().hallGap }); }
  const taken = (buildings || []).filter((b) => b && Number.isInteger(b.col) && Number.isInteger(b.row)).map(fpOf);
  const out = [];
  const lo = DECOR.edge, span = GRID_SIZE - 2 * DECOR.edge;
  for (const kind of DECOR_KINDS) {
    const k = decorKind(kind);
    const want = k.count[0] + Math.floor(r() * (k.count[1] - k.count[0] + 1));
    let placed = 0;
    for (let tries = 0; placed < want && tries < want * 400; tries++) {
      const col = lo + Math.floor(r() * span), row = lo + Math.floor(r() * span);
      if (!spotOk(col, row, k.size, taken, away)) continue;
      out.push({ kind, col, row });
      taken.push({ col, row, w: k.size, h: k.size });
      placed++;
    }
  }
  return out;
}

/** A saved decor list: missing (older saves) or up to 200 { kind, col, row } with a known kind and whole tiles. */
export function validDecorList(v) {
  if (v === undefined) return true;
  return Array.isArray(v) && v.length <= 200 && v.every((d) => d && typeof d === 'object' && decorKind(d.kind)
    && Number.isInteger(d.col) && Number.isInteger(d.row));
}

/**
 * A saved list made safe to use: pieces off the grass, on a building (a blocking one) or on another piece are dropped,
 * so an old save never fails because of its decor.
 */
export function cleanDecor(list, buildings = []) {
  const out = [];
  const taken = (buildings || []).map(fpOf);
  for (const d of list || []) {
    const k = decorKind(d.kind);
    if (!k) continue;
    const fp = decorFootprint(d);
    let ok = true;
    for (let c = d.col; c < d.col + k.size && ok; c++) for (let r = d.row; r < d.row + k.size; r++) if (!isGrass(c, r)) { ok = false; break; }
    if (!ok || out.some((o) => rectHits(fp, decorFootprint(o)))) continue;
    if (k.blocks && taken.some((t) => rectHits(fp, t))) continue;
    out.push({ kind: d.kind, col: d.col, row: d.row });
  }
  return out;
}

/** v0.19.5: the regrowth timer ({ t: seconds of play toward the next piece, n: pieces grown so far }), saved. */
export const newRegrowState = () => ({ t: 0, n: 0 });

/** A saved regrowth timer: missing (older saves) or { t, n } with t a finite number >= 0 and n a whole number >= 0. */
export function validRegrow(v) {
  return v === undefined || (!!v && typeof v === 'object' && typeof v.t === 'number' && Number.isFinite(v.t) && v.t >= 0
    && Number.isInteger(v.n) && v.n >= 0);
}

/**
 * v0.19.5: grow one removed obstacle back: a blocking kind with fewer pieces than the top of its count (picked at
 * random), on free grass with regrow.buildingGap tiles to spare round every building and wall, clear of the other
 * decor, entranceGap tiles from the entrances and hallGap from the Village Hall's center. Seeded from the decor seed
 * and `key` (the timer's count), so it's the same every time. Adds it to state.decor and returns it, or null (every
 * kind at its top, or no room).
 */
export function growDecor(state, key) {
  const rg = DK().regrow;
  if (!rg || !Array.isArray(state.decor)) return null;
  const kinds = DECOR_KINDS.filter((k) => decorBlocks(k) && state.decor.filter((d) => d.kind === k).length < decorKind(k).count[1]);
  if (!kinds.length) return null;
  const r = rng(((validDecorSeed(state.decorSeed) ? state.decorSeed : 12345) ^ Math.imul(key + 1, 0x9e3779b1)) >>> 0);
  const kind = kinds[Math.floor(r() * kinds.length)], size = decorKind(kind).size, gap = rg.buildingGap;
  const away = Object.values(PATHS).map((p) => ({ x: p.entrance[0], y: p.entrance[1], gap: DK().entranceGap }));
  const hall = (state.buildings || []).find((b) => b && b.type === 'townHall');
  if (hall) { const f = fpOf(hall); away.push({ x: f.col + f.w / 2, y: f.row + f.h / 2, gap: DK().hallGap }); }
  const taken = [
    ...(state.buildings || []).filter((b) => b && Number.isInteger(b.col)).map(fpOf).map((f) => ({ col: f.col - gap, row: f.row - gap, w: f.w + 2 * gap, h: f.h + 2 * gap })),
    ...state.decor.map(decorFootprint)
  ];
  const lo = DECOR.edge, span = GRID_SIZE - 2 * DECOR.edge;
  for (let tries = 0; tries < 600; tries++) {
    const col = lo + Math.floor(r() * span), row = lo + Math.floor(r() * span);
    if (!spotOk(col, row, size, taken, away)) continue;
    const piece = { kind, col, row };
    state.decor.push(piece);
    return piece;
  }
  return null;
}

/**
 * v0.19.5: the regrowth timer, each step while the day/night clock runs (simulate.js): every regrow.everySeconds of
 * play one obstacle grows back (growDecor). A piece due during a wave waits for the wave to end. With every kind at
 * its top the timer waits, full, so a piece grows soon after one is removed. Returns the piece grown, or null.
 */
export function stepDecorRegrow(state, dt, waveActive = false) {
  const rg = DK().regrow;
  if (!rg || !(dt > 0)) return null;
  if (!state.decorRegrow || !validRegrow(state.decorRegrow)) state.decorRegrow = newRegrowState();
  const g = state.decorRegrow;
  g.t = Math.min(rg.everySeconds, g.t + dt);
  if (g.t < rg.everySeconds || waveActive) return null;
  const piece = growDecor(state, g.n);
  if (!piece) return null;
  g.t = 0;
  g.n += 1;
  return piece;
}

/**
 * What removing a kind costs and gives at this village's Village Hall (v0.22.5, Brady: pricier and better as the hall
 * grows): removeCost Bitcoin and `shakes` Shakes, each times the Village Hall level (at least 1).
 */
export function decorRemoval(state, kind) {
  const k = decorKind(kind);
  const lv = Math.max(1, townHallLevel(state) || 1);
  return { cost: (k && k.removeCost || 0) * lv, shakes: (k && k.shakes || 0) * lv };
}

/** Can this tree / grove / rock be removed now? { ok, reason, cost, shakes }. */
export function checkRemoveDecor(state, d) {
  const k = d && decorKind(d.kind);
  if (!k || !k.blocks || !(state.decor || []).some((o) => decorId(o) === decorId(d))) return { ok: false, reason: "Can't be removed", cost: null, shakes: 0 };
  const out = decorRemoval(state, d.kind);
  if (state.gameOver || isWaveActive(state)) return { ...out, ok: false, reason: 'Between waves only' };
  if (state.gold < out.cost) return { ...out, ok: false, reason: `Need ${(out.cost - state.gold).toLocaleString('en-US')} more Bitcoin` };
  return { ...out, ok: true, reason: '' };
}
