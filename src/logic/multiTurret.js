// MultiTurret (v0.16, CONFIG.defenses.multiTurret) and its merge, the Barrage Bastion (CONFIG.merges.multiTurret).
//
// Volleys: when its cooldown is up and an enemy is in range it starts a volley of `balls` small cannonballs, fired one
// every `gap` s (sequential, like the Mortar's Barrage burst). Each ball picks the enemy in range this volley hasn't shot
// yet, nearest first; when every enemy in range has been shot it starts over (so one enemy takes them all). The tower
// turns to face each ball's target (b.aimId, read by BuildingView). The cooldown runs from the volley's start
// (towerFireInterval: 2.5 s), so a volley never delays the next one. Balls fly through combat.js fireDefense with no
// splash: single-target hits (a spinning Ballerina dodges them unless Proximity Fuse sets p.noDodge).
// Light Shot: huge enemies (Space 10+) take lightShot.mult of a ball's hit (combat.js hitMult; Armor Breaker removes it).
//
// RV Lab perks (abilityConfig.js): more balls (volleyBalls), Quick Loader (volleyGapMult; cooldownCutPct in
// towerFireInterval), Chain Feed (a kill adds a ball to its volley, chainFeedKill), Bullet Storm (every stormEvery-th
// volley is stormBalls), Shrapnel Shell (p.shrapnel: combat.js splashes around the target), Siege Rounds (the volley's
// last ball stuns), Proximity Fuse (p.noDodge), the rest in combat.js hitMult / hitEffects.
//
// Spin-Up (merged): every volley fired while an enemy is in range adds a step (b.spin, up to spinUp.steps); each step
// cuts the cooldown by spinUp.cut (towerFireInterval). With nothing in range it loses a step every coolSeconds. Mastery:
// Belt Feed (volleyBalls), Hot Start (each wave starts at spinStart steps, held until its first volley, and cools a step
// every spinCoolSeconds), Incendiary Rounds / Flak Curtain (at full spin, balls burn / ground flyers), Meltdown (at full
// spin, every meltdownEvery s a sweep of meltdownBalls balls, b.sweep). Runtime fields only (never saved).
import { CONFIG } from '../config.js';
import { typeConfig, mergedConfigOf, masteryFxOf, mergeShotMult } from './buildings.js';
import { abilityFx, towerFireInterval } from './abilities.js';
import { validTargets, fireDefense } from './combat.js';
import { footprintCenter } from './grid.js';
import { priorityScore } from './targeting.js';
import { isWaveActive } from './util.js';
import { buildingById } from './lookup.js';

/** Is this enemy "huge" for Light Shot (Space `L.space` or more; before enemies have a Space, the `L.kinds` list)? */
export function isHugeEnemy(e, L = CONFIG.defenses.multiTurret.lightShot) {
  const cfg = CONFIG.enemies[e.kind];
  const space = cfg ? cfg.space : undefined;
  return typeof space === 'number' ? space >= L.space : L.kinds.includes(e.kind);
}

/** A MultiTurret's (or Barrage Bastion's) volley numbers right now: { balls, gap, stormEvery, stormBalls, chainFeed }. */
export function volleyStats(b) {
  const V = typeConfig(b.type).volley, fx = abilityFx(b), mfx = masteryFxOf(b);
  return {
    balls: Math.max(V.balls, fx.volleyBalls || 0, mfx.volleyBalls || 0),
    gap: V.gap * (fx.volleyGapMult || 1),
    stormEvery: fx.stormEvery || 0, stormBalls: fx.stormBalls || 0,
    chainFeed: fx.chainFeed || 0
  };
}

