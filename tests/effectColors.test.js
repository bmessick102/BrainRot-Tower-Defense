// v0.16.0: one color per effect (src/effectColors.js) and the spell domes' timing and shape (src/domeFx.js).
import { describe, it, expect } from 'vitest';
import {
  EFFECT_COLORS, EFFECT_ALIASES, EFFECT_PRIORITY, SPELL_EFFECTS, BLEND_CAP, FROZEN_CAP,
  effectKey, effectColor, effectCss, topEffect, effectTint, mixColor, multiplyColor, enemyEffects, buildingEffects, heroEffects
} from '../src/effectColors.js';
import { DOME, domeAnim, domeFlashAnim, domePoints } from '../src/domeFx.js';
import { SPELL_KINDS } from '../src/logic/spells.js';

const ch = (c, s) => (c >> s) & 255;
/** How far (0..1) a tint went from white toward a color, measured on the channel that moves the most. */
function blendShare(tint, color) {
  let best = 0;
  for (const s of [16, 8, 0]) {
    const span = 255 - ch(color, s);
    if (span > 20) best = Math.max(best, (255 - ch(tint, s)) / span);
  }
  return best;
}

describe('effect colors (design doc table)', () => {
  it('has the design doc colors', () => {
    expect(EFFECT_COLORS).toMatchObject({
      rage: 0xb45cff, haste: 0xff7ad9, heal: 0x5fe07a, invincible: 0xffffff, hidden: 0x9a6a4a, chilled: 0xbfe6ff,
      stunned: 0xffe14a, silenced: 0x9a9a9a, frozen: 0x6fc8ff, burning: 0xff5a2a, shocked: 0xffe14a, oiled: 0xffb02e,
      netted: 0x2ed3c0, pinned: 0xa9b4c2, goo: 0xe040c0, knockback: 0xcd8a3a, spinning: 0xf5e6c8,
      poison: 0xa6e22e, vulnerable: 0xff4d6d, hacked: 0xc58cff
    });
  });

  it('maps the other effects found in the code to the nearest color', () => {
    expect(effectKey('feast')).toBe('rage');
    expect(effectKey('bleed')).toBe('burning');
    expect(effectKey('melt')).toBe('burning');
    expect(effectKey('disarmed')).toBe('silenced');
    expect(effectKey('grounded')).toBe('pinned');
    expect(effectKey('reeled')).toBe('pinned');
    expect(effectKey('shatter')).toBe('chilled');
    expect(effectKey('slowed')).toBe('chilled');
    expect(effectKey('nothing')).toBeNull();
    for (const [alias, target] of Object.entries(EFFECT_ALIASES)) expect(EFFECT_COLORS[target], alias).toBeDefined();
    expect(effectCss('burning')).toBe('#ff5a2a');
    expect(effectColor('unknown', 0x123456)).toBe(0x123456);
  });

  it('every effect but the vulnerable outline is in the priority list, once', () => {
    const tints = Object.keys(EFFECT_COLORS).filter((k) => k !== 'vulnerable');
    expect([...EFFECT_PRIORITY].sort()).toEqual([...tints].sort());
    expect(new Set(EFFECT_PRIORITY).size).toBe(EFFECT_PRIORITY.length);
    expect(EFFECT_PRIORITY.slice(0, 9)).toEqual(['frozen', 'zeroG', 'stunned', 'dazzled', 'invincible', 'hidden', 'spinning', 'shocked', 'burning']); // (v0.17: + dazzled; v0.18: + zeroG)
  });

  it('the highest effect wins', () => {
    expect(topEffect(['rage', 'burning', 'frozen'])).toBe('frozen');
    expect(topEffect(['poison', 'bleed'])).toBe('burning');
    expect(topEffect(['chilled', 'spinning'])).toBe('spinning');
    expect(topEffect([])).toBeNull();
  });

  it('every spell has its effect color', () => {
    for (const k of SPELL_KINDS) expect(EFFECT_COLORS[SPELL_EFFECTS[k]], k).toBeDefined();
    expect(SPELL_EFFECTS).toMatchObject({ rage: 'rage', heal: 'heal', freeze: 'frozen', heat: 'burning', invisibility: 'hidden', lightning: 'shocked' });
  });
});

describe('tint blending stays recognizable', () => {
  it('never goes more than 55% toward a color (frozen 70%)', () => {
    for (const k of Object.keys(EFFECT_COLORS)) {
      const t = effectTint(k);
      const cap = k === 'frozen' ? FROZEN_CAP : BLEND_CAP;
      expect(blendShare(t, EFFECT_COLORS[k]), k).toBeLessThanOrEqual(cap + 0.01);
    }
    expect(blendShare(effectTint('frozen'), EFFECT_COLORS.frozen)).toBeCloseTo(0.7, 1);
    expect(blendShare(effectTint('rage'), EFFECT_COLORS.rage)).toBeCloseTo(0.55, 1);
  });

  it('a weaker strength blends less; the night light multiplies in', () => {
    expect(blendShare(effectTint('rage', { strength: 0.5 }), EFFECT_COLORS.rage)).toBeCloseTo(0.275, 1);
    expect(effectTint('rage', { strength: 0 })).toBe(0xffffff);
    const moon = 0x8090c0;
    expect(effectTint('heal', { ambient: moon })).toBe(multiplyColor(moon, mixColor(0xffffff, EFFECT_COLORS.heal, BLEND_CAP)));
    expect(effectTint(null, { ambient: moon })).toBe(moon);
  });
});

