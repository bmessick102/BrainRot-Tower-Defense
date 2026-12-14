// v0.21: who stands on the main menu's plaza (logic/plazaCast.js).
import { describe, it, expect } from 'vitest';
import { plazaHeroes, metEnemies, nextEnemy, paradeGroup, paradeSpots, PARADE_MIN_KINDS, enemyTapSound, heroTapSound, CAST_TAP_SFX, ENEMY_TAP_DEFAULT, tapVolume, TAP_LEVEL } from '../src/logic/plazaCast.js';
import { TAP_LOUDNESS } from '../src/logic/tapLoudness.js';
import { AUDIO_FILES } from '../src/assetManifest.js';
import { HEROES } from '../src/heroList.js';
import { ENEMY_VOICE } from '../src/assetKeys.js';
import { CONFIG } from '../src/config.js';
import { enemyDebutWave } from '../src/enemyText.js';

describe('v0.21 menu plaza', () => {
  it('shows the heroes whose altar is built, in hero order, else the Brisket King', () => {
    expect(plazaHeroes([{ type: 'caseoAltar' }, { type: 'altar' }, { type: 'wall' }])).toEqual(['brisket', 'caseo']);
    expect(plazaHeroes([])).toEqual(['brisket']);
    expect(plazaHeroes(null)).toEqual(['brisket']);
  });

  it('parades the enemies met so far, at least the first few, never a troop another enemy brings', () => {
    expect(metEnemies(0)).toHaveLength(PARADE_MIN_KINDS);
    const met = metEnemies(60);
    for (const k of met) {
      expect(enemyDebutWave(k)).toBeLessThanOrEqual(60);
      expect(CONFIG.enemies[k].droppedBy).toBeFalsy();
    }
    expect(met.length).toBeGreaterThan(PARADE_MIN_KINDS);
  });

  it('teases the next enemy not yet in the parade, and nothing once all are met', () => {
    const n = nextEnemy(60);
    expect(n.wave).toBeGreaterThan(60);
    expect(metEnemies(60)).not.toContain(n.kind);
    expect(metEnemies(0)).not.toContain(nextEnemy(0).kind);
    expect(nextEnemy(100000)).toBeNull();
  });

  it('a new group avoids the last one when it can', () => {
    const kinds = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (let i = 0; i < 20; i++) {
      const g = paradeGroup(kinds, 4, ['a', 'b', 'c', 'd']);
      expect(new Set(g)).toEqual(new Set(['e', 'f', 'g', 'h']));
    }
    const small = paradeGroup(['a', 'b', 'c', 'd', 'e'], 4, ['a', 'b', 'c', 'd']);
    expect(small).toHaveLength(4);
    expect(small[0]).toBe('e');
    expect(new Set(small).size).toBe(4);
  });

  it('walkers spread over the ground slots and flyers hover in a row above them', () => {
    const slots = [{ x: 1, y: 10 }, { x: 2, y: 20 }, { x: 3, y: 30 }, { x: 4, y: 40 }];
    const air = { x0: 100, x1: 200, y: 5 }, isAir = (k) => k.startsWith('fly');
    const xs = (list) => list.filter((s) => !s.air).map((s) => s.x);
    expect(xs(paradeSpots(['a', 'b', 'c', 'd'], isAir, slots, air))).toEqual([1, 2, 3, 4]);
    expect(xs(paradeSpots(['a', 'b', 'c'], isAir, slots, air))).toEqual([1, 3, 4]);
    expect(xs(paradeSpots(['a', 'b'], isAir, slots, air))).toEqual([2, 4]);
    expect(xs(paradeSpots(['a'], isAir, slots, air))).toEqual([3]);
    const mixed = paradeSpots(['fly1', 'a', 'fly2', 'b'], isAir, slots, air);
    expect(mixed.map((s) => s.kind)).toEqual(['a', 'b', 'fly1', 'fly2']);
    expect(mixed.filter((s) => s.air)).toEqual([{ kind: 'fly1', air: true, x: 100, y: 5 }, { kind: 'fly2', air: true, x: 200, y: 5 }]);
    expect(paradeSpots(['fly1'], isAir, slots, air)).toEqual([{ kind: 'fly1', air: true, x: 150, y: 5 }]);
    const lifted = paradeSpots(['fly1', 'fly2', 'fly3'], isAir, slots, { ...air, lift: 3 });
    expect(lifted.map((s) => [s.x, s.y])).toEqual([[100, 5], [150, 2], [200, 5]]); // every other one higher
  });

  it('every menu character has a sound with a file: enemies, heroes and the title cast', () => {
    const files = new Set(AUDIO_FILES.map((f) => f.key));
    for (const kind of Object.keys(CONFIG.enemies)) expect(files.has(enemyTapSound(kind)), kind).toBe(true);
    for (const h of HEROES) expect(files.has(heroTapSound(h)), h.kind).toBe(true);
    for (const [who, s] of Object.entries(CAST_TAP_SFX)) for (const k of [s].flat()) expect(files.has(k), who).toBe(true);
    expect(enemyTapSound('grunt')).toBe(ENEMY_VOICE.grunt);
    expect(enemyTapSound('no-such-enemy')).toBe(ENEMY_TAP_DEFAULT);
  });

  it('every tap sound is measured and leveled to one loudness, peaks below the ceiling', () => {
    const keys = new Set([...Object.keys(CONFIG.enemies).map(enemyTapSound), ...HEROES.map(heroTapSound), ...Object.values(CAST_TAP_SFX).flat(), ENEMY_TAP_DEFAULT]);
    for (const key of keys) {
      expect(TAP_LOUDNESS[key], `${key}: run node scripts/tap-loudness.mjs`).toBeDefined();
      const [lufs, peak] = TAP_LOUDNESS[key], v = tapVolume(key), db = 20 * Math.log10(v);
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(TAP_LEVEL.maxGain);
      expect(peak + db).toBeLessThanOrEqual(TAP_LEVEL.peakDb + 0.05);
      expect(lufs + db).toBeLessThanOrEqual(TAP_LEVEL.lufs + 0.05); // never louder than the target (volumes are rounded)
    }
    expect(tapVolume('sfx_sixseven')).toBeLessThan(0.2); // the loudest clip comes way down
    expect(tapVolume('sfx_hero_select')).toBeGreaterThan(1.5); // the quietest comes up
  });
});
