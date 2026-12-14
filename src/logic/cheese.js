// Tim Cheese (v0.22.2, CONFIG.enemies.cheese): the Trap Saboteur, a mouse in a suit.
//   Cheese Heist (stepHeist, an ACTION_ABILITIES row): every step he looks for the nearest set Mousetrap within
//   heist.radius tiles (he smells the cheese: traps are hidden from every other enemy) and walks to it with the
//   Cheese Bait lure walk (enemies.js e.lureId: straight at it, a wall or building in the way makes him give that trap
//   up). Standing on it, he steals the cheese: the trap is sprung and defused (b.defused) for the rest of the wave,
//   with nothing caught and no snap, and won't re-arm (traps.js). He poses (abilityPoseT) for heist.poseSeconds.
//   trapProof: he never springs a trap by stepping on it and is never caught by one (traps.js).
//   Business Partners (stepPartner, an EVERY_STEP_ABILITIES row): within partner.radius tiles of a living
//   partner.kind (John Pork) he moves partner.speedPct% faster (e.speedBoost, read by enemies.js's step).
// A Disrupted Tim Cheese (the Railgun Spire's Disruptor) does neither: both rows are skipped, and stepPartner's
// interrupt sets his speed back.
import { CONFIG } from '../config.js';
import { isTrap } from './traps.js';
import { footprintCenter, isInsideFootprint } from './grid.js';
import { distance } from './iso.js';
import { emit } from './util.js';
import { buildingById } from './lookup.js';

/** Is this trap one Tim Cheese can still rob (set, standing)? */
const robbable = (b) => isTrap(b.type) && !b.destroyed && !b.sprung;

/** The nearest set trap within `radius` tiles of the enemy that it hasn't given up on, or null. */
export function nearestTrap(state, e, radius) {
  let best = null, bestD = Infinity;
  for (const b of state.buildings) {
    if (!robbable(b) || e.lureRefused === b.id) continue;
    const c = footprintCenter(b), d = distance(c.x, c.y, e.x, e.y);
    if (d <= radius && d < bestD) { best = b; bestD = d; }
  }
  return best;
}

/** He steals a trap's cheese: sprung and defused for the rest of the wave, nothing caught. */
export function defuseTrap(state, e, b) {
  b.sprung = true;
  b.defused = true;
  b.rearmTimer = 0;
  const c = footprintCenter(b);
  emit(state, 'trapDefused', { id: b.id, x: c.x, y: c.y, enemyId: e.id });
}

/**
 * Cheese Heist, every step (specialEnemies.js ACTION_ABILITIES): returns true while he's busy (stealing the cheese,
 * standing still). Picks the next trap to walk to; robs the one he's standing on.
 */
export function stepHeist(state, e, H, dt) {
  if (e.abilityPoseT > 0) { e.abilityPoseT = Math.max(0, e.abilityPoseT - dt); e.attacking = false; return e.abilityPoseT > 0; }
  if (e.entry) return false; // still marching in along the path
  const lured = e.lureId ? buildingById(state, e.lureId) : null;
  if (lured && robbable(lured) && isInsideFootprint(lured, e.x, e.y)) {
    defuseTrap(state, e, lured);
    e.lureId = null;
    e.abilityPoseT = H.poseSeconds;
    e.attacking = false;
    return true;
  }
  if (!lured || !robbable(lured)) {
    const next = nearestTrap(state, e, H.radius);
    if (next) { const c = footprintCenter(next); e.lureId = next.id; e.lureX = c.x; e.lureY = c.y; }
    else e.lureId = null;
  }
  return false;
}

/** Business Partners, every step (enemies.js EVERY_STEP_ABILITIES): faster near a living partner (John Pork). */
export function stepPartner(state, e, cfg) {
  const P = cfg.partner;
  const near = state.enemies.some((o) => o !== e && o.alive && o.kind === P.kind && distance(o.x, o.y, e.x, e.y) <= P.radius);
  e.speedBoost = near ? 1 + P.speedPct / 100 : 1;
  e.partnerNear = near;
}

/** Is this enemy kind trap-proof (never springs or is caught by a trap)? */
export const isTrapProof = (e) => !!CONFIG.enemies[e.kind]?.trapProof;
