// The Village Bell (v0.16, CONFIG.bell): a utility building every village has exactly one of. It starts as a Level 0 ruin
// (enemies ignore it: not a target, walked over like rubble, never damaged; it can't be moved or stored in Edit Mode).
// Rebuilding it (Level 1, Village Hall 3) unlocks:
//   - Ring the Bell: between waves; v0.22.4 (Brady) ready again CONFIG.bell.cooldown s of play after it's rung
//     (state.bell.cooldownT counts down in stepBell, waves or not) or when a wave is cleared, whichever comes first
//     (bellAfterWave), so nobody rings less often than with v0.16's once per break. For ringSeconds every Bitcoin Mine
//     and Shake Collector makes ringBoost x as much (bellBoost, read by economy.js mineProduction and shakes.js
//     collectorProduction). Gnome trips aren't boosted, unless the Richer path's Worker's Chime (bellGnomeBoost).
//   - Pulses: during a wave, while an enemy (ground or air) is near, a shockwave every pulseEvery s pushes the enemies
//     within pulseRadius tiles of its center straight away from it (pushTiles, less each enemy's weight), stopping at a
//     wall or building for ground enemies, and cuts a Quandale Dingle dash short. No damage.
//   - The Bell guide: three steps after the rebuild (ringing and its boost, once per break, the pulses), like the Fuel
//     Station's (fuelGuide.js). v0.16.1: a village at Village Hall 3+ whose bell is still a ruin (an existing player's,
//     on loading; anyone's, on reaching Village Hall 3) first gets a "rebuild it" step (startBellGuideIfDue).
// state.bell (saved): { cooldownT (seconds until it can ring again), boostT (seconds of boost left), guide (the guide's
// step) }. An older save's rungThisBreak loads as ready (cooldownT 0).
// Pure rules, no Phaser.
import { CONFIG } from '../config.js';
import { levelStats, footprintDims, isBellRuin } from './buildings.js';
import { abilityFx } from './abilities.js';
import { knockback, applySlow, pushShare, tireFromPush } from './motion.js';
import { canPlaceRect, footprintCenter, isRectOnGrass } from './grid.js';
import { distance } from './iso.js';
import { emit, isWaveActive } from './util.js';
import { GRID_SIZE } from '../gridConfig.js';

const B = () => CONFIG.bell;

/** A fresh bell state (a new village, or an older save). */
export const newBellState = () => ({ cooldownT: 0, boostT: 0, guide: 0 });

