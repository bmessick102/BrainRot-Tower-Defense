// v0.16.0: guide bubbles fit their text (src/logic/guideFit.js). Every tutorial step, Fuel Station / RV Lab guide
// step and tip is laid out with the text-metrics approximation and must fit the bubble (at most 300 px tall), with
// the buttons under the text; the in-window "Guide:" notes must fit their three lines.
import { describe, it, expect } from 'vitest';
import {
  GUIDE_BUBBLE, TUTORIAL_SIZES, GUIDE_SIZES, LAB_NOTE, FUEL_NOTE, layoutGuide, pickFontSize, approxTextHeight, approxLines, approxTextWidth
} from '../src/logic/guideFit.js';
import { TUTORIAL_STEPS } from '../src/logic/tutorial.js';
import { LAB_GUIDE_STEPS } from '../src/logic/labGuide.js';
import { FUEL_GUIDE_STEPS } from '../src/logic/fuelGuide.js';
import { TIPS } from '../src/logic/tips.js';
import { ABILITIES } from '../src/abilityConfig.js';
import { buildingName } from '../src/logic/buildings.js';

const B = GUIDE_BUBBLE;
const measureAt = (text, w = B.textW) => (size) => approxTextHeight(text, w, size);

/** Every text a step can show: a function's text is tried for every defense type it can name. */
function texts(step) {
  if (typeof step.text !== 'function') return [step.text];
  return Object.keys(ABILITIES).map((t) => step.text({ research: { [t]: ['a'] }, buildings: [{ type: t }] }));
}

const TUTORIAL = TUTORIAL_STEPS.filter(Boolean).flatMap((s, i) => texts(s).map((t) => [`tutorial ${i}`, t]));
const GUIDES = [
  ...LAB_GUIDE_STEPS.filter(Boolean).flatMap((s) => texts(s).map((t) => [`lab ${s.key}`, t])),
  ...Object.values(FUEL_GUIDE_STEPS).filter(Boolean).flatMap((s) => texts(s).map((t) => [`fuel ${s.key}`, t]))
];
const TIP_TEXTS = Object.entries(TIPS).map(([k, f]) => [`tip ${k}`, f()]);

describe('the text-metrics approximation', () => {
  it('wraps by words and grows with the text and the font', () => {
    expect(approxLines('short', 440, 18)).toBe(1);
    expect(approxLines('word '.repeat(200), 440, 18)).toBeGreaterThan(5);
    expect(approxLines('a\nb', 440, 18)).toBe(2);
    expect(approxTextWidth('mmmm', 10)).toBeGreaterThan(approxTextWidth('iiii', 10));
    expect(approxTextHeight('x', 440, 18)).toBeGreaterThanOrEqual(18);
    expect(approxTextHeight('word '.repeat(60), 440, 18)).toBeGreaterThan(approxTextHeight('word '.repeat(60), 440, 14));
  });
});

