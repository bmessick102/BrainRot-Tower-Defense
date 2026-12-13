// Layout editor (edit mode): a draft of where every building goes, so the player can pick buildings up
// into a hotbar (one at a time or all at once) and lay the village out again, like Clash of Clans.
// The real village is untouched until applyLayout(): while buildings sit in the hotbar, storages still
// count, mines still mine and nothing becomes passable. Pure functions only (no Phaser).
//
// draft = { pos: { [id]: { col, row, orient, w, h } }, stored: [id, ...] }
//   pos     every building's draft spot (stored buildings keep their last one, unused)
//   stored  ids in the hotbar, in the order they went in
import { BUILDING_TYPES, footprintDims, planSwap, isBellRuin } from './buildings.js';
import { canPlaceRect, isRectOnGrass, footprintsOverlap, fpW, fpH } from './grid.js';
import { withDecor, decorBlockers } from './decor.js';
// (v0.16: trees and groves block every spot, withDecor; the Village Bell's ruin can't be picked up, only Shift moves it.)

const spotOf = (b) => ({ col: b.col, row: b.row, orient: b.orient, w: fpW(b), h: fpH(b) });

/** A draft with every building where it stands now and an empty hotbar. */
export function createLayoutDraft(state) {
  const pos = {};
  for (const b of state.buildings) pos[b.id] = spotOf(b);
  return { pos, stored: [] };
}

export const LAYOUT_DRAFT_KEY = 'ibtd.layoutDraft';

export function readLayoutDraft(state) {
  const base = createLayoutDraft(state);
  try {
    const saved = JSON.parse(state.storage?.getItem(LAYOUT_DRAFT_KEY) || 'null');
    if (!saved || saved.base !== JSON.stringify(base.pos) || !saved.draft?.pos || !Array.isArray(saved.draft.stored)) return base;
    const { pos, stored } = saved.draft;
    if (new Set(stored).size !== stored.length || stored.some((id) => !Object.hasOwn(base.pos, id))) return base;
    const draft = { pos: {}, stored };
    for (const b of state.buildings) {
      const p = pos[b.id];
      if (!p || !Number.isInteger(p.col) || !Number.isInteger(p.row)) return base;
      if (b.type === 'wall' && p.orient !== 'x' && p.orient !== 'y') return base;
      draft.pos[b.id] = { col: p.col, row: p.row, orient: b.type === 'wall' ? p.orient : undefined, ...footprintDims(b.type, p.orient) };
    }
    const buildings = draftBuildings(state, draft);
    if (stored.some((id) => isBellRuin(state.buildings.find((b) => b.id === id)))) return base;
    if (buildings.some((b) => !canPlaceRect(withDecor(state, buildings.filter((o) => o.id !== b.id)), b.col, b.row, fpW(b), fpH(b)).ok)) return base;
    return draft;
  } catch {
    return base;
  }
}

export function writeLayoutDraft(state, draft) {
  try {
    if (!draft || !layoutChanged(state, draft)) state.storage?.removeItem(LAYOUT_DRAFT_KEY);
    else state.storage?.setItem(LAYOUT_DRAFT_KEY, JSON.stringify({ base: JSON.stringify(createLayoutDraft(state).pos), draft }));
  } catch {
    // The editor still works in memory when storage is unavailable.
  }
}

export const isStored = (draft, id) => draft.stored.includes(id);

/** The village as the draft lays it out: copies of the placed buildings at their draft spots. */
export function draftBuildings(state, draft) {
  const out = [];
  for (const b of state.buildings) {
    if (isStored(draft, b.id)) continue;
    const p = draft.pos[b.id] || spotOf(b);
    const copy = { ...b, col: p.col, row: p.row };
    if (b.type === 'wall') { copy.orient = p.orient; copy.w = p.w; copy.h = p.h; }
    out.push(copy);
  }
  return out;
}

/** Has anything moved or been picked up since the draft was made? */
export function layoutChanged(state, draft) {
  if (draft.stored.length) return true;
  return state.buildings.some((b) => {
    const p = draft.pos[b.id];
    return p && (p.col !== b.col || p.row !== b.row || (b.type === 'wall' && p.orient !== b.orient));
  });
}

/** Put one building in the hotbar. */
export function storeBuilding(draft, id) {
  if (draft.pos[id] && !isStored(draft, id)) draft.stored.push(id);
}

/** Remove All: every building goes to the hotbar (not the Village Bell's ruin: it stays put). */
export function storeAll(state, draft) {
  for (const b of state.buildings) if (!isBellRuin(b)) storeBuilding(draft, b.id);
}

