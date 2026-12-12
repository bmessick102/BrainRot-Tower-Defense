import { CONFIG } from '../config.js';
import { waveCapacity, enemySpace, themedComposition, applyCrowdCap, withPacks } from './waves.js';

export const finaleDue = (state, n) => !state.finaleBeaten && n >= CONFIG.rules.finale.wave;
export const finaleTheme = () => ({ name: 'The Final Siege', hint: 'Defend your Village Hall against the final boss assault.',
  pure: false, bonus: CONFIG.waveThemes.boss.bonusBounty });

// v0.18 (Brady): hard boss waves before the Final Siege, one every 25 waves: The Vanguard (25), The First Siege (50),
// The Onslaught (75), The Second Siege (100) and The Warpath (125), built the same way (featured bosses on top of a bigger army; CONFIG.rules.sieges), each harder than the one before.
// They come on their own wave number only: a lost one is fought again on the same number, and a village already past
// it never meets it. Winning one is a normal wave clear plus its bonus (and the wave50 / wave100 achievements).
const miniSieges = () => CONFIG.rules.sieges || [];
/** The mini Siege on wave n ({ key, wave, name, ... } from CONFIG.rules.sieges), or null. */
export function siegeAt(state, n) {
  if (state && state.finaleBeaten) return null;
  return miniSieges().find((s) => s.wave === n) || null;
}
/** v0.18: no Boss Wave within a Siege's noBossWaveWithin waves (the smaller Sieges at 25, 75 and 125, Brady). */
export const nearSiege = (n) => miniSieges().some((s) => s.noBossWaveWithin && s.wave !== n && Math.abs(s.wave - n) <= s.noBossWaveWithin);
/** A mini Siege's config by its key, or null. */
export const siegeByKey = (key) => miniSieges().find((s) => s.key === key) || null;
/** Is a wave theme key a Siege's (the Final Siege, 'finale', or a mini Siege)? */
export const isSiegeKey = (key) => key === 'finale' || miniSieges().some((s) => s.key === key);
/** A Siege's theme info { name, hint, pure, bonus } by its key, or null. */
export function siegeTheme(key) {
  if (key === 'finale') return finaleTheme();
  const s = miniSieges().find((x) => x.key === key);
  return s ? { name: s.name, hint: s.hint, pure: false, bonus: s.bonusBounty } : null;
}
const siegeConfig = (key) => (key === 'finale' ? CONFIG.rules.finale : miniSieges().find((s) => s.key === key));

/** A Siege's featured bosses ({ kind: count }): the raid bosses and the giants (a kind the game doesn't have is skipped). */
export function siegeBosses(key = 'finale') {
  return Object.fromEntries(Object.entries(siegeConfig(key).bosses).filter(([kind]) => CONFIG.enemies[kind]));
}
// Keep the standalone Da Baby Car encounter at its separately tested troop budget.
function escortMultiplier(bosses, key = 'finale') {
  const cfg = siegeConfig(key);
  return key === 'finale' && Object.keys(bosses).length === 1 && bosses.babycar ? cfg.singleBossEscortMultiplier : cfg.escortMultiplier;
}
export function siegeInfo(n, stage, key = 'finale') {
  const bosses = siegeBosses(key), info = siegeTheme(key);
  const bossSpace = Object.entries(bosses).reduce((sum, [k, count]) => sum + enemySpace(k) * count, 0);
  return { number: n, stage, theme: key, special: key, themeInfo: info, specialInfo: info,
    bosses, babyCars: bosses.babycar || 0, capacity: waveCapacity(n, stage) * escortMultiplier(bosses, key) + bossSpace };
}
export function siegeComposition(normal, n, key = 'finale') {
  const bosses = siegeBosses(key), multiplier = escortMultiplier(bosses, key);
  const larger = { ...normal };
  for (const [k, cfg] of Object.entries(CONFIG.enemies)) {
    if (cfg.boss) normal[k] = larger[k] = 0;
    else if (normal[k]) larger[k] *= multiplier;
  }
  const ordinary = applyCrowdCap(themedComposition(normal, 'boss'));
  const escort = applyCrowdCap(themedComposition(larger, 'boss'));
  // The featured giants come on top of the escort's own (buildSpawnQueues puts every featured enemy at the front of
  // its entrance, and the wave spawns them unpacked: wave.lead).
  const featured = Object.fromEntries(Object.entries(bosses).map(([k, count]) => [k, (CONFIG.enemies[k].boss ? 0 : escort[k] || 0) + count]));
  return withPacks({ ...escort, ...featured, featured: bosses, special: key, spawnPack: ordinary.pack }, n);
}
