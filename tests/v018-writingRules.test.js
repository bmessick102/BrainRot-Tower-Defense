// v0.18: the writing rules for player text (README.md, "Writing player text"): no parentheses and short lines in
// descriptions, perk lines, tips and every What's New entry; titles name the unlock with a comma.
import { describe, it, expect } from 'vitest';
import { BUILDING_DESCRIPTIONS } from '../src/buildingText.js';
import { ENEMY_DESCRIPTIONS } from '../src/enemyText.js';
import { ABILITIES, ECONOMY_ABILITIES } from '../src/abilityConfig.js';
import { TIPS } from '../src/logic/tips.js';
import { PATCH_RELEASES } from '../src/patchNotes.js';
import { makeStateWithTownHall } from './helpers.js';

const MAX = 230;
const paren = /[()]/;

/** Every string under `obj` whose key is one of `keys`, with where it came from. */
function strings(obj, keys, path = '', out = []) {
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj)) {
    const at = `${path}.${k}`;
    if (typeof v === 'string' && keys.includes(k)) out.push([at, v]);
    else if (typeof v === 'object') strings(v, keys, at, out);
  }
  return out;
}

describe('player text: writing rules', () => {
  it('building and enemy descriptions are short with no parentheses', () => {
    for (const [k, v] of [...Object.entries(BUILDING_DESCRIPTIONS), ...Object.entries(ENEMY_DESCRIPTIONS)]) {
      expect(paren.test(v), k).toBe(false);
      expect(v.length, k).toBeLessThanOrEqual(MAX);
    }
  });

  it('perk lines have no parentheses', () => {
    const lines = strings({ ...ABILITIES, ...ECONOMY_ABILITIES }, ['desc', 'text', 'line']);
    expect(lines.length).toBeGreaterThan(100);
    for (const [at, v] of lines) expect(paren.test(v), `${at}: ${v}`).toBe(false);
  });

  it('tips have no parentheses', () => {
    const s = makeStateWithTownHall({}, 10);
    for (const [k, f] of Object.entries(TIPS)) {
      const v = typeof f === 'function' ? f(s, {}) : f;
      expect(paren.test(String(v)), `${k}: ${v}`).toBe(false);
    }
  });

  it('every What\'s New entry is short, with no parentheses, and names unlocks with a comma', () => {
    for (const r of PATCH_RELEASES) {
      for (const e of r.entries) {
        expect(paren.test(e.title + e.text), `${e.version} ${e.title}`).toBe(false);
        expect(e.text.length, `${e.version} ${e.title}`).toBeLessThanOrEqual(MAX);
        if (/from Village Hall \d/.test(e.title)) expect(e.title, e.title).toMatch(/, (now )?from Village Hall \d+$/);
      }
    }
  });
});
