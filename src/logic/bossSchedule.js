// v0.17 boss schedule (docs/design/v0.17.0-design-bosses.md section 6): which bosses each wave brings.
//
// - Bosses are the `boss: true` enemies: Da Baby Car and the four v0.17 bosses (Brainrot Blimp, Skibidi Drill, Tung
//   Tung Tronco, Glurbo Catapult), each with a fromWave.
// - A new boss is *met* once it has led a Boss Wave (`state.debuted` holds its key, like a debut enemy; waves.js
//   triggerWave adds it, cancelCountdown gives it back). The first Boss Wave at or after its fromWave brings it, one new
//   boss per Boss Wave in fromWave order, so an old save past a debut wave never meets two at once.
// - The regular boss slot (rules.babyCar: every 2nd wave from 18, two slots from wave 34, on headliner and debut waves;
//   pure themes have none): the 1st slot is always Da Baby Car; the 2nd cycles through the met new bosses (the one at
//   floor(n / 2) mod met count), Da Baby Car until one is met. A theme's `boss` (Air Raid: the Blimp, Underground: the
//   Drill) takes the 2nd slot once met; Air Raid (pure) brings just one Blimp on the boss schedule.
// - Boss Waves (every waveThemes.boss.every): today's Da Baby Cars (bossWaveCars) plus one of each met new boss, plus
//   the boss debuting there.
// The Final Siege (Codex, src/logic/finale.js) replaces bossesForWave on its wave only.
import { CONFIG } from '../config.js';
import { waveStage, waveThemeKey, nextDebut, babyCarCount, bossWaveCars } from './waves.js';

const WT = () => CONFIG.waveThemes;

/** Every boss kind (`boss: true`), in config order (Da Baby Car first). */
export function bossKinds() {
  return Object.keys(CONFIG.enemies).filter((k) => CONFIG.enemies[k].boss);
}

/** The bosses that join later (every boss but Da Baby Car, which keeps rules.babyCar), in debut (fromWave) order. */
export function newBossKinds() {
  return bossKinds().filter((k) => k !== 'babycar' && CONFIG.enemies[k].fromWave)
    .sort((a, b) => CONFIG.enemies[a].fromWave - CONFIG.enemies[b].fromWave);
}

/** The new bosses this village has met (led a Boss Wave), in debut order. */
export function metBosses(state) {
  const met = new Set((state && state.debuted) || []);
  return newBossKinds().filter((k) => met.has(k));
}

/** Is wave n a Boss Wave number (every waveThemes.boss.every)? */
export const isBossWaveNumber = (n) => !!WT().boss.every && n % WT().boss.every === 0;

/** The boss debuting on wave n (a Boss Wave number): the first one due by n (fromWave) the village hasn't met, or null. */
export function bossDebutAt(state, n) {
  if (!isBossWaveNumber(n)) return null;
  const met = new Set((state && state.debuted) || []);
  return newBossKinds().find((k) => CONFIG.enemies[k].fromWave <= n && !met.has(k)) || null;
}

/** The 2nd regular slot's boss at wave n: a met boss in turn (floor(n / 2) mod met count), else Da Baby Car. */
export function rotationBoss(state, n) {
  const met = metBosses(state);
  return met.length ? met[Math.floor(n / 2) % met.length] : 'babycar';
}

/** The theme key wave n has for this village (the same rule as nextWaveInfo). */
function themeFor(state, n) {
  return waveThemeKey(waveStage(n), n, n >= WT().fromWave ? nextDebut(state) : null);
}

/**
 * The bosses wave n brings this village: { kind: count } (kinds with a count only). `theme` is the wave's theme key
 * (left out: worked out like nextWaveInfo does). Every kind returned exists in CONFIG.enemies.
 */
export function bossesForWave(n, state, theme) {
  if (theme === undefined) theme = themeFor(state, n);
  const out = {};
  const add = (k, c = 1) => { if (c > 0 && CONFIG.enemies[k]) out[k] = (out[k] || 0) + c; };
  const met = metBosses(state);
  if (theme === 'boss') {
    add('babycar', bossWaveCars(n));
    for (const k of met) add(k);
  } else {
    const t = theme && WT().types[theme];
    const slots = babyCarCount(n);
    const themeBoss = t && t.boss && met.includes(t.boss) ? t.boss : null;
    if (t && t.pure) {
      if (themeBoss && slots > 0) add(themeBoss); // Air Raid: one Blimp on the boss schedule (no ground boss)
    } else {
      if (slots >= 1) add('babycar');
      if (slots >= 2) add(themeBoss || rotationBoss(state, n));
    }
  }
  add(bossDebutAt(state, n)); // a new boss leads its first Boss Wave (whatever the theme)
  return out;
}

/** Total Space of a boss list ({ kind: count }): it comes on top of the wave's capacity. */
export function bossSpace(bosses) {
  return Object.entries(bosses || {}).reduce((s, [k, c]) => s + c * (CONFIG.enemies[k] ? CONFIG.enemies[k].space || 0 : 0), 0);
}
