// v0.24.4 (Brady): Overdrive still opens with the wave 150 Final Siege; at the top Village Hall the RV Lab's Overdrive
// tab shows a preview first (src/objects/AbilityWindow.js), with nothing to buy.
import { describe, expect, it } from 'vitest';
import { GameState } from '../src/state/GameState.js';
import { maxLevel } from '../src/logic/buildings.js';
import { overdrivePreview, overdriveTrack, overdriveOffer } from '../src/logic/overdrive.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';
import { addBuilding, seededRng } from './helpers.js';

function village(hall) {
  const m = new Map();
  const storage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const g = new GameState({ storage, rng: seededRng(7) });
  g.startNew(); g.townHall.level = hall;
  g.tutorialStep = TUTORIAL_DONE_STEP; g.tutorialDone = true;
  g.decor = []; g.tipsOff = true; g.gold = 1e9; g.researchPoints = 1e6;
  return g;
}

describe('Overdrive preview at the top Village Hall', () => {
  it('shows from the top Village Hall until the Final Siege is beaten', () => {
    const top = maxLevel('townHall');
    expect(overdrivePreview(village(top - 1))).toBe(false);
    const g = village(top);
    expect(overdrivePreview(g)).toBe(true);
    g.finaleBeaten = true;
    expect(overdrivePreview(g)).toBe(false); // (the real tab from here)
  });

  it('a preview sells nothing: Overdrive still waits for wave 150', () => {
    const g = village(maxLevel('townHall'));
    const b = addBuilding(g, 'cannon', 10, 10, maxLevel('cannon'));
    expect(overdrivePreview(g)).toBe(true);
    expect(overdriveTrack(g, 'cannon')).toBeNull();
    expect(overdriveOffer(g, b)).toBeNull();
  });
});