/**
 * Where building `id` would go if dropped at (col, row) in the draft: { ok, reason, swap }. Dropped onto
 * exactly one other placed building (not from the hotbar), the two trade places like a normal move.
 */
export function checkDraftPlacement(state, draft, id, col, row, orient = null) {
  const b = state.buildings.find((x) => x.id === id);
  if (!b) return { ok: false, reason: 'Missing', swap: null };
  if (isBellRuin(b)) return { ok: false, reason: 'Rebuild it first', swap: null };
  const others = withDecor(state, draftBuildings(state, draft).filter((x) => x.id !== id));
  const o = b.type === 'wall' ? (orient || draft.pos[id].orient || b.orient) : undefined;
  const { w, h } = footprintDims(b.type, o);
  const spot = canPlaceRect(others, col, row, w, h);
  if (spot.ok) return { ok: true, reason: '', swap: null };
  if (isStored(draft, id)) return { ok: false, reason: spot.reason, swap: null }; // nothing to trade with
  const mover = { ...b, ...draft.pos[id] };
  const swap = planSwap([...others, mover], mover, col, row, o);
  return swap && swap.ok ? { ok: true, reason: '', swap } : { ok: false, reason: (swap && swap.reason) || spot.reason, swap: null };
}

/** Drop building `id` at (col, row) in the draft (out of the hotbar if it was there). Returns the check. */
export function placeInDraft(state, draft, id, col, row, orient = null) {
  const check = checkDraftPlacement(state, draft, id, col, row, orient);
  if (!check.ok) return check;
  const b = state.buildings.find((x) => x.id === id);
  const o = b.type === 'wall' ? (orient || draft.pos[id].orient || b.orient) : undefined;
  const { w, h } = footprintDims(b.type, o);
  if (check.swap) {
    const other = draft.pos[check.swap.otherId];
    draft.pos[id] = { ...check.swap.to, orient: o, w, h };
    draft.pos[check.swap.otherId] = { ...other, ...check.swap.otherTo };
  } else {
    draft.pos[id] = { col, row, orient: o, w, h };
  }
  draft.stored = draft.stored.filter((x) => x !== id);
  return check;
}

/** Tile centers crossed by one pointer segment, using an edge-connected path through diagonal crossings. */
export function wallStrokeTiles(from, to) {
  let { col, row } = from;
  const dc = Math.abs(to.col - col), dr = Math.abs(to.row - row);
  const sc = Math.sign(to.col - col), sr = Math.sign(to.row - row);
  const tiles = [{ col, row }];
  for (let x = 0, y = 0; x < dc || y < dr;) {
    if (y === dr || (x < dc && (2 * x + 1) * dr <= (2 * y + 1) * dc)) { col += sc; x++; }
    else { row += sr; y++; }
    tiles.push({ col, row });
  }
  return tiles;
}

/** Use each owned wall once, skipping blocked cells just as an individual hotbar placement does. */
export function placeWallStroke(state, draft, ids, tiles, orient) {
  let placed = 0;
  for (const { col, row } of tiles) {
    if (placed === ids.length) break;
    const id = ids[placed];
    if (!isStored(draft, id) || !state.buildings.some((b) => b.id === id && b.type === 'wall')) break;
    if (placeInDraft(state, draft, id, col, row, orient).ok) placed++;
  }
  return placed;
}

/**
 * Shift the whole placed layout by (dc, dr) tiles (buildings in the hotbar stay there). Everything moves
 * together, so nothing can start overlapping; it only fails if something would leave the grass.
 */
export function shiftLayout(state, draft, dc, dr) {
  const placed = draftBuildings(state, draft);
  if (!placed.length) return { ok: false, reason: 'Nothing placed to shift' };
  if (!placed.every((b) => isRectOnGrass(b.col + dc, b.row + dr, fpW(b), fpH(b)))) {
    return { ok: false, reason: "Can't shift that way: something would leave the grass" };
  }
  const trees = decorBlockers(state.decor);
  const inWay = trees.find((t) => placed.some((b) => footprintsOverlap({ col: b.col + dc, row: b.row + dr, w: fpW(b), h: fpH(b) }, t)));
  if (inWay) return { ok: false, reason: inWay.kind === 'rocks' ? 'Clear the rocks first' : 'Clear the tree first' };
  for (const b of placed) {
    const p = draft.pos[b.id];
    draft.pos[b.id] = { ...p, col: p.col + dc, row: p.row + dr };
  }
  return { ok: true, reason: '' };
}

/**
 * The hotbar's cards: stored buildings grouped by type and level (in shop order, then level), each
 * { type, level, ids } with ids in the order they were stored.
 */
