// Wave composition, spawn paths, spawn schedule, the wave lifecycle, and difficulty scaling.
// Difficulty (v0.9.5: by wave number, not the Village Hall): the wave number's stage (rules.waveStages) picks a base
// wave (scripted for stages 1-5, the endless formula above that), every wave survived ramps it up (waveRamp), and each
// later enemy kind joins at its own wave (fromWave).
// v0.17 late game
import { finaleDue, siegeInfo, siegeComposition, siegeAt, isSiegeKey, siegeTheme, nearSiege } from './finale.js';
import { endlessHealth, rewardRate, recordLateClear } from './endless.js';
import { CONFIG } from '../config.js';
import { bellAfterWave } from './bell.js';
import { orderedKeys } from './registry.js';
import { ENEMY_KINDS, spawnEnemy, hallWaveGrowth, waveStage } from './enemies.js';
import { repairAll, salvageMine, addGold, getCapacity, storageCapacity } from './economy.js';
import { abilityFx } from './abilities.js';
import { isDark } from './clockLight.js';
import { resetTraps } from './traps.js';
import { addResearchPoints, waveResearchPoints } from './researchPoints.js';
import { townHallLevel } from './buildings.js';
import { emit, random, round2 } from './util.js';
import { isRestless, nightLootMult } from './enrage.js';
import { countedBuildings, starsFor, starBonus, streakShare } from './waveStars.js';
import { bossesForWave, bossSpace, bossKinds } from './bossSchedule.js'; // v0.17 bosses
import { warChestPay } from './hallPerks.js'; // v0.17: the Village Hall's War Chest
import { resetWaveStats } from './battleStats.js'; // v0.19: each defense's damage this wave
import { prestigeMult } from './prestige.js'; // v0.19

// The ways in (the map's eight entrances, clockwise from the top): gridConfig.js PATHS.
export const PATHS = ['top', 'cave', 'right', 'stairsRight', 'bottom', 'stoneBridge', 'left', 'stairsLeft'];

const clampStage = (stage) => Math.max(1, Math.min(stage, CONFIG.rules.waveStages.length));

export { waveStage }; // (lives in enemies.js, which a Da Baby Car's burst needs it in too)

/** The most entrances a wave of this stage can use (rules.entrancesByStage; past its end, the last). */
export function entrancesForStage(stage) {
  const t = CONFIG.rules.entrancesByStage;
  return Math.min(PATHS.length, t[Math.max(1, Math.min(stage, t.length)) - 1]);
}

/** The stage a later enemy kind joins in (the stage of its fromWave). */
const joinStage = (cfg) => waveStage(cfg.fromWave);

/** The wave capacity (Space) one enemy of this kind takes (CONFIG.enemies[kind].space, v0.16). */
export const enemySpace = (kind) => CONFIG.enemies[kind].space || 1;

/** Total Space of a composition's enemies (Da Baby Cars included when it has them). */
export function waveSpace(comp) {
  return ENEMY_KINDS.reduce((sum, k) => sum + (comp[k] || 0) * enemySpace(k), 0);
}

/** A wave stage's base capacity (rules.waveCapacity; past its end, the last). */
export function stageCapacity(stage) {
  return CONFIG.rules.waveCapacity[clampStage(stage) - 1];
}

/**
 * Wave n's capacity (Space to fill) at stage `stage` (waveStage(n) in the game): the stage's capacity x waveRamp's
 * count ramp, rounded. Da Baby Cars come on top (nextWaveInfo's capacity adds their Space).
 */
export function waveCapacity(n, stage = waveStage(n)) {
  return Math.round(stageCapacity(stage) * waveRamp(n).count);
}

/**
 * Enemy counts, HP multiplier, and spawn path count (the stage's most entrances) for stage `stage`'s base wave, as
 * fought at wave `n` (a later kind only from its own fromWave; leave n out for the whole stage): the stage's capacity
 * filled with its mix (waveMix).
 */
export function waveComposition(stage, n = Infinity) {
  const { shares, hpMultiplier } = waveMix(stage, n);
  return { ...fillCapacity(stageCapacity(stage), shares), hpMultiplier, spawnPaths: entrancesForStage(stage) };
}

/**
 * The stage's mix as Space shares (v0.16): the base wave's kinds by the Space they take, and each kind that joins at
 * a wave number (fromWave on the enemy, e.g. the Skibidi Toilet) by its base Space (lateBaseCount x its Space). A
 * joined kind makes room for itself: its Space comes out of the regular troops (rules.lateKindPool, each cut by the
 * same share, never more than rules.lateKindMaxCut), so a new kind never makes the wave bigger. Shares add up to 1.
 */
export function waveMix(stage, n = Infinity) {
  const st = clampStage(stage);
  const base = baseComposition(st);
  const sp = {};
  for (const k of ENEMY_KINDS) if ((base[k] || 0) > 0) sp[k] = base[k] * enemySpace(k);
  let late = 0;
  for (const k of ENEMY_KINDS) {
    const cfg = CONFIG.enemies[k];
    if (!cfg.fromWave || !cfg.baseCount) continue;
    const from = joinStage(cfg);
    if (st < from || n < cfg.fromWave) continue;
    sp[k] = lateBaseCount(cfg, from, st) * enemySpace(k);
    late += sp[k];
  }
  if (late > 0) {
    const R = CONFIG.rules;
    const pool = R.lateKindPool.reduce((sum, k) => sum + (sp[k] || 0), 0);
    const cut = pool > 0 ? Math.min(R.lateKindMaxCut, late / pool) : 0;
    for (const k of R.lateKindPool) if (sp[k] > 0) sp[k] *= 1 - cut;
  }
  const total = Object.values(sp).reduce((a, b) => a + b, 0) || 1;
  return { shares: Object.fromEntries(Object.entries(sp).map(([k, s]) => [k, s / total])), hpMultiplier: base.hpMultiplier };
}

