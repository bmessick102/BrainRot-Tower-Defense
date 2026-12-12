// v0.19 (Brady): Prestige, like Call of Duty's. Every village of the account that beats the Final Siege (wave 150) adds
// one Prestige, up to CONFIG.prestige.max (an account holds 5 villages); nothing is reset. Each Prestige adds
// CONFIG.prestige.pctPerLevel% to the Bitcoin and Shakes every village earns: enemy bounties and Shakes from kills, the
// Shakes for clearing a wave, and what Bitcoin Mines, Shake Collectors and the Village Hall make. The bonuses worked
// out from those (wave stars, themes, the 3-star streak) grow with them. Refunds, sales and achievement rewards don't.
// The account works it out from its villages (net/session.js prestigeLevel) and the game keeps it in state.prestige
// (not saved: it belongs to the account, not the village). It shows on the profile and on a player's card.
import { CONFIG } from '../config.js';

/** The Prestige a list of villages ({ finaleBeaten }) is worth: one per village that beat the Final Siege, capped. */
export function prestigeFrom(villages) {
  const n = (villages || []).filter((v) => v && v.finaleBeaten).length;
  return Math.min(CONFIG.prestige.max, n);
}

/** The Bitcoin and Shakes bonus at a Prestige, in percent (Prestige 2: 10). */
export function prestigeBonusPct(level) {
  return Math.max(0, Math.min(CONFIG.prestige.max, level || 0)) * CONFIG.prestige.pctPerLevel;
}

/** What a village's income is multiplied by for its account's Prestige (1 without one). */
export function prestigeMult(state) {
  return 1 + prestigeBonusPct(state && state.prestige) / 100;
}

/** The badge picture for a Prestige (1-5): art-source/ui/ui_prestige_<n>.png, or a stand-in (PrestigeIcon.js). */
export const prestigeIconKey = (level) => `ui_prestige_${Math.max(1, Math.min(CONFIG.prestige.max, level))}`;
