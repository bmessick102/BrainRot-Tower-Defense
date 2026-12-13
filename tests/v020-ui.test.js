// v0.20: the How to Play Effects tab covers every marker, and its causes name real things.
import { describe, it, expect } from 'vitest';
import { MARKED_EFFECTS } from '../src/objects/EffectMarks.js';
import { effectList, effectTabKinds, effectCategoryOf, EFFECT_TABS } from '../src/effectText.js';
import { CONFIG } from '../src/config.js';
import { BUILDING_TYPES } from '../src/logic/buildings.js';

describe('How to Play Effects (v0.20)', () => {
  it('every effect marker has a card, and every card is a marker', () => {
    const keys = effectList().map((e) => e.key);
    expect(new Set(keys)).toEqual(new Set(MARKED_EFFECTS));
  });

  it('the tabs hold every effect once, and each knows its tab', () => {
    const all = EFFECT_TABS.flatMap((t) => effectTabKinds(t.key));
    expect(all).toHaveLength(effectList().length);
    for (const t of EFFECT_TABS) for (const k of effectTabKinds(t.key)) expect(effectCategoryOf(k)).toBe(t.key);
  });

  it('every cause points at a real spell, building or enemy', () => {
    for (const e of effectList()) {
      for (const { icon } of e.causes) {
        if (icon.spell) expect(CONFIG.fuelStation.spells[icon.spell], e.key).toBeTruthy();
        else if (icon.building) expect(BUILDING_TYPES, e.key).toContain(icon.building);
        else if (icon.enemy) expect(CONFIG.enemies[icon.enemy], e.key).toBeTruthy();
        else expect(typeof icon.texture, e.key).toBe('string');
      }
    }
  });
});
