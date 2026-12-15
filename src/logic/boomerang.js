// Blade Tower (v0.23, CONFIG.defenses.boomerang; type `boomerang`, shown as the Blade Tower) and its merge's Full Circle
// (the Cyclone Glaive, CONFIG.merges.boomerang.glaive). docs/design/v0.23.0-blade-tower.md.
//
// Throws: when its cooldown is up and an enemy is in range, Blade throws a boomerang at it (the tower starts on Last
// priority). The boomerang flies an oval loop from the tower out to `past` tiles beyond its target and back, `width`
// tiles across, in `flight` s (shorter throws are quicker). Every enemy it passes within `hitRadius` is hit once on the
// way out and once on the way back, up to `perPass` enemies each way: ground and air, never dodged (a spinning Ballerina
// is swept up like everyone else), no splash, so a lone tank or boss takes two small hits. The boomerang is a tower
// projectile (state.projectiles, kind 'boomerang', p.boomerang) stepped by stepBoomerang from combat.js
// stepTowerProjectile; the throw comes from combat.js stepDefenses (stepBladeTower), like the MultiTurret's volleys.
//
// RV Lab perks (abilityConfig.js): Wide Arc (loopWidthPct), Return Fire (returnPct: the way back hits harder), Long Haul /
// Razor Glaive (passHits), Twin Throw / Hat Trick (boomerangs: the second loops the other way, the third goes to the
// next enemy), Ricochet (bladeBounce: a knockout bounces on to the nearest enemy), Boomerang Storm (every
// rangStormEvery-th throw is rangStormCount boomerangs in a ring), Bonk (bonkStun: the second hit of a throw stuns,
// bosses are slowed), Keen Eye (seeInvisible + revealHidden), Swat (swatShots: boomerangs knock enemy shots out of the
// air), Disarm (rattleOnHit: combat.js hitEffects) and Bodyguard (guardRadius: every `guardEvery` s a spare boomerang
// knocks down a shot aimed at a building near the tower).
//
// Full Circle (merged): every `every` s with an enemy in range, Blade throws his great glaive once around the tower at
// the edge of its range (kind 'glaive', p.glaive): every enemy in the ring's band takes `mult` x a hit, once a lap.
// Mastery A, Tempest: more laps, a wider ring, sooner, a slow, a bigger hit. Mastery B, Seeker: after its laps the
// glaive bounces from enemy to enemy in range, each bounce `bounceMult` x a hit (Building Speed: each harder than the
// last; Keen Edge: more against armor; Never Misses: a knockout gives a free bounce).
// Runtime fields only (never saved): b.glaiveT, b.guardT, b.throws, the projectiles themselves.
import { CONFIG } from '../config.js';
import { typeConfig, mergedConfigOf, masteryFxOf, mergeShotMult } from './buildings.js';
import { abilityFx, towerDamageMult, towerFireInterval, towerRange } from './abilities.js';
import { damageEnemy, enemyIsAir, isBurrowedUnseen, hitEffects, onTowerKill, towerHits, validTargets, applySlow, applyStun } from './combat.js';
import { revealEnemy } from './enemies.js';
import { footprintCenter } from './grid.js';
import { distance } from './iso.js';
import { priorityScore } from './targeting.js';
import { emit, nextId } from './util.js';
import { buildingById, enemyById } from './lookup.js';

const TAU = Math.PI * 2;
// Shortest throw's share of the full flight time (a boomerang thrown at an enemy right next to the tower comes back sooner).
const MIN_FLIGHT_SHARE = 0.45;
// The third boomerang of Hat Trick, with no second enemy to go to: this far off the first one's line (radians).
const HAT_TRICK_TURN = 0.45;
// Enemy shots too big to swat (La Vaca Saturno's boulder, Big Yahu's missile). Boss shots aren't in state.projectiles.
const UNSWATTABLE = new Set(['vaca', 'missile']);
// The Cyclone Glaive's bounces (Seeker): how fast it flies from enemy to enemy (tiles per second).
const SEEK_SPEED = 22;