/**
 * A late kind's base count at a stage: its baseCount at its join stage, growing like the base wave per stage after it
 * (hallWaveGrowth in enemies.js); a pack kind (Fruli Frula) grows in whole packs of its average size.
 */
export function lateBaseCount(cfg, from, stage) {
  const grow = hallWaveGrowth(from, stage);
  if (!cfg.pack) return Math.round(cfg.baseCount * grow);
  const avg = (cfg.pack.min + cfg.pack.max) / 2;
  return Math.max(1, Math.round((cfg.baseCount / avg) * grow)) * avg;
}

/** Counts that fill `capacity` Space with Space `shares`: round(capacity x share / Space), at least 1 for a kind that's in. */
function fillCapacity(capacity, shares) {
  const comp = {};
  for (const k of ENEMY_KINDS) {
    const s = shares[k] || 0;
    comp[k] = s > 0 ? Math.max(1, Math.round((capacity * s) / enemySpace(k))) : 0;
  }
  return comp;
}

function baseComposition(n) {
  const scripted = CONFIG.waves;
  if (n <= scripted.length) return { ...scripted[n - 1] };
  const last = scripted[scripted.length - 1];
  const grow = hallWaveGrowth(scripted.length, n), growHp = hallWaveGrowth(scripted.length, n, 'hp');
  const comp = {};
  for (const kind of ENEMY_KINDS) comp[kind] = Math.round((last[kind] || 0) * grow);
  comp.hpMultiplier = round2(last.hpMultiplier * growHp);
  return comp;
}

/** Wave 1 (the tutorial wave) always uses the top path; otherwise random paths without repeats. */
export function choosePaths(state, n, count) {
  if (n === 1) return ['top'];
  const pool = [...PATHS];
  const chosen = [];
  while (chosen.length < Math.min(count, PATHS.length)) {
    const i = Math.floor(random(state) * pool.length);
    chosen.push(pool.splice(i, 1)[0]);
  }
  return chosen;
}

/**
 * Split enemies as evenly as possible across paths, then order each path's queue:
 * Tanks first, then Wall Breakers (so they reach the walls first), then Grunts and Slingers alternating,
 * then Mr. Leasts, Sneaker Sharks, Bombers, Neegy Balloons last. (Neegies only come from balloons.)
 */
/**
 * The entrances wave n attacks from: a random number from 1 up to `maxCount` (the stage's most, entrancesForStage),
 * each a random entrance, new every wave. Wave 1 is always ['top'].
 */
export function planPaths(state, n, maxCount) {
  if (n === 1) return ['top'];
  const most = Math.min(PATHS.length, Math.max(1, maxCount || 1));
  return choosePaths(state, n, 1 + Math.floor(random(state) * most));
}

/**
 * The plan for the village's next wave ({ number, paths }), made ahead of time so the HUD can show it.
 * Saved with the game; a plan for an older wave number is replaced. triggerWave uses it.
 */
export function getWavePlan(state) {
  const n = nightWaveNumber(state);
  const p = state.wavePlan;
  const valid = p && p.number === n && Array.isArray(p.paths) && p.paths.length >= 1 && p.paths.every((x) => PATHS.includes(x));
  if (!valid) state.wavePlan = { number: n, paths: planPaths(state, n, scaledWaveComposition(waveStage(n), n).spawnPaths) };
  return state.wavePlan;
}

/** Per corner, how many of each enemy kind: { top: { grunt: 4, ... } } for the plan (or the running wave). */
export function wavePlanCounts(state) {
  const w = state.wave;
  if (w && w.phase !== 'idle' && w.counts) return w.counts;
  return countQueues(buildSpawnQueues(nextWaveComposition(state), getWavePlan(state).paths));
}

function countQueues(queues) {
  const out = {};
  for (const [p, q] of Object.entries(queues)) {
    out[p] = {};
    for (const k of q) out[p][k] = (out[p][k] || 0) + 1;
  }
  return out;
}

/**
 * Split enemies as evenly as possible across paths, then order each path's queue. Da Baby Cars (bosses)
 * lead; the rest are interleaved in proportion to their numbers, so several troop types attack at once
 * instead of one type arriving back-to-back.
 */
// Every kind a wave queues (Neegies only come from balloons), in the order their shares are dealt to the paths.
// (v0.19.9: built with orderedKeys, so a kind added to the config is queued too, after these, instead of never spawning.)
export const QUEUE_ORDER = orderedKeys(['babycar', 'tropy', 'nick', 'grimace', 'glurbo', 'patapim', 'lirili', 'tank', 'frigo', 'bicus', 'quandale', 'breaker', 'skeleton', 'pork', 'cheese', 'bobrini', 'steve', 'grunt', 'keys', 'ballerina', 'slinger', 'yahu', 'rizzler', 'sixseven', 'thief', 'toilet', 'shark', 'bomber', 'fruli', 'bombo', 'vaca', 'balloon'], ENEMY_KINDS.filter((k) => !CONFIG.enemies[k].droppedBy));

