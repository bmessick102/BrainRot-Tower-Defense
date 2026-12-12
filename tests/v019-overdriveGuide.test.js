import { describe, it, expect } from 'vitest';
import { GameState } from '../src/state/GameState.js';
import { OD_GUIDE, odGuideEvent, startOdGuideIfDue, odGuideHint, isOdGuideVisible, validOdGuide, OD_GUIDE_STEPS } from '../src/logic/overdriveGuide.js';
import { serializeGame, deserializeGame } from '../src/logic/save.js';
import { overdriveBars } from '../src/logic/perkStats.js';
import { overdriveShowcase } from '../src/logic/overdrive.js';

const fresh = () => {
  const gs = new GameState();
  if (!gs.tutorialDone) gs.skipTutorial();
  return gs;
};

describe('v0.19 Overdrive guide', () => {
  it('starts when the Final Siege is beaten and walks open, buy, power', () => {
    const gs = fresh();
    expect(startOdGuideIfDue(gs)).toBe(false); // not before the Final Siege
    gs.finaleBeaten = true;
    expect(odGuideEvent(gs, 'waveCleared')).toBe(true);
    expect(gs.odGuide).toBe(OD_GUIDE.open);
    expect(isOdGuideVisible(gs)).toBe(true);
    expect(odGuideHint(gs, 'overdrive')).toBe(''); // the first step is the bubble's
    odGuideEvent(gs, 'overdriveOpened');
    expect(gs.odGuide).toBe(OD_GUIDE.buy);
    expect(odGuideHint(gs, 'overdrive')).toBe(OD_GUIDE_STEPS[OD_GUIDE.buy].text);
    expect(odGuideEvent(gs, 'next')).toBe(false); // Next only finishes a step on show
    odGuideEvent(gs, 'overdriveUpgraded');
    expect(gs.odGuide).toBe(OD_GUIDE.power);
    odGuideEvent(gs, 'next');
    expect(gs.odGuide).toBe(OD_GUIDE.done);
    expect(odGuideEvent(gs, 'waveCleared')).toBe(false); // never again
  });

  it('buying before opening the tab skips ahead', () => {
    const gs = fresh();
    gs.finaleBeaten = true;
    startOdGuideIfDue(gs);
    odGuideEvent(gs, 'overdriveUpgraded');
    expect(gs.odGuide).toBe(OD_GUIDE.power);
  });

  it('an older village that won already meets it, unless it bought Overdrive', () => {
    const a = fresh();
    a.finaleBeaten = true;
    expect(startOdGuideIfDue(a)).toBe(true);
    const b = fresh();
    b.finaleBeaten = true;
    b.overdrive = { cannon: 2 };
    expect(startOdGuideIfDue(b)).toBe(false);
    expect(b.odGuide).toBe(OD_GUIDE.done);
  });

  it('the X ends it, and its step is saved', () => {
    const gs = fresh();
    gs.finaleBeaten = true;
    startOdGuideIfDue(gs);
    gs.odGuide = OD_GUIDE.buy;
    const saved = serializeGame(gs);
    expect(saved.odGuide).toBe(OD_GUIDE.buy);
    expect(deserializeGame(saved).odGuide).toBe(OD_GUIDE.buy);
    expect(deserializeGame({ ...saved, odGuide: undefined }).odGuide).toBe(0); // older saves
    expect(validOdGuide(7)).toBe(false);
    gs.skipOdGuide();
    expect(gs.odGuide).toBe(OD_GUIDE.done);
  });
});

describe('v0.19 Overdrive tab', () => {
  it('measures the highest level building, and its bars grow with the level', () => {
    const gs = fresh();
    const cannons = gs.buildings.filter((b) => b.type === 'cannon');
    expect(cannons.length).toBeGreaterThan(0); // (the starter village has one)
    cannons[0].level = 1;
    const top = overdriveShowcase(gs, 'cannon');
    expect(top.level).toBe(Math.max(...cannons.map((b) => b.level)));
    const bars = overdriveBars(gs, { ...top, overdrive: 0 }, 3);
    const hp = bars.find((r) => r.label === 'Hit points'), dmg = bars.find((r) => r.label === 'Damage');
    expect(hp.next).toBeGreaterThan(hp.value);
    expect(dmg.next).toBeGreaterThan(dmg.value);
    expect(hp.max).toBeGreaterThan(hp.next);
  });
});
