// v0.17 bosses (docs/design/v0.17.0-design-bosses.md): the Brainrot Blimp and the Crocadillo Catapult (Tung Tung Tronco
// and the Skibidi Drill were cut by Brady before release). Numbers live in CONFIG.enemies.<kind>; the schedule (which
// waves bring them) in bossSchedule.js.
// enemies.js calls in here from three places, each a marked block: bossOnSpawn (spawnEnemy), stepBoss (stepEnemyBody)
// and bossDeaths (removeDeadEnemies). Their shots in the air (thrown Glurbos, the Blimp's bombs) are
// state.bossShots, stepped by stepBossShots (simulate.js) and cleared with the wave.
import { CONFIG } from '../config.js';
import { MAP } from '../mapTiles.js';
import { GRASS_TILES } from '../mapGrass.js';
import { gridToScreen, distance } from './iso.js';
import { footprintCenter, distanceToFootprint, closestPointOnFootprint, fpW, fpH } from './grid.js';
import { getNav, distanceField, nextStep } from './pathfinding.js';
import { moveToward, walkToward } from './motion.js';
import { damageBuilding, enemyWeaken, findBuilding } from './combat.js';
import { emit, nextId } from './util.js';
import { dropTroopsAt } from './enemies.js';

const ENTRY_REACHED = 0.3; // (as enemies.js: close enough to the path entrance to start pathfinding)
const MELEE_REACH = 0.6;
const RECOIL_SECONDS = 0.3; // the squash-and-stretch after a throw (drawn by EnemyView)

const waveNumber = (state) => (state.wave && state.wave.number) || 1;
const isBellRuin = (b) => b.type === 'bell' && b.level === 0;
const isTrap = (b) => !!CONFIG.defenses[b.type]?.trap;
/** A building a boss can hit or aim at: standing, not a hidden trap, not the Village Bell's ruin. */
const hittable = (b) => b && !b.destroyed && !isTrap(b) && !isBellRuin(b);

// ---------- numbers by wave ----------
/** Glurbos a Crocadillo Catapult carries at wave n: ammo.base, +1 every ammo.perWaves past its fromWave, up to ammo.max. */
export function catapultAmmo(cfg, n) {
  const A = cfg.ammo;
  return Math.min(A.max, A.base + Math.floor(Math.max(0, n - cfg.fromWave) / A.perWaves));
}

// ---------- spawning ----------
/**
 * A boss just spawned. Every boss's facing is set here once, from the side of the screen it came from (left of the
 * Village Hall's center: it faces right; right of it: left), and never changes (EnemyView reads e.faceLeft).
 */
export function bossOnSpawn(state, e) {
  const cfg = CONFIG.enemies[e.kind];
  const hall = state.buildings.find((b) => b.type === 'townHall');
  const c = hall ? footprintCenter(hall) : { x: MAP.cols / 2, y: MAP.rows / 2 };
  e.faceLeft = gridToScreen(e.x, e.y).x > gridToScreen(c.x, c.y).x;
  if (cfg.fliesToHall) e.routeT = cfg.routeSeconds;
  if (cfg.ammo) e.ammo = catapultAmmo(cfg, waveNumber(state));
  if (cfg.toss) e.shotT = cfg.toss.every;
  emit(state, 'bossArrived', { id: e.id, kind: e.kind, x: e.x, y: e.y });
}

// ---------- stepping ----------
/**
 * One step of a v0.17 boss (its target already picked). Returns true when it handled the step; false lets the normal
 * enemy code run (Da Baby Car has its own, and a Crocadillo Catapult out of ammo rams like any melee troop).
 */
export function stepBoss(state, e, cfg, target, step, dt, rage, nav) {
  if (e.recoilT > 0) e.recoilT = Math.max(0, e.recoilT - dt);
  if (cfg.fliesToHall) { stepBlimp(state, e, cfg, target, step, dt, rage); return true; }
  if (cfg.standoff) return stepStandoff(state, e, cfg, target, step, dt, rage, nav || getNav(state));
  return false;
}

/** The Brainrot Blimp: a straight line to its target (the hall) over everything, then bombs it. */
function stepBlimp(state, e, cfg, hall, step, dt, rage) {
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
  emit(state, 'blimpBomb', { id: e.id, x: e.x, y: e.y, targetId: hall.id });
}