/** The Barrage Bastion's Spin-Up numbers (null when it isn't one): { steps, cut, cool, start, burn, burnSeconds, ground, meltEvery, meltBalls }. */
export function spinStats(b) {
  const m = mergedConfigOf(b);
  if (!m || !m.spinUp) return null;
  const S = m.spinUp, mfx = masteryFxOf(b);
  return {
    steps: mfx.spinSteps || S.steps, cut: mfx.spinCut || S.cut, cool: mfx.spinCoolSeconds || S.coolSeconds, start: Math.min(S.steps, mfx.spinStart || 0),
    per: mfx.spinPerVolley || 1, fullMult: mfx.fullSpinMult || 1, // (v0.19 Mastery Path B, Gatling: Quick Spin, Hot Barrels)
    burn: mfx.fullSpinBurn || 0, burnSeconds: mfx.fullSpinBurnSeconds || 0, ground: mfx.fullSpinGround || 0,
    meltEvery: mfx.meltdownEvery || 0, meltBalls: mfx.meltdownBalls || 0
  };
}

/** Is it spun up all the way (the Mastery's "at full Spin-Up")? */
export function fullSpin(b) {
  const S = spinStats(b);
  return !!S && (b.spin || 0) >= S.steps;
}

/**
 * The next ball's target: the enemy in range best by the tower's target priority (Close: the nearest) that this volley (`shot`: ids) hasn't shot yet; when every
 * enemy in range has been shot, the list starts over (it's emptied) and the nearest is picked again. Null if none in range.
 */
export function pickBallTarget(state, b, shot) {
  const c = footprintCenter(b), score = priorityScore(state, b); // v0.19: by its target priority (Close: nearest first)
  const d2 = (e) => (e.x - c.x) ** 2 + (e.y - c.y) ** 2;
  const inRange = validTargets(state, b).sort((p, q) => score(p, d2(p)) - score(q, d2(q)));
  if (!inRange.length) return null;
  const fresh = inRange.find((e) => !shot.includes(e.id));
  if (fresh) return fresh;
  shot.length = 0;
  return inRange[0];
}

/** A new stream of balls (a volley, or Meltdown's sweep), the first fired at once. */
function newStream(kind, balls, gap) {
  return { kind, left: balls, total: balls, timer: 0, gap, shot: [], added: 0 };
}

/** Fire one ball of `stream` at `t`: the volley's last one carries Siege Rounds' stun; full Spin-Up its Mastery effects. */
function fireBall(state, b, t, stream) {
  const fx = abilityFx(b), S = spinStats(b);
  const last = stream.kind === 'volley' && stream.left === 1;
  let ballFx = null;
  const extra = {};
  if (last && fx.lastBallStun) extra.stun = fx.lastBallStun;                                      // Siege Rounds
  if (S && (b.spin || 0) >= S.steps) {
    if (S.burn) { extra.bleedOnHit = S.burn; extra.bleedSeconds = S.burnSeconds; }                // Incendiary Rounds (a burn)
    if (S.ground) extra.groundFlyers = S.ground;                                                   // Flak Curtain
  }
  if (Object.keys(extra).length) ballFx = { ...fx, ...extra };
  const full = S && (b.spin || 0) >= S.steps ? S.fullMult : 1; // Hot Barrels / Full Barrage (Mastery B)
  const p = fireDefense(state, b, t, { damageMult: mergeShotMult(b) * full, ...(ballFx ? { fx: ballFx } : {}) });
  p.mtStream = stream; // Chain Feed: a kill by this ball adds to its volley (chainFeedKill)
  const L = typeConfig(b.type).lightShot;
  if (L && !fx.noLightShot) p.lightShot = L;                                                       // Light Shot (combat.js hitMult)
  if (fx.shrapnelRadius) p.shrapnel = { radius: fx.shrapnelRadius, share: fx.shrapnelShare || 0 }; // Shrapnel Shell
  if (fx.proximityFuse) p.noDodge = true;                                                          // Proximity Fuse: hits a spinning Ballerina
  b.aimId = t.id;      // the turret faces this ball's target (BuildingView)
  b.targetId = t.id;
  stream.shot.push(t.id);
  stream.left--;
  return p;
}