export function buildSpawnQueues(comp, paths, packsOut = null, leadOut = null) {
  const share = Object.fromEntries(paths.map((p) => [p, Object.fromEntries(ENEMY_KINDS.map((k) => [k, 0]))]));
  // Featured enemies (comp.featured, the Final Siege's giants) go to the front of their entrance, dealt in turn over
  // the paths, behind its bosses; leadOut[path] counts the enemies at the front of each queue that spawn unpacked.
  const featured = comp.featured || {};
  const lead = Object.fromEntries(paths.map((p) => [p, []]));
  let turn = 0;
  for (const kind of QUEUE_ORDER) {
    if (CONFIG.enemies[kind].boss) continue;
    for (let i = 0; i < Math.min(featured[kind] || 0, comp[kind] || 0); i++) lead[paths[turn++ % paths.length]].push(kind);
  }
  // Pack kinds (Fruli Frula, v0.16) are dealt whole packs: share[p][kind] counts packs, and packOf[p] their sizes.
  const packOf = Object.fromEntries(paths.map((p) => [p, {}]));
  let rotate = 0; // remainders rotate across paths so totals stay balanced
  for (const kind of QUEUE_ORDER) {
    const sizes = CONFIG.enemies[kind].pack ? packSizes(comp, kind) : null;
    const front = CONFIG.enemies[kind].boss ? 0 : Math.min(featured[kind] || 0, comp[kind] || 0);
    const count = sizes ? sizes.length : (comp[kind] || 0) - front;
    const base = Math.floor(count / paths.length);
    let rem = count % paths.length;
    for (const p of paths) share[p][kind] = base;
    while (rem > 0) { share[paths[rotate % paths.length]][kind]++; rotate++; rem--; }
    if (sizes) { let i = 0; for (const p of paths) packOf[p][kind] = sizes.slice(i, (i += share[p][kind])); }
  }
  const queues = {};
  for (const p of paths) {
    const s = share[p];
    const q = [];
    const packs = [];
    // v0.17 bosses: every boss leads its path (Da Baby Cars first), spread over the paths in turn.
    for (const k of QUEUE_ORDER) if (CONFIG.enemies[k].boss) for (let i = 0; i < s[k]; i++) q.push(k);
    q.push(...lead[p]);
    if (leadOut) leadOut[p] = q.length;
    // Smooth proportional interleave: each step takes the kind that is furthest behind its fair share.
    const kinds = QUEUE_ORDER.filter((k) => !CONFIG.enemies[k].boss && s[k] > 0);
    const total = kinds.reduce((n, k) => n + s[k], 0);
    const left = Object.fromEntries(kinds.map((k) => [k, s[k]]));
    const credit = Object.fromEntries(kinds.map((k) => [k, 0]));
    for (let i = 0; i < total; i++) {
      let best = null;
      for (const k of kinds) {
        credit[k] += s[k];
        if (left[k] > 0 && (best === null || credit[k] > credit[best])) best = k;
      }
      credit[best] -= total;
      left[best]--;
      const pack = packOf[p][best];
      if (pack) { const size = pack.shift(); packs.push(size); for (let j = 0; j < size; j++) q.push(best); } // a whole pack, back to back
      else q.push(best);
    }
    queues[p] = q;
    if (packsOut) packsOut[p] = packs;
  }
  return queues;
}

export function createIdleWave() {
  return { phase: 'idle', number: 0, countdown: 0, paths: [], queues: {}, spawnTimer: 0, hpMultiplier: 1, bountyEarned: 0 };
}

/** The number of the next wave: waves are numbered in the order they're fought (1, 2, 3 ...). */
export function nightWaveNumber(state) {
  return (state.wavesCleared || 0) + 1;
}

/**
 * How much bigger wave n is than its stage's base wave: every wave survived before it adds
 * rules.waveRamp.countPerWave more enemies and rules.waveRamp.hpPerWave more enemy HP (linear).
 */
export function waveRamp(n) {
  const k = Math.max(0, n - 1);
  const r = CONFIG.rules.waveRamp;
  return { count: round2(1 + r.countPerWave * k), hp: round2(1 + r.hpPerWave * k) };
}

/**
 * Wave n fought at stage `stage` (waveStage(n) in the game): the stage picks the base wave (which enemy types appear,
 * how many, from how many corners: stage 1 -> the first scripted wave ... stage 10 -> the endless formula's 10th),
 * then waveRamp(n) scales the enemy counts and HP. Kinds absent from the base (or not joined by wave n) stay absent.
 */
export function scaledWaveComposition(stage, n, endlessStart = 0) { // v0.17 late game
  const st = clampStage(stage);
  const { shares, hpMultiplier } = waveMix(st, n);
  const ramp = waveRamp(n);
  // v0.16: the stage's capacity x the count ramp, filled by Space (was: each base count x the ramp).
  return { ...fillCapacity(stageCapacity(st) * ramp.count, shares), hpMultiplier: round2(hpMultiplier * endlessHealth(n, endlessStart, ramp.hp)), spawnPaths: entrancesForStage(st) };
}

// ---------- themed waves (CONFIG.waveThemes, v0.7) ----------
const WT = () => CONFIG.waveThemes;
// Enemies that debut in v0.7 (new, or Brr Brr Patapim's new ability) and v0.8: an older save that already met every
// enemy due by its wave still gets their debut waves (legacyDebuted). (Saves with a `debuted` list get v0.8's on their own.)
const V07_DEBUTS = ['bicus', 'frigo', 'bombo', 'lirili', 'patapim', 'quandale', 'grimace'];

/** Total enemy HP of a composition (before its hpMultiplier): the strength a themed wave keeps. */
export function waveStrength(comp) {
  return ENEMY_KINDS.reduce((sum, k) => sum + (comp[k] || 0) * CONFIG.enemies[k].hp, 0);
}

/** The rotating themes possible at a stage (at wave n): those whose `needs` kinds are in its base wave, in `order`. */
export function themesAt(stage, n = Infinity) {
  const base = waveComposition(clampStage(stage), n);
  return WT().order.filter((key) => WT().types[key].needs.every((k) => (base[k] || 0) > 0));
}

/** Kinds that join the waves at a wave number (fromWave) due by wave n, in ENEMY_KINDS order: the ones that get a debut wave. */
export function debutKindsAt(n) {
  return ENEMY_KINDS.filter((k) => { const c = CONFIG.enemies[k]; return c.fromWave && c.baseCount && c.fromWave <= n; });
}

