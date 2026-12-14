// v0.19 (Brady): target priority, like Bloons. Every defense that aims picks among the enemies it can shoot by its
// priority: First (the one nearest the Village Hall), Last (the one furthest from it), Close (the one nearest the tower)
// or Strong (the one with the most health and armor left). The player sets it per building on the Info panel's Battle
// tab (saved as `priority`; missing in older saves). Close keeps its target while it stays in range, as every defense
// always did; the others look again every time they aim. Beam towers (Tower of Rah) start on Strong, as they always
// aimed, and keep a beam on its target while it stays in range whatever the priority; every other one starts on Close.
// Traps and support towers (the F.L.O.C.K Tower) don't aim, so they have none.
import { CONFIG } from '../config.js';
import { footprintCenter } from './grid.js';
import { buildingById } from './lookup.js';

export const PRIORITIES = ['first', 'last', 'close', 'strong'];
export const PRIORITY_LABEL = { first: 'First', last: 'Last', close: 'Close', strong: 'Strong' };
export const PRIORITY_HINT = {
  first: 'Shoots the enemy closest to your Village Hall.',
  last: 'Shoots the enemy furthest from your Village Hall.',
  close: 'Shoots the enemy closest to this defense.',
  strong: 'Shoots the enemy with the most health.'
};

/** Does this type aim, so it has a target priority? Every defense but traps and support towers. */
export function hasPriority(type) {
  const cfg = CONFIG.defenses[type];
  return !!cfg && !cfg.trap && !cfg.support;
}

/** The priority a type starts on: its own `defaultPriority` (v0.22: the Sniper Tower, Strong), Strong for beam towers,
 *  Close for the rest. */
export function defaultPriority(type) {
  const cfg = CONFIG.defenses[type];
  return cfg?.defaultPriority || (cfg?.beam ? 'strong' : 'close');
}

/** A building's priority (its own, else its type's default). */
export function priorityOf(b) {
  return b && PRIORITIES.includes(b.priority) ? b.priority : defaultPriority(b?.type);
}

/** Is `p` a priority a building of this type may save? */
export function validPriority(type, p) {
  return hasPriority(type) && PRIORITIES.includes(p);
}

/** Set a building's priority (any time, in a wave too). Returns true when it changed. */
export function setPriority(state, id, p) {
  const b = state.getBuilding ? state.getBuilding(id) : buildingById(state, id);
  if (!b || !validPriority(b.type, p) || priorityOf(b) === p) return false;
  if (p === defaultPriority(b.type)) delete b.priority; else b.priority = p;
  b.targetId = null; // aim again by the new priority
  if (state.save) state.save();
  if (state.emit) state.emit('priorityChanged', { id: b.id, priority: p });
  return true;
}

const toughness = (e) => e.hp + (e.armor || 0);

/**
 * A score for each enemy (lower is better) under `mode` for building `b`: `d2` is its squared distance from the tower
 * (worked out by the caller). Returns (e, d2) => number.
 */
export function priorityScore(state, b, mode = priorityOf(b)) {
  if (mode === 'strong') return (e) => -toughness(e);
  if (mode === 'first' || mode === 'last') {
    const hall = state.buildings.find((o) => o.type === 'townHall');
    const c = hall ? footprintCenter(hall) : footprintCenter(b);
    const sign = mode === 'first' ? 1 : -1;
    return (e) => sign * ((e.x - c.x) ** 2 + (e.y - c.y) ** 2);
  }
  return (e, d2) => d2;
}
