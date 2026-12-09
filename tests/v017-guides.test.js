// v0.17 (Brady: every tutorial message can be closed without clicking through): each guide message has a close button
// (UIScene.closeGuide, the X in the RV Lab and Fuel Station windows' guide notes) that ends the guide it belongs to,
// saved; the first tutorial ends with the starter base on any step except during its wave. No Skip all button.
import { describe, expect, it } from 'vitest';
import { GameState } from '../src/state/GameState.js';
import { LAB_GUIDE_DONE } from '../src/logic/abilities.js';
import { FUEL_GUIDE } from '../src/logic/fuelGuide.js';
import { BELL_GUIDE, bellState } from '../src/logic/bell.js';
import { TIP_KEYS } from '../src/logic/tips.js';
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
const reload = (g) => { const again = new GameState({ storage: g.storage, rng: seededRng(3) }); again.loadFromSave(loadGame(g.storage).data); return again; };

describe('closing a guide from its message', () => {
  it('the first tutorial ends mid-way with the starter base, and stays ended after a reload', () => {
    const { g } = fresh();
    g.tutorialStep = 4;
    expect(g.skipTutorial()).toBe(true);
    expect(isTutorialActive(g)).toBe(false);
    expect(g.buildings.some(b => b.type === 'mine')).toBe(true); // the starter base
    expect(reload(g).tutorialDone).toBe(true);
  });

  it('the tutorial cannot end during its wave (its message only closes until the next step)', () => {
    const { g } = fresh();
    g.tutorialStep = 8;
    g.wave = { ...g.wave, phase: 'active' };
    expect(g.skipTutorial()).toBe(false);
    expect(isTutorialActive(g)).toBe(true);
  });

  it('the RV Lab, Fuel Station and Village Bell guides each end and stay ended', () => {
    const { g } = fresh();
    g.tutorialDone = true; g.tutorialStep = 10;
    g.fuelGuide = FUEL_GUIDE.open;
    expect(g.skipFuelGuide()).toBe(true);
    g.labGuideStep = 1;
    expect(g.skipLabGuide()).toBe(true);
    bellState(g).guide = BELL_GUIDE.ring;
    expect(g.skipBellGuide()).toBe(true);
    const again = reload(g);
    expect([again.fuelGuide, again.labGuideStep, bellState(again).guide]).toEqual([FUEL_GUIDE.done, LAB_GUIDE_DONE, BELL_GUIDE.done]);
  });

  it('a first-time tip closes on its own (the next waits for its moment); No more tips ends them all', () => {
    const { g } = fresh();
    g.tutorialDone = true; g.tutorialStep = 10;
    g.tipsSeen = [];
    g.hideAllTips();
    expect(g.tipsSeen).toEqual(TIP_KEYS);
    expect('skipAllGuides' in g).toBe(false); // the pause menu's Skip all guides is gone
  });
});
