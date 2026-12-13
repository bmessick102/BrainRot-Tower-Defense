// The Rizzler (v0.17, CONFIG.enemies.rizzler.dazzle): a ranged enemy who throws cookies and dazzles defenses.
// Every `every` s of attacking (the first firstMin..firstMax s after he starts), the defense he's throwing at is
// dazzled for `seconds` (b.dazzleT): it stops defending (no shots, beams, zaps, nets or walls: the same places a
// Quandale stun stops) and instead shoots the nearest other standing defense in its range with its base attack (Brady's
// call): its level's damage at its type's own fire interval (a Tower of Rah or anything without one: every second, at
// its beam's damage per second), x damageMult. No perks, auras, spells or buffs, so upgrading a defense never makes it
// a worse traitor (a merged defense keeps its merge: that is the building itself). A defense with no damage (the
// F.L.O.C.K Tower) just stops. If his target isn't a defense (nothing else in reach), the timer waits for one. Traps are never dazzled.
// Drawn tinted in the effect color 'dazzled' (effectColors.js) with hearts; each shot is a pink tracer ('dazzleShot').
import { CONFIG } from '../config.js';
import { isDefense, levelStats, typeConfig, mergedConfigOf } from './buildings.js';
import { towerRange } from './abilities.js';
import { footprintCenter, distanceToFootprint } from './grid.js';
import { emit, random } from './util.js';
import { buildingById } from './lookup.js';

/** Can this building be dazzled? (A standing defense that isn't a trap.) */
export function canDazzle(b) {
  return !!b && !b.destroyed && isDefense(b.type) && !CONFIG.defenses[b.type]?.trap;
}

/** Is this building dazzled right now? */
export const isDazzled = (b) => !!b && !b.destroyed && b.dazzleT > 0;

/** Dazzle a defense for `seconds` (the longer of what's left and the new one). */
export function dazzleBuilding(state, b, seconds, by = null) {
  if (!canDazzle(b)) return false;
  b.dazzleT = Math.max(b.dazzleT || 0, seconds);
  b.dazzleCd = 0; // its first wild shot comes right away
  emit(state, 'buildingDazzled', { id: b.id, seconds, by: by ? by.id : null });
  return true;
}

/** The Rizzler's step: count down while he's attacking, then dazzle the defense he's throwing at. */
export function stepDazzleAbility(state, e, cfg, dt) {
  const D = cfg.dazzle;
  if (e.abilityPoseT > 0) e.abilityPoseT = Math.max(0, e.abilityPoseT - dt);
  if (!e.attacking || e.disarmT > 0) return;
  if (e.dazzleNext === undefined) e.dazzleNext = D.firstMin + random(state) * (D.firstMax - D.firstMin);
  e.dazzleNext = Math.max(0, e.dazzleNext - dt);
  if (e.dazzleNext > 0) return;
  const target = buildingById(state, e.targetId);
  if (!canDazzle(target)) return; // waits until he's throwing at a defense
  dazzleBuilding(state, target, D.seconds, e);
  e.dazzleNext = D.every;
  e.abilityPoseT = D.poseSeconds;
}

/** A dazzled defense's base fire interval: its type's (x its merge's), or 1 s for one without (a beam). */
export function dazzledInterval(b) {
  const m = mergedConfigOf(b);
  const iv = (typeConfig(b.type).fireInterval || 0) * (m ? m.fireIntervalMult || 1 : 1);
  return Number.isFinite(iv) && iv > 0 ? iv : 1;
}

/** What one dazzled shot of this defense deals: its base attack x damageMult (0 for one without damage). */
export function dazzledShotDamage(b) {
  const stats = levelStats(b.type, b.level) || {};
  const m = mergedConfigOf(b);
  const base = stats.damage != null ? stats.damage * (m ? m.fireIntervalMult || 1 : 1) : stats.dps ? stats.dps * dazzledInterval(b) : 0;
  const D = CONFIG.enemies.rizzler?.dazzle;
  return base > 0 && D ? base * D.damageMult : 0;
}

/** The nearest other standing defense (not a trap) in this defense's range, or null. */
export function dazzleTarget(state, b) {
  const c = footprintCenter(b), range = towerRange(b);
  let best = null, bestD = Infinity;
  for (const o of state.buildings) {
    if (o === b || !canDazzle(o) || o.spellInvisT > 0) continue;
    const d = distanceToFootprint(o, c.x, c.y);
    if (d <= range && d < bestD) { best = o; bestD = d; }
  }
  return best;
}

/**
 * A dazzled defense's step (combat.js stepDefenses, instead of defending): the dazzle runs down here, and it shoots the
 * nearest other defense in range every fire interval. `damageBuilding` is passed in (combat.js owns it).
 */
export function stepDazzled(state, b, dt, damageBuilding) {
  b.dazzleT = Math.max(0, b.dazzleT - dt);
  const interval = dazzledInterval(b);
  b.dazzleCd = Math.max(0, (b.dazzleCd || 0) - dt);
  if (b.dazzleCd > 0) return;
  const target = dazzleTarget(state, b);
  if (!target) return;
  const dmg = dazzledShotDamage(b);
  if (!(dmg > 0)) return;
  b.dazzleCd = interval;
  const from = footprintCenter(b), to = footprintCenter(target);
  emit(state, 'dazzleShot', { fromId: b.id, toId: target.id, x1: from.x, y1: from.y, x2: to.x, y2: to.y });
  damageBuilding(state, target, dmg);
}