/** "3:05": seconds as minutes and seconds, for the Bell's timers. */
export const bellClock = (seconds) => { const s = Math.max(0, Math.ceil(seconds)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** The village's bell state, made on first use. */
export function bellState(state) {
  if (!state.bell || typeof state.bell !== 'object') state.bell = newBellState();
  return state.bell;
}

/** The village's Village Bell (ruin or not), or null. */
export function getBell(state) {
  return (state.buildings || []).find((b) => b.type === 'bell') || null;
}

// ---------- where the ruin stands ----------
/**
 * Where a village's bell ruin goes: CONFIG.bell.ruinSpot (25, 29) when its 2 x 2 tiles are free grass, else the nearest
 * free 2 x 2 grass spot (rings of growing size around it, like save.js onGrass). `blockers`: decor to keep clear of too.
 * Returns { col, row } or null (no room at all).
 */
export function bellRuinSpot(buildings, blockers = []) {
  const { w, h } = footprintDims('bell');
  const [c0, r0] = B().ruinSpot;
  const list = [...(buildings || []), ...blockers];
  const free = (c, r) => isRectOnGrass(c, r, w, h) && canPlaceRect(list, c, r, w, h, null, undefined, 0).ok;
  if (free(c0, r0)) return { col: c0, row: r0 };
  for (let d = 1; d < GRID_SIZE; d++) {
    for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
      if (Math.max(Math.abs(dc), Math.abs(dr)) !== d) continue;
      if (free(c0 + dc, r0 + dr)) return { col: c0 + dc, row: r0 + dr };
    }
  }
  return null;
}

// ---------- numbers with perks ----------
/**
 * A bell's numbers at its level with its RV Lab perks: radius (+Bronze Lip, Great Bell, Thunder Bell), push (Deep Toll),
 * resistCap (Thunder Bell: heavy enemies resist at most half), slow / slowSeconds (Shock Toll), every (-Oiled Yoke, Light Clapper,
 * Clockwork Toll), sense (Quick Ears: how far past the radius an enemy starts the pulse cycle), echoPush / echoDelay (Echo
 * Toll), boost (+Golden Toll, Jubilee), seconds (+Market Day, Long Festival) and gnomes (Worker's Chime). The ruin: null.
 */
export function bellStats(b) {
  if (!b || b.level < 1) return null;
  const l = levelStats('bell', b.level);
  const fx = abilityFx(b);
  return {
    radius: l.pulseRadius + (fx.bellRadiusAdd || 0),
    push: Math.max(B().pushTiles, fx.bellPush || 0),
    resistCap: fx.bellResistCap ?? 1, // Thunder Bell (v0.24: was bigShare, the share big enemies went)
    slow: fx.bellSlow || 0,
    slowSeconds: fx.bellSlowSeconds || 0,
    every: Math.max(1, l.pulseEvery + (fx.bellEveryAdd || 0)),
    sense: fx.bellSenseAdd || 0,
    echoPush: fx.bellEchoPush || 0,
    echoDelay: fx.bellEchoDelay || 0,
    boost: l.ringBoost + (fx.ringBoostAdd || 0),
    seconds: l.ringSeconds + (fx.ringSecondsAdd || 0),
    gnomes: !!fx.ringGnomes
  };
}

// ---------- Ring the Bell ----------
/** Can the player ring the bell now? { ok, reason }. */
export function checkRing(state) {
  const b = getBell(state);
  if (!b) return { ok: false, reason: 'No Village Bell' };
  if (isBellRuin(b)) return { ok: false, reason: 'Rebuild it first' };
  if (b.destroyed) return { ok: false, reason: 'Destroyed' };
  if (state.gameOver || isWaveActive(state)) return { ok: false, reason: 'Between waves only' };
  const wait = bellState(state).cooldownT || 0;
  if (wait > 0) return { ok: false, reason: `Ready in ${bellClock(wait)} or after a wave`, wait };
  return { ok: true, reason: '' };
}

/** Ring the Bell: the boost starts (or starts over) for its full time. Returns { ok, reason, seconds, boost }. */
export function ringBell(state) {
  const check = checkRing(state);
  if (!check.ok) return check;
  const b = getBell(state), st = bellStats(b), s = bellState(state);
  s.cooldownT = B().cooldown;
  s.boostT = st.seconds;
  emit(state, 'bellRung', { id: b.id, seconds: st.seconds, boost: st.boost });
  return { ok: true, reason: '', seconds: st.seconds, boost: st.boost };
}

/** Is the ring boost running? */
export const isBellRinging = (state) => !!state.bell && state.bell.boostT > 0 && !!getBell(state) && !isBellRuin(getBell(state));

/** The ring boost on Bitcoin Mine and Shake Collector production right now (1 when not ringing). */
export function bellBoost(state) {
  if (!state || !isBellRinging(state)) return 1;
  return bellStats(getBell(state)).boost;
}

/** The ring boost on gnome trips (only with Worker's Chime; else 1). */
export function bellGnomeBoost(state) {
  if (!state || !isBellRinging(state)) return 1;
  const st = bellStats(getBell(state));
  return st.gnomes ? st.boost : 1;
}

/** A wave was beaten: the bell is ready again, whatever its timer had left (v0.22.4: the timer or a wave, first wins). */
export function bellAfterWave(state) {
  if (!state.bell && !getBell(state)) return;
  bellState(state).cooldownT = 0;
}

// ---------- pulses ----------
const isAir = (e) => (CONFIG.enemies[e.kind] || {}).type === 'air';

/**
 * Push one enemy `dist` tiles straight away from (cx, cy), less its weight and tiredness (v0.24, motion.js pushShare;
 * `resistCap`: Thunder Bell counts at most that much of its weight, bosses stay immune). A flyer glides freely; a ground
 * enemy is shoved with knockback (motion.js), which stops before a wall or building (it then finds its way again from
 * where it stands, like every knockback: ground movement follows the distance field from its tile each step). A
 * Quandale Dingle dash ends with no impact. The enemy flashes bronze (e.knockFlashT). Returns how far it moved.
 */
export function pushFromBell(state, e, cx, cy, dist, resistCap = 1) {
  if (!e.alive || !(dist > 0)) return 0;
  const want = dist * pushShare(e, { resistCap });
  if (!(want > 0)) return 0;
  let dx = e.x - cx, dy = e.y - cy;
  if (Math.hypot(dx, dy) < 1e-6) { dx = 0; dy = 1; } // right on the bell's center: straight down
  if (e.dashT > 0) { e.dashT = 0; e.dashTargetId = null; } // a dash is cut off
  e.knockFlashT = 0.3;
  if (isAir(e)) {
    const len = Math.hypot(dx, dy);
    e.x += (dx / len) * want;
    e.y += (dy / len) * want;
    tireFromPush(e, want);
    return want;
  }
  const moved = knockback(state, e, dx, dy, want);
  tireFromPush(e, moved);
  return moved;
}

/** Enemies within `r` tiles of the bell's center. */
function enemiesNear(state, c, r) {
  return state.enemies.filter((e) => e.alive && !e.burrowed && distance(c.x, c.y, e.x, e.y) <= r);
}

/** One ring of a pulse: push (and with Shock Toll slow) every enemy in the radius. */
function pulse(state, b, st, echo) {
  const c = footprintCenter(b);
  const hit = enemiesNear(state, c, st.radius);
  for (const e of hit) {
    pushFromBell(state, e, c.x, c.y, echo ? st.echoPush : st.push, st.resistCap);
    if (!echo && st.slow > 0) applySlow(e, st.slow, st.slowSeconds);
  }
  emit(state, 'bellPulse', { id: b.id, x: c.x, y: c.y, radius: st.radius, echo, count: hit.length });
}

/**
 * Each step: the ring boost runs down (day and night, waves too), and during a wave a standing bell pulses. Its pulse
 * timer (b.pulseT, not saved) only runs while an enemy is within radius + sense tiles; once it reaches pulseEvery the
 * bell pulses as soon as an enemy is within the radius (it waits, charged, until one is). Between waves it starts over.
 */
export function stepBell(state, dt) {
  const s = state.bell;
  if (s && s.boostT > 0) {
    s.boostT = Math.max(0, s.boostT - dt);
    if (s.boostT === 0) emit(state, 'bellBoostEnded', {});
  }
  if (s && s.cooldownT > 0) {
    s.cooldownT = Math.max(0, s.cooldownT - dt); // v0.22.3: play time, waves or not
    if (s.cooldownT === 0) emit(state, 'bellReady', {});
  }
  const b = getBell(state);
  if (!b) return;
  if (!isWaveActive(state) || b.destroyed || b.level < 1) { b.pulseT = 0; b.echoT = 0; return; }
  const st = bellStats(b);
  if (b.echoT > 0) {
    b.echoT = Math.max(0, b.echoT - dt);
    if (b.echoT === 0) pulse(state, b, st, true);
  }
  const c = footprintCenter(b);
  const sensed = state.enemies.some((e) => e.alive && !e.burrowed && distance(c.x, c.y, e.x, e.y) <= st.radius + st.sense);
  if (sensed) b.pulseT = Math.min(st.every, (b.pulseT || 0) + dt);
  if ((b.pulseT || 0) < st.every - 1e-9) return;
  if (!enemiesNear(state, c, st.radius).length) return;
  b.pulseT = 0;
  pulse(state, b, st, false);
  if (st.echoPush > 0) b.echoT = st.echoDelay;
}

/** Each enemy's bronze "knocked back" flash runs down (e.knockFlashT; drawn by the enemy tint). */
export function stepKnockFlash(state, dt) {
  for (const e of state.enemies) if (e.knockFlashT > 0) e.knockFlashT = Math.max(0, e.knockFlashT - dt);
}

// ---------- saving ----------
/** The bell's saved part: { cooldownT, boostT, guide } (the times to 0.1 s). */
export function serializeBell(state) {
  const s = state.bell || newBellState();
  const r = (v) => Math.round((v || 0) * 10) / 10;
  return { cooldownT: r(s.cooldownT), boostT: r(s.boostT), guide: s.guide || 0 };
}

const okTime = (v, max) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;

/**
 * A saved bell state: missing (older saves) or { cooldownT: 0..3600, boostT: 0..600, guide }; a save from before v0.22.3
 * has rungThisBreak (a boolean) instead of cooldownT.
 */
export function validBellState(v) {
  if (v === undefined) return true;
  if (!v || typeof v !== 'object' || !okTime(v.boostT, 600) || !validBellGuide(v.guide)) return false;
  if (v.cooldownT !== undefined) return okTime(v.cooldownT, 3600);
  return typeof v.rungThisBreak === 'boolean';
}

export function deserializeBell(v) {
  // (An older save's rungThisBreak: ready, cooldownT 0.)
  return v && validBellState(v) ? { cooldownT: v.cooldownT || 0, boostT: v.boostT, guide: v.guide || 0 } : newBellState();
}

// ---------- the Bell guide (like the Fuel Station's, fuelGuide.js) ----------
export const BELL_GUIDE = { off: 0, ring: 1, once: 2, pulse: 3, rebuild: 4, done: 99 }; // (rebuild: v0.16.1, so 4)
const ORDER = [BELL_GUIDE.rebuild, BELL_GUIDE.ring, BELL_GUIDE.once, BELL_GUIDE.pulse];
const L1 = () => CONFIG.bell.levels[0];

/** Each step: key, text(), advanceOn and showNext (finished by Next), like FUEL_GUIDE_STEPS. */
export const BELL_GUIDE_STEPS = {
  [BELL_GUIDE.rebuild]: {
    key: 'rebuild',
    text: () => `New: the Village Bell! The ruined bell in your village can be rebuilt for ${L1().cost.toLocaleString('en-US')} Bitcoin. Tap the ruin and press Rebuild, then ring it between waves to make your Bitcoin Mines and Shake Collectors earn ${L1().ringBoost}x as much.`,
    advanceOn: 'buildingUpgraded' // (the bell reaching Level 1: bellGuideEvent)
  },
  [BELL_GUIDE.ring]: {
    key: 'ring',
    text: () => `Your Village Bell is rebuilt! Click it and press Ring the Bell: for ${L1().ringSeconds} s your Bitcoin Mines and Shake Collectors make ${L1().ringBoost}x as much.`,
    advanceOn: 'bellRung'
  },
  [BELL_GUIDE.once]: {
    key: 'once',
    text: () => `It can ring again ${Math.round(CONFIG.bell.cooldown / 60)} minutes after you ring it, or as soon as you beat a wave. The bell icon over it shows when it's ready.`,
    showNext: true, advanceOn: 'next'
  },
  [BELL_GUIDE.pulse]: {
    key: 'pulse',
    text: () => `In a wave it rings by itself: every ${L1().pulseEvery} s an enemy is within ${L1().pulseRadius} tiles, a shockwave pushes enemies back ${CONFIG.bell.pushTiles} tile. Upgrade it for a bigger boost.`,
    showNext: true, advanceOn: 'next'
  }
};

export const bellGuideStep = (state) => (state.bell && state.bell.guide) || 0;
export const isBellGuideActive = (state) => ORDER.includes(bellGuideStep(state));
export const bellGuideCurrent = (state) => (isBellGuideActive(state) ? BELL_GUIDE_STEPS[bellGuideStep(state)] : null);
export const bellGuideText = (state) => { const s = bellGuideCurrent(state); return s ? s.text() : ''; };

/** The bubble shows between waves only, after the first tutorial. */
export function isBellGuideVisible(state) {
  return isBellGuideActive(state) && !!state.tutorialDone && !isWaveActive(state);
}

function setGuide(state, n) {
  bellState(state).guide = n;
  emit(state, 'bellGuideChanged', { step: n, done: n === BELL_GUIDE.done });
}

/**
 * Start the "rebuild it" step when it's due (v0.16.1): the first tutorial is done, the Village Hall has reached the
 * bell's unlock level, the guide hasn't run, and the village's bell is still a ruin. Called on loading a village (so
 * players who had theirs before v0.16 meet the bell) and when the hall is upgraded. Returns true if it started.
 */
export function startBellGuideIfDue(state) {
  if (!state.tutorialDone || bellGuideStep(state) !== BELL_GUIDE.off) return false;
  const hall = (state.buildings || []).find((b) => b.type === 'townHall');
  if (!hall || hall.level < B().unlockTownHall) return false;
  const b = getBell(state);
  if (!b || b.level >= 1) return false;
  setGuide(state, BELL_GUIDE.rebuild);
  return true;
}

/**
 * Feed the guide an event: rebuilding the bell (it reaches Level 1) starts it at Ring (or finishes the "rebuild it"
 * step); ringing finishes that step (also when done early), Next the other two. Returns true when the step changed.
 */
export function bellGuideEvent(state, name, data = {}) {
  const step = bellGuideStep(state);
  if (name === 'buildingUpgraded') {
    if (data.type === 'bell' && data.level === 1 && (step === BELL_GUIDE.off || step === BELL_GUIDE.rebuild)) { setGuide(state, BELL_GUIDE.ring); return true; }
    return false;
  }
  const at = ORDER.indexOf(step);
  if (at < 0) return false;
  const s = BELL_GUIDE_STEPS[step];
  if (s.advanceOn !== name) return false;
  setGuide(state, at + 1 < ORDER.length ? ORDER[at + 1] : BELL_GUIDE.done);
  return true;
}

/** Skip: the guide is over for this village. */
export function skipBellGuide(state) {
  if (!isBellGuideActive(state)) return false;
  setGuide(state, BELL_GUIDE.done);
  return true;
}

export function validBellGuide(v) {
  return v === undefined || v === BELL_GUIDE.off || v === BELL_GUIDE.done || ORDER.includes(v);
}