/** For a save from before debut waves: every debut kind due by its wave counts as met, except the v0.7 ones. */
export function legacyDebuted(n) {
  return debutKindsAt(n).filter((k) => !V07_DEBUTS.includes(k));
}

/** The enemy whose debut wave is next for this village (or null): the first kind due by its next wave it hasn't met. */
export function nextDebut(state) {
  if (!Array.isArray(state.debuted)) return null; // (only a real village keeps the list; GameState always has one)
  const met = new Set(state.debuted);
  return debutKindsAt(nightWaveNumber(state)).find((k) => !met.has(k)) || null;
}

/**
 * The theme key of wave n at stage `stage` (null = a plain wave): 'debut:<kind>' if `debutKind` is due, else
 * 'boss' every boss.every-th wave, else the next rotating theme. Wave 1 (and anything before fromWave) is plain.
 */
export function waveThemeKey(stage, n, debutKind = null) {
  if (n < WT().fromWave) return null;
  if (debutKind) return `debut:${debutKind}`;
  if (WT().boss.every && n % WT().boss.every === 0 && !nearSiege(n)) return 'boss'; // (v0.18: none next to a small Siege)
  const list = themesAt(stage, n);
  return list.length ? list[(n - WT().fromWave) % list.length] : null;
}

/** A theme's { name, hint, pure, bonus } (bonus: share of the bounty paid on top when the wave is cleared). */
export function themeInfo(key) {
  if (isSiegeKey(key)) return siegeTheme(key); // v0.17 late game (the Final Siege), v0.18 the First and Second Sieges
  if (!key) return null;
  if (key === 'boss') { const B = WT().boss; return { name: B.name, hint: B.hint, pure: false, bonus: B.bonusBounty }; }
  if (key.startsWith('debut:')) {
    const cfg = CONFIG.enemies[key.slice(6)];
    return cfg ? { name: `New: ${cfg.name}`, hint: `A new enemy joins the raid: ${cfg.role}`, pure: false, bonus: 0, debut: key.slice(6) } : null;
  }
  const t = WT().types[key];
  return t ? { name: t.name, hint: t.hint, pure: !!t.pure, bonus: t.pure ? WT().bonusBounty : 0 } : null;
}

/** The theme's mix, share and strength (boss and debut themes are built from the wave itself). */
function themeSpec(normal, key) {
  if (key === 'boss') {
    const B = WT().boss;
    const kinds = ENEMY_KINDS.filter((k) => (normal[k] || 0) > 0 && !CONFIG.enemies[k].boss && !(B.skip || []).includes(k))
      .sort((a, b) => CONFIG.enemies[b].hp - CONFIG.enemies[a].hp).slice(0, B.headliners);
    return { mix: Object.fromEntries(kinds.map((k) => [k, 1])), share: B.share, strength: B.strength };
  }
  if (key.startsWith('debut:')) return { mix: { [key.slice(6)]: 1 }, share: WT().debut.share, strength: 1 };
  const t = WT().types[key];
  return { mix: t.mix, share: t.pure ? 1 : t.share, strength: t.strength ?? 1, pure: !!t.pure };
}

/**
 * A normal wave re-mixed into theme `key`: `share` of its total enemy HP (x the theme's strength) goes to the theme's
 * mix (kinds the wave has; a pure theme with `mix: null` = its ground kinds in their own proportions), and the rest
 * of the normal mix stays at (1 - share). Same HP multiplier and spawn corners. Too many enemies -> fewer, tougher ones.
 */
export function themedComposition(normal, key) {
  const spec = themeSpec(normal, key);
  const hp = (k) => CONFIG.enemies[k].hp;
  const weights = {};
  if (spec.mix) {
    for (const [k, w] of Object.entries(spec.mix)) if ((normal[k] || 0) > 0) weights[k] = w;
  } else {
    for (const k of ENEMY_KINDS) if ((normal[k] || 0) > 0 && CONFIG.enemies[k].type !== 'air') weights[k] = normal[k] * hp(k);
  }
  const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
  if (!totalW) return { ...normal };
  const budget = waveStrength(normal) * spec.strength * spec.share;
  const comp = { ...normal, special: key };
  for (const k of ENEMY_KINDS) comp[k] = spec.pure ? 0 : Math.round((normal[k] || 0) * (1 - spec.share));
  for (const [k, w] of Object.entries(weights)) comp[k] += Math.max(1, Math.round((budget * w) / totalW / hp(k)));
  // Ability enemies are capped (waveThemes.headlinerCap); what they'd have had goes to the other troops.
  const cap = WT().headlinerCap;
  let spare = 0;
  if (cap) {
    const mult = (key === 'boss' && WT().boss.capMult) || cap.mult; // (a Boss Wave has its own, v0.16)
    for (const k of cap.kinds) {
      if (!(comp[k] > 0)) continue;
      const max = Math.max(Math.round((normal[k] || 0) * mult), (normal[k] || 0) + cap.extra);
      if (comp[k] > max) { spare += (comp[k] - max) * hp(k); comp[k] = max; }
    }
    const others = ENEMY_KINDS.filter((k) => comp[k] > 0 && !cap.kinds.includes(k) && !CONFIG.enemies[k].boss);
    const pool = others.reduce((a, k) => a + comp[k] * hp(k), 0);
    if (spare > 0 && pool > 0) for (const k of others) comp[k] = Math.round(comp[k] * (1 + spare / pool));
  }
  const count = (c) => ENEMY_KINDS.reduce((n, k) => n + (c[k] || 0), 0);
  const total = count(comp), max = Math.max(1, Math.round(count(normal) * WT().maxEnemiesFactor));
  if (total > max) {
    const f = max / total;
    for (const k of ENEMY_KINDS) if (comp[k] > 0) comp[k] = Math.max(1, Math.floor(comp[k] * f));
    comp.hpMultiplier = round2(normal.hpMultiplier / f);
  }
  return comp;
}

