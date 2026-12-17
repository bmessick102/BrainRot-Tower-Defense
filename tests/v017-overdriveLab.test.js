// v0.17 Overdrive in the RV Lab (src/objects/AbilityWindow.js's Overdrive tab): the track list and overdriveTrack, which
// the tab's cards read (level, next price, the building bought through, and why a track can't be bought yet).
import { describe, expect, it } from 'vitest';
import { GameState } from '../src/state/GameState.js';
import { DEFENSE_TYPES, HERO_TYPES, maxLevel } from '../src/logic/buildings.js';
import { overdriveTracks, overdriveTrack, overdriveBuilding, overdriveCost } from '../src/logic/overdrive.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';
import { addBuilding, seededRng } from './helpers.js';
import { maxTierOf } from '../src/abilityConfig.js';
import { CONFIG } from '../src/config.js';

function village() {
  const m = new Map();
  const storage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const g = new GameState({ storage, rng: seededRng(7) });
  g.startNew(); g.townHall.level = 20;
  g.tutorialStep = TUTORIAL_DONE_STEP; g.tutorialDone = true;
  g.decor = []; g.tipsOff = true; g.gold = 0; g.researchPoints = 0;
  return g;
}

describe('Overdrive tracks in the RV Lab', () => {
  it('lists the 14 defense types, then the 4 heroes', () => {
    expect(overdriveTracks()).toEqual([...DEFENSE_TYPES, ...HERO_TYPES]);
    expect(overdriveTracks()).toHaveLength(18); // (v0.18: + Captain Case-O; v0.22: + the Sniper Tower; v0.23: + the Blade Tower)
  });

  it('shows nothing before the Final Siege is beaten', () => {
    const g = village();
    addBuilding(g, 'cannon', 10, 10, maxLevel('cannon'));
    expect(overdriveTrack(g, 'cannon')).toBeNull();
    g.finaleBeaten = true;
    expect(overdriveTrack(g, 'cannon')).not.toBeNull();
    expect(overdriveTrack(g, 'wall')).toBeNull();
  });

  it('buys through a standing copy and reports why a track cannot be bought', () => {
    const g = village(); g.finaleBeaten = true;
    const wrecked = addBuilding(g, 'cannon', 10, 10, 5), standing = addBuilding(g, 'cannon', 12, 10, 5);
    wrecked.destroyed = true;
    expect(overdriveBuilding(g, 'cannon')).toBe(standing);
    expect(overdriveTrack(g, 'cannon').reason).toBe('Finish its perks first'); // v0.24
    g.research = { ...g.research, cannon: Array(maxTierOf('cannon')).fill('a') };
    g.mastery = { ...g.mastery, cannon: CONFIG.merges.cannon.mastery.tiers.length };
    expect(overdriveTrack(g, 'cannon')).toMatchObject({ level: 0, cost: overdriveCost(1), reason: 'More resources needed', building: standing });
    // None built yet: its level and price still show.
    expect(overdriveTrack(g, 'ra')).toMatchObject({ level: 0, cost: overdriveCost(1), reason: 'Build one first', building: null });
    expect(overdriveTrack(g, 'queenAltar').reason).toBe('Build the altar first');
    const king = addBuilding(g, 'altar', 16, 16, 19);
    expect(overdriveTrack(g, 'altar')).toMatchObject({ reason: 'Needs hero level 20', building: king });
    g.gold = 50000; g.researchPoints = 1500;
    expect(overdriveTrack(g, 'cannon').reason).toBe('');
    expect(g.upgradeOverdrive(overdriveTrack(g, 'cannon').building.id, 0)).toBe(true);
    expect(overdriveTrack(g, 'cannon')).toMatchObject({ level: 1, cost: overdriveCost(2) });
    expect([wrecked.overdrive, standing.overdrive]).toEqual([1, 1]);
  });
});
