// Status effects that move or hold enemies, shared by the ability effects: knockback (shoved back along a
// direction, never into a building or wall), slows, stuns, and walking toward a point (Cheese Bait).
// Only imports the nav map, so combat.js, traps.js and flock.js can all use it without import loops.
import { CONFIG } from '../config.js';
import { MAP } from '../mapTiles.js';
import { getNav } from './pathfinding.js';
import { distance } from './iso.js';

const KNOCK_STEP = 0.1; // tiles: knockback moves in small steps and stops at the first blocked one

const isAir = (e) => CONFIG.enemies[e.kind].type === 'air';

/** Can a ground enemy stand at (x, y)? Off-grid edges are open; standing buildings and walls are not. */
export function standable(nav, x, y, jumper = false) {
  const c = Math.floor(x), r = Math.floor(y);
  if (c < 0 || r < 0 || c >= MAP.cols || r >= MAP.rows) return true;
  const occ = nav.occ[r * MAP.cols + c];
  return !occ || occ.destroyed || (jumper && occ.type === 'wall');
}

/**
 * Shove a ground enemy `dist` tiles along (dx, dy) (normalized here). It stops early at a building or wall.
 * Flyers aren't knocked back. Returns how far it actually moved.
 */
export function knockback(state, e, dx, dy, dist) {
  if (!e.alive || isAir(e) || !(dist > 0)) return 0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return 0;
  dx /= len; dy /= len;
  const nav = getNav(state);
  const jumper = !!CONFIG.enemies[e.kind].jumpsWalls;
  let moved = 0;
  while (moved < dist - 1e-9) {
    const step = Math.min(KNOCK_STEP, dist - moved);
    const nx = e.x + dx * step, ny = e.y + dy * step;
    if (!standable(nav, nx, ny, jumper)) break;
    e.x = nx; e.y = ny; moved += step;
  }
  return moved;
}

// ---------- v0.24: knockback resistance and tiredness ----------
// Every enemy has a weight (CONFIG.enemies[kind].knockResist, 0 light ... 1 immune: every boss). A push or pull moves it
// (1 - resist) as far. Pushes also tire it (e.knockTired, CONFIG.rules.knockFatigue): each tile it is shoved adds
// `perTile`, fading by `decay` a second; past the first `free` tiles a push is cut by (tired - free) / `full`, so no
// defense can hold it back forever.
// Only damage-free movement changes: resistance never touches damage, stuns or slows. Gandolf's Blink (a teleport) and
// Case-O's Zero-G (floating) aren't pushes and skip it.
const F = () => CONFIG.rules.knockFatigue;

/** How much of a push or pull this enemy resists (0..1, 1 = immune). */
export function knockResist(e) {
  const r = (CONFIG.enemies[e.kind] || {}).knockResist ?? 0;
  return Math.max(0, Math.min(1, r));
}

/**
 * The share of a push that lands on this enemy (0..1): its weight, then its tiredness. `resistCap` lets a perk (the
 * Village Bell's Thunder Bell) count at most that much resistance; an immune enemy (1) stays immune.
 */
export function pushShare(e, { resistCap = 1, tired = true } = {}) {
  let r = knockResist(e);
  if (r < 1) r = Math.min(r, resistCap);
  const t = tired ? Math.max(0, 1 - Math.max(0, (e.knockTired || 0) - F().free) / F().full) : 1;
  return (1 - r) * t;
}

/** Record that an enemy was shoved `tiles` tiles (it tires). */
export function tireFromPush(e, tiles) {
  if (tiles > 0) e.knockTired = (e.knockTired || 0) + tiles * F().perTile;
}

/** Each step: tiredness fades. */
export function stepKnockTired(e, dt) {
  if (e.knockTired > 0) e.knockTired = Math.max(0, e.knockTired - F().decay * dt);
}

/**
 * A one-off push or pull of a ground enemy (a Cannon shot, a stomp, a Bass Drop...): knockback with its weight and
 * tiredness applied. Returns how far it moved; `pushShare` x dist is how far it would have gone with nothing in the way.
 */
export function shove(state, e, dx, dy, dist, opts = {}) {
  if (!e.alive || !(dist > 0)) return 0;
  const want = dist * pushShare(e, opts);
  const moved = knockback(state, e, dx, dy, want);
  tireFromPush(e, moved);
  return moved;
}

/** Slow an enemy by `slow` (0.3 = 30% slower) for `seconds`; the strongest slow wins, the longest timer wins. */
export function applySlow(e, slow, seconds) {
  if (!e.alive || !(slow > 0)) return;
  e.slow = Math.max(e.slowTimer > 0 ? e.slow || 0 : 0, slow);
  e.slowTimer = Math.max(e.slowTimer || 0, seconds);
}

/** Stun: held in place, can't move or attack (same as being caught in a Mousetrap). */
export function applyStun(e, seconds) {
  if (!e.alive || !(seconds > 0)) return;
  e.held = Math.max(e.held || 0, seconds);
  // Quandale Dingle: a hold (a Ballista Bolt's pin, a trap, a stun) ends his dash on the spot, with no impact hit.
  if (e.dashT > 0) { e.dashT = 0; e.dashTargetId = null; }
}

/**
 * Walk a ground enemy up to `step` tiles straight toward (tx, ty) (a Cheese Bait lure). Returns false when a
 * building or wall is in the way (the lure gives up on it) and true while it's moving or has arrived.
 */
/**
 * Move a unit's (x, y) up to `step` straight toward a point, ignoring what's in the way (enemies, the hero);
 * returns the distance still left.
 */
export function moveToward(u, tx, ty, step) {
  const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
  if (d <= step || d < 1e-6) { u.x = tx; u.y = ty; return 0; }
  u.x += (dx / d) * step; u.y += (dy / d) * step;
  return d - step;
}

export function walkToward(state, e, tx, ty, step) {
  const d = distance(e.x, e.y, tx, ty);
  if (d < 1e-6) return true;
  const k = Math.min(step, d) / d;
  const nx = e.x + (tx - e.x) * k, ny = e.y + (ty - e.y) * k;
  if (!standable(getNav(state), nx, ny, !!CONFIG.enemies[e.kind].jumpsWalls)) return false;
  e.x = nx; e.y = ny;
  return true;
}
