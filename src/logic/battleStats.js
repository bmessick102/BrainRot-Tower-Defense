// v0.19 (Brady): what each defense has done, for the Info panel's Battle tab: damage dealt and enemies defeated this
// wave and in all (saved as `dmg` and `kills`; missing in older saves).
//
// Who did it: `attackBy(b)` names the building whose hits land now, and combat.js damageEnemy credits it. Each step
// that hurts enemies for a building sets it: the tower's own step (stepDefenses, stepBeams, stepSpecials, stepTraps and
// the merged defenses' steps), and anything a building leaves behind carries its building in `by` and sets it again when
// it lands or ticks: shells (fireDefense), pools, strikes, jugs, shatter bursts, burns, poisons and harpoon drags. Every
// step that sets it clears it when done, and simulate() clears it before and after a step, so spells, heroes, the
// Village Bell and anything a click sets off are nobody's.
import { CONFIG } from '../config.js';

let by = null;

/** The building credited for the damage dealt from now on (null: nobody). */
export function attackBy(b) { by = b || null; }

/** The building credited right now, or null. */
export function attacker() { return by; }

/**
 * Credit the current building: `dealt` damage (what the enemy lost, armor included) and `kills` enemies defeated (a
 * packed enemy counts for every enemy it stands for).
 */
export function credit(dealt, kills = 0) {
  if (!by || !(dealt >= 0)) return;
  by.waveDmg = (by.waveDmg || 0) + dealt;
  by.dmg = (by.dmg || 0) + dealt;
  if (kills) {
    by.waveKills = (by.waveKills || 0) + kills;
    by.kills = (by.kills || 0) + kills;
  }
}

/** A wave starts: every building's wave numbers go back to zero. */
export function resetWaveStats(state) {
  for (const b of state.buildings) { b.waveDmg = 0; b.waveKills = 0; }
}

/** Buildings that can hurt enemies and so show a Battle tab: every defense. */
export function hasBattleStats(type) {
  return !!CONFIG.defenses[type];
}

/** Where `b` ranks among the village's defenses by damage this wave: { rank (1 = most), of }; rank 0 before it hits. */
export function waveRank(state, b) {
  const all = state.buildings.filter((o) => hasBattleStats(o.type));
  const mine = b.waveDmg || 0;
  return { rank: mine > 0 ? 1 + all.filter((o) => (o.waveDmg || 0) > mine).length : 0, of: all.length };
}

/** Saved numbers: whole, non-negative and safe. */
export function validBattleNumber(v) {
  return v === undefined || (Number.isSafeInteger(v) && v >= 0);
}