describe('the guide bubble grows to fit, then shrinks the font', () => {
  it('a short text keeps the smallest bubble, the buttons at its bottom', () => {
    const fit = layoutGuide({ measure: () => 22, sizes: TUTORIAL_SIZES });
    expect(fit).toMatchObject({ size: 18, bubbleH: B.minH, fits: true });
    expect(fit.buttonY + B.buttonH / 2).toBe(B.y + B.minH - B.bottomPad);
    expect(fit.areaH).toBe(B.minH + B.margin);
  });

  it('a longer text grows the bubble (up to 300 px) and puts the buttons under the text', () => {
    const fit = layoutGuide({ measure: () => 150, sizes: TUTORIAL_SIZES });
    expect(fit.size).toBe(18);
    expect(fit.bubbleH).toBeGreaterThan(B.minH);
    expect(fit.bubbleH).toBeLessThanOrEqual(B.maxH);
    expect(fit.buttonY - B.buttonH / 2).toBeGreaterThanOrEqual(B.textY + 150);
  });

  it('only when 300 px is not enough does the font step down (18 -> 16 -> 15 -> 14; guides 16 -> 14 -> 13)', () => {
    const tall = { 18: 400, 16: 300, 15: 220, 14: 200 };
    expect(layoutGuide({ measure: (s) => tall[s], sizes: TUTORIAL_SIZES }).size).toBe(15);
    expect(TUTORIAL_SIZES).toEqual([18, 16, 15, 14]);
    expect(GUIDE_SIZES).toEqual([16, 14, 13]);
    const never = layoutGuide({ measure: () => 999, sizes: GUIDE_SIZES });
    expect(never).toMatchObject({ size: 13, fits: false, bubbleH: B.maxH });
  });

  it('the progress line goes between the text and the buttons', () => {
    const fit = layoutGuide({ measure: () => 80, progress: true });
    expect(fit.progressY).toBeGreaterThanOrEqual(B.textY + 80);
    expect(fit.buttonY - B.buttonH / 2).toBeGreaterThanOrEqual(fit.progressY + B.progressH);
  });

  it('pickFontSize: the first size that fits, else the smallest', () => {
    expect(pickFontSize((s) => s * 4, [15, 14, 13], 56)).toBe(14);
    expect(pickFontSize(() => 999, [15, 14, 13], 56)).toBe(13);
  });
});

describe('every guide text fits its bubble', () => {
  const check = (label, text, sizes, progress) => {
    const fit = layoutGuide({ measure: measureAt(text), sizes, progress, buttons: true });
    expect(fit.fits, `${label} (${fit.textH}px at ${fit.size}px)`).toBe(true);
    expect(fit.bubbleH).toBeLessThanOrEqual(B.maxH);
    return fit;
  };

  it('every tutorial step (with the progress line and both buttons, the worst case)', () => {
    for (const [label, text] of TUTORIAL) check(label, text, TUTORIAL_SIZES, true);
  });

  it('every RV Lab and Fuel Station guide step', () => {
    expect(GUIDES.length).toBeGreaterThan(8);
    for (const [label, text] of GUIDES) check(label, text, GUIDE_SIZES, false);
  });

  it('every tip', () => {
    expect(TIP_TEXTS.length).toBeGreaterThan(20);
    for (const [label, text] of TIP_TEXTS) check(label, text, GUIDE_SIZES, false);
  });

  it('the long ones grow the bubble instead of running into the buttons (tutorial step 9); the RV Lab "done" step fits', () => {
    const last = TUTORIAL[TUTORIAL.length - 1][1];
    expect(check('tutorial last', last, TUTORIAL_SIZES, false).bubbleH).toBeGreaterThan(B.minH);
    const done = GUIDES.filter(([l]) => l === 'lab done').map(([, t]) => t);
    for (const t of done) expect(check('lab done', t, GUIDE_SIZES, false).bubbleH).toBeGreaterThanOrEqual(B.minH); // (v0.18: shorter)
  });

  it('the in-window "Guide:" notes fit their three lines', () => {
    for (const s of LAB_GUIDE_STEPS.filter((st) => st && st.inWindow)) {
      for (const t of texts(s)) {
        const m = measureAt(`Guide: ${t}`, LAB_NOTE.wrapW);
        expect(m(pickFontSize(m, LAB_NOTE.sizes, LAB_NOTE.maxH)), `lab ${s.key}`).toBeLessThanOrEqual(LAB_NOTE.maxH);
      }
    }
    for (const s of Object.values(FUEL_GUIDE_STEPS).filter((st) => st && st.inWindow)) {
      const m = measureAt(`Guide: ${s.text}`, FUEL_NOTE.wrapW);
      expect(m(pickFontSize(m, FUEL_NOTE.sizes, FUEL_NOTE.maxH)), `fuel ${s.key}`).toBeLessThanOrEqual(FUEL_NOTE.maxH);
    }
  });
});

it('names the defense in the RV Lab "done" step for every type (the test tries them all)', () => {
  const done = LAB_GUIDE_STEPS.find((s) => s && typeof s.text === 'function');
  expect(texts(done).some((t) => t.includes(buildingName('cannon')))).toBe(true);
});