/** The village's next wave: its theme (key and info, or null), stage, wave number and raid bosses. */
export function nextWaveInfo(state) {
  const n = nightWaveNumber(state), stage = waveStage(n);
  if (finaleDue(state, n)) return siegeInfo(n, stage); // v0.17 late game
  const mini = siegeAt(state, n); // v0.18: The First Siege (wave 50), The Second Siege (wave 100)
  if (mini) return siegeInfo(n, stage, mini.key);
  const theme = waveThemeKey(stage, n, n >= WT().fromWave ? nextDebut(state) : null);
  const info = themeInfo(theme);
  // v0.17 bosses: every boss the wave brings (bossSchedule.js); babyCars is Da Baby Car's share of it.
  const bosses = bossesForWave(n, state, theme);
  const babyCars = bosses.babycar || 0;
  // (`special` / `specialInfo`: the theme under the names the HUD and tips have always read.)
  // capacity (v0.16): the Space the wave fills, every boss's on top.
  const capacity = waveCapacity(n, stage) + bossSpace(bosses);
  return { number: n, stage, theme, themeInfo: info, special: theme, specialInfo: info, babyCars, bosses, capacity };
}

/** Da Baby Cars on Boss Wave n: one more than the usual count by then (none before the wave they join). */
export function bossWaveCars(n) {
  const B = CONFIG.rules.babyCar;
  if (!B || n < B.fromWave) return 0;
  return (n >= B.lateWave ? B.countLate : B.count) + 1;
}

/**
 * How many Da Baby Cars (raid bosses) wave n brings on its own schedule (rules.babyCar): from wave fromWave, every
 * `every`th wave; more from wave lateWave. (Pure themes never have them; Boss Waves bring more.)
 */
export function babyCarCount(n) {
  const B = CONFIG.rules.babyCar;
  if (!B || n < B.fromWave || n % B.every !== 0) return 0;
  return n >= B.lateWave ? B.countLate : B.count;
}

/**
 * Crowd cap (CONFIG.rules.crowdCap): a wave with more than maxEnemies (bosses not counted) keeps the same mix
 * at maxEnemies, and `pack` (its old total enemy HP / its new one) multiplies each enemy's health, damage,
 * gold and RP, so it's as strong and pays as much, with far fewer enemies on screen. pack 1 = no cap.
 */
export function applyCrowdCap(comp) {
  const cap = CONFIG.rules.crowdCap && CONFIG.rules.crowdCap.maxEnemies;
  const kinds = ENEMY_KINDS.filter((k) => !CONFIG.enemies[k].boss);
  const total = kinds.reduce((n, k) => n + (comp[k] || 0), 0);
  if (!cap || total <= cap) return { ...comp, pack: 1 };
  const before = kinds.reduce((s, k) => s + (comp[k] || 0) * CONFIG.enemies[k].hp, 0);
  const out = { ...comp };
  const f = cap / total;
  for (const k of kinds) if ((comp[k] || 0) > 0) out[k] = Math.max(1, Math.round(comp[k] * f));
  // Each kind rounds on its own, so many kinds could add up past the cap (v0.19.5: the 33rd kind did): the ones
  // rounded up the most give one back each until the wave is at the cap (none below 1).
  let over = kinds.reduce((n, k) => n + (out[k] || 0), 0) - cap;
  const byRoundUp = kinds.filter((k) => out[k] > 1).sort((a, b) => (out[b] - comp[b] * f) - (out[a] - comp[a] * f));
  for (const k of byRoundUp) { if (over <= 0) break; out[k] -= 1; over -= 1; }
  const after = kinds.reduce((s, k) => s + (out[k] || 0) * CONFIG.enemies[k].hp, 0);
  out.pack = round2(before / after);
  return out;
}

/** The composition of the village's next wave (its theme included), capped at the crowd limit. */
export function nextWaveComposition(state) {
  const { number, stage, theme, bosses } = nextWaveInfo(state);
  // v0.17 bosses: every boss kind at its scheduled count (0 if none), on top of the wave and never packed.
  const none = Object.fromEntries(bossKinds().map((k) => [k, 0]));
  // v0.17 late game: Endless health past the village's Siege; the Final Siege builds its own composition (finale.js).
  const normal = { ...scaledWaveComposition(stage, number, state.endless?.start), ...none };
  if (isSiegeKey(theme)) return siegeComposition(normal, number, theme);
  const comp = theme ? themedComposition(normal, theme) : normal;
  return withPacks(applyCrowdCap({ ...comp, ...none, ...bosses }), number);
}

/**
 * Pack kinds (Fruli Frula, v0.16: CONFIG.enemies[kind].pack): the wave's count is rounded to whole packs, each
 * pack.min..pack.max (random per pack, from the wave number's own seed, so the preview and the wave agree).
 * comp.packSizes[kind] lists them; buildSpawnQueues keeps each pack together on one entrance.
 */
export function withPacks(comp, n) {
  const out = { ...comp };
  for (const k of ENEMY_KINDS) {
    const P = CONFIG.enemies[k].pack;
    if (!P || !(comp[k] > 0)) continue;
    const rng = seeded(n * 7919 + k.length * 104729);
    const count = Math.max(1, Math.round(comp[k] / ((P.min + P.max) / 2)));
    const sizes = Array.from({ length: count }, () => P.min + Math.floor(rng() * (P.max - P.min + 1)));
    // A wave at the crowd cap (pack > 1) never grows past it by rounding: its biggest packs lose a troop each, down to
    // pack.min, until the kind is back at its count (v0.19: two pack kinds, Fruli Frula and Keys O Algo, could add up).
    if (comp.pack > 1) {
      for (let total = sizes.reduce((a, b) => a + b, 0); total > comp[k]; total--) {
        const i = sizes.indexOf(Math.max(...sizes));
        if (sizes[i] <= P.min) break;
        sizes[i]--;
      }
    }
    out[k] = sizes.reduce((a, b) => a + b, 0);
    out.packSizes = { ...(out.packSizes || {}), [k]: sizes };
  }
  return out;
}