/** A Blade Tower's (or Cyclone Glaive's) throw numbers right now. */
export function boomerangStats(b) {
  const B = typeConfig(b.type).boomerang, fx = abilityFx(b);
  return {
    flight: B.flight, past: B.past,
    width: B.width * (1 + (fx.loopWidthPct || 0) / 100),
    // its reach: at least half the loop's width, so both ways sweep the whole oval (the enemy it was thrown at, on the
    // loop's middle line, is always hit out and back)
    hitRadius: Math.max(B.hitRadius, (B.width * (1 + (fx.loopWidthPct || 0) / 100)) / 2),
    perPass: Math.max(B.perPass, fx.passHits || 0),
    returnMult: 1 + (fx.returnPct || 0) / 100,
    boomerangs: Math.max(1, fx.boomerangs || 1),
    stormEvery: fx.rangStormEvery || 0, stormCount: fx.rangStormCount || 0,
    bounce: fx.bladeBounce || 0, bonk: fx.bonkStun || 0, swat: !!fx.swatShots, reveal: !!fx.revealHidden,
    guardRadius: fx.guardRadius || 0, guardEvery: B.guardEvery
  };
}

/** One boomerang's damage: the level's hit with the tower's damage perks (a Cyclone Glaive's x its merge multiplier). */
function shotDamage(b) {
  const lvl = typeConfig(b.type).levels[b.level - 1];
  return lvl ? lvl.damage * towerDamageMult(b) * mergeShotMult(b) : 0;
}

/** A Cyclone Glaive's Full Circle numbers right now, or null for anything else. */
export function fullCircleStats(b) {
  const m = mergedConfigOf(b);
  if (!m || !m.glaive) return null;
  const G = m.glaive, mfx = masteryFxOf(b);
  const mult = mfx.glaiveMult || G.mult;
  return {
    every: Math.max(2, G.every - (mfx.glaiveEveryCut || 0)), lap: G.lap, laps: Math.max(1, mfx.glaiveLaps || 1),
    half: (G.width / 2) * (mfx.glaiveWidthMult || 1), mult, damage: shotDamage(b) * mult, slow: mfx.glaiveSlow || 0,
    slowSeconds: G.slowSeconds,
    bounces: mfx.seekBounces || 0, bounceMult: G.bounceMult, ramp: mfx.seekRampPct || 0, armor: mfx.seekArmor || 1,
    killBonus: !!mfx.seekKillBonus
  };
}

/** Where a boomerang is at angle `a` (0 at the tower, PI at the far end of its loop, 2 PI back). */
function loopPoint(L, a) {
  const cx = L.ox + (L.ux * L.len) / 2, cy = L.oy + (L.uy * L.len) / 2;
  const c = Math.cos(a), s = Math.sin(a) * L.half * L.side;
  return { x: cx - (L.ux * c * L.len) / 2 - L.uy * s, y: cy - (L.uy * c * L.len) / 2 + L.ux * s };
}

/** Throw one boomerang from `b` toward (tx, ty), its loop bent to `side` (1 or -1). `len`: how far out it goes. */
function throwOne(state, b, dirX, dirY, len, side, st, quiet) {
  const c = footprintCenter(b), hits = towerHits(b);
  const n = Math.hypot(dirX, dirY) || 1;
  const full = towerRange(b) + st.past;
  const L = {
    ox: c.x, oy: c.y, ux: dirX / n, uy: dirY / n, len: Math.max(0.5, len), half: st.width / 2, side,
    t: 0, flight: st.flight * Math.max(MIN_FLIGHT_SHARE, Math.min(1, len / full)),
    hitOut: [], hitBack: [], perPass: st.perPass, returnMult: st.returnMult, hitRadius: st.hitRadius
  };
  const p = {
    id: nextId(state, 'p'), kind: 'boomerang', owner: 'tower', sourceId: b.id, tower: b.type, merged: !!b.merged,
    x: c.x, y: c.y, startX: c.x, startY: c.y, targetId: null, progress: 0,
    damage: shotDamage(b), splashRadius: 0, pool: null, hitsGround: hits.ground, hitsAir: hits.air,
    fx: abilityFx(b), boomerang: L, done: false
  };
  state.projectiles.push(p);
  if (!quiet) emit(state, 'projectileFired', { id: p.id, kind: p.kind, sourceId: b.id });
  return p;
}

