// Captain Case-O (v0.18, Brady's design; spec docs/design/astronaut-hero-draft.md): the fourth hero, an astronaut who
// guards his launch pad (CONFIG.caseoAltar, 1 allowed from Village Hall 15). He lives in state.caseo, rebuilt from his
// pad like the Hatsune Queen from her altar (only his nap, `heroSleep` on the pad, is saved). heroes.js steps him with
// the others and is what the rest of the game asks ("which heroes can enemies fight?").
//   - He hovers on his jetpack (HeroView lifts him; he's drawn on the ground only asleep, waking or knocked out). He
//     guards guardRange tiles around his pad, ground AND air, and keeps keepAway tiles from ground enemies, like her.
//     He flies (h.flies): straight over buildings and walls, drawn above them, a little higher while over one. Knocked
//     out over a building, he drops onto the nearest open tile.
//   - Minigun: one target at a time, every bullet hits (heroDamage). It spins up while he has a target in range (the
//     spin goes 0 -> 1 over spinUpSeconds; the fire rate minRate -> maxRate shots/s) and winds down without one
//     (spinDownPerSecond of full spin a second). Every bullet adds heat; at heatMax he overheats: no shots for
//     overheatSeconds, then heat 0 and the spin from 0. Heat drains (coolPerSecond) once he hasn't fired for coolDelay s.
//   - Zero-G (from the hotbar, once per wave): every non-boss enemy within zeroG.radius tiles of him floats for a few
//     seconds (held: can't move or attack, takes +vulnPct% damage; e.floatT for the views); a floating Steve's and
//     Rizzler's ability timers restart; bosses are slowed instead. It vents his gun (heat 0, an overheat ends). Each cast
//     is a field (state.zeroGFields) the view draws as a violet column (never a dome: Brady).
//   - Knocked out in a raid he lies where he fell until the raid ends; after a wave he naps off the damage taken.
// Status: 'ready' | 'asleep' | 'waking' | 'down', like the other heroes'.
import { heroAbilityLevelValue } from './heroAbilityLevels.js';
import { rageRate, rageDamage } from './heroSpells.js';
import { overdriveMult } from './overdrive.js';
import { CONFIG } from '../config.js';
import { levelStats } from './buildings.js';
import { abilityFx } from './abilities.js';
import { footprintCenter } from './grid.js';
import { distance } from './iso.js';
import { emit, isWaveActive, nextId } from './util.js';
import { damageEnemy, enemyIsAir, isBurrowedUnseen, applyVuln, applySlow, applyStun } from './combat.js';
import { heroStep, roam, syncHeroMaxHp, bedtime, restAtNight, wakeFromRest } from './hero.js';
import { moveToward, standable } from './motion.js';
import { getNav } from './pathfinding.js';
import { MAP } from '../mapTiles.js';
import { enemyById } from './lookup.js';

export const CASEO_TYPE = 'caseoAltar';
const C = () => CONFIG.caseoAltar.hero;
const ROAM_AREA = 0.6;      // he drifts within this share of the Brisket King's roaming area
const BACK_STEP = 1.5;      // tiles he aims to back away from a ground enemy that's too close
const MARK_SECONDS = 2;     // Target Lock's mark
const MAX_SHOTS_PER_STEP = 4;

/** His launch pad (standing or not), or null. */
export function getCaseoAltar(state) {
  return state.buildings.find((b) => b.type === CASEO_TYPE) || null;
}