/** A pack kind's pack sizes in a composition: comp.packSizes (withPacks), else its count split into even packs. */
function packSizes(comp, kind) {
  const count = comp[kind] || 0;
  const given = comp.packSizes && comp.packSizes[kind];
  if (given && given.reduce((a, b) => a + b, 0) === count) return [...given];
  if (!count) return [];
  const P = CONFIG.enemies[kind].pack, n = Math.max(1, Math.round(count / ((P.min + P.max) / 2)));
  return Array.from({ length: n }, (_, i) => Math.floor(count / n) + (i < count % n ? 1 : 0));
}

/** A small seeded random generator (mulberry32): the same seed gives the same numbers. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Trigger the next wave: paths chosen, queues built, and a `countdown` (s) before it attacks; the "!"
 * markers show the paths meanwhile. It goes active when the countdown runs out (or skipCountdown).
 */
export function triggerWave(state, countdown = CONFIG.rules.waveCountdown) {
  const n = nightWaveNumber(state);
  const comp = nextWaveComposition(state);
  const paths = [...getWavePlan(state).paths];
  const packs = {}, lead = {};
  const queues = buildSpawnQueues(comp, paths, packs, lead);
  state.wave = {
    phase: 'countdown',
    number: n,
    countdown: Math.max(0, countdown),
    lastTick: Math.ceil(Math.max(0, countdown)),
    paths,
    queues,
    packs, // per entrance, the sizes of the packs in its queue, in order (Fruli Frula: stepWaveSpawning)
    lead, // per entrance, how many enemies at the front of its queue spawn unpacked (bosses, the Siege's featured giants)
    counts: countQueues(queues), // what the HUD shows for this wave (stays as planned)
    spawnTimer: 0,
    hpMultiplier: round2(comp.hpMultiplier * (CONFIG.rules.enemyHealth || 1)), // v0.18: +25% for every enemy
    rewardRate: rewardRate(state, n), // v0.17 late game
    spawnPack: comp.spawnPack,
    pack: comp.pack || 1, // crowd cap: each (non-boss) enemy counts this many times over (applyCrowdCap)
    bountyEarned: 0,
    special: comp.special || null, // its theme key (waveThemes); the HUD names it
    // Wave stars: buildings standing as it starts (not walls), and how many get destroyed during it.
    startBuildings: countedBuildings(state),
    lost: 0
  };
  // A debut wave: this village has now met that enemy (no debut for it again).
  const info = themeInfo(state.wave.special);
  if (info && info.debut && !(state.debuted || []).includes(info.debut)) state.debuted = [...(state.debuted || []), info.debut];
  // v0.17 bosses: a new boss leading this wave is now met (it joins the rotation); Cancel gives it back.
  const newBosses = bossKinds().filter((k) => k !== 'babycar' && (comp[k] || 0) > 0 && !(state.debuted || []).includes(k));
  if (newBosses.length) { state.debuted = [...(state.debuted || []), ...newBosses]; state.wave.newBosses = newBosses; }
  resetWaveStats(state);
  emit(state, 'waveTriggered', { number: n, paths, special: state.wave.special });
  return state.wave;
}

export function queuedCount(state) {
  return Object.values(state.wave.queues || {}).reduce((n, q) => n + q.length, 0);
}

/** Enemies still to beat this wave: alive plus not yet spawned. */
export function enemiesLeft(state) {
  if (!state.wave || state.wave.phase === 'idle') return 0;
  return state.enemies.filter((e) => e.alive).length + queuedCount(state);
}

/**
 * Cancel during the countdown: the wave goes back to waiting for Start Wave (same wave number; its paths are
 * picked again next time). A cancelled call never counts as a quick start, so cancelling and starting again
 * can't farm the "Bring It On" achievement.
 */
export function cancelCountdown(state) {
  const w = state.wave;
  if (!w || w.phase !== 'countdown') return false;
  const number = w.number;
  // A cancelled debut wave gives the debut back (it comes again when the wave is started for real).
  const info = themeInfo(w.special);
  if (info && info.debut && Array.isArray(state.debuted)) state.debuted = state.debuted.filter((k) => k !== info.debut);
  if (w.newBosses && Array.isArray(state.debuted)) state.debuted = state.debuted.filter((k) => !w.newBosses.includes(k)); // v0.17 bosses
  state.wave = createIdleWave();
  state.sinceWaveCleared = Infinity;
  emit(state, 'waveCancelled', { number });
  return true;
}

/** Start Now: a counting-down wave attacks on the next step. */
export function skipCountdown(state) {
  const w = state.wave;
  if (!w || w.phase !== 'countdown') return false;
  w.countdown = 0;
  return true;
}

/** How many of a wave's `n` entrances are open when it starts (rules.spawnSpread: 2 from startTwoFrom, else 1). */
export function startingEntrances(n) {
  return Math.min(n, n >= CONFIG.rules.spawnSpread.startTwoFrom ? 2 : 1);
}

/** Seconds between spawns at each entrance with `open` entrances open (rules.spawnInterval + perEntrance each). */
export function spawnGap(open) {
  return CONFIG.rules.spawnInterval + CONFIG.rules.spawnSpread.perEntrance * Math.max(0, open - 1);
}

