// v0.24: a spell used up mid-wave keeps its slot (grey, 0) until the wave ends, so the slots after it never move.
import { describe, it, expect } from 'vitest';
import { hotbarSlots } from '../src/logic/hotbar.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

describe('hotbar spell slots', () => {
  it('stay in place when used up during a wave, and go when it ends', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, fuelGuide: 99 }, 10);
    addBuilding(s, 'fuelStation', 5, 5, 10);
    s.spells = ['rage', 'heal'];
    s.wave.phase = 'active';
    const ids = () => hotbarSlots(s).filter((x) => x.type === 'spell').map((x) => x.id);
    expect(ids()).toEqual(['spell:rage', 'spell:heal']);
    s.spells = ['heal']; // Rage cast
    expect(ids()).toEqual(['spell:rage', 'spell:heal']);
    const rage = hotbarSlots(s).find((x) => x.id === 'spell:rage');
    expect(rage).toMatchObject({ count: 0, ready: false, empty: true });
    s.wave.phase = 'idle';
    expect(ids()).toEqual(['spell:heal']);
  });
});
