// Every hero in one place (v0.8): the Brisket King (hero.js, state.hero, his altar 'altar'), the Hatsune Queen
// (queen.js, state.queen, her altar 'queenAltar') and, since v0.12, the Locklair Mage (mage.js, state.mage, his building
// 'mageAltar': he never leaves it, so enemies fight his building, not him). All can be out at once. Neither hero object is saved: each is
// rebuilt from its altar, and each altar saves its own nap (`heroSleep`), so a save from before the Queen (only the
// Brisket King's altar) loads exactly as it did.
import { ensureHero, stepHero, heroWaveStarted, heroAfterWave, damageHero, heroStats } from './hero.js';
import { ensureQueen, stepQueen, queenWaveStarted, queenAfterWave, damageQueen, queenStats, queenTargetable } from './queen.js';
import { ensureMage, stepMage, mageWaveStarted, mageAfterWave, mageStats } from './mage.js';
import { ensureCaseo, stepCaseo, caseoWaveStarted, caseoAfterWave, damageCaseo, caseoStats, caseoTargetable } from './caseo.js';
import { abilityFx } from './abilities.js';
import { HEROES, WALKING_HEROES, heroByAltar } from '../heroList.js';
import { abilityLevelProgress } from './heroAbilityLevels.js';
import { spellHidden } from './heroSpells.js';

// Each hero's logic, registered under its kind in src/heroList.js (v0.19.10). Every function below loops over the list
// in its order (the Brisket King, the Hatsune Queen, the Locklair Mage, Captain Case-O), as the hand-written calls did.
//   ensure(state)               rebuild it from its altar if needed
//   step(state, dt, recoveryDt) one step
//   waveStarted / afterWave     its ability charges come back / it naps off the damage
//   stats(altar)                its numbers from its altar
//   targetable(hero)            can enemies fight it now (walking heroes)
//   damage(state, amount, { melee })  an enemy hits it (walking heroes)
export const HERO_LOGIC = {
  brisket: { ensure: ensureHero, step: stepHero, waveStarted: heroWaveStarted, afterWave: heroAfterWave, stats: heroStats,
    targetable: (h) => !!h && h.status === 'ready', damage: (state, amount) => damageHero(state, amount) },
  queen: { ensure: ensureQueen, step: stepQueen, waveStarted: queenWaveStarted, afterWave: queenAfterWave, stats: queenStats,
    targetable: queenTargetable, damage: (state, amount, opts) => damageQueen(state, amount, opts) },
  mage: { ensure: ensureMage, step: stepMage, waveStarted: mageWaveStarted, afterWave: mageAfterWave, stats: mageStats },
  caseo: { ensure: ensureCaseo, step: stepCaseo, waveStarted: caseoWaveStarted, afterWave: caseoAfterWave, stats: caseoStats,
    targetable: caseoTargetable, damage: (state, amount) => damageCaseo(state, amount) }
};

/** The altar types and which hero each one holds. */
export const HERO_OF_ALTAR = Object.fromEntries(HEROES.map((h) => [h.altar, h.kind]));

/** Is this building a hero's altar? */
export function isHeroAltar(b) {
  return !!b && !!HERO_OF_ALTAR[b.type];
}

/** The hero standing for this altar (state.hero, state.queen...), or null. */
export function heroOfAltar(state, altar) {
  if (!altar) return null;
  const entry = heroByAltar(altar.type);
  const h = entry ? state[entry.stateKey] : null;
  return h && h.altarId === altar.id ? h : null;
}

/** A hero's numbers from its altar (the Brisket King's rules for any other type, as before). */
export function heroStatsFor(altar) {
  const entry = heroByAltar(altar.type);
  return (entry ? HERO_LOGIC[entry.kind] : HERO_LOGIC.brisket).stats(altar);
}

export function heroAbilityProgress(altar) {
  const fx = abilityFx(altar);
  const key = heroByAltar(altar.type)?.abilityFx;
  return abilityLevelProgress(altar.type, altar.level, key ? fx[key] : 0);
}

/** Every walking hero out right now (each rebuilt from its altar if needed; the Locklair Mage is his building). */
export function allHeroes(state) {
  for (const h of HEROES) HERO_LOGIC[h.kind].ensure(state);
  return WALKING_HEROES.map((h) => state[h.stateKey]).filter(Boolean);
}

/** Heroes enemies can fight right now: awake, not hidden by Encore Cloak (the Queen) or an Invisibility spell (v0.24). */
export function fightableHeroes(state) {
  const out = [];
  for (const h of WALKING_HEROES) {
    const hero = state[h.stateKey];
    if (HERO_LOGIC[h.kind].targetable(hero) && !spellHidden(hero)) out.push(hero);
  }
  return out;
}

/** An enemy hits hero `h` for `amount`. `melee`: from right next to the hero (the Queen's Dodge Roll). */
export function hitHero(state, h, amount, melee = false) {
  if (!h || spellHidden(h)) return; // (v0.24: an Invisibility spell keeps it from being hurt, like a building)
  const entry = WALKING_HEROES.find((x) => state[x.stateKey] === h);
  if (entry) HERO_LOGIC[entry.kind].damage(state, amount, { melee });
}

/** One step of every hero (simulate.js). After the first, a lost game stops the rest. */
export function stepHeroes(state, dt, recoveryDt = dt) {
  HEROES.forEach((h, i) => { if (i === 0 || !state.gameOver) HERO_LOGIC[h.kind].step(state, dt, recoveryDt); });
}

/** A wave starts: each hero's ability charges come back. */
export function heroesWaveStarted(state) {
  for (const h of HEROES) HERO_LOGIC[h.kind].waveStarted(state);
}

/** The wave is beaten: each hero naps off the damage taken. */
export function heroesAfterWave(state) {
  for (const h of HEROES) HERO_LOGIC[h.kind].afterWave(state);
}