/**
 * The Crocadillo Catapult: walk the normal path until the target's center is within `standoff`
 * (closing to standoff - standoffMargin), then fire every `every` s while it stays in range (a warning line warnSeconds
 * before). Pushed out of range, the shot being aimed is cancelled and the timer starts over.
 */
function stepStandoff(state, e, cfg, target, step, dt, rage, nav) {
  if (cfg.ammo && !(e.ammo > 0)) { e.aim = null; return false; } // out of Glurbos: it rolls in and rams
  e.attacking = false;
  if (e.entry) {
    if (moveToward(e, e.entry.x, e.entry.y, step) <= ENTRY_REACHED) e.entry = e.route && e.route.length ? e.route.shift() : null;
    return true;
  }
  const shot = cfg.toss;
  const c = footprintCenter(target);
  const d = distance(e.x, e.y, c.x, c.y);
  if (d > cfg.standoff) {
    if (e.inRange) { e.inRange = false; e.aim = null; e.shotT = shot.every; }
    walkInto(state, e, cfg, target, c, d, step, rage, nav);
    return true;
  }
  if (!e.inRange) { e.inRange = true; e.shotT = shot.every; }
  if (d > cfg.standoff - cfg.standoffMargin) walkInto(state, e, cfg, target, c, d, step, rage, nav);
  if (e.disarmT > 0) { e.aim = null; return true; } // dazzled (Firework Showstopper): no shots, the timer waits
  e.shotT -= dt;
  if (e.shotT <= shot.warnSeconds) e.aim = aimFor(e, cfg, target, c);
  if (e.shotT > 0) return true;
  e.shotT += shot.every;
  e.aim = null;
  e.recoilT = RECOIL_SECONDS;
  const mult = rage.damage * (1 - enemyWeaken(e));
  tossGlurbo(state, e, cfg, target, c, mult);
  return true;
}

/** The warning before a throw: the Glurbo's landing spot. */
function aimFor(e, cfg, target, c) {
  return { kind: 'toss', x0: e.x, y0: e.y, x1: c.x, y1: c.y, targetId: target.id };
}

/**
 * Walk toward a standoff spot by the normal ground path: the distance field to within (standoff - margin - half the
 * footprint) of the target's edge, then a straight walk until the center is close enough. A wall (or building) the path
 * has to break is hit with its melee.
 */
function walkInto(state, e, cfg, target, c, d, step, rage, nav) {
  const want = cfg.standoff - cfg.standoffMargin;
  const half = Math.max(fpW(target), fpH(target)) / 2;
  const next = nextStep(nav, distanceField(nav, target, Math.max(MELEE_REACH, want - half), false), e.x, e.y, false);
  if (!next || next.goal) { walkToward(state, e, c.x, c.y, Math.min(step, Math.max(0, d - want))); return; }
  const blocker = next.blocker && !next.blocker.destroyed && next.blocker !== target ? next.blocker : null;
  if (!blocker) { moveToward(e, next.tx, next.ty, step); return; }
  if (distanceToFootprint(blocker, e.x, e.y) > MELEE_REACH) {
    const p = closestPointOnFootprint(blocker, e.x, e.y);
    moveToward(e, p.x, p.y, Math.min(step, Math.max(0, distance(e.x, e.y, p.x, p.y) - MELEE_REACH + 0.05)));
    return;
  }
  e.attacking = true;
  if (e.cooldown > 0 || e.disarmT > 0) return;
  e.cooldown = cfg.attackInterval;
  damageBuilding(state, blocker, cfg.damage * rage.damage * (1 - enemyWeaken(e)), e);
  emit(state, 'enemyAttack', { id: e.id, kind: e.kind, targetId: blocker.id });
}