describe('which effects a unit shows', () => {
  it('enemies: every state field maps to its effect', () => {
    const one = (fields, opts) => enemyEffects(fields, opts);
    expect(one({ frozenT: 1 })).toContain('frozen');
    expect(one({ held: 1 })).toContain('stunned');
    expect(one({ held: 1, pinT: 1 })).toEqual(['pinned']); // a Ballista Bolt holds too: it shows as pinned
    expect(one({ held: 1, floatT: 2 })).toEqual(['zeroG']); // v0.18: floating in Captain Case-O's Zero-G
    expect(one({ hidden: true })).toContain('hidden');
    expect(one({ spinT: 1 })).toContain('spinning');
    expect(one({ shockT: 0.6 })).toContain('shocked');
    for (const f of ['burnTime', 'inFireT', 'heatT', 'meltTimer']) expect(one({ [f]: 1 }), f).toContain('burning');
    expect(one({ knockFlashT: 0.3 })).toContain('knockback');
    expect(one({ healFlashT: 0.3 })).toContain('heal');
    expect(one({}, { netted: true })).toContain('netted');
    for (const f of ['pinT', 'reelT', 'grounded']) expect(one({ [f]: 1 }), f).toContain('pinned');
    expect(one({ hackedT: 1 })).toContain('hacked');
    expect(one({ gooT: 1 })).toContain('goo');
    expect(one({ poisonTime: 1 })).toContain('poison');
    expect(one({ inPoolT: 0.3 })).toContain('oiled');
    for (const f of ['chillT', 'shatterT', 'slowTimer']) expect(one({ [f]: 1 }), f).toContain('chilled');
    expect(one({ disarmT: 1 })).toContain('silenced');
    expect(one({})).toEqual([]);
    expect(topEffect(one({ frozenT: 1, burnTime: 2, poisonTime: 2 }))).toBe('frozen');
  });

  it('buildings: stun, Aegis, invisibility, heal (only while hurt), Frigo (defenses), silence, rage, Drop the Beat', () => {
    expect(buildingEffects({ stunT: 1 })).toEqual(['stunned']);
    expect(buildingEffects({ _mageAegis: true })).toEqual(['invincible']);
    expect(buildingEffects({ spellInvisT: 1 })).toEqual(['hidden']);
    expect(buildingEffects({ spellHealT: 1 }, { damaged: true })).toEqual(['heal']);
    expect(buildingEffects({ _auraHealT: 1 }, { damaged: true })).toEqual(['heal']);
    expect(buildingEffects({ spellHealT: 1 }, { damaged: false })).toEqual([]);
    expect(buildingEffects({ frigoSlow: 20 }, { defense: false })).toEqual([]);
    expect(buildingEffects({ frigoSlow: 20 })).toEqual(['chilled']);
    expect(buildingEffects({ silencedT: 1 })).toEqual(['silenced']);
    expect(buildingEffects({ spellRageT: 1 })).toEqual(['rage']);
    expect(buildingEffects({ djBoostT: 1 })).toEqual(['haste']);
    expect(buildingEffects({}, { boosted: true })).toEqual(['haste']); // v0.19.3: a collector the Village Bell boosts
    expect(buildingEffects({ djBoostT: 1, destroyed: true })).toEqual([]);
    expect(topEffect(buildingEffects({ stunT: 1, spellRageT: 1, djBoostT: 1 }))).toBe('stunned');
  });

  it('heroes: Feast is rage purple, Encore Cloak hidden, Frigo chilled, the aura heal green', () => {
    expect(topEffect(heroEffects({ boostT: 3 }))).toBe('rage');
    expect(topEffect(heroEffects({ cloakT: 3, boostT: 3 }))).toBe('hidden');
    expect(topEffect(heroEffects({ frigoSlow: 20 }))).toBe('chilled');
    expect(topEffect(heroEffects({ _auraHealT: 0.5 }))).toBe('heal');
  });
});

describe('spell domes', () => {
  it('rise from flat over 0.35 s, pulse +/- 0.04 every 1.2 s, sink and fade over the last 0.6 s', () => {
    expect(domeAnim(0, 10).rise).toBe(0);
    expect(domeAnim(0.2, 10).rise).toBeGreaterThan(0.5);
    expect(domeAnim(0.35, 10).rise).toBe(1);
    expect(domeAnim(2, 10).alpha).toBe(1);
    expect(domeAnim(2, 0.3).alpha).toBeCloseTo(0.5);
    expect(domeAnim(2, 0.3).rise).toBeCloseTo(0.5);
    expect(domeAnim(2, 0).alpha).toBe(0);
    const fills = Array.from({ length: 121 }, (_, i) => domeAnim(1 + i / 100, 10).fill);
    expect(Math.max(...fills)).toBeCloseTo(DOME.fill + 0.04, 2);
    expect(Math.min(...fills)).toBeCloseTo(DOME.fill - 0.04, 2);
    expect(domeAnim(1, 10).fill).toBeCloseTo(domeAnim(1 + DOME.pulseS, 10).fill, 5);
    expect(DOME.fill).toBeCloseTo(0.18);
    expect(DOME.shells).toHaveLength(3);
  });

  it("Energy Drink's flash lasts 0.5 s", () => {
    expect(domeFlashAnim(0.1).done).toBe(false);
    expect(domeFlashAnim(0.1).alpha).toBe(1);
    expect(domeFlashAnim(0.5).done).toBe(true);
    expect(domeFlashAnim(0.5).alpha).toBe(0);
  });

  it('the outline spans the ground ellipse and peaks at the dome height', () => {
    const pts = domePoints(100, 200, 50, 25, 30, { front: false });
    expect(pts[0].x).toBeCloseTo(50);
    expect(pts[pts.length - 1].x).toBeCloseTo(150);
    expect(Math.min(...pts.map((p) => p.y))).toBeCloseTo(170);
    const closed = domePoints(100, 200, 50, 25, 30);
    expect(Math.max(...closed.map((p) => p.y))).toBeCloseTo(225, 0);
  });
});
