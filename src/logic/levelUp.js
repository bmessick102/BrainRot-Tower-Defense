// Steve (v0.17, CONFIG.enemies.steve.levelUp): a melee troop who levels up the crowd around him.
// Every `every` s (the first firstMin..firstMax s after he spawns, random so a group doesn't shout in sync) he raises
// every living non-boss enemy within `radius` tiles, himself included, one level (e.boosts), up to `maxLevel`:
//   - health: maxHp = its health before any level x (1 + boosts x hpPer), and it heals by what that adds;
//   - damage and speed: x (1 + boosts x damagePer) and x (1 + boosts x speedPer), read by enrage.js enrageFactor, so
//     every attack (melee, shots, breath, missiles) and its movement get them.
// The health bar's level number follows its health (enemyLevel); EnemyView adds a gold chevron per level.
import { CONFIG } from '../config.js';
import { distance } from './iso.js';
import { emit, random } from './util.js';

/** Steve's level-up numbers (CONFIG.enemies.steve.levelUp), or null without him. */
export const levelUpRules = () => CONFIG.enemies.steve?.levelUp || null;

/** Damage and speed multipliers for an enemy's levels (1 and 1 with none). */
export function levelUpFactor(e) {
  const L = levelUpRules();
  const n = (e && e.boosts) || 0;
  if (!L || n <= 0) return { damage: 1, speed: 1 };
  return { damage: 1 + n * L.damagePer, speed: 1 + n * L.speedPer };
}

/** Raise one enemy a level (if it can go higher). Returns true when it did. */
export function levelUpEnemy(e, L = levelUpRules()) {
  if (!L || !e.alive || CONFIG.enemies[e.kind].boss || (e.boosts || 0) >= L.maxLevel) return false;
  if (e.baseMaxHp === undefined) e.baseMaxHp = e.maxHp;
  e.boosts = (e.boosts || 0) + 1;
  const max = Math.round(e.baseMaxHp * (1 + e.boosts * L.hpPer));
  e.hp = Math.min(max, e.hp + (max - e.maxHp));
  e.maxHp = max;
  e.levelFlashT = 0.6; // EnemyView: a gold flash
  return true;
}

/** Steve's step: the timer, and the level-up when it runs out (his shout pose shows for poseSeconds). */
export function stepLevelUp(state, e, cfg, dt) {
  const L = cfg.levelUp;
  if (e.abilityPoseT > 0) e.abilityPoseT = Math.max(0, e.abilityPoseT - dt);
  if (e.levelNext === undefined) e.levelNext = L.firstMin + random(state) * (L.firstMax - L.firstMin);
  e.levelNext -= dt;
  if (e.levelNext > 0) return;
  e.levelNext += L.every;
  const ids = [];
  for (const o of state.enemies) {
    if (!o.alive || distance(e.x, e.y, o.x, o.y) > L.radius) continue;
    if (levelUpEnemy(o, L)) ids.push(o.id);
  }
  e.abilityPoseT = L.poseSeconds;
  emit(state, 'enemyLevelUp', { id: e.id, x: e.x, y: e.y, radius: L.radius, ids });
}

/** Run the level flash down (every enemy, each step). */
export function stepLevelFlash(e, dt) {
  if (e.levelFlashT > 0) e.levelFlashT = Math.max(0, e.levelFlashT - dt);
}
