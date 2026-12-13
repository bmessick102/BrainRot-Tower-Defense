// v0.19: Keys O Algo, the first ground swarm (Brady): packs of walking keys whose Key Ring cuts the damage they take
// while enough of them stay close (specialEnemies.js stepKeyRings, combat.js damageEnemy).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS } from '../src/logic/enemies.js';
import { damageEnemy } from '../src/logic/combat.js';
import { stepKeyRings } from '../src/logic/specialEnemies.js';
import { nextWaveComposition } from '../src/logic/waves.js';
import { enemyAbility, enemyDebutWave, enemyCategory, ENEMY_DESCRIPTIONS, ENEMY_CATEGORIES } from '../src/enemyText.js';
import { IMAGE_FILES, AUDIO_FILES } from '../src/assetManifest.js';
import { makeStateWithTownHall, addEnemy } from './helpers.js';

const K = CONFIG.enemies.keys;

describe('Keys O Algo', () => {
  it('is a ground swarm from wave 21 in packs of 5 to 7, with its pictures and pack sound', () => {
    expect(ENEMY_KINDS).toContain('keys');
    expect(K).toMatchObject({ name: 'Keys O Algo', type: 'ground', space: 1, fromWave: 21, pack: { min: 5, max: 7 } });
    expect(K.ring).toEqual({ radius: 2, links: 3, reduction: 0.4 });
    const images = new Set(IMAGE_FILES.map((f) => f.key));
    for (const k of ['enemy_keys', 'enemy_keys_attack', 'enemy_keys_death']) expect(images.has(k)).toBe(true);
    expect(AUDIO_FILES.some((f) => f.key === 'sfx_keys_pack')).toBe(true);
  });

  it('has a How to Play profile: Ground, its debut wave, its text and the Key Ring line', () => {
    expect(enemyDebutWave('keys')).toBe(21);
    expect(enemyCategory('keys')).toBe('ground');
    expect(ENEMY_CATEGORIES.find((c) => c.key === 'ground').kinds).toContain('keys');
    expect(ENEMY_DESCRIPTIONS.keys).toMatch(/Key Ring/);
    const a = enemyAbility('keys');
    expect(a.name).toBe('Key Ring');
    expect(a.text).toBe('With 3 other keys within 2 tiles, it takes 40% less damage.');
  });

  it('links keys with 3 or more others close by; a straggler stays unlinked', () => {
    const s = makeStateWithTownHall({}, 10);
    const pack = [0, 1, 2, 3].map((i) => addEnemy(s, 'keys', 10 + i * 0.5, 10));
    const lone = addEnemy(s, 'keys', 20, 20);
    stepKeyRings(s);
    for (const e of pack) { expect(e.ringed).toBe(true); expect(e.ringLinks).toHaveLength(3); }
    expect(lone.ringed).toBe(false);
    expect(s.events.filter((ev) => ev.name === 'keyRing')).toHaveLength(4);
    // Spread out (or picked down to three), the ring breaks; the link sound doesn't play again for the same key.
    pack[3].alive = false;
    stepKeyRings(s);
    expect(pack.slice(0, 3).every((e) => !e.ringed)).toBe(true);
    pack[3].alive = true;
    stepKeyRings(s);
    expect(s.events.filter((ev) => ev.name === 'keyRing')).toHaveLength(4);
  });

  it('a linked key takes 40% less damage, shown as armor; an unlinked one takes it all', () => {
    const s = makeStateWithTownHall({}, 10);
    const pack = [0, 1, 2, 3].map((i) => addEnemy(s, 'keys', 10 + i * 0.5, 10, { hp: 500, maxHp: 500 }));
    const lone = addEnemy(s, 'keys', 20, 20, { hp: 500, maxHp: 500 });
    stepKeyRings(s);
    damageEnemy(s, pack[0], 100);
    damageEnemy(s, lone, 100);
    expect(pack[0].hp).toBeCloseTo(440, 6);
    expect(lone.hp).toBe(400);
    const hits = s.events.filter((ev) => ev.name === 'enemyHit');
    expect(hits[0].data).toMatchObject({ kind: 'keys', source: 'armor' });
    expect(hits[1].data.source).toBeFalsy();
  });

  it('comes in whole packs from wave 21, never before', () => {
    const at = (n) => nextWaveComposition(makeStateWithTownHall({ wavesCleared: n - 1 }, 15));
    expect(at(19).keys || 0).toBe(0);
    expect(at(21).keys).toBeGreaterThanOrEqual(K.pack.min); // (its debut wave)
    for (const n of [21, 22, 35, 60]) {
      const c = at(n);
      if (!c.keys) continue; // (a themed wave may leave them out)
      expect(c.packSizes.keys.reduce((a, b) => a + b, 0)).toBe(c.keys);
      for (const size of c.packSizes.keys) expect(size >= K.pack.min && size <= K.pack.max).toBe(true);
    }
  });
});
