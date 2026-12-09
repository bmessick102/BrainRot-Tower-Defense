import { CONFIG } from '../config.js';
import { waveCapacity, enemySpace, themedComposition, applyCrowdCap, withPacks } from './waves.js';

export const finaleDue = (state, n) => !state.finaleBeaten && n >= CONFIG.rules.finale.wave;
export const finaleTheme = () => ({ name: 'The Final Siege', hint: 'Defend your Village Hall against the final boss assault.',
  pure: false, bonus: CONFIG.waveThemes.boss.bonusBounty });
/** The Siege's featured bosses ({ kind: count }): the raid bosses and the giants (a kind the game doesn't have is skipped). */
export function siegeBosses() {
  return Object.fromEntries(Object.entries(CONFIG.rules.finale.bosses).filter(([kind]) => CONFIG.enemies[kind]));
}
// Keep the standalone Da Baby Car encounter at its separately tested troop budget.
function escortMultiplier(bosses) {
  const cfg = CONFIG.rules.finale;
  return Object.keys(bosses).length === 1 && bosses.babycar ? cfg.singleBossEscortMultiplier : cfg.escortMultiplier;
}
export function siegeInfo(n, stage) {
  const bosses = siegeBosses(), info = finaleTheme();
  const bossSpace = Object.entries(bosses).reduce((sum, [k, count]) => sum + enemySpace(k) * count, 0);
  return { number: n, stage, theme: 'finale', special: 'finale', themeInfo: info, specialInfo: info,
    bosses, babyCars: bosses.babycar || 0, capacity: waveCapacity(n, stage) * escortMultiplier(bosses) + bossSpace };
}
export function siegeComposition(normal, n) {
  const bosses = siegeBosses(), multiplier = escortMultiplier(bosses);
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
  return withPacks({ ...escort, ...featured, featured: bosses, special: 'finale', spawnPack: ordinary.pack }, n);
}
