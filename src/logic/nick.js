// Nick Eh 30 (v0.19.6, Brady), the fourth boss: the Family Friendly Boss. Numbers in CONFIG.enemies.nick.censor.
//
// Family Friendly Filter: every censor.every s (the first censor.first s after he reaches the grass) he shouts and the
// censor.count strongest defenses within censor.radius tiles of him are Censored for censor.seconds (b.censorT): a
// black bar over them and they can't attack, the same places a Quandale stun stops (combat.js stepDefenses, beams.js,
// flockZap.js, skyNet.js, wizardWall.js). "Strongest" is a defense's base damage per second at its level (x its
// merge); traps, defenses without damage (the F.L.O.C.K Tower), heroes and spells are never censored. With no
// defense in reach the timer waits for one. Below censor.hurtAt of his health it's censor.hurtCount at once, and he
// shouts "Let's go!" once ('nickHype'). A disarmed, frozen or floating Nick doesn't censor.
import { CONFIG } from '../config.js';
import { isDefense, levelStats, mergeDpsMult } from './buildings.js';
import { distanceToFootprint } from './grid.js';
import { dazzledInterval } from './dazzle.js';
import { emit } from './util.js';

/** Is this building Censored right now? */
export const isCensored = (b) => !!b && !b.destroyed && b.censorT > 0;

/** A defense's base damage per second (its level's, x its merge), the number Nick ranks by; 0 for none. */
export function censorStrength(b) {
  if (!b || !isDefense(b.type) || CONFIG.defenses[b.type]?.trap) return 0;
  const stats = levelStats(b.type, b.level) || {};
  const perSecond = stats.damage != null ? stats.damage / dazzledInterval(b) : stats.dps || 0;
  return Number.isFinite(perSecond) && perSecond > 0 ? perSecond * mergeDpsMult(b) : 0;
}

/** Can Nick censor this building? (A standing defense with damage, not a trap, not hidden by a spell.) */
export const canCensor = (b) => !!b && !b.destroyed && !(b.spellInvisT > 0) && censorStrength(b) > 0;

/** How many defenses one censor hits for this Nick (more once he's badly hurt). */
export function censorCount(e, C = CONFIG.enemies.nick.censor) {
  return e.hp / (e.maxHp || e.hp || 1) <= C.hurtAt ? C.hurtCount : C.count;
}

/** The defenses a censor hits: the strongest within the radius, nearer first on a tie. */
export function censorTargets(state, e, C = CONFIG.enemies.nick.censor) {
  return state.buildings
    .filter((b) => canCensor(b) && distanceToFootprint(b, e.x, e.y) <= C.radius)
    .map((b) => ({ b, s: censorStrength(b), d: distanceToFootprint(b, e.x, e.y) }))
    .sort((a, z) => z.s - a.s || a.d - z.d)
    .slice(0, censorCount(e, C))
    .map((x) => x.b);
}

/** Nick's step (enemies.js stepEnemyBody): the timer, the half-health shout, and a censor when it's due. */
export function stepCensorAbility(state, e, cfg, dt) {
  const C = cfg.censor;
  if (e.censorPoseT > 0) e.censorPoseT = Math.max(0, e.censorPoseT - dt);
  if (!e.hyped && e.hp / (e.maxHp || e.hp || 1) <= C.hurtAt) {
    e.hyped = true;
    emit(state, 'nickHype', { id: e.id, x: e.x, y: e.y });
  }
  if (e.entry || e.disarmT > 0 || e.frozenT > 0 || e.floatT > 0) return;
  if (e.censorCd === undefined) e.censorCd = C.first;
  e.censorCd = Math.max(0, e.censorCd - dt);
  if (e.censorCd > 0) return;
  const hit = censorTargets(state, e, C);
  if (!hit.length) return; // waits for a defense in reach
  for (const b of hit) b.censorT = Math.max(b.censorT || 0, C.seconds);
  e.censorCd = C.every;
  e.censorPoseT = C.poseSeconds;
  emit(state, 'familyFriendly', { id: e.id, x: e.x, y: e.y, radius: C.radius, ids: hit.map((b) => b.id) });
}

/** Censored defenses count down (specialEnemies.js, every step). */
export function stepCensored(state, dt) {
  for (const b of state.buildings) {
    if (!(b.censorT > 0)) continue;
    b.censorT = Math.max(0, b.censorT - dt);
    if (!b.censorT) emit(state, 'buildingUncensored', { id: b.id });
  }
}