/** A throw: one boomerang (Twin Throw: two, mirrored; Hat Trick: a third at the next enemy), or a Boomerang Storm. */
function throwBoomerangs(state, b, target) {
  const st = boomerangStats(b), c = footprintCenter(b);
  b.throws = (b.throws || 0) + 1;
  const full = towerRange(b) + st.past;
  if (st.stormEvery && st.stormCount && b.throws % st.stormEvery === 0) {
    const a0 = Math.atan2(target.y - c.y, target.x - c.x);
    for (let i = 0; i < st.stormCount; i++) {
      const a = a0 + (TAU * i) / st.stormCount;
      throwOne(state, b, Math.cos(a), Math.sin(a), full, i % 2 ? -1 : 1, st, i > 0);
    }
    emit(state, 'boomerangStorm', { sourceId: b.id, count: st.stormCount });
    return;
  }
  const dx = target.x - c.x, dy = target.y - c.y;
  const len = Math.min(full, Math.hypot(dx, dy) + st.past);
  throwOne(state, b, dx, dy, len, 1, st, false);
  if (st.boomerangs >= 2) throwOne(state, b, dx, dy, len, -1, st, true);
  if (st.boomerangs >= 3) {
    // Hat Trick: the next enemy by the tower's priority, or a little off the first line when there is none.
    const score = priorityScore(state, b);
    const d2 = (e) => (e.x - c.x) ** 2 + (e.y - c.y) ** 2;
    const other = validTargets(state, b).filter((e) => e !== target).sort((p, q) => score(p, d2(p)) - score(q, d2(q)))[0];
    if (other) throwOne(state, b, other.x - c.x, other.y - c.y, Math.min(full, Math.sqrt(d2(other)) + st.past), 1, st, true);
    else {
      const a = Math.atan2(dy, dx) + HAT_TRICK_TURN;
      throwOne(state, b, Math.cos(a), Math.sin(a), len, 1, st, true);
    }
  }
}

/** A Cyclone Glaive's Full Circle: the glaive goes once (or more) around the tower at the edge of its range. */
function throwGlaive(state, b, target, F) {
  const c = footprintCenter(b), hits = towerHits(b);
  const r = Math.max(1, towerRange(b) - F.half);
  const a0 = Math.atan2(target.y - c.y, target.x - c.x);
  const p = {
    id: nextId(state, 'p'), kind: 'glaive', owner: 'tower', sourceId: b.id, tower: b.type, merged: true,
    x: c.x + Math.cos(a0) * r, y: c.y + Math.sin(a0) * r, startX: c.x, startY: c.y, targetId: null, progress: 0,
    damage: F.damage, splashRadius: 0, pool: null, hitsGround: hits.ground, hitsAir: hits.air, fx: {},
    glaive: { ox: c.x, oy: c.y, r, a0, swept: 0, total: TAU * F.laps, lap: F.lap, half: F.half, lastLap: {}, F,
      mode: 'ring', seekLeft: F.bounces, seekHit: [], seekN: 0, seekGuard: 0, range: towerRange(b) },
    done: false
  };
  state.projectiles.push(p);
  emit(state, 'projectileFired', { id: p.id, kind: 'glaive', sourceId: b.id });
  emit(state, 'fullCircle', { sourceId: b.id, x: c.x, y: c.y, radius: r, half: F.half, seconds: F.lap * F.laps });
}

/** Can a boomerang hit this enemy (alive, in its layer, not tunneling unseen)? */
function hittable(p, e) {
  return e.alive && !isBurrowedUnseen(e) && (enemyIsAir(e) ? p.hitsAir : p.hitsGround);
}

/** Distance from (px, py) to the segment (ax, ay)-(bx, by), and how far along it (0-1) the nearest point is. */
function segmentDistance(ax, ay, bx, by, px, py) {
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
  const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2)) : 0;
  return { d: Math.hypot(px - (ax + vx * t), py - (ay + vy * t)), t };
}

/** Stun an enemy, or slow it if it's a boss. */
function stunOrSlow(e, seconds) {
  if (CONFIG.enemies[e.kind]?.boss) applySlow(e, CONFIG.rules.bossSlow ?? 0.5, seconds);
  else applyStun(e, seconds);
}

/** An enemy shot a boomerang can knock out of the air. */
function swattable(state, q) {
  if (q.owner !== 'enemy' || q.done || UNSWATTABLE.has(q.kind)) return false;
  const src = enemyById(state, q.sourceId);
  return !(src && CONFIG.enemies[src.kind]?.boss);
}

function swat(state, q, sourceId, guard = false) {
  q.done = true;
  q.swatted = true;
  emit(state, 'shotSwatted', { x: q.x, y: q.y, kind: q.kind, sourceId, guard });
}