/** Fire what's due in a stream this step. A stream with nothing left in range ends (its other balls are lost). */
function runStream(state, b, stream, dt) {
  if (!stream || stream.left <= 0) return;
  stream.timer -= dt;
  while (stream.left > 0 && stream.timer <= 1e-9) {
    const t = pickBallTarget(state, b, stream.shot);
    if (!t) { stream.left = 0; return; }
    fireBall(state, b, t, stream);
    stream.timer += stream.gap;
    if (state.gameOver) return;
  }
}

/**
 * Chain Feed: a ball killed `e`; if its volley is still the tower's current one and has room (chainFeed balls), it gets
 * one more ball (fired next, even if the volley had just finished).
 */
export function chainFeedKill(state, p) {
  const stream = p.mtStream;
  if (!stream || stream.kind !== 'volley') return;
  const b = buildingById(state, p.sourceId);
  if (!b || b.destroyed || b.volley !== stream) return;
  const room = volleyStats(b).chainFeed;
  if (stream.added >= room) return;
  stream.added++;
  if (stream.left <= 0) stream.timer = Math.max(0, stream.timer);
  stream.left++;
  stream.total++;
}

/** Spin-Up's step this frame: a new wave's Hot Start, and cooling down with nothing in range. */
function stepSpin(state, b, dt, target) {
  const S = spinStats(b);
  if (!S) { b.spin = 0; return; }
  if (isWaveActive(state) && state.wave.number !== b.spinWave) {
    b.spinWave = state.wave.number;
    if (S.start) { b.spin = Math.max(b.spin || 0, S.start); b.spinHold = true; } // Hot Start: held until its first volley
  }
  if (target) { b.spinCool = 0; return; }
  if (!(b.spin > 0) || (b.spinHold && b.spin <= S.start)) return;
  b.spinCool = (b.spinCool || 0) + dt;
  while (b.spinCool >= S.cool && b.spin > 0) { b.spin--; b.spinCool -= S.cool; }
  if (!(b.spin > 0)) b.spinCool = 0;
}

/**
 * One step of a MultiTurret / Barrage Bastion (combat.js stepDefenses, after its cooldown ran down): Spin-Up, the volley
 * and sweep in progress, Meltdown's timer, and a new volley when the cooldown is up and `target` (an enemy in range) exists.
 */
export function stepMultiTurret(state, b, dt, target) {
  stepSpin(state, b, dt, target);
  runStream(state, b, b.volley, dt);
  if (state.gameOver) return;
  runStream(state, b, b.sweep, dt);
  if (state.gameOver) return;
  const S = spinStats(b);
  // Meltdown: every meltEvery s at full Spin-Up (counting only while it's spun up), a sweep across every enemy in range.
  if (S && S.meltEvery && fullSpin(b) && target) {
    b.meltT = (b.meltT || 0) + dt;
    if (b.meltT >= S.meltEvery && !(b.sweep && b.sweep.left > 0)) {
      b.meltT = 0;
      b.sweep = newStream('sweep', S.meltBalls, volleyStats(b).gap);
      runStream(state, b, b.sweep, 0);
      if (state.gameOver) return;
    }
  } else if (!fullSpin(b)) b.meltT = 0;
  if (!target || b.cooldown > 0 || (b.volley && b.volley.left > 0)) return;
  const V = volleyStats(b);
  b.volleys = (b.volleys || 0) + 1;
  const storm = V.stormEvery && b.volleys % V.stormEvery === 0;
  b.volley = newStream('volley', storm ? Math.max(V.balls, V.stormBalls) : V.balls, V.gap);
  b.volley.storm = !!storm;
  // Spin-Up: this volley adds a step, so the cooldown it starts is already the faster one.
  if (S) { b.spin = Math.min(S.steps, (b.spin || 0) + S.per); b.spinHold = false; b.spinCool = 0; }
  b.cooldown = towerFireInterval(b);
  runStream(state, b, b.volley, 0);
}

