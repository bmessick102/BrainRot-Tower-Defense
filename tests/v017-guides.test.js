// v0.17 (Brady: every tutorial can be dismissed): the pause menu's Skip all guides (GameState.skipAllGuides) ends the
// first tutorial, the RV Lab, Fuel Station and Village Bell guides (the ones still to come too) and every first-time
// tip; the tutorial can be skipped on any step except during its wave.
import { describe, expect, it } from 'vitest';
import { GameState } from '../src/state/GameState.js';
import { LAB_GUIDE_DONE } from '../src/logic/abilities.js';
import { FUEL_GUIDE } from '../src/logic/fuelGuide.js';
import { BELL_GUIDE, bellState } from '../src/logic/bell.js';
import { TIP_KEYS, currentTip } from '../src/logic/tips.js';
import { isTutorialActive } from '../src/logic/tutorial.js';
import { loadGame } from '../src/logic/save.js';
import { seededRng } from './helpers.js';

function fresh() {
  const m = new Map();
  const storage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const g = new GameState({ storage, rng: seededRng(3) });
  g.startNew();
  return { g, m };
}

describe('Skip all guides', () => {
  it('ends the tutorial mid-way with the starter base, every guide and every tip, and saves it', () => {
    const { g } = fresh();
    g.tutorialStep = 4;
    expect(g.hasGuidesLeft()).toBe(true);
    expect(g.skipAllGuides()).toBe(true);
    expect(isTutorialActive(g)).toBe(false);
    expect(g.buildings.some(b => b.type === 'mine')).toBe(true); // the starter base
    expect(g.labGuideStep).toBe(LAB_GUIDE_DONE);
    expect(g.fuelGuide).toBe(FUEL_GUIDE.done);
    expect(bellState(g).guide).toBe(BELL_GUIDE.done);
    expect(g.tipsSeen).toEqual(TIP_KEYS);
    expect(currentTip(g)).toBeNull();
    expect(g.hasGuidesLeft()).toBe(false);
    // Saved: a reload keeps them all off.
    const again = new GameState({ storage: g.storage, rng: seededRng(3) });
    again.loadFromSave(loadGame(g.storage).data);
    expect([again.tutorialDone, again.labGuideStep, again.fuelGuide, bellState(again).guide])
      .toEqual([true, LAB_GUIDE_DONE, FUEL_GUIDE.done, BELL_GUIDE.done]);
  });

  it('cannot end the tutorial during its wave, but still ends the rest', () => {
    const { g } = fresh();
    g.tutorialStep = 8;
    g.wave = { ...g.wave, phase: 'active' };
    expect(g.skipAllGuides()).toBe(false);
    expect(isTutorialActive(g)).toBe(true);
    expect(g.labGuideStep).toBe(LAB_GUIDE_DONE);
  });

  it('a guide skipped from its bubble or window is saved', () => {
    const { g } = fresh();
    g.tutorialDone = true; g.tutorialStep = 10;
    g.fuelGuide = FUEL_GUIDE.open;
    expect(g.skipFuelGuide()).toBe(true);
    const again = new GameState({ storage: g.storage, rng: seededRng(3) });
    again.loadFromSave(loadGame(g.storage).data);
    expect(again.fuelGuide).toBe(FUEL_GUIDE.done);
  });
});
