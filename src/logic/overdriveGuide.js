// The Overdrive guide (v0.19, Brady: "when overdrive levels are unlocked add a tutorial sequence for it"): a short
// step-by-step guide like the Fuel Station's (fuelGuide.js) that starts when the village beats the Final Siege, the
// moment Overdrive opens. It points at the RV Lab and its Research button, then (inside the RV Lab's Overdrive tab, as
// a yellow note) says how to buy a level, then explains Overdrive Power. It never locks anything, and the X ends it.
// A village that beat the Final Siege before v0.19 meets it on loading, unless it has bought Overdrive already.
// state.odGuide (saved, missing in older saves): 0 = not started, a step id below while it runs, 99 = finished or skipped.
import { emit, isWaveActive } from './util.js';
import { overdrivePower } from './overdrive.js';

export const OD_GUIDE = { off: 0, open: 1, buy: 2, power: 3, done: 99 };
const ORDER = [OD_GUIDE.open, OD_GUIDE.buy, OD_GUIDE.power];

/** Each step: key, text, advanceOn, inWindow (also shown in the RV Lab's Overdrive tab) and showNext (finished by Next). */
export const OD_GUIDE_STEPS = {
  [OD_GUIDE.open]: {
    key: 'open',
    text: 'Overdrive is open! It powers up your defenses and heroes past their top level. Click your RV Lab, press Research and pick the Overdrive tab.',
    advanceOn: 'overdriveOpened'
  },
  [OD_GUIDE.buy]: {
    key: 'buy',
    text: 'Pick a defense or hero in the strip, then press Upgrade. Each level adds damage and health to every one of that type at once.',
    inWindow: 'overdrive',
    advanceOn: 'overdriveUpgraded'
  },
  [OD_GUIDE.power]: {
    key: 'power',
    text: 'Overdrive bought! Each level adds a little less, up to almost +50%. Your Overdrive Power is all your levels added up and shows on your profile.',
    showNext: true,
    advanceOn: 'next'
  }
};

export const odGuideStep = (state) => state.odGuide || 0;
export const isOdGuideActive = (state) => ORDER.includes(odGuideStep(state));
export const odGuideCurrent = (state) => (isOdGuideActive(state) ? OD_GUIDE_STEPS[odGuideStep(state)] : null);
export const odGuideText = (state) => { const s = odGuideCurrent(state); return s ? s.text : ''; };

/** The bubble shows between waves only, after the first tutorial. */
export function isOdGuideVisible(state) {
  return isOdGuideActive(state) && !!state.tutorialDone && !isWaveActive(state);
}

/** Hint for a window ('overdrive': the RV Lab's Overdrive tab) at the current step, or ''. */
export function odGuideHint(state, windowKind) {
  const step = odGuideCurrent(state);
  return step && step.inWindow === windowKind ? step.text : '';
}

function setStep(state, n) {
  state.odGuide = n;
  emit(state, 'odGuideChanged', { step: n, done: n === OD_GUIDE.done });
}

/**
 * Start the guide when it's due: the Final Siege is beaten and the guide hasn't run. A village that has bought
 * Overdrive already skips it. Called when a village loads and after each cleared wave. Returns true if it started.
 */
export function startOdGuideIfDue(state) {
  if (!state.finaleBeaten || odGuideStep(state) !== OD_GUIDE.off) return false;
  if (overdrivePower(state.overdrive || {}) > 0) { state.odGuide = OD_GUIDE.done; return false; }
  setStep(state, OD_GUIDE.open);
  return true;
}

/**
 * Feed the guide an event. Doing a later step early (buying before opening the tab from the guide) skips ahead; Next
 * only finishes the step on show. Returns true when the step changed ('odGuideChanged').
 */
export function odGuideEvent(state, name) {
  if (name === 'waveCleared') return startOdGuideIfDue(state);
  const at = ORDER.indexOf(odGuideStep(state));
  if (at < 0) return false;
  for (let i = at; i < ORDER.length; i++) {
    if (OD_GUIDE_STEPS[ORDER[i]].advanceOn !== name) continue;
    if (name === 'next' && i !== at) return false;
    setStep(state, i + 1 < ORDER.length ? ORDER[i + 1] : OD_GUIDE.done);
    return true;
  }
  return false;
}

/** The X: the guide is over for this village. */
export function skipOdGuide(state) {
  if (!isOdGuideActive(state)) return false;
  setStep(state, OD_GUIDE.done);
  return true;
}

/** A saved guide step: missing (older saves), off, one of its steps, or done. */
export function validOdGuide(v) {
  return v === undefined || v === OD_GUIDE.off || v === OD_GUIDE.done || ORDER.includes(v);
}
