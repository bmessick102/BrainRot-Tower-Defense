// One simulation step. GameScene calls this every frame with dt in seconds (capped).
import { stepHeroes } from './heroes.js';
import { stepDj } from './dj.js';
import { stepBell, stepKnockFlash } from './bell.js';
import { stepSpells } from './spells.js';
import { stepEconomyPerks } from './econPerks.js';
import { stepHallAura } from './hallPerks.js';
import { DEFENSE_TYPES } from './buildings.js';
import { produceMines, produceHallIncome } from './economy.js';
import { produceShakeCollectors, produceHallShakes } from './shakes.js';
import { stepClock, isClockRunning } from './dayNight.js';
import { stepDecorRegrow, decorKind } from './decor.js';
import { emit, isWaveActive } from './util.js';
import { stepWaveSpawning, checkWaveCleared } from './waves.js';
import { stepEnemies, removeDeadEnemies } from './enemies.js';
import { stepDefenses, stepProjectiles, stepPools } from './combat.js';
import { stepSkyNets } from './skyNet.js';
import { stepRailShots } from './railShot.js';
import { stepWizardWalls } from './wizardWall.js';
import { stepFlockZaps } from './flockZap.js';
import { stepHarpoons } from './harpoon.js';
import { stepShatters } from './shatter.js';
import { stepJugs } from './barrelBurst.js';
import { stepBossShots } from './bosses.js'; // v0.17 bosses
import { stepFlockTowers } from './flock.js';
import { stepSpecialEnemies } from './specialEnemies.js';
import { stepTraps } from './traps.js';
import { stepBeams } from './beams.js';
import { attackBy } from './battleStats.js';
import { stepSpecials, stepStrikes, stepEnemyStatus, stepAbilityBuildings } from './abilityEffects.js';
import { assignGnomes, stepGnomeRepairs, stepGnomeMining } from './villagers.js';

export const MAX_STEP = 0.1; // seconds; long frames are capped so nothing tunnels

/**
 * Order: day/night clock, gnome jobs, mine production, gnome mining + gold trips, wave spawning, enemies, towers,
 * F.L.O.C.K marks, projectiles/damage, pools, gnome repairs, cleanup, wave clear.
 */
export function simulate(state, dt, recoveryDt = dt) {
  if (state.gameOver) return;
  // (A NaN step, e.g. a broken frame time, would turn every position and timer into NaN for good: skip it.)
  dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), MAX_STEP) : dt > 0 ? MAX_STEP : 0;
  recoveryDt = Number.isFinite(recoveryDt) ? Math.min(dt, Math.max(0, recoveryDt)) : dt;
  attackBy(null); // v0.19: damage counts for a building only inside its own steps (battleStats.js)
  stepClock(state, dt);
  // v0.19.5: every few minutes of play a removed tree, grove or rock grows back (decor.js; GameState saves it).
  if (isClockRunning(state)) {
    const grown = stepDecorRegrow(state, dt, isWaveActive(state));
    if (grown) emit(state, 'decorGrown', { ...grown, size: decorKind(grown.kind).size });
  }
  // Gnome jobs for this step (also read by the gnome sprites; not saved).
  const gnomes = assignGnomes(state);
  state._gnomes = gnomes;
  produceMines(state, dt);
  produceHallIncome(state, dt); // the Village Hall's own trickle of gold (safety net)
  produceShakeCollectors(state, dt); // v0.14: Shake Collectors fill their stock (shakes.js)
  produceHallShakes(state, dt); // ...and the Village Hall makes a trickle of Shakes
  stepGnomeMining(state, dt, gnomes);
  stepWaveSpawning(state, dt);
  stepEnemies(state, dt);
  if (!state.gameOver) stepHeroes(state, dt, recoveryDt);
  if (!state.gameOver) stepTraps(state, dt); // ground enemies stepping onto set Mousetraps spring them (+ re-arm, lures)
  attackBy(null);
  stepSpecialEnemies(state, dt); // F.L.O.C.K Towers silenced by John Pork's call count down
  stepFlockTowers(state); // mark + reveal enemies in F.L.O.C.K Tower range before the defenses fire
  stepDj(state, dt, DEFENSE_TYPES); // DJ Babyface: boosts run down, light show, its perks (Auto-DJ, VIP Lounge...)
  if (!state.gameOver) stepBell(state, dt); // v0.16: the Village Bell's ring boost runs down; in a wave, its pulses (bell.js)
  stepKnockFlash(state, dt);
  if (!state.gameOver) stepSpells(state, dt); // Fuel Station spells in play: Rage, Heal, Freeze, Invisibility, Heat Field
  stepEconomyPerks(state, dt); // economy perks on a timer: mine Auto-Collect, house Garden and Militia
  stepHallAura(state, dt); // v0.17: the Village Hall's Command rally marks the defenses near it (hallPerks.js)
  if (!state.gameOver) stepDefenses(state, dt);
  if (!state.gameOver) stepSpecials(state, dt); // RV Lab specials on a timer (Arrow Storm, Meteor, Finale)
  if (!state.gameOver) stepSkyNets(state, dt); // Missile Silo (merged Firework Launcher): its nets (skyNet.js)
  if (!state.gameOver) stepWizardWalls(state, dt); // Gandolf the Grand (merged Gandolf Tower): You Shall Not Pass walls (wizardWall.js)
  if (!state.gameOver) stepFlockZaps(state, dt); // F.L.O.C.K Mothership (merged F.L.O.C.K Tower): Triple Zap (flockZap.js)
  if (!state.gameOver) stepHarpoons(state, dt); // Harpoon Ballista (merged Spear Thrower): Reel In drags (harpoon.js)
  if (!state.gameOver) stepRailShots(state, dt); // v0.22 Railgun Spire (merged Sniper Tower): Rail Shot (railShot.js)
  if (!state.gameOver) stepBeams(state, dt); // Tower of Rah beams
  if (!state.gameOver) stepProjectiles(state, dt);
  if (!state.gameOver) stepPools(state, dt);
  if (!state.gameOver) stepJugs(state, dt); // Diddy Trebuchet (merged Diddypult): Barrel Burst jugs landing (barrelBurst.js)
  attackBy(null);
  if (!state.gameOver) stepBossShots(state, dt); // v0.17 boss: Tropy's bombs landing (bosses.js)
  if (!state.gameOver) stepStrikes(state, dt); // Arrow Storms / Meteors landing
  if (!state.gameOver) stepEnemyStatus(state, dt); // burning / poisoned enemies, vulnerability timers
  if (!state.gameOver) stepShatters(state, dt); // KSI Frost Fortress (merged KSI Tower): Shatter bursts (shatter.js)
  attackBy(null);
  if (!state.gameOver) stepAbilityBuildings(state, dt); // Self-Repair, Last Stand timers
  if (!state.gameOver) stepGnomeRepairs(state, dt, gnomes);
  removeDeadEnemies(state);
  checkWaveCleared(state);
  attackBy(null);
}
