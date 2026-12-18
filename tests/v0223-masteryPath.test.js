// v0.22.3 (Brady): Mastery waited for the type's perk path to be finished. v0.24.1 (Brady): it no longer does; each
// tier needs its RV Lab level (6-10) instead. Mastery a village already owns stays.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { checkMastery, mergeBuildings, masteryLevel, basePathDone, basePathReason } from '../src/logic/merge.js';
import { maxLevel } from '../src/logic/buildings.js';
import { GameState } from '../src/state/GameState.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const village = (research = {}) => {
  const s = makeStateWithTownHall({ gold: 5000000, researchPoints: 20000, research, tutorialDone: true, tutorialStep: 99 }, 15);
  addBuilding(s, 'rvlab', 21, 11, 10);
  return s;
};
const mergedSniper = (s) => {
  const a = addBuilding(s, 'sniper', 13, 15, maxLevel('sniper')), b = addBuilding(s, 'sniper', 21, 15, maxLevel('sniper'));
  mergeBuildings(s, a.id, b.id);
  return a;
};

describe('Mastery no longer waits for a finished perk path (v0.24.1)', () => {
  it('a merged type can research Mastery with no path, a part path or a whole one', () => {
    const s = village();
    mergedSniper(s);
    expect(basePathDone(s, 'sniper')).toBe(false);
    expect(checkMastery(s, 'sniper')).toMatchObject({ ok: true, tier: 1 });
    s.mastery = { sniper: 1 };
    s.research.sniper = ['c', 'c', 'c'];
    expect(basePathReason(s, 'sniper')).toBe('Finish Path C first'); // (the helper still answers; nothing asks it now)
    expect(checkMastery(s, 'sniper')).toMatchObject({ ok: true, tier: 2 });
  });

  it('a merge comes first: without a merged building it still says so', () => {
    const s = village({ sniper: ['a', 'a', 'a', 'a', 'a'] });
    expect(checkMastery(s, 'sniper').reason).toBe(`Needs a ${CONFIG.merges.sniper.name}: merge two at Level ${maxLevel('sniper')}`);
  });

  it('Mastery a village owns stays through a path reset, and the next tier is still open', () => {
    const gs = new GameState({ storage: null });
    Object.assign(gs, village({ sniper: ['a', 'a', 'a', 'a', 'a'] }), { emit: GameState.prototype.emit, listeners: new Map() });
    const a = mergedSniper(gs);
    expect(gs.researchMastery('sniper').ok).toBe(true);
    expect(gs.respecPath('sniper').ok).toBe(true);
    expect(masteryLevel(gs, 'sniper')).toBe(1);
    expect(a.mastery).toBe(1);
    expect(gs.researchMastery('sniper').ok).toBe(true);
  });
});