export function hotbarGroups(state, draft) {
  const groups = new Map();
  for (const id of draft.stored) {
    const b = state.buildings.find((x) => x.id === id);
    if (!b) continue;
    // A merged defense gets its own card (its own picture), apart from plain copies of the same level.
    const merged = !!b.merged;
    const key = `${b.type}:${b.level}:${merged ? 'm' : ''}`;
    if (!groups.has(key)) groups.set(key, { type: b.type, level: b.level, merged, ids: [] });
    groups.get(key).ids.push(id);
  }
  const order = (t) => { const i = BUILDING_TYPES.indexOf(t); return i < 0 ? 99 : i; };
  return [...groups.values()].sort((a, b) => order(a.type) - order(b.type) || a.level - b.level || a.merged - b.merged);
}

/** Can the draft be saved? Every building placed, none overlapping or off the grass. */
export function checkLayout(state, draft) {
  if (draft.stored.length) return { ok: false, reason: `Place every building first (${draft.stored.length} left)` };
  const placed = draftBuildings(state, draft);
  for (const b of placed) {
    const spot = canPlaceRect(withDecor(state, placed.filter((x) => x.id !== b.id)), b.col, b.row, fpW(b), fpH(b));
    if (!spot.ok) return { ok: false, reason: spot.reason };
  }
  return { ok: true, reason: '' };
}

/** Move the real buildings to their draft spots. Returns { ok, reason, moved: [ids] }. */
export function applyLayout(state, draft) {
  const check = checkLayout(state, draft);
  if (!check.ok) return { ...check, moved: [] };
  const moved = [];
  for (const b of state.buildings) {
    const p = draft.pos[b.id];
    if (!p) continue;
    const changed = p.col !== b.col || p.row !== b.row || (b.type === 'wall' && p.orient !== b.orient);
    if (!changed) continue;
    b.col = p.col;
    b.row = p.row;
    if (b.type === 'wall') { b.orient = p.orient; b.w = p.w; b.h = p.h; }
    moved.push(b.id);
  }
  return { ok: true, reason: '', moved };
}

// ---------- Select Row: a straight run of walls moved together ----------
/**
 * The straight run of placed walls through wall `id` in the draft: every wall touching it in a line along the
 * columns (axis 'x') or the rows ('y'), stopping at the first gap. The longer of the two runs is taken (ties go to
 * 'x'). Returns { ids, axis, col, row, w, h } (col / row / w / h: the run's footprint), or null if `id` isn't a
 * placed wall.
 */
export function wallRun(state, draft, id) {
  const placed = draftBuildings(state, draft);
  const start = placed.find((b) => b.id === id);
  if (!start || start.type !== 'wall') return null;
  const at = new Map();
  for (const b of placed) if (b.type === 'wall') at.set(`${b.col},${b.row}`, b);
  const run = (dc, dr) => {
    const out = [start];
    for (const s of [1, -1]) {
      for (let k = 1; ; k++) {
        const w = at.get(`${start.col + dc * k * s},${start.row + dr * k * s}`);
        if (!w) break;
        out.push(w);
      }
    }
    return out;
  };
  const xs = run(1, 0), ys = run(0, 1);
  const axis = ys.length > xs.length ? 'y' : 'x';
  const walls = axis === 'x' ? xs : ys;
  const col = Math.min(...walls.map((b) => b.col)), row = Math.min(...walls.map((b) => b.row));
  return { ids: walls.map((b) => b.id), axis, col, row, w: axis === 'x' ? walls.length : 1, h: axis === 'y' ? walls.length : 1 };
}

/**
 * Can the buildings `ids` all move (dc, dr) tiles in the draft? Each lands on grass and clear of everything that
 * isn't moving with it. { ok, reason }.
 */
export function checkGroupMove(state, draft, ids, dc, dr) {
  const moving = new Set(ids);
  const others = withDecor(state, draftBuildings(state, draft).filter((b) => !moving.has(b.id)));
  for (const id of ids) {
    const p = draft.pos[id];
    if (!p || isStored(draft, id)) return { ok: false, reason: 'Missing' };
    const spot = canPlaceRect(others, p.col + dc, p.row + dr, p.w, p.h);
    if (!spot.ok) return spot;
  }
  return { ok: true, reason: '' };
}

/** Move the buildings `ids` (dc, dr) tiles in the draft if they can all go there. Returns the check. */
export function moveGroupInDraft(state, draft, ids, dc, dr) {
  const check = checkGroupMove(state, draft, ids, dc, dr);
  if (!check.ok) return check;
  for (const id of ids) {
    const p = draft.pos[id];
    draft.pos[id] = { ...p, col: p.col + dc, row: p.row + dr };
  }
  return check;
}
