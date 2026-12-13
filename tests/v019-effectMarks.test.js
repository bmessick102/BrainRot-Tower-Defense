// v0.19.4: a marker for every effect that only tinted (src/objects/EffectMarks.js), up to two per unit.
import { describe, it, expect } from 'vitest';
import { marksFor, MARKED_EFFECTS, drawEffectMark } from '../src/objects/EffectMarks.js';
import { EFFECT_COLORS } from '../src/effectColors.js';

// A Graphics stand-in that counts what's drawn.
const fakeGraphics = () => {
  const g = { calls: 0 };
  for (const k of ['clear', 'lineStyle', 'fillStyle', 'lineBetween', 'fillCircle', 'strokeCircle', 'fillPoints', 'strokePoints',
    'fillTriangle', 'fillRect', 'beginPath', 'arc', 'strokePath']) g[k] = () => { g.calls++; return g; };
  return g;
};

describe('effect markers', () => {
  it('shows the two highest effects in the tint order, the enraged mark last', () => {
    expect(marksFor(['haste', 'burning', 'chilled'])).toEqual(['burning', 'chilled']);
    expect(marksFor(['heal'], 'enraged')).toEqual(['heal', 'enraged']);
    expect(marksFor(['zeroG', 'pinned', 'goo'])).toEqual([]); // (these have their own pictures)
    expect(marksFor([], null)).toEqual([]);
  });

  it('every marked effect has a color and draws something', () => {
    for (const k of MARKED_EFFECTS) {
      if (k !== 'enraged') expect(EFFECT_COLORS[k], k).toBeTruthy();
      const g = fakeGraphics();
      expect(drawEffectMark(g, k, { x: 0, feet: 40, top: 0, head: -10, w: 30, time: 500 }), k).toBe(true);
      expect(g.calls, k).toBeGreaterThan(0);
    }
    expect(drawEffectMark(fakeGraphics(), 'zeroG', { x: 0, feet: 40, top: 0, head: -10 })).toBe(false);
  });
});