/** His numbers at his pad's level, with his perks. */
export function caseoStats(altar) {
  const l = levelStats(CASEO_TYPE, altar.level);
  const fx = abilityFx(altar);
  const H = C(), M = H.minigun, Z = H.zeroG;
  const od = overdriveMult(altar);
  return {
    maxHp: Math.round(l.heroHp * od),
    damage: l.heroDamage * od * (1 + (fx.caseoDamagePct || 0) / 100),
    speed: H.speed * (1 + (fx.caseoSpeedPct || 0) / 100),
    attackRange: H.attackRange + (fx.caseoRangeAdd || 0),
    guardRange: H.guardRange,
    maxSleep: H.maxSleepSeconds * (1 - (fx.caseoSleepFasterPct || 0) / 100),
    armor: Math.min(0.9, (fx.caseoArmorPct || 0) / 100),
    minRate: M.minRate, maxRate: M.maxRate,
    attackInterval: 1 / M.maxRate, // (at full spin: what the generic hero rows show)
    spinUpSeconds: M.spinUpSeconds * (1 - (fx.spinUpFasterPct || 0) / 100),
    spinDown: M.spinDownPerSecond * (1 - (fx.spinDownSlowerPct || 0) / 100),
    heatPerShot: M.heatPerShot,
    heatMax: M.heatMax + (fx.heatMaxAdd || 0),
    cool: M.coolPerSecond * (1 + (fx.coolFasterPct || 0) / 100),
    coolDelay: M.coolDelay,
    overheatSeconds: fx.meltdownSeconds || M.overheatSeconds,
    zeroGSeconds: heroAbilityLevelValue(CASEO_TYPE, altar.level) + (fx.zeroGSecondsAdd || 0),
    zeroGRadius: Z.radius + (fx.zeroGRadiusAdd || 0),
    zeroGCharges: Math.max(1, fx.zeroGCharges || 1),
    fx
  };
}

/** The fire rate (shots/s) at a spin (0..1). */
export function fireRate(st, spin) {
  return st.minRate + (st.maxRate - st.minRate) * Math.max(0, Math.min(1, spin));
}

/** Make sure state.caseo matches his pad: created when one is built, gone when it's removed. */
export function ensureCaseo(state) {
  const altar = getCaseoAltar(state);
  if (!altar) {
    if (state.caseo) state.caseo = null;
    state.zeroGFields = [];
    return null;
  }
  let h = state.caseo;
  if (!h || h.altarId !== altar.id) {
    const st = caseoStats(altar);
    const c = footprintCenter(altar);
    const sleep = altar.heroSleep || 0; // saved nap (seconds left)
    h = state.caseo = {
      kind: 'caseo', altarId: altar.id, x: c.x, y: c.y, hp: sleep > 0 ? Math.round(st.maxHp * 0.5) : st.maxHp, hpMax: st.maxHp,
      status: sleep > 0 ? 'asleep' : 'ready', sleepT: sleep, sleepTotal: Math.max(sleep, 1), wakeT: 0,
      targetId: null, cooldown: 0, attacking: false, moving: false, shots: 0, downT: 0,
      spin: 0, heat: 0, overheatT: 0, sinceShot: 99, zeroGUsed: 0, orbitalT: 0
    };
  }
  h.flies = true;
  if (!state.zeroGFields) state.zeroGFields = [];
  return h;
}

/** Can enemies see and attack him? Awake. */
export function caseoTargetable(h) {
  return !!h && h.status === 'ready';
}

/** Enemies he can shoot: alive enemies he can see (ground or air) inside his guard range. */
function validFoe(e, home, guard) {
  return e.alive && !e.hidden && !isBurrowedUnseen(e) && !(e.landing > 0) && distance(home.x, home.y, e.x, e.y) <= guard;
}

function wakeUp(state, h) {
  h.status = 'waking'; h.knockedOut = false; h.wakeT = C().wakeSeconds;
  emit(state, 'caseoWaking', {});
}

/** The gun cools down: no spin, no heat (a nap, a knockout, the end of a wave). */
function coldGun(h) {
  h.spin = 0; h.heat = 0; h.overheatT = 0; h.sinceShot = 99; h.cooldown = 0; h.attacking = false;
}

