// v0.17 boss (docs/design/v0.17.0-design-bosses.md): Tropy, the flying cat lobster (built as the Brainrot Blimp; the
// Crocadillo Catapult, Tung Tung Tronco and the Skibidi Drill were cut by Brady before release). Numbers live in
// CONFIG.enemies.tropy; the schedule (which waves bring it) in bossSchedule.js.
// enemies.js calls in here from three places, each a marked block: bossOnSpawn (spawnEnemy), stepBoss (stepEnemyBody)
// and bossDeaths (removeDeadEnemies). Its bombs in the air are
// state.bossShots, stepped by stepBossShots (simulate.js) and cleared with the wave.
import { CONFIG } from '../config.js';
import { MAP } from '../mapTiles.js';
import { GRASS_TILES } from '../mapGrass.js';
import { gridToScreen, distance } from './iso.js';
import { footprintCenter, distanceToFootprint } from './grid.js';
import { getNav } from './pathfinding.js';
import { moveToward } from './motion.js';
import { damageBuilding, enemyWeaken, findBuilding } from './combat.js';
import { emit, nextId } from './util.js';
import { enemyById } from './lookup.js';

const isBellRuin = (b) => b.type === 'bell' && b.level === 0;
const isTrap = (b) => !!CONFIG.defenses[b.type]?.trap;
/** A building a boss can hit or aim at: standing, not a hidden trap, not the Village Bell's ruin. */
const hittable = (b) => b && !b.destroyed && !isTrap(b) && !isBellRuin(b);

// ---------- spawning ----------
/**
 * A boss just spawned. A boss that heads straight for the Village Hall (Da Baby Car, Tropy) gets its facing here once,
 * from the side of the screen it came from (left of the Village Hall's center: it faces right; right of it: left), and
 * it never changes (EnemyView reads e.faceLeft). v0.19: Brr Brr Patapim walks from building to building, so he turns.
 */
export function bossOnSpawn(state, e) {
  const cfg = CONFIG.enemies[e.kind];
  const hall = state.buildings.find((b) => b.type === 'townHall');
  const c = hall ? footprintCenter(hall) : { x: MAP.cols / 2, y: MAP.rows / 2 };
  if (cfg.ramsToHall || cfg.fliesToHall) e.faceLeft = gridToScreen(e.x, e.y).x > gridToScreen(c.x, c.y).x;
  if (cfg.fliesToHall) e.routeT = cfg.routeSeconds;
  emit(state, 'bossArrived', { id: e.id, kind: e.kind, x: e.x, y: e.y });
}

// ---------- stepping ----------
/**
 * One step of a v0.17 boss (its target already picked). Returns true when it handled the step; false lets the normal
 * enemy code run (Da Baby Car has its own).
 */
export function stepBoss(state, e, cfg, target, step, dt, rage) {
  if (cfg.fliesToHall) { stepTropy(state, e, cfg, target, step, dt, rage); return true; }
  return false;
}

/** Tropy: a straight line to its target (the hall) over everything, then bombs it. */
function stepTropy(state, e, cfg, hall, step, dt, rage) {
  e.entry = null;
  if (e.routeT > 0) e.routeT = Math.max(0, e.routeT - dt);
  const c = footprintCenter(hall);
  if (distanceToFootprint(hall, e.x, e.y) > 0.05) moveToward(e, c.x, c.y, step);
  if (distanceToFootprint(hall, e.x, e.y) > 0.05) { e.attacking = false; return; }
  e.attacking = true;
  if (e.cooldown > 0 || e.disarmT > 0) return;
  e.cooldown = cfg.attackInterval;
  const dmg = cfg.damage * rage.damage * (1 - enemyWeaken(e));
  shots(state).push({ id: nextId(state, 'bs'), kind: 'bomb', ownerId: e.id, x: e.x, y: e.y, t: 0, T: CONFIG.projectiles.bomber.dropTime, targetId: hall.id, damage: dmg });
  emit(state, 'tropyBomb', { id: e.id, x: e.x, y: e.y, targetId: hall.id });
}

// ---------- shots in the air ----------
function shots(state) {
  return state.bossShots || (state.bossShots = []);
}

/** Land Tropy's bombs (simulate.js, each step). */
export function stepBossShots(state, dt) {
  const list = state.bossShots;
  if (!list || !list.length) return;
  for (const s of list) {
    s.t += dt;
    if (s.t >= s.T) { s.done = true; landBomb(state, s); }
    if (state.gameOver) return;
  }
  state.bossShots = list.filter((s) => !s.done);
}

/** A Tropy bomb lands on its target (the hall). */
function landBomb(state, s) {
  const target = findBuilding(state, s.targetId);
  const owner = enemyById(state, s.ownerId);
  if (hittable(target)) damageBuilding(state, target, s.damage, owner);
  emit(state, 'tropyBombHit', { x: s.x, y: s.y, targetId: s.targetId });
}

// ---------- deaths ----------
/**
 * The nearest playable grass tile's center to (x, y) that no standing building covers (Tropy's army never lands in
 * the lake or on the scenery). (x, y) itself when it's already on free grass.
 */
export function groundSpot(state, x, y) {
  const nav = getNav(state);
  const free = (c, r) => r >= 0 && c >= 0 && r < MAP.rows && c < MAP.cols && GRASS_TILES[r] && GRASS_TILES[r][c] === '1'
    && !(nav.occ[r * MAP.cols + c] && !nav.occ[r * MAP.cols + c].destroyed);
  const c0 = Math.floor(x), r0 = Math.floor(y);
  if (free(c0, r0)) return { x, y };
  for (let ring = 1; ring < Math.max(MAP.cols, MAP.rows); ring++) {
    let best = null, bestD = Infinity;
    for (let r = r0 - ring; r <= r0 + ring; r++) {
      for (let c = c0 - ring; c <= c0 + ring; c++) {
        if (Math.max(Math.abs(c - c0), Math.abs(r - r0)) !== ring || !free(c, r)) continue;
        const d = distance(x, y, c + 0.5, r + 0.5);
        if (d < bestD) { best = { x: c + 0.5, y: r + 0.5 }; bestD = d; }
      }
    }
    if (best) return best;
  }
  return { x, y };
}

/**
 * Bosses destroyed this step (removeDeadEnemies, before Da Baby Car's burst): Tropy crashes (its army comes from the
 * shared deathSpawn burst, at groundSpot).
 */
export function bossDeaths(state) {
  for (const e of state.enemies) {
    if (e.alive || e.bossDeathDone) continue;
    const cfg = CONFIG.enemies[e.kind];
    if (!cfg.boss) continue;
    e.bossDeathDone = true;
    if (e.popped) continue;
    if (cfg.crash) {
      for (const b of state.buildings) {
        if (hittable(b) && distanceToFootprint(b, e.x, e.y) <= cfg.crash.radius) damageBuilding(state, b, cfg.crash.damage, e);
        if (state.gameOver) return;
      }
      emit(state, 'tropyCrash', { id: e.id, x: e.x, y: e.y, radius: cfg.crash.radius });
    }
  }
}
