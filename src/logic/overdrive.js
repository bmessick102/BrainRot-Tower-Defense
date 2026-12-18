import { CONFIG } from '../config.js';
import { DEFENSE_TYPES, HERO_TYPES, maxHp, maxLevel } from './buildings.js';
import { getCapacity } from './economy.js';
import { isWaveInProgress } from './util.js';
import { maxTierOf } from '../abilityConfig.js';

export function isTrack(type) {
  return DEFENSE_TYPES.includes(type) || HERO_TYPES.includes(type);
}
/** Every Overdrive track, in the RV Lab's Overdrive tab order: the 12 defense types, then the 3 heroes. */
export const overdriveTracks = () => [...DEFENSE_TYPES, ...HERO_TYPES]; // (a function: buildings.js imports this file)
export function overdrivePower(levels = {}) {
  return Object.values(levels).reduce((sum, level) => sum + level, 0);
}
export function validTracks(levels) {
  return !!levels && typeof levels === 'object' && !Array.isArray(levels)
    && Object.entries(levels).every(([type, level]) => isTrack(type) && Number.isSafeInteger(level) && level >= 0)
    && Number.isSafeInteger(overdrivePower(levels));
}
export function overdriveBonus(level = 0) {
  const { bonusCap, decay } = CONFIG.overdrive;
  return Math.min(bonusCap - Number.EPSILON, bonusCap * (1 - decay ** level));
}
export const overdriveMult = b => b?.overdrive ? 1 + overdriveBonus(b.overdrive) : 1;
export function overdriveCost(level) {
  const cfg = CONFIG.overdrive, growth = cfg.growth ** (level - 1);
  return { bitcoin: Math.min(cfg.bitcoinCap, Math.round(cfg.bitcoin * growth)),
    shakes: Math.min(cfg.shakesCap, Math.round(cfg.shakes * growth)) };
}
/**
 * v0.24 (Brady): a type can be overdriven only once its perk path is finished and, for a type that merges, its Mastery
 * too (asked of the trees, never assuming five tiers). Read straight from the state so this file stays import-light.
 * '' when ready, else why not.
 */
export function overdriveTreesReason(state, type) {
  const perks = maxTierOf(type), picked = ((state.research && state.research[type]) || []).length;
  if (perks && picked < perks) return 'Finish its perks first';
  const m = CONFIG.merges && CONFIG.merges[type];
  const mastery = m ? m.mastery.tiers.length : 0, have = (state.mastery && state.mastery[type]) || 0;
  if (mastery && have < mastery) return 'Finish its Mastery first';
  return '';
}

export function overdriveOffer(state, b) {
  if (!state.finaleBeaten || !b || !isTrack(b.type)) return null;
  const level = state.overdrive?.[b.type] || 0;
  const cost = overdriveCost(level + 1);
  let reason = '';
  if (state.gameOver || isWaveInProgress(state)) reason = 'Between waves only';
  else if (b.destroyed) reason = 'Rebuild first';
  else if (overdrivePower(state.overdrive) >= Number.MAX_SAFE_INTEGER) reason = 'Maximum Overdrive Power reached';
  else if (HERO_TYPES.includes(b.type) && b.level < maxLevel(b.type)) reason = 'Needs hero level 20';
  else if (overdriveTreesReason(state, b.type)) reason = overdriveTreesReason(state, b.type);
  else if (state.gold < cost.bitcoin || state.researchPoints < cost.shakes) reason = 'More resources needed';
  return { level, cost, reason };
}
/** The building that stands for a track in the RV Lab (a standing copy first), or null when the village has none. */
export function overdriveBuilding(state, type) {
  const all = state.buildings.filter(b => b.type === type);
  return all.find(b => !b.destroyed) || all[0] || null;
}
/** The track's highest level building (standing ones first): the one the RV Lab pictures and measures (v0.19). */
export function overdriveShowcase(state, type) {
  const all = state.buildings.filter(b => b.type === type);
  const pool = all.some(b => !b.destroyed) ? all.filter(b => !b.destroyed) : all;
  return pool.reduce((top, b) => (!top || (b.level || 1) > (top.level || 1) ? b : top), null);
}
/**
 * v0.24.4 (Brady): a village whose Village Hall is at its top level but hasn't beaten the Final Siege sees the
 * Overdrive tab as a preview: in color, every level's bonus and the stat bars, but nothing can be bought until wave 150.
 */
export function overdrivePreview(state) {
  if (!state || state.finaleBeaten) return false;
  const hall = (state.buildings || []).find((b) => b.type === 'townHall');
  return !!hall && (hall.level || 1) >= maxLevel('townHall');
}
/**
 * One track as the RV Lab shows it: overdriveOffer for its building plus `building`; with none built, its level and
 * next price and the reason it can't be bought yet. Null before the Final Siege is beaten.
 */
export function overdriveTrack(state, type) {
  if (!state.finaleBeaten || !isTrack(type)) return null;
  const b = overdriveBuilding(state, type);
  if (b) return { ...overdriveOffer(state, b), building: b };
  const level = state.overdrive?.[type] || 0;
  return { level, cost: overdriveCost(level + 1), building: null,
    reason: HERO_TYPES.includes(type) ? 'Build the altar first' : 'Build one first' };
}
export function purchaseOverdrive(state, id, expectedLevel) {
  const b = state.getBuilding(id), offer = overdriveOffer(state, b);
  if (!offer || offer.reason || offer.level !== expectedLevel) return false;
  // Commit both balances and all copies before an event can redraw or save a partial purchase.
  const level = offer.level + 1;
  state.gold -= offer.cost.bitcoin;
  state.researchPoints -= offer.cost.shakes;
  state.overdrive[b.type] = level;
  for (const copy of state.buildings.filter(o => o.type === b.type)) {
    const fraction = copy.hp / maxHp(copy);
    copy.overdrive = level;
    if (!copy.destroyed) copy.hp = Math.max(1, Math.round(fraction * maxHp(copy)));
  }
  state._nav = null;
  state.save();
  state.emit('overdriveUpgraded', { type: b.type, level });
  state.emit('goldChanged', { gold: state.gold, capacity: getCapacity(state) });
  state.emit('researchPointsChanged', { researchPoints: state.researchPoints, added: -offer.cost.shakes });
  return true;
}