/** One step of Captain Case-O (simulate.js, through heroes.js). */
export function stepCaseo(state, dt, recoveryDt = dt) {
  const h = ensureCaseo(state);
  if (!h) return;
  const altar = getCaseoAltar(state);
  const st = caseoStats(altar);
  stepZeroGFields(state, dt); // fields keep floating their enemies whatever happens to him
  syncHeroMaxHp(h, st.maxHp);
  if (h.hp > st.maxHp) h.hp = st.maxHp;
  // The gun: an overheat runs out; else the heat drains once he's stopped firing for a moment.
  h.sinceShot += dt;
  if (h.overheatT > 0) {
    h.overheatT = Math.max(0, h.overheatT - dt);
    if (h.overheatT === 0) { h.heat = 0; h.spin = 0; emit(state, 'caseoCooled', { x: h.x, y: h.y }); }
  } else if (h.sinceShot >= st.coolDelay) h.heat = Math.max(0, h.heat - st.cool * dt);
  const home = footprintCenter(altar);
  if (h.status === 'asleep') {
    h.hp += (st.maxHp - h.hp) * Math.min(1, recoveryDt / Math.max(recoveryDt, h.sleepT));
    h.sleepT = Math.max(0, h.sleepT - recoveryDt);
    altar.heroSleep = h.sleepT;
    if (h.sleepT <= 0) {
      h.hp = st.maxHp; altar.heroSleep = 0;
      if (bedtime(state)) { h.status = 'ready'; h.knockedOut = false; h.resting = true; } // the nap ends at night: he sleeps on
      else wakeUp(state, h);
    }
    return;
  }
  if (h.status === 'down') {
    h.downT += dt;
    h.hp = 0;
    if (!isWaveActive(state)) { h.hp = st.maxHp; wakeUp(state, h); }
    return;
  }
  if (h.status === 'waking') {
    h.wakeT = Math.max(0, h.wakeT - dt);
    if (h.wakeT <= 0) { h.status = 'ready'; emit(state, 'caseoReady', {}); }
    return;
  }
  if (wakeFromRest(state, h, 'caseoWaking')) return;
  // Keep shooting the same enemy while it's valid; else the nearest one in his guard range.
  let target = h.targetId ? enemyById(state, h.targetId) : null;
  if (!target || !validFoe(target, home, st.guardRange)) {
    target = null;
    let best = Infinity;
    if (isWaveActive(state)) {
      for (const e of state.enemies) {
        if (!validFoe(e, home, st.guardRange)) continue;
        const d = distance(h.x, h.y, e.x, e.y);
        if (d < best) { best = d; target = e; }
      }
    }
    h.targetId = target ? target.id : null;
  }
  if (!target) {
    h.spin = Math.max(0, h.spin - st.spinDown * dt);
    h.attacking = false;
    if (!restAtNight(state, h, home, st, dt, altar.id)) roam(state, h, home, { ...st, guardRange: st.guardRange * ROAM_AREA }, dt, altar.id);
    return;
  }
  h.roamTo = null; h.roamPause = 0;
  const step = st.speed * dt;
  const d = distance(h.x, h.y, target.x, target.y);
  const threat = closestGroundThreat(state, h, C().keepAway);
  h.moving = false;
  if (threat) {
    const away = backAwaySpot(h, threat, home, st.guardRange);
    if (away) { heroStep(state, h, away.x, away.y, step, altar.id, st.speed); h.moving = true; }
  } else if (d > st.attackRange) {
    heroStep(state, h, target.x, target.y, Math.min(step, d - st.attackRange * 0.9), altar.id, st.speed);
    h.moving = true;
  }
  stepOrbital(state, h, st, target, dt);
  const inRange = distance(h.x, h.y, target.x, target.y) <= st.attackRange;
  if (!inRange || h.overheatT > 0) {
    h.attacking = false;
    if (!inRange) h.spin = Math.max(0, h.spin - st.spinDown * dt);
    h.cooldown = Math.max(0, h.cooldown - dt * rageRate(h)); // (v0.24: x Rage)
    return;
  }
  h.attacking = true;
  // Spinning up: the rate climbs while he fires; shots come at the rate the barrels are turning. Near a Frigo
  // Camillo the barrels turn slower (its cold aura, specialEnemies.js).
  const gunDt = dt * (1 - Math.max(0, Math.min(90, h.frigoSlow || 0)) / 100);
  h.spin = Math.min(1, h.spin + gunDt / Math.max(0.05, st.spinUpSeconds));
  h.cooldown -= gunDt;
  let shots = 0;
  while (h.cooldown <= 0 && shots < MAX_SHOTS_PER_STEP && target.alive && h.overheatT <= 0 && !state.gameOver) {
    shoot(state, h, st, target);
    h.cooldown += 1 / fireRate(st, h.spin);
    shots++;
  }
  if (h.cooldown < 0) h.cooldown = 0;
}