/** Ricochet: a knockout bounces the boomerang on to the nearest other enemy within `reach`, once. */
function ricochet(state, p, from, reach, pass) {
  let next = null, best = Infinity;
  for (const o of state.enemies) {
    if (o === from || !hittable(p, o) || pass.includes(o.id)) continue;
    const d = distance(from.x, from.y, o.x, o.y);
    if (d <= reach && d < best) { next = o; best = d; }
  }
  if (!next) return;
  pass.push(next.id);
  emit(state, 'bladeBounce', { fromX: from.x, fromY: from.y, x: next.x, y: next.y });
  damageEnemy(state, next, p.damage, 'boomerang');
  if (!next.alive) onTowerKill(state, p, next);
  else hitEffects(state, p, next, { x: next.x - from.x, y: next.y - from.y });
}

/** One step of a boomerang's loop: move it, hit what it passes, swat shots. */
export function stepBoomerang(state, p, dt) {
  const L = p.boomerang;
  const x0 = p.x, y0 = p.y;
  L.t = Math.min(L.flight, L.t + dt);
  const a = (TAU * L.t) / L.flight;
  const at = loopPoint(L, a);
  p.x = at.x; p.y = at.y;
  p.progress = L.t / L.flight;
  const back = a > Math.PI;
  const pass = back ? L.hitBack : L.hitOut;
  // Enemies within reach of the stretch just flown, in the order the boomerang reaches them.
  const hits = [];
  for (const e of state.enemies) {
    if (!hittable(p, e) || pass.includes(e.id)) continue;
    const s = segmentDistance(x0, y0, at.x, at.y, e.x, e.y);
    if (s.d <= L.hitRadius) hits.push({ e, t: s.t });
  }
  hits.sort((m, n) => m.t - n.t);
  const fx = p.fx || {};
  for (const { e } of hits) {
    if (pass.length >= L.perPass) break;
    pass.push(e.id);
    if (fx.revealHidden && e.hidden) revealEnemy(state, e); // Keen Eye
    const second = back && L.hitOut.includes(e.id);
    damageEnemy(state, e, p.damage * (back ? L.returnMult : 1), 'boomerang');
    if (!e.alive) {
      onTowerKill(state, p, e);
      if (fx.bladeBounce && !state.gameOver) ricochet(state, p, e, fx.bladeBounce, pass);
    } else {
      hitEffects(state, p, e, { x: at.x - x0, y: at.y - y0 });
      if (second && fx.bonkStun && e.alive) { stunOrSlow(e, fx.bonkStun); emit(state, 'bonk', { id: e.id, x: e.x, y: e.y }); } // Bonk
    }
    if (state.gameOver) return;
  }
  // Swat: enemy shots in its way are knocked out of the air.
  if (fx.swatShots) {
    for (const q of state.projectiles) {
      if (swattable(state, q) && segmentDistance(x0, y0, at.x, at.y, q.x, q.y).d <= L.hitRadius + 0.25) swat(state, q, p.sourceId);
    }
  }
  if (L.t >= L.flight) p.done = true; // caught
}

/** Was this enemy (at cumulative angle `fromA` .. `toA` of the sweep) passed by the glaive, and in which lap? */
function sweptLap(G, e, fromA, toA) {
  const ang = Math.atan2(e.y - G.oy, e.x - G.ox) - G.a0;
  const k = ang + Math.ceil((fromA - ang) / TAU) * TAU; // the first point of the sweep (>= fromA) where it passes over it
  return k <= toA && k < G.total - 1e-9 ? Math.floor(k / TAU + 1e-9) : -1; // (the end of the last lap is the start of the first)
}

/** One glaive bounce (Seeker): hit the target, then pick the next one. */
function seekHit(state, p, e) {
  const G = p.glaive, F = G.F;
  G.seekHit.push(e.id);
  let dmg = (p.damage / F.mult) * F.bounceMult * (1 + (F.ramp * G.seekN) / 100);
  if (e.armor > 0) dmg *= F.armor;                                    // Keen Edge
  G.seekN++;
  emit(state, 'glaiveBounce', { x: e.x, y: e.y, id: e.id });
  damageEnemy(state, e, dmg, 'glaive');
  if (!e.alive && F.killBonus && G.seekGuard < F.bounces * 2) G.seekGuard++; // Never Misses: a knockout's bounce is free
  else G.seekLeft--;
}