/**
 * v0.17: how each open entrance spawns: { group, gap } = `group` enemies at once, then `gap` s (before the crowd-cap
 * pack stretch). Normally 1 every spawnGap(open). From wave spawnSpread.minRateFrom, a wave with `planned` entrances
 * sends at least spawnSpread.minRate enemies a second in total (minRate / planned per entrance): the gap shrinks to
 * meet it, and once that's ~1.5 or more per spawnGap they come out in groups (1 entrance: 3 every 0.83 s).
 */
export function spawnTiming(open, planned = open, n = Infinity) {
  const gap = spawnGap(open);
  const S = CONFIG.rules.spawnSpread;
  const rate = S.minRate && n >= (S.minRateFrom || 0) ? S.minRate / Math.max(1, planned) : 0; // per entrance
  if (rate * gap <= 1) return { group: 1, gap };
  const group = Math.max(1, Math.round(rate * gap));
  return { group, gap: group / rate };
}

/**
 * The countdown ('waveTick' each second), then from each open entrance spawnTiming's group every gap s. The wave's
 * entrances open in turn (v0.12.5): startingEntrances at first, then one more every spawnSpread.every s
 * ('entranceOpened'); an entrance with nothing left to send doesn't hold the next one back.
 */
export function stepWaveSpawning(state, dt) {
  const w = state.wave;
  if (!w || w.phase === 'idle') return;
  if (w.phase === 'countdown') {
    w.countdown -= dt;
    const tick = Math.max(0, Math.ceil(w.countdown));
    if (tick !== w.lastTick) { w.lastTick = tick; emit(state, 'waveTick', { number: w.number, seconds: tick }); }
    if (w.countdown > 0) return;
    w.phase = 'active';
    w.spawnTimer = 0; // first enemies spawn the moment the countdown ends
    w.open = startingEntrances(w.paths.length);
    w.openTimer = CONFIG.rules.spawnSpread.every;
    emit(state, 'waveStarted', { number: w.number });
  } else {
    w.spawnTimer -= dt;
    // The next entrance joins (sooner if every open one has run out of enemies).
    if (w.open === undefined) w.open = w.paths.length; // (a wave from before v0.12.5: all open)
    if (w.open < w.paths.length) {
      w.openTimer -= dt;
      const openEmpty = w.paths.slice(0, w.open).every((p) => !(w.queues[p] && w.queues[p].length));
      if (w.openTimer <= 0 || openEmpty) {
        const path = w.paths[w.open];
        w.open++;
        w.openTimer = CONFIG.rules.spawnSpread.every;
        emit(state, 'entranceOpened', { number: w.number, path, open: w.open, of: w.paths.length });
      }
    }
  }
  if (w.phase === 'active') stepPackBursts(state, w, dt);
  while (w.spawnTimer <= 0 && queuedCount(state) > 0) {
    const open = w.paths.slice(0, w.open === undefined ? w.paths.length : w.open);
    const timing = spawnTiming(open.length, w.paths.length, w.number);
    let spawned = 0;
    for (const path of open) {
      if (w.bursts && w.bursts[path]) { spawned++; continue; } // its pack is still coming out
      for (let i = 0; i < timing.group; i++) { // v0.17: a group side by side when the wave has few entrances
        const kind = w.queues[path].shift();
        if (!kind) break;
        const featured = w.lead && w.lead[path] > 0; // a boss or a featured Siege giant: never packed
        if (featured) w.lead[path]--;
        spawnEnemy(state, kind, path, w.hpMultiplier, featured ? 1 : w.pack || 1);
        spawned++;
        startPack(w, path, kind);
        if (w.bursts && w.bursts[path]) break; // a pack started: the rest of it comes out first
      }
    }
    // The open entrances are empty: no gap, so the next entrance sends its first enemy the moment it opens.
    if (!spawned) { w.spawnTimer = 0; break; }
    // Crowd cap: packed enemies come proportionally further apart, so the wave arrives at the same strength
    // per second as the uncapped one would (just fewer, tougher enemies).
    // v0.17 late game: the Final Siege's escort keeps the ordinary 1x pack's cadence (w.spawnPack, finale.js).
    w.spawnTimer += timing.gap * (w.spawnPack || w.pack || 1);
  }
  // Restless nights: tell the UI when the enemies turn restless (it got dark) or calm down (it got light).
  const restless = isRestless(state);
  if (restless !== !!w.restless) {
    w.restless = restless;
    emit(state, 'restlessChanged', { restless, number: w.number });
  }
  // Anti-stall clock: runs once nothing is left to spawn; past rules.enrage.after the enemies enrage.
  if (w.phase === 'active' && queuedCount(state) === 0) {
    w.stallTime = (w.stallTime || 0) + dt;
    if (!w.enraged && w.stallTime > CONFIG.rules.enrage.after) {
      w.enraged = true;
      emit(state, 'enemiesEnraged', { number: w.number });
    }
  }
}

/** A pack kind's first one just spawned at `path`: the rest of its pack follow, pack.gap s apart (stepPackBursts). */
function startPack(w, path, kind) {
  const P = CONFIG.enemies[kind].pack;
  if (!P) return;
  const size = (w.packs && w.packs[path] && w.packs[path].shift()) || 1;
  if (size > 1) (w.bursts || (w.bursts = {}))[path] = { kind, left: size - 1, t: P.gap };
}

/** Packs coming out: each spawns its next one every pack.gap s from the same entrance, outside the normal gap. */
function stepPackBursts(state, w, dt) {
  if (!w.bursts) return;
  for (const [path, b] of Object.entries(w.bursts)) {
    b.t -= dt;
    while (b.t <= 0 && b.left > 0) {
      const q = w.queues[path];
      if (!q || q[0] !== b.kind) { b.left = 0; break; }
      q.shift();
      spawnEnemy(state, b.kind, path, w.hpMultiplier, w.pack || 1);
      b.left--;
      b.t += CONFIG.enemies[b.kind].pack.gap;
    }
    if (b.left <= 0) delete w.bursts[path];
  }
}