/** The nearest alive ground enemy within `radius` tiles of him (out in the open), or null. */
function closestGroundThreat(state, h, radius) {
  let best = null, bd = radius;
  for (const e of state.enemies) {
    if (!e.alive || enemyIsAir(e) || isBurrowedUnseen(e) || e.hidden || e.floatT > 0) continue;
    const d = distance(h.x, h.y, e.x, e.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** Where to back away to from `e`: BACK_STEP tiles straight away from it, pulled back inside his guard area. */
function backAwaySpot(h, e, home, guard) {
  let dx = h.x - e.x, dy = h.y - e.y;
  if (Math.hypot(dx, dy) < 1e-6) { dx = h.x - home.x || 1; dy = h.y - home.y; }
  const l = Math.hypot(dx, dy) || 1;
  let x = h.x + (dx / l) * BACK_STEP, y = h.y + (dy / l) * BACK_STEP;
  const lim = guard * 0.9, fromHome = Math.hypot(x - home.x, y - home.y);
  if (fromHome > lim) { x = home.x + ((x - home.x) / fromHome) * lim; y = home.y + ((y - home.y) / fromHome) * lim; }
  return Math.hypot(x - h.x, y - h.y) < 0.2 ? null : { x, y };
}

/** One bullet at `target` (it always hits; a spinning Ballerina still dodges), then the heat and an overheat. */
function shoot(state, h, st, target) {
  const fx = st.fx;
  h.shots++;
  h.sinceShot = 0;
  const hot = !!fx.redHotPct && h.heat >= st.heatMax * (fx.redHotAbove || 0.6);
  const damage = st.damage * (hot ? 1 + fx.redHotPct / 100 : 1) * rageDamage(h); // (v0.24: x Rage)
  damageEnemy(state, target, damage, 'hero', { single: true });
  if (fx.caseoMarkPct && target.alive) applyVuln(target, fx.caseoMarkPct / 100, MARK_SECONDS);
  h.heat = Math.min(st.heatMax, h.heat + st.heatPerShot);
  emit(state, 'caseoShot', { x: h.x, y: h.y, targetId: target.id, tx: target.x, ty: target.y, air: enemyIsAir(target), hot });
  if (h.heat >= st.heatMax) overheat(state, h, st);
}

/** The gun overheats: it stops for overheatSeconds (Meltdown: a blast around him, and a shorter stop). */
function overheat(state, h, st) {
  h.overheatT = st.overheatSeconds;
  h.attacking = false;
  emit(state, 'caseoOverheat', { x: h.x, y: h.y, seconds: st.overheatSeconds });
  const fx = st.fx;
  if (fx.meltdownBullets && fx.meltdownRadius) {
    for (const e of state.enemies) {
      if (!e.alive || isBurrowedUnseen(e) || distance(h.x, h.y, e.x, e.y) > fx.meltdownRadius) continue;
      damageEnemy(state, e, st.damage * fx.meltdownBullets, 'hero');
      if (state.gameOver) return;
    }
    emit(state, 'caseoMeltdown', { x: h.x, y: h.y, radius: fx.meltdownRadius });
  }
}

/** Orbital Strike (Mission Control 5): every orbitalEvery s in a wave, a strike on his target and those around it. */
function stepOrbital(state, h, st, target, dt) {
  const fx = st.fx;
  if (!fx.orbitalEvery || !isWaveActive(state)) return;
  h.orbitalT = (h.orbitalT || 0) + dt;
  if (h.orbitalT < fx.orbitalEvery) return;
  h.orbitalT = 0;
  const x = target.x, y = target.y;
  for (const e of state.enemies) {
    if (!e.alive || isBurrowedUnseen(e) || distance(x, y, e.x, e.y) > fx.orbitalRadius) continue;
    damageEnemy(state, e, st.damage * fx.orbitalBullets, 'hero');
    if (state.gameOver) return;
  }
  emit(state, 'caseoOrbital', { x, y, radius: fx.orbitalRadius });
}

/**
 * An enemy hits him for `amount` (Heat Shield takes a share off). Knocked out, he lies where he fell until the raid
 * ends; his gun goes cold.
 */
export function damageCaseo(state, amount) {
  const h = state.caseo;
  if (!caseoTargetable(h)) return;
  const st = caseoStats(getCaseoAltar(state));
  h.hp -= amount * (1 - st.armor);
  emit(state, 'caseoDamaged', { hp: h.hp, maxHp: st.maxHp });
  if (h.hp > 0) return;
  h.hp = 0;
  h.status = 'down'; h.knockedOut = true; h.downT = 0;
  h.targetId = null; h.roamTo = null; h.waypoint = null; h.overWall = false; h.moving = false;
  coldGun(h);
  landOnOpenGround(state, h);
  emit(state, 'caseoKnockedOut', { x: h.x, y: h.y });
}

/** Knocked out over a building or a wall: he drops onto the nearest open tile (or his pad) instead of its roof. */
function landOnOpenGround(state, h) {
  h.overBuilding = false;
  const nav = getNav(state);
  const open = (c, r) => c >= 0 && r >= 0 && c < MAP.cols && r < MAP.rows && (() => {
    const o = nav.occ[r * MAP.cols + c];
    return !o || o.id === h.altarId;
  })();
  const c0 = Math.floor(h.x), r0 = Math.floor(h.y);
  if (open(c0, r0)) return;
  let best = null, bd = Infinity;
  for (let rad = 1; rad <= 6 && !best; rad++) {
    for (let dc = -rad; dc <= rad; dc++) {
      for (let dr = -rad; dr <= rad; dr++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad || !open(c0 + dc, r0 + dr)) continue;
        const x = c0 + dc + 0.5, y = r0 + dr + 0.5, d = Math.hypot(x - h.x, y - h.y);
        if (d < bd) { bd = d; best = { x, y }; }
      }
    }
  }
  const spot = best || footprintCenter(getCaseoAltar(state));
  h.x = spot.x; h.y = spot.y;
}

/** Can the player use Zero-G now? { ok, reason } */
export function checkZeroG(state) {
  const h = state.caseo;
  if (!h) return { ok: false, reason: 'No Captain Case-O' };
  if (!isWaveActive(state)) return { ok: false, reason: 'Only during a wave' };
  if (h.status === 'down') return { ok: false, reason: "He's knocked out" };
  if (h.status !== 'ready') return { ok: false, reason: "He's asleep" };
  const st = caseoStats(getCaseoAltar(state));
  if (h.zeroGUsed >= st.zeroGCharges) return { ok: false, reason: 'Used this wave' };
  return { ok: true, reason: '' };
}

/** Restart a support enemy's ability timer (Steve's Level Up!, the Rizzler's Dazzle) from the full wait. */
function restartAbilityTimer(e) {
  const cfg = CONFIG.enemies[e.kind];
  if (cfg.levelUp) e.levelNext = cfg.levelUp.every;
  if (cfg.dazzle) e.dazzleNext = cfg.dazzle.every;
}

/** Zero-G: every non-boss enemy near him floats (held, vulnerable); bosses are slowed; his gun vents. */
export function useZeroG(state) {
  const check = checkZeroG(state);
  if (!check.ok) return check;
  const h = state.caseo;
  const st = caseoStats(getCaseoAltar(state));
  const Z = C().zeroG, fx = st.fx;
  const seconds = st.zeroGSeconds, radius = st.zeroGRadius;
  h.zeroGUsed++;
  const ids = [];
  for (const e of state.enemies) {
    if (!e.alive || isBurrowedUnseen(e) || e.landing > 0 || distance(h.x, h.y, e.x, e.y) > radius) continue;
    if (CONFIG.enemies[e.kind].boss) { applySlow(e, Z.bossSlowPct / 100, seconds); continue; }
    applyStun(e, seconds);
    applyVuln(e, Z.vulnPct / 100, seconds);
    e.floatT = Math.max(e.floatT || 0, seconds);
    e.floatTotal = Math.max(e.floatTotal || 0, e.floatT);
    restartAbilityTimer(e);
    ids.push(e.id);
  }
  // It vents the minigun: heat 0, and an overheat ends at once (the spin is kept).
  h.heat = 0;
  if (h.overheatT > 0) { h.overheatT = 0; emit(state, 'caseoCooled', { x: h.x, y: h.y }); }
  if (fx.zeroGHealPct) h.hp = Math.min(st.maxHp, h.hp + st.maxHp * fx.zeroGHealPct / 100);
  state.zeroGFields.push({
    id: nextId(state, 'zg'), x: h.x, y: h.y, radius, t: seconds, total: seconds, ids,
    pull: fx.zeroGPull || 0, slam: fx.zeroGSlamBullets ? st.damage * fx.zeroGSlamBullets : 0
  });
  emit(state, 'caseoZeroG', { x: h.x, y: h.y, radius, seconds, count: ids.length });
  return { ok: true, reason: '' };
}

/**
 * The Zero-G fields: count down; their floating enemies drift toward the middle (Gravity Pull) where they can stand;
 * when a field ends, Ground Slam hits the ones still floating in it.
 */
function stepZeroGFields(state, dt) {
  const fields = state.zeroGFields;
  for (const e of state.enemies) if (e.floatT > 0) e.floatT = Math.max(0, e.floatT - dt);
  if (!fields || !fields.length) return;
  let nav = null;
  for (const f of fields) {
    f.t = Math.max(0, f.t - dt);
    if (f.pull > 0) {
      const k = 1 - Math.exp((Math.log(1 - Math.min(0.95, f.pull)) / f.total) * dt); // reaches `pull` of the way by the end
      for (const id of f.ids) {
        const e = enemyById(state, id);
        if (!e || !e.alive || !(e.floatT > 0)) continue;
        const d = distance(e.x, e.y, f.x, f.y);
        if (d < 0.05) continue;
        const ox = e.x, oy = e.y;
        moveToward(e, f.x, f.y, d * k);
        if (!enemyIsAir(e)) {
          nav = nav || getNav(state);
          if (!standable(nav, e.x, e.y)) { e.x = ox; e.y = oy; } // never pulled into a building or a wall
        }
      }
    }
    if (f.t === 0 && f.slam > 0) {
      for (const id of f.ids) {
        const e = enemyById(state, id);
        if (e && e.alive) damageEnemy(state, e, f.slam, 'hero');
        if (state.gameOver) return;
      }
      emit(state, 'caseoSlam', { x: f.x, y: f.y, radius: f.radius });
    }
  }
  state.zeroGFields = fields.filter((f) => f.t > 0);
}

/** A wave starts: Zero-G and Orbital Strike come back. */
export function caseoWaveStarted(state) {
  const h = ensureCaseo(state);
  if (!h) return;
  h.zeroGUsed = 0;
  h.orbitalT = 0;
}

/** The wave is beaten: the gun goes cold, the fields end, and he naps off the damage he took (none: no nap). */
export function caseoAfterWave(state) {
  const h = ensureCaseo(state);
  state.zeroGFields = [];
  if (!h) return;
  coldGun(h);
  const altar = getCaseoAltar(state);
  const st = caseoStats(altar);
  if (h.status === 'down') { h.hp = st.maxHp; wakeUp(state, h); return; }
  if (h.status !== 'ready') return;
  const lost = 1 - Math.max(0, h.hp) / st.maxHp;
  h.targetId = null;
  if (lost * st.maxSleep < 1) { h.hp = st.maxHp; return; }
  const c = footprintCenter(altar);
  h.x = c.x; h.y = c.y;
  h.roamTo = null; h.waypoint = null; h.overWall = false; h.overBuilding = false; h.moving = false;
  h.status = 'asleep'; h.knockedOut = false; h.resting = false;
  h.sleepT = h.sleepTotal = Math.max(0.1, lost * st.maxSleep);
  altar.heroSleep = h.sleepT;
  emit(state, 'caseoSleeping', { seconds: h.sleepT });
}
