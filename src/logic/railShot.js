// Railgun Spire's Rail Shot (the merged Sniper Tower, CONFIG.merges.sniper.rail; v0.22). Every `every` s, on top of its
// normal shots, it locks a laser onto the toughest enemy in range (Twin Rails: the 2 toughest) for `aim` s, then a rail
// slug hits it for `mult` x one of its shots: ground and air, bosses in full. A target that dies or leaves its reach
// while the laser is on is let go (the next Rail Shot comes sooner: the charge isn't spent). The laser is the tell
// (state.railLocks, drawn by RailFx). Never pierces, never finishes off.
// Mastery A, Capacitor: railEveryCut (seconds sooner), railMult, railTargets. Mastery B, Disruptor: the slug Disrupts its
// target (e.disruptT: no ability, enemies.js / specialEnemies.js), Scatter Charge the enemies around it, Overload Round
// makes Disrupted enemies take more damage, Total Shutdown stuns (bosses are slowed). Bosses are Disrupted for
// rail.bossDisrupt of the time. state.railLocks isn't saved; it's emptied when the wave ends (waves.js).
import { CONFIG } from '../config.js';
import { mergedConfigOf, masteryFxOf, typeConfig, mergeShotMult } from './buildings.js';
import { towerDamageMult } from './abilities.js';
import { isValidTarget, damageEnemy, applyVuln, applyStun, applySlow, toughestTargets } from './combat.js';
import { EVERY_STEP_ABILITIES } from './enemies.js';
import { attackBy } from './battleStats.js';
import { footprintCenter } from './grid.js';
import { distance } from './iso.js';
import { emit, nextId } from './util.js';
import { buildingById, enemyById } from './lookup.js';

/** A Railgun Spire's Rail Shot numbers right now, or null for anything else. */
export function railStats(b) {
  const m = mergedConfigOf(b);
  if (!m || !m.rail) return null;
  const R = m.rail, mfx = masteryFxOf(b);
  const lvl = typeConfig(b.type).levels[b.level - 1];
  const shot = lvl ? lvl.damage * towerDamageMult(b) * mergeShotMult(b) : 0; // one of its shots
  return {
    every: Math.max(1, R.every - (mfx.railEveryCut || 0)), aim: R.aim, mult: mfx.railMult || R.mult, targets: Math.max(1, mfx.railTargets || R.targets), // (Capacitor: seconds taken off; Path A numbers only rise)
    damage: shot * (mfx.railMult || R.mult),
    disrupt: mfx.disruptSeconds || 0, radius: mfx.disruptRadius || 0, vuln: mfx.disruptVuln || 0, stun: mfx.disruptStun || 0, bossShare: R.bossDisrupt ?? 0.5
  };
}

/**
 * Disrupt an enemy for `seconds` (bosses `bossShare` of it): it uses no ability meanwhile, and an ability in progress
 * stops (EVERY_STEP_ABILITIES `interrupt`, e.g. a Ballerina's spin). `vuln`: it takes that much more damage meanwhile.
 */
export function disruptEnemy(state, e, seconds, { vuln = 0, bossShare = 0.5 } = {}) {
  if (!e || !e.alive || !(seconds > 0)) return;
  const cfg = CONFIG.enemies[e.kind];
  const t = cfg.boss ? seconds * bossShare : seconds;
  if (!(e.disruptT > 0)) for (const a of EVERY_STEP_ABILITIES) if (cfg[a.field] && a.interrupt) a.interrupt(e);
  e.disruptT = Math.max(e.disruptT || 0, t);
  if (vuln > 0) applyVuln(e, vuln, t);
  emit(state, 'enemyDisrupted', { id: e.id, x: e.x, y: e.y, seconds: t });
}

/** The slug hits: damage, then the Disruptor Mastery's effects. */
function railHit(state, b, e, st) {
  const c = footprintCenter(b);
  emit(state, 'railShot', { sourceId: b.id, fromX: c.x, fromY: c.y, x: e.x, y: e.y, targetId: e.id });
  damageEnemy(state, e, st.damage, 'rail', { single: true });
  if (st.disrupt > 0) {
    const hit = [e, ...(st.radius > 0 ? state.enemies.filter((o) => o !== e && o.alive && distance(e.x, e.y, o.x, o.y) <= st.radius) : [])];
    for (const o of hit) disruptEnemy(state, o, st.disrupt, { vuln: st.vuln, bossShare: st.bossShare });
  }
  if (st.stun > 0 && e.alive) {
    if (CONFIG.enemies[e.kind].boss) applySlow(e, CONFIG.rules.bossSlow ?? 0.5, st.stun);
    else applyStun(e, st.stun);
  }
}

/** Every step: Railgun Spires charge, lock their lasers on, and fire. */
export function stepRailShots(state, dt) {
  for (const b of state.buildings) {
    if (b.destroyed || !b.merged || !mergedConfigOf(b)?.rail) continue;
    if (b.stunT > 0 || b.dazzleT > 0 || b.censorT > 0) continue; // stunned, dazzled or censored: no Rail Shot
    const st = railStats(b);
    b.railT = (b.railT || 0) + dt;
    if (b.railT < st.every || (state.railLocks || []).some((l) => l.sourceId === b.id)) continue;
    const first = toughestTargets(state, b, st.targets);
    if (!first.length) continue;
    b.railT = 0;
    if (!state.railLocks) state.railLocks = [];
    const c = footprintCenter(b);
    for (const e of first) {
      const lock = { id: nextId(state, 'rail'), sourceId: b.id, targetId: e.id, t: st.aim, aim: st.aim, fromX: c.x, fromY: c.y };
      state.railLocks.push(lock);
      emit(state, 'railLock', { id: lock.id, sourceId: b.id, targetId: e.id, seconds: st.aim });
    }
  }
  if (!state.railLocks || !state.railLocks.length) return;
  for (const l of state.railLocks) {
    const b = buildingById(state, l.sourceId), e = enemyById(state, l.targetId);
    if (!b || b.destroyed || !e || !e.alive || !isValidTarget(b, e)) { // let go: the charge isn't spent
      l.t = 0;
      if (b && !b.destroyed) b.railT = Math.max(b.railT || 0, railStats(b).every);
      continue;
    }
    l.t -= dt;
    if (l.t > 0) continue;
    attackBy(b);
    railHit(state, b, e, railStats(b));
    attackBy(null);
    if (state.gameOver) return;
  }
  state.railLocks = state.railLocks.filter((l) => l.t > 0);
}