/** Gold that economy perks pay when a wave is beaten (added to the cleared banner's bonus). */
function economyWavePayout(state, w) {
  const cap = getCapacity(state);
  const dark = isDark(state.clock);
  let pay = 0, afterParty = 0; // v0.17 late game: After Party already uses the discounted bounty
  for (const b of state.buildings) {
    if (b.destroyed) continue;
    const fx = abilityFx(b);
    if (b.type === 'storage' && fx.interestPct && cap > 0) {
      const storedHere = (state.gold * storageCapacity(b, state)) / cap;
      pay += storedHere * fx.interestPct / 100 * (dark && fx.nightInterestMult ? fx.nightInterestMult : 1);
    }
    if (b.type === 'dj' && fx.afterPartyPct) afterParty += (w.bountyEarned || 0) * fx.afterPartyPct / 100;
  }
  pay += w.insured || 0;
  afterParty += warChestPay(state, w.bountyEarned); // the Village Hall's War Chest (hallPerks.js), on the same bounty
  return pay || afterParty ? addGold(state, Math.round(pay * (w.rewardRate ?? 1) + afterParty)) : 0;
}

/** Active wave with nothing alive and nothing queued -> cleared. Returns true when it just cleared. */
export function checkWaveCleared(state) {
  const w = state.wave;
  if (!w || w.phase !== 'active' || state.gameOver) return false;
  if (queuedCount(state) > 0 || state.enemies.some((e) => e.alive)) return false;
  state.wavesCleared += 1; // nights survived (the next wave is wavesCleared + 1)
  state.sinceWaveCleared = 0; // starting the next one soon counts as a quick start (dayNight.js)
  const waveRp = addResearchPoints(state, Math.round(waveResearchPoints(w.number) * nightLootMult(state) * (w.rewardRate ?? 1) * prestigeMult(state))); // beating the wave pays research points (more at night)
  // Wave stars: how much of the village came through, and the bonus on the wave's gold and RP.
  const stars = starsFor(w.startBuildings || 0, w.lost || 0);
  const share = starBonus(stars);
  const starGold = share ? addGold(state, Math.round((w.bountyEarned || 0) * share)) : 0;
  const starRp = share ? addResearchPoints(state, Math.round((w.rpEarned || 0) * share)) : 0;
  // v0.19: 3-star waves in a row pay extra Shakes on the wave's Shakes (kills and clearing it); anything less starts over.
  state.starStreak = stars === 3 ? (state.starStreak || 0) + 1 : 0;
  const streakPct = streakShare(state.starStreak);
  const streakRp = streakPct ? addResearchPoints(state, Math.round(((w.rpEarned || 0) + waveRp) * streakPct)) : 0;
  // Kept in saves for older versions; waves no longer depend on it.
  if (townHallLevel(state) >= CONFIG.rules.maxTownHallLevel) state.nightsAtMaxTownHall = (state.nightsAtMaxTownHall || 0) + 1;
  state.enemies = [];
  state.projectiles = [];
  state.pools = [];
  state.strikes = [];
  state.nets = []; // Missile Silo nets (skyNet.js)
  state.barriers = []; // Gandolf the Grand's walls (wizardWall.js)
  state.shatters = []; // KSI Frost Fortress's bursts waiting to go off (shatter.js)
  state.jugs = [];     // Diddy Trebuchet's oil jugs still in the air (barrelBurst.js)
  state.bossShots = []; // v0.17 bosses: thrown Glurbos and bombs still in the air (bosses.js)
  state.railLocks = []; // v0.22 Railgun Spire lasers locking on (railShot.js)
  state.anyMarked = false; // v0.22 Sniper Marked for Death (abilityEffects.js)
  let ruins = repairAll(state);
  resetTraps(state); // every Mousetrap is set again for the next wave
  // Once per night: Last Stand; Spellsteal and Ready Rack start over. DJ Babyface's hype meter empties (v0.11.1, the
  // user's call: every wave starts from zero, so the meter never shows a charge between waves).
  for (const b of state.buildings) { b.lastStandUsed = false; b.lastStandT = 0; b.hallStomps = 0; b.dazzleT = 0; b.censorT = 0; b.stealStacks = 0; b.rack = 0; b.djBoostT = 0; if (b.type === 'dj') b.hype = 0; }
  bellAfterWave(state); // the Village Bell can ring again (v0.22.4: or when its timer runs out, whichever comes first)
  // No working mine and too broke to rebuild one: the gnomes salvage the cheapest for free.
  const salvaged = salvageMine(state);
  if (salvaged) ruins--;
  // A pure theme (the old special waves) or a Boss Wave pays a bonus on top of its bounty (up to storage capacity).
  const theme = themeInfo(w.special);
  let bonus = theme && theme.bonus ? addGold(state, Math.floor((w.bountyEarned || 0) * theme.bonus)) : 0;
  // Economy perks: Compound Interest / Night Dividend (Storage), Insurance (Storage), After Party (DJ Babyface).
  bonus += economyWavePayout(state, w);
  const victory = recordLateClear(state, w); // v0.17 late game
  const cleared = { victory, number: w.number, bounty: w.bountyEarned, rp: w.rpEarned || 0, ruins, salvaged: salvaged ? salvaged.id : null, special: w.special || null, bonus,
    stars, starGold, starRp, lost: w.lost || 0, streak: state.starStreak, streakPct, streakRp };
  state.wave = createIdleWave();
  state.wavePlan = null; // the next wave's corners are planned fresh
  emit(state, 'waveCleared', cleared);
  return true;
}
