// Selling (v0.18, docs/design/v0.18.0-design-capacity.md section 6): a capacity building (a defense, trap, Bitcoin Mine,
// Shake Collector or Villager House: buildings.js capacityGroupOf) can be sold whenever no enemies are on the map
// (between waves and during the countdown; the UI keeps it out of edit mode) for 50% of what was actually paid, per
// currency, rounded down. A merged defense sells whole. Research, Mastery and Overdrive stay with the type.
// What was paid is stamped on the building as `paid: { gold, rp }` on purchase, every upgrade and the merge (both
// copies plus the fee); older saves get theirs from v0.17's prices (save.js migrateV12). A refund may go past the
// storage cap: it can be spent, nothing new comes in until the balance is under, and the load-time trim still cuts it
// (the sell window warns).
import { capacityGroupOf, displayName, getTownHall, totalSpent } from './buildings.js';
import { getCapacity } from './economy.js';
import { rpCap } from './researchPoints.js';
import { isWaveActive, emit } from './util.js';
import { tutorialAllows } from './tutorial.js';
import { buildingById } from './lookup.js';

export const SELL_SHARE = 0.5;

/** Add a purchase to a building's `paid` record ({ gold, rp }; made on the first purchase). */
export function addPaid(b, gold = 0, rp = 0) {
  if (!capacityGroupOf(b.type)) return;
  const p = b.paid || (b.paid = { gold: 0, rp: 0 });
  p.gold += Math.max(0, Math.round(gold));
  p.rp += Math.max(0, Math.round(rp));
}

/** What a building cost, as `paid` says, or (no record) its levels at today's prices. */
export function paidFor(b) {
  if (b.paid) return { gold: b.paid.gold || 0, rp: b.paid.rp || 0 };
  return { gold: totalSpent(b.type, b.level), rp: 0 };
}

/** What selling gives back: { gold, rp }, 50% of each currency paid, rounded down. */
export function sellRefund(b) {
  const p = paidFor(b);
  return { gold: Math.floor(p.gold * SELL_SHARE), rp: Math.floor(p.rp * SELL_SHARE) };
}

/**
 * Can this building be sold now? { ok, reason, refund, over: { gold, rp } } (over: how much of the refund lands past the
 * storage cap, for the window's warning).
 */
export function checkSell(state, b) {
  const refund = b ? sellRefund(b) : { gold: 0, rp: 0 };
  const out = (ok, reason) => ({
    ok, reason, refund,
    over: {
      gold: Math.max(0, Math.floor(state.gold) + refund.gold - Math.max(getCapacity(state), Math.floor(state.gold))),
      rp: Math.max(0, Math.floor(state.researchPoints || 0) + refund.rp - Math.max(rpCap(state), Math.floor(state.researchPoints || 0)))
    }
  });
  if (!b || !state.buildings.includes(b)) return out(false, 'Missing');
  if (!capacityGroupOf(b.type)) return out(false, "Can't be sold");
  if (state.gameOver) return out(false, 'Finish the raid first');
  if (isWaveActive(state)) return out(false, 'Not during a wave');
  if (b.destroyed) return out(false, 'Destroyed');
  if (!getTownHall(state) || getTownHall(state).level < 1) return out(false, 'Rebuild your Village Hall first');
  if (!tutorialAllows(state, 'sell')) return out(false, 'Follow the guide first');
  return out(true, '');
}

/** Sell a building: it leaves the map and the refund is added (past the caps too). Returns { ok, reason, refund }. */
export function sellBuilding(state, id) {
  const b = buildingById(state, id);
  const check = checkSell(state, b);
  if (!check.ok) return check;
  state.buildings = state.buildings.filter((x) => x !== b);
  if (state._nav) state._nav = null; // a building left the map: routes are worked out again
  state.gold = Math.floor(state.gold) + check.refund.gold;
  if (check.refund.rp) state.researchPoints = Math.floor(state.researchPoints || 0) + check.refund.rp;
  emit(state, 'buildingSold', { id: b.id, type: b.type, name: displayName(b), merged: !!b.merged, refund: check.refund, col: b.col, row: b.row, w: b.w, h: b.h });
  emit(state, 'goldChanged', { gold: state.gold, capacity: getCapacity(state) });
  if (check.refund.rp) emit(state, 'researchPointsChanged', { researchPoints: state.researchPoints, added: check.refund.rp });
  return { ok: true, reason: '', refund: check.refund };
}
