// v0.18 round 7 (Brady): no building hangs off its tile, in the village or the windows' grass tile (artFit.js, the
// per-picture lifts measured by scripts/measure-footprints.mjs), and every enemy has 25% more health.
import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import { ART_LIFT } from '../src/artFootprints.js';
import { fitBottom, MAP_SLOPE } from '../src/objects/artFit.js';
import { CONFIG } from '../src/config.js';
import { nextWaveComposition, triggerWave } from '../src/logic/waves.js';
import { waveToughness } from '../src/logic/spells.js';
import { makeStateWithTownHall } from './helpers.js';

describe('building pictures fit their tile', () => {
  it('every building picture has been measured (run npm run measure-footprints after adding art)', () => {
    const files = fs.readdirSync('public/assets/images/buildings').filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, ''));
    expect(files.length).toBeGreaterThan(100);
    for (const k of files) {
      expect(ART_LIFT[k], k).toBeDefined();
      expect(ART_LIFT[k][0], k).toBeLessThanOrEqual(0);
      expect(ART_LIFT[k][1], k).toBeLessThanOrEqual(ART_LIFT[k][0]); // the map's steeper tiles need at least as much
    }
  });

  it('lifts the RV Lab until its slab is on the tile, and leaves a picture that already fits alone', () => {
    const halfW = 100, w = 180, centerY = 0, usual = centerY + w / 4;
    const rv = fitBottom('bld_rvlab_lv5', w, centerY, halfW, usual);
    expect(rv).toBeLessThan(usual);
    expect(rv).toBeCloseTo(halfW / 2 + w * ART_LIFT.bld_rvlab_lv5[0], 5);
    expect(fitBottom('bld_rvlab_lv5', w, centerY, halfW, usual, true)).toBeCloseTo(halfW * MAP_SLOPE + w * ART_LIFT.bld_rvlab_lv5[1], 5);
    // A narrow picture far from the tile's edges keeps its spot.
    expect(fitBottom('bld_rvlab_lv5', 60, centerY, halfW, 15)).toBe(15);
    expect(fitBottom('no_such_picture', w, centerY, halfW, usual)).toBe(usual);
  });
});

describe('tougher enemies', () => {
  it('every wave\'s enemies have rules.enemyHealth (25%) more health; spells don\'t grow with it', () => {
    expect(CONFIG.rules.enemyHealth).toBe(1.25);
    const s = makeStateWithTownHall({}, 10);
    const comp = nextWaveComposition(s);
    triggerWave(s);
    expect(s.wave.hpMultiplier).toBeCloseTo(comp.hpMultiplier * 1.25, 2);
    expect(waveToughness(s)).toBeCloseTo(Math.max(1, s.wave.hpMultiplier / 1.25), 5);
  });
});
