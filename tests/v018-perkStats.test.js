// v0.18 (Brady): the Research and Upgrade windows' bars are the building's own stats, standard per category, with the
// perk's or the next level's gain, plus in Research the perk's own number. Never Shakes, Bitcoin or path tier counts.
import { describe, it, expect } from 'vitest';
import { ABILITIES, PATH_KEYS } from '../src/abilityConfig.js';
import { CONFIG } from '../src/config.js';
import { GameState } from '../src/state/GameState.js';
import { perkBars, masteryBars, upgradeBars, trimBars, statCategory, OWN_STATS } from '../src/logic/perkStats.js';
import { maxLevel, DEFENSE_TYPES, HERO_TYPES } from '../src/logic/buildings.js';

const STANDARD = {
  defense: ['Hit points', 'Range'],
  hero: ['Hit points', 'Damage', 'Attack speed', 'Range'],
  economy: ['Hit points'],
  village: ['Hit points']
};

function barsFor(gs, type, path, tier) {
  gs.research = { ...(gs.research || {}), [type]: Array(tier - 1).fill(path) };
  return perkBars(gs, { id: 't', type, level: Math.min(5, maxLevel(type)), col: 0, row: 0, picks: [] }, path);
}

describe('Research window stat bars', () => {
  const gs = new GameState();
  if (gs.startNew) gs.startNew();

  it('sorts buildings into the four categories', () => {
    expect(statCategory('cannon')).toBe('defense');
    expect(statCategory('altar')).toBe('hero');
    expect(statCategory('caseoAltar')).toBe('hero');
    expect(statCategory('mine')).toBe('economy');
    expect(statCategory('townHall')).toBe('village');
  });

  it('every tier of every tree shows its category\'s standard stats, with real numbers, and no prices or tier counts', () => {
    for (const type of Object.keys(ABILITIES)) {
      const want = STANDARD[statCategory(type)].map((l) => (type === 'mousetrap' && l === 'Range' ? 'Trap radius' : l)); // (a trap's reach)
      for (const path of PATH_KEYS) {
        for (let tier = 1; tier <= 5; tier++) {
          const bars = barsFor(gs, type, path, tier);
          const labels = bars.map((b) => b.label);
          for (const w of want) expect(labels, `${type}.${path}${tier}`).toContain(w);
          if (statCategory(type) === 'defense' && type !== 'flock') expect(labels.some((l) => /damage/i.test(l)), type).toBe(true);
          for (const b of bars) {
            expect([b.value, b.next, b.max].every(Number.isFinite), `${type}.${path}${tier} ${b.label}`).toBe(true);
            expect(b.label).not.toMatch(/^(Shakes|Bitcoin|Mastery tiers|Path [ABC] tiers)$|[()]/);
          }
        }
      }
    }
  });

  it('shows the perk\'s own number, and lower-is-better stats as cuts', () => {
    const find = (bars, label) => bars.find((b) => b.label === label);
    expect(find(barsFor(gs, 'mine', 'c', 2), 'Damage reflected')).toMatchObject({ value: 0, next: 40 });
    expect(find(barsFor(gs, 'house', 'a', 2), 'Gnomes').next - find(barsFor(gs, 'house', 'a', 2), 'Gnomes').value).toBe(1);
    expect(find(barsFor(gs, 'altar', 'b', 4), 'Damage taken')).toMatchObject({ value: 100, next: 75, lowerIsBetter: true });
    expect(find(barsFor(gs, 'fuelStation', 'c', 1), 'Cheaper brews')).toMatchObject({ value: 0, next: 15 });
    expect(find(barsFor(gs, 'dj', 'a', 1), 'Smaller meter')).toMatchObject({ value: 0, next: 25 });
  });

  it('Mastery shows the merged building\'s stats and the tier\'s own number', () => {
    for (const type of Object.keys(CONFIG.merges || {})) {
      const bars = masteryBars(gs, { id: 'm', type, level: 1, col: 0, row: 0, picks: [] }, 1);
      expect(bars[0].label).toBe('Hit points');
      for (const b of bars) expect([b.value, b.next].every(Number.isFinite)).toBe(true);
    }
    const roll = masteryBars(gs, { id: 'm', type: 'cannon', level: 1, col: 0, row: 0, picks: [] }, 1).find((b) => b.label === 'Roll distance');
    expect(roll).toMatchObject({ value: 0, next: 2 });
  });

  it('every own-number label names a real perk key and follows the writing rules', () => {
    const keys = new Set();
    for (const tree of Object.values(ABILITIES)) for (const p of PATH_KEYS) for (const t of tree[p]?.tiers || []) Object.keys(t.fx || {}).forEach((k) => keys.add(k));
    for (const M of Object.values(CONFIG.merges || {})) for (const t of [...M.mastery.tiers, ...(M.mastery.pathB?.tiers || [])]) Object.keys(t.fx || {}).forEach((k) => keys.add(k)); // (v0.19: both Mastery paths)
    for (const [key, [label]] of Object.entries(OWN_STATS)) {
      expect(keys.has(key), key).toBe(true);
      expect(label).not.toMatch(/[()]|gold/i);
      expect(label.length).toBeLessThanOrEqual(32);
    }
  });

  it('the Upgrade window shows the same standard stats, now and at the next level, out of the top level', () => {
    const types = [...DEFENSE_TYPES, ...HERO_TYPES, 'mine', 'storage', 'house', 'dj', 'shakeCollector', 'shakeStorage', 'townHall', 'rvlab', 'fuelStation', 'bell'];
    for (const type of types) {
      const bars = upgradeBars(gs, { id: 'u', type, level: 1, col: 0, row: 0, picks: [] }, 1, 2);
      const labels = bars.map((b) => b.label);
      const want = STANDARD[statCategory(type)].map((l) => (type === 'mousetrap' && l === 'Range' ? 'Trap radius' : l));
      for (const w of want) expect(labels, type).toContain(w);
      for (const b of bars) {
        expect([b.value, b.next, b.max].every(Number.isFinite), `${type} ${b.label}`).toBe(true);
        expect(b.max, `${type} ${b.label}`).toBeGreaterThanOrEqual(Math.max(b.value, b.next));
      }
      expect(bars.some((b) => b.changed), `${type} gains something`).toBe(true);
    }
    // The hall keeps its order: what it holds, then hit points and income.
    expect(upgradeBars(gs, { id: 'h', type: 'townHall', level: 1 }, 1, 2).map((b) => b.label))
      .toEqual(['Bitcoin capacity', 'Shake capacity', 'Hit points', 'Bitcoin income', 'Shake income']);
    // The Village Bell's ruin: Level 1's numbers with no gain.
    const ruin = upgradeBars(gs, { id: 'r', type: 'bell', level: 0 }, 0, 1).find((b) => b.label === 'Ring boost');
    expect(ruin.value).toBe(ruin.next);
  });

  it('trimming drops a stat that does not change first, never the first bar', () => {
    const bars = [{ label: 'A', changed: false }, { label: 'B', changed: true }, { label: 'C', changed: false }, { label: 'D', changed: true }];
    expect(trimBars(bars, 3).map((b) => b.label)).toEqual(['A', 'B', 'D']);
    expect(trimBars(bars, 2).map((b) => b.label)).toEqual(['A', 'B']);
  });
});
