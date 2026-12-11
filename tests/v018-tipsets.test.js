// v0.18 (Brady): tips that come up together show as a set ("Tip 1 of 3"); the bubble's X closes the rest of the set,
// and later tips still come; the pause menu's Tips switch (saved on the device) turns them all off.
import { describe, it, expect } from 'vitest';
import { currentTip } from '../src/logic/tips.js';
import { loadTipsSetting, SAVE_KEYS } from '../src/logic/save.js';
import { GameState } from '../src/state/GameState.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
function village(storage = memoryStorage()) {
  const gs = new GameState({ storage });
  gs.startNew();
  gs.buildings[0].level = 3;
  gs.tutorialDone = true;
  gs.tutorialStep = 10;
  gs.labGuideStep = 99;
  return gs;
}

describe('tip sets (v0.18)', () => {
  it('counts the tips of a set: "Got it" moves on, a new set starts at 1', () => {
    const gs = village();
    gs.emit('researchPointsChanged', { added: 2 });
    gs.emit('restlessChanged', { restless: true });
    gs.emit('editModeChanged', { active: true });
    expect(currentTip(gs)).toMatchObject({ key: 'rp', index: 1, total: 3 });
    gs.dismissTip();
    expect(currentTip(gs)).toMatchObject({ key: 'restless', index: 2, total: 3 });
    gs.emit('hypeFull', {}); // one more joins the set on show
    expect(currentTip(gs)).toMatchObject({ index: 2, total: 4 });
    gs.dismissTip(); gs.dismissTip(); gs.dismissTip();
    expect(currentTip(gs)).toBeNull();
    gs.emit('buildingPlaced', { type: 'wall' });
    expect(currentTip(gs)).toMatchObject({ key: 'walls', index: 1, total: 1 });
  });

  it('the X closes the whole set (all seen), and tips that come up later still show', () => {
    const gs = village();
    gs.emit('researchPointsChanged', { added: 2 });
    gs.emit('restlessChanged', { restless: true });
    gs.closeTipSet();
    expect(currentTip(gs)).toBeNull();
    expect(gs.tipsSeen).toEqual(expect.arrayContaining(['rp', 'restless']));
    gs.emit('researchPointsChanged', { added: 2 }); // seen: not again
    expect(currentTip(gs)).toBeNull();
    gs.emit('editModeChanged', { active: true }); // a new one still comes
    expect(currentTip(gs)).toMatchObject({ key: 'layout', index: 1, total: 1 });
  });

  it('the Tips switch: off drops the waiting tips (not seen) and is saved on the device; on again, they come back', () => {
    const storage = memoryStorage();
    const gs = village(storage);
    expect(loadTipsSetting(storage)).toBe(true); // on by default
    gs.emit('researchPointsChanged', { added: 2 });
    gs.setTipsOn(false);
    expect(currentTip(gs)).toBeNull();
    expect(storage.getItem(SAVE_KEYS.tips)).toBe('0');
    expect(gs.tipsSeen).not.toContain('rp');
    gs.emit('restlessChanged', { restless: true });
    expect(currentTip(gs)).toBeNull();
    const again = village(storage); // a new session on this device: still off
    expect(again.tipsOff).toBe(true);
    gs.setTipsOn(true);
    expect(loadTipsSetting(storage)).toBe(true);
    gs.emit('researchPointsChanged', { added: 2 });
    expect(currentTip(gs).key).toBe('rp');
  });
});