/** Glurbo Toss: one Glurbo lobbed over everything onto the target (it lands in toss.flightTime s). */
function tossGlurbo(state, e, cfg, target, c, mult) {
  e.ammo = Math.max(0, (e.ammo || 0) - 1);
  shots(state).push({ id: nextId(state, 'bs'), kind: 'glurbo', ownerId: e.id, ownerKind: e.kind, ownerMaxHp: e.maxHp,
    x0: e.x, y0: e.y, x1: c.x, y1: c.y, x: e.x, y: e.y, t: 0, T: cfg.toss.flightTime, targetId: target.id, mult });
  emit(state, 'glurboThrown', { id: e.id, x: e.x, y: e.y, ammo: e.ammo });
}

// ---------- shots in the air ----------
function shots(state) {
  return state.bossShots || (state.bossShots = []);
}

/** Land thrown Glurbos and the Blimp's bombs (simulate.js, each step). */
export function stepBossShots(state, dt) {
  const list = state.bossShots;
  if (!list || !list.length) return;
  for (const s of list) {
    s.t += dt;
    if (s.kind === 'glurbo') {
      const k = Math.min(1, s.t / s.T);
      s.x = s.x0 + (s.x1 - s.x0) * k;
      s.y = s.y0 + (s.y1 - s.y0) * k;
    }
    if (s.t >= s.T) { s.done = true; if (s.kind === 'glurbo') landGlurbo(state, s); else landBomb(state, s); }
    if (state.gameOver) return;
  }
  state.bossShots = list.filter((s) => !s.done);
}

/** A thrown Glurbo lands: impact on the target, a share around it, then it stands up there dazed. */
function landGlurbo(state, s) {
  const cfg = CONFIG.enemies[s.ownerKind] || CONFIG.enemies.glurbocat;
  const T = cfg.toss;
  const owner = state.enemies.find((o) => o.id === s.ownerId) || null;
  const target = findBuilding(state, s.targetId);
  if (hittable(target)) damageBuilding(state, target, T.damage * s.mult, owner);
  for (const b of state.buildings) {
    if (b === target || !hittable(b) || distanceToFootprint(b, s.x1, s.y1) > T.splashRadius) continue;
    damageBuilding(state, b, T.damage * T.splashShare * s.mult, owner);
    if (state.gameOver) return;
  }
  const troops = dropDazedGlurbos(state, cfg, { kind: s.ownerKind, maxHp: s.ownerMaxHp }, 1, s.x1, s.y1);
  emit(state, 'glurboLanded', { x: s.x1, y: s.y1, radius: T.splashRadius, troops: troops.map((t) => t.id) });
}

/** A Blimp bomb lands on its target (the hall). */
function landBomb(state, s) {
  const target = findBuilding(state, s.targetId);
  const owner = state.enemies.find((o) => o.id === s.ownerId) || null;
  if (hittable(target)) damageBuilding(state, target, s.damage, owner);
  emit(state, 'blimpBombHit', { x: s.x, y: s.y, targetId: s.targetId });
}

/**
 * Glurbos from a Catapult (thrown, or spilled when it's destroyed): dazed toss.dazeSeconds (can't move or attack: the
 * `landing` hold, drawn without the drop), at toss.hpShare of the Catapult's health scale, paying toss.lootMult.
 */
export function dropDazedGlurbos(state, cfg, from, count, x, y) {
  const T = cfg.toss;
  if (!(count > 0)) return [];
  const parent = { kind: from.kind, maxHp: from.maxHp * T.hpShare };
  const out = dropTroopsAt(state, parent, T.kind, count, x, y, { landing: T.dazeSeconds });
  for (const t of out) { t.lootMult = T.lootMult; t.dazed = true; }
  return out;
}

// ---------- deaths ----------
/**
 * The nearest playable grass tile's center to (x, y) that no standing building covers (the Blimp's army never lands in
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
 * Bosses destroyed this step (removeDeadEnemies, before Da Baby Car's burst): the Blimp crashes (its army comes from the
 * shared deathSpawn burst, at groundSpot), the Catapult's loaded Glurbos spill.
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
      emit(state, 'blimpCrash', { id: e.id, x: e.x, y: e.y, radius: cfg.crash.radius });
    }
    if (cfg.ammo && e.ammo > 0) {
      const troops = dropDazedGlurbos(state, cfg, e, e.ammo, e.x, e.y);
      emit(state, 'glurboSpill', { id: e.id, x: e.x, y: e.y, troops: troops.map((t) => t.id) });
    }
  }
}
