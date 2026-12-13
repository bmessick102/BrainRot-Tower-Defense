// The 67 Kid (v0.19.5, CONFIG.enemies.sixseven.charge): a ranged enemy who throws 67s at defenses.
//   - Every charge.every-th throw is charged (chargeThrow, from combat.js fireEnemyProjectile): charge.damageMult x
//     damage, and he glows from the throw before it (e.chargeReady) until a moment after (e.abilityPoseT), so players
//     see it coming.
//   - Where a charged 67 lands (landSixSeven, from combat.js stepEnemyProjectile) it splits into a 6 and a 7 that fly
//     on to the split.count nearest other buildings within split.radius tiles of it, defenses first, never walls,
//     each for split.damageMult x his damage.
//   - The charged 67 and both pieces leave what they hit Brainrotted for brainrot.seconds (b.brainrotT): a defense
//     attacks brainrot.slowPct% slower. With Frigo Camillo's chill on it too, only the stronger slow counts
//     (slowPctOf, read by abilities.js towerFireInterval and the Tower of Rah's beam).
// Drawn in the effect color 'brainrot' (effectColors.js) with a cyan swirl overhead (EffectMarks.js).
import { CONFIG } from '../config.js';
import { isDefense } from './buildings.js';
import { footprintCenter, distanceToFootprint } from './grid.js';
import { emit, nextId } from './util.js';

const chargeOf = (e) => CONFIG.enemies[e.kind]?.charge || null;

/** Is this building Brainrotted right now? */
export const isBrainrotted = (b) => !!b && !b.destroyed && b.brainrotT > 0;

/** How much slower this building attacks, in percent: Frigo Camillo's chill or Brainrot, whichever is stronger. */
export function slowPctOf(b) {
  if (!b) return 0;
  const pct = Math.max(b.frigoSlow || 0, b.brainrotT > 0 ? b.brainrotSlow || 0 : 0);
  return Math.max(0, Math.min(90, pct));
}

/**
 * One of his throws: counts it, and returns whether this one is charged. Sets e.chargeReady when the next one will
 * be (he glows), and on a charged throw holds his glowing pose for poseSeconds ('sixSevenCharged').
 */
export function chargeThrow(state, e) {
  const C = chargeOf(e);
  if (!C) return false;
  e.throws = (e.throws || 0) + 1;
  const charged = e.throws % C.every === 0;
  e.chargeReady = e.throws % C.every === C.every - 1;
  if (charged) {
    e.abilityPoseT = C.poseSeconds;
    emit(state, 'sixSevenCharged', { id: e.id, x: e.x, y: e.y });
  }
  return charged;
}

/** Brainrot a building for `B.seconds` (the longer of what's left and the new one). */
export function brainrotBuilding(state, b, B) {
  if (!b || b.destroyed || !B) return false;
  b.brainrotT = Math.max(b.brainrotT || 0, B.seconds);
  b.brainrotSlow = B.slowPct;
  emit(state, 'buildingBrainrotted', { id: b.id, seconds: B.seconds, defense: isDefense(b.type) }); // (it only slows defenses)
  return true;
}

/** Can a split piece go for this building? (Standing, not a wall, not a ruin.) */
function splittable(o) {
  return !!o && !o.destroyed && o.type !== 'wall' && !(o.level === 0 && (o.type === 'bell' || o.type === 'townHall'));
}

/** The buildings a charged 67 that landed on `b` splits onto: the nearest others in reach, defenses first. */
export function splitTargets(state, b, split) {
  const c = footprintCenter(b);
  return state.buildings
    .filter((o) => o !== b && splittable(o) && distanceToFootprint(o, c.x, c.y) <= split.radius)
    .map((o) => ({ o, d: distanceToFootprint(o, c.x, c.y), def: isDefense(o.type) ? 0 : 1 }))
    .sort((a, z) => a.def - z.def || a.d - z.d)
    .slice(0, split.count)
    .map((x) => x.o);
}

/**
 * A charged 67 or one of its pieces landed on `b` (its damage is already dealt): Brainrot it, and a charged one
 * splits into a 6 and a 7 flying on from where it landed ('sixSevenSplit').
 */
export function landSixSeven(state, p, b) {
  const cfg = CONFIG.enemies.sixseven, C = cfg && cfg.charge;
  if (!C) return;
  brainrotBuilding(state, b, C.brainrot);
  if (!p.charged) return;
  const at = footprintCenter(b);
  const targets = splitTargets(state, b, C.split);
  targets.forEach((t, i) => {
    const kind = i % 2 === 0 ? 'six' : 'seven';
    const piece = {
      id: nextId(state, 'p'), owner: 'enemy', sourceId: p.sourceId, kind, piece: true,
      x: at.x, y: at.y, startX: at.x, startY: at.y, targetId: t.id,
      damage: p.splitDamage || 0, homing: true, speed: CONFIG.projectiles[kind].speed, done: false
    };
    state.projectiles.push(piece);
  });
  emit(state, 'sixSevenSplit', { x: at.x, y: at.y, id: b.id, ids: targets.map((t) => t.id) });
}

/** Each step: Brainrot runs down on every building. */
export function stepBrainrot(state, dt) {
  for (const b of state.buildings) if (b.brainrotT > 0) b.brainrotT = Math.max(0, b.brainrotT - dt);
}