/** The next enemy for the glaive to bounce to: the nearest one in the tower's range, never the one it just hit. */
function nextSeek(state, p) {
  const G = p.glaive;
  let best = null, bd = Infinity;
  for (const e of state.enemies) {
    if (!hittable(p, e) || e.hidden || e.id === G.seekHit[G.seekHit.length - 1]) continue;
    if (distance(G.ox, G.oy, e.x, e.y) > G.range) continue;
    const d = distance(p.x, p.y, e.x, e.y);
    if (d < bd) { best = e; bd = d; }
  }
  return best;
}

/** One step of the Cyclone Glaive's Full Circle: around the ring, then (Seeker) from enemy to enemy. */
export function stepGlaive(state, p, dt) {
  const G = p.glaive, F = G.F;
  if (G.mode === 'ring') {
    const from = G.swept;
    G.swept = Math.min(G.total, G.swept + (TAU * dt) / G.lap);
    const a = G.a0 + G.swept;
    p.x = G.ox + Math.cos(a) * G.r; p.y = G.oy + Math.sin(a) * G.r;
    p.progress = G.swept / G.total;
    for (const e of state.enemies) {
      if (!hittable(p, e)) continue;
      if (Math.abs(distance(G.ox, G.oy, e.x, e.y) - G.r) > G.half) continue;
      const lap = sweptLap(G, e, from, G.swept);
      if (lap < 0 || G.lastLap[e.id] === lap) continue;
      G.lastLap[e.id] = lap;
      damageEnemy(state, e, p.damage, 'glaive');
      if (e.alive && F.slow) applySlow(e, F.slow, F.slowSeconds);   // Eye of the Storm
      if (state.gameOver) return;
    }
    if (G.swept < G.total) return;
    if (!(G.seekLeft > 0)) { p.done = true; return; }
    G.mode = 'seek';
    G.targetId = null;
  }
  // Seeker: fly to the next enemy, hit it, pick another, until the bounces run out or nothing is left in range.
  let e = G.targetId ? enemyById(state, G.targetId) : null;
  if (!e || !hittable(p, e)) {
    e = nextSeek(state, p);
    if (!e) { p.done = true; return; }
    G.targetId = e.id;
  }
  const d = distance(p.x, p.y, e.x, e.y), step = SEEK_SPEED * dt;
  if (d > step) { p.x += ((e.x - p.x) / d) * step; p.y += ((e.y - p.y) / d) * step; return; }
  p.x = e.x; p.y = e.y;
  seekHit(state, p, e);
  G.targetId = null;
  if (!(G.seekLeft > 0)) p.done = true;
}

/** Bodyguard: every guardEvery s, knock down the nearest enemy shot aimed at a building within guardRadius of the tower. */
function stepGuard(state, b, dt, st) {
  if (!st.guardRadius) return;
  b.guardT = (b.guardT || 0) + dt;
  if (b.guardT < st.guardEvery) return;
  const c = footprintCenter(b);
  let best = null, bd = Infinity;
  for (const q of state.projectiles) {
    if (!swattable(state, q)) continue;
    const t = buildingById(state, q.targetId);
    if (!t || t.destroyed) continue;
    const tc = footprintCenter(t);
    if (distance(c.x, c.y, tc.x, tc.y) > st.guardRadius) continue;
    const d = distance(c.x, c.y, q.x, q.y);
    if (d < bd) { best = q; bd = d; }
  }
  if (!best) { b.guardT = st.guardEvery; return; } // ready for the next shot that comes
  b.guardT = 0;
  swat(state, best, b.id, true);
}

/**
 * One step of a Blade Tower / Cyclone Glaive (combat.js stepDefenses, after its cooldown ran down): Bodyguard, Full
 * Circle's timer, and a new throw when the cooldown is up and `target` (an enemy in range) exists.
 */
export function stepBladeTower(state, b, dt, target) {
  const st = boomerangStats(b);
  stepGuard(state, b, dt, st);
  const F = fullCircleStats(b);
  if (F) {
    b.glaiveT = (b.glaiveT || 0) + dt;
    if (target && b.glaiveT >= F.every && !state.projectiles.some((q) => q.glaive && q.sourceId === b.id)) {
      b.glaiveT = 0;
      throwGlaive(state, b, target, F);
    }
  }
  if (!target || b.cooldown > 0) return;
  throwBoomerangs(state, b, target);
  b.cooldown = towerFireInterval(b);
}
