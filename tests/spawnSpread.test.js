// v0.12.5: many-sided waves spawn more slowly per entrance, and their entrances open one at a time.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { triggerWave, stepWaveSpawning, spawnGap, spawnTiming, startingEntrances } from '../src/logic/waves.js';
import { makeStateWithTownHall } from './helpers.js';

const S = CONFIG.rules.spawnSpread;

describe('spawn spread', () => {
  it('each entrance spawns a little more slowly the more entrances are open (v0.15: halfway back from v0.12.5)', () => {
    // Halfway, in seconds per spawn, between the flat 0.8 s before v0.12.5 and v0.12.5's 0.8 + 0.2 per extra entrance.
    for (const [open, before, v0125] of [[1, 0.8, 0.8], [2, 0.8, 1], [4, 0.8, 1.4], [8, 0.8, 2.2]]) {
      expect(spawnGap(open)).toBeCloseTo((before + v0125) / 2);
    }
  });

  it('a wave starts from one entrance (two from 5 or more)', () => {
    expect(startingEntrances(1)).toBe(1);
    expect(startingEntrances(3)).toBe(1);
    expect(startingEntrances(S.startTwoFrom)).toBe(2);
    expect(startingEntrances(7)).toBe(2);
  });

  it('only the open entrances spawn, and the next one joins every few seconds', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, wavesCleared: 60 }, 13);
    triggerWave(s, 0);
    const w = s.wave;
    expect(w.paths.length).toBeGreaterThan(2);
    // Make every entrance's queue long so none runs out early.
    for (const p of w.paths) w.queues[p] = Array(200).fill('grunt');
    stepWaveSpawning(s, 0.01);
    const start = startingEntrances(w.paths.length);
    expect(w.open).toBe(start);
    const sides = () => new Set(s.events.filter((e) => e.name === 'enemySpawned').map((e) => e.data.path)).size;
    expect(sides()).toBe(start);
    for (let t = 0; t < S.every - 0.5; t += 0.1) stepWaveSpawning(s, 0.1);
    expect(w.open).toBe(start);
    for (let t = 0; t < 1; t += 0.1) stepWaveSpawning(s, 0.1);
    expect(w.open).toBe(start + 1);
    // (v0.22.3: one spawn gap, whatever the wave's crowd-cap pack: packed enemies come proportionally further apart)
    const gap = spawnTiming(start + 1, w.paths.length, w.number).gap * (w.spawnPack || w.pack || 1);
    for (let t = 0; t < Math.max(2, gap + 0.5); t += 0.1) stepWaveSpawning(s, 0.1);
    expect(sides()).toBe(start + 1);
  });

  it('v0.17: a wave from few entrances spawns faster, in groups, at least minRate a second in total', () => {
    const late = S.minRateFrom + 10;
    // One entrance: groups of 3, a little more often than the old 1 every 0.8 s; the total meets minRate.
    const one = spawnTiming(1, 1, late);
    expect(one.group).toBe(3);
    expect(one.group / one.gap).toBeCloseTo(S.minRate);
    expect(one.group / one.gap).toBeGreaterThan(2.5 / spawnGap(1));
    // Two entrances: each sends half the minimum.
    const two = spawnTiming(2, 2, late);
    expect((2 * two.group) / two.gap).toBeCloseTo(S.minRate);
    // Four or more entrances already send more than minRate: unchanged.
    for (const n of [4, 8]) expect(spawnTiming(n, n, late)).toEqual({ group: 1, gap: spawnGap(n) });
    // The first waves stay a single file.
    expect(spawnTiming(1, 1, S.minRateFrom - 1)).toEqual({ group: 1, gap: spawnGap(1) });
  });

  it('v0.17: a one-entrance wave sends its group at once, and the crowd-cap pack still stretches the gap', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, wavesCleared: 60 }, 13);
    triggerWave(s, 0);
    const w = s.wave;
    w.paths = [w.paths[0]];
    w.queues = { [w.paths[0]]: Array(30).fill('grunt') };
    w.pack = 2;
    const t = spawnTiming(1, 1, w.number);
    stepWaveSpawning(s, 0.01);
    expect(s.enemies.length).toBe(t.group);
    stepWaveSpawning(s, t.gap * 2 - 0.05); // not yet: the gap is twice as long at pack 2
    expect(s.enemies.length).toBe(t.group);
    stepWaveSpawning(s, 0.1);
    expect(s.enemies.length).toBe(2 * t.group);
  });

  it("an entrance that runs out doesn't hold the next one back", () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, wavesCleared: 60 }, 13);
    triggerWave(s, 0);
    const w = s.wave;
    for (const p of w.paths) w.queues[p] = [];
    w.queues[w.paths[w.paths.length - 1]] = ['grunt'];
    for (let t = 0; t < 1; t += 0.1) stepWaveSpawning(s, 0.1);
    expect(s.enemies.length).toBe(1); // the last entrance opened early and sent its enemy
  });
});
