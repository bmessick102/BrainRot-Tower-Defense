// Lirili Larila as a boss (v0.22.3, Brady; CONFIG.enemies.lirili). Its earthquake is specialEnemies.js's stepQuake (the
// `quake` row); this is its Time Stop (the `timeStop` row of ACTION_ABILITIES, before the quake so a stop wins a tie):
// timeStop.first s after it reaches the grass and every timeStop.every s after, while a defense is within
// timeStop.radius tiles, every defense there (not traps, not heroes, not a destroyed one) is stopped for
// timeStop.seconds: b.stunT, the stun Quandale's dash impact gives (stepDefenses and the beams skip a stunned
// building), shown with the Stunned stars. It stands still for timeStop.poseSeconds (its ability picture when it has
// one) and emits 'timeStop' for the view. A Disrupted Lirili (the Railgun Spire's Disruptor) skips it like any ability.
import { CONFIG } from '../config.js';
import { distanceToFootprint } from './grid.js';
import { emit } from './util.js';
import { HERO_TYPES } from './buildings.js';

/** A defense Time Stop can stop: standing, a defense with an attack (not a trap), not a hero's altar. */
export function timeStoppable(b) {
  const d = b && CONFIG.defenses[b.type];
  return !!d && !b.destroyed && !d.trap && !HERO_TYPES.includes(b.type);
}

/** The defenses within `radius` tiles of (x, y) that Time Stop would stop. */
export function timeStopTargets(state, x, y, radius) {
  return state.buildings.filter((b) => timeStoppable(b) && distanceToFootprint(b, x, y) <= radius);
}

/** One step of Time Stop. Returns true while it holds the pose (the step is taken). */
export function stepTimeStop(state, e, T, dt) {
  if (e.timeStopPoseT > 0) {
    e.timeStopPoseT = Math.max(0, e.timeStopPoseT - dt);
    e.abilityPoseT = e.timeStopPoseT;
    e.attacking = false;
    return true;
  }
  if (e.entry) return false; // (on the path in from the map's edge: not yet)
  // The first one comes `first` s after it reaches the grass.
  e.timeStopT = (e.timeStopT ?? T.every - T.first) + dt;
  if (e.timeStopT < T.every) return false;
  const hit = timeStopTargets(state, e.x, e.y, T.radius);
  if (!hit.length) return false; // (waits, ready, until a defense is in reach)
  e.timeStopT = 0;
  e.timeStopPoseT = T.poseSeconds;
  e.abilityPoseT = T.poseSeconds;
  e.attacking = false;
  for (const b of hit) b.stunT = Math.max(b.stunT || 0, T.seconds);
  emit(state, 'timeStop', { id: e.id, x: e.x, y: e.y, radius: T.radius, seconds: T.seconds, ids: hit.map((b) => b.id) });
  return true;
}
