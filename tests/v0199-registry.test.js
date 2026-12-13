// v0.19.9 (scalability audit, stage 2): content lists follow the config. A new enemy, defense or spell is a config
// entry (plus its assets and text); it joins ENEMY_KINDS, the wave queues, How to Play, BUILDING_TYPES / DEFENSE_TYPES
// or SPELL_KINDS on its own, and every entry the game ships is complete.
import { describe, it, expect, vi } from 'vitest';
import { orderedKeys } from '../src/logic/registry.js';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS } from '../src/logic/enemies.js';
import { QUEUE_ORDER } from '../src/logic/waves.js';
import { BUILDING_TYPES, DEFENSE_TYPES, ECONOMY_TYPES, WALL_TYPES, RESEARCH_TYPES, UTILITY_TYPES, SPELL_TYPES, HERO_TYPES } from '../src/logic/buildings.js';
import { SPELL_KINDS } from '../src/logic/spells.js';
import { ENEMY_DESCRIPTIONS } from '../src/enemyText.js';
import { allEnemyKinds, enemyCategoryOf, ENEMY_TABS } from '../src/howToPlayGrid.js';
import { ACHIEVEMENTS, ACHIEVEMENT_GROUPS } from '../src/logic/achievements.js';

describe('orderedKeys', () => {
  it('keeps the listed order, appends new keys, drops removed ones and duplicates', () => {
    expect(orderedKeys(['b', 'a', 'gone', 'a'], { a: 1, b: 1, c: 1 })).toEqual(['b', 'a', 'c']);
    expect(orderedKeys([], ['x', 'y'])).toEqual(['x', 'y']);
    expect(orderedKeys(['x'], [])).toEqual([]);
  });
});

describe('the shipped content is complete', () => {
  it('every enemy is in ENEMY_KINDS once, has a description and a How to Play tab', () => {
    const kinds = Object.keys(CONFIG.enemies);
    expect(new Set(ENEMY_KINDS).size).toBe(ENEMY_KINDS.length);
    expect([...ENEMY_KINDS].sort()).toEqual([...kinds].sort());
    const tabs = ENEMY_TABS.map((t) => t.key);
    for (const k of kinds) {
      expect(CONFIG.enemies[k].name, k).toBeTruthy();
      expect(ENEMY_DESCRIPTIONS[k], `${k} description`).toBeTruthy();
      expect(tabs, `${k} tab`).toContain(enemyCategoryOf(k));
    }
    expect([...allEnemyKinds()].sort()).toEqual([...kinds].sort());
  });

  it('every enemy a wave can queue is in the queue order; only troops other enemies drop are left out', () => {
    for (const k of ENEMY_KINDS) {
      expect(QUEUE_ORDER.includes(k), k).toBe(!CONFIG.enemies[k].droppedBy);
    }
  });

  it('every building type has exactly one category, and every defense is a building', () => {
    const cats = [DEFENSE_TYPES, ECONOMY_TYPES, WALL_TYPES, RESEARCH_TYPES, UTILITY_TYPES, SPELL_TYPES, HERO_TYPES];
    for (const t of BUILDING_TYPES) {
      const n = cats.filter((c) => c.includes(t)).length;
      expect(n, t).toBe(t === 'townHall' ? 0 : 1);
    }
    for (const t of Object.keys(CONFIG.defenses)) expect(BUILDING_TYPES, t).toContain(t);
    expect(new Set(BUILDING_TYPES).size).toBe(BUILDING_TYPES.length);
  });

  it('every spell in the config is brewable, once', () => {
    expect([...SPELL_KINDS].sort()).toEqual(Object.keys(CONFIG.fuelStation.spells).sort());
  });

  it('achievement ids are unique and every group has a tab', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of ACHIEVEMENTS) expect(ACHIEVEMENT_GROUPS.map((g) => g.key)).toContain(a.group);
  });
});

describe('the 101st enemy, a new defense and a new spell need only a config entry', () => {
  it('joins every list, the wave queues and How to Play', async () => {
    vi.resetModules();
    const { CONFIG: C } = await import('../src/config.js');
    const mocks = [];
    for (let i = 0; i < 100; i++) {
      const kind = `mock${i}`;
      C.enemies[kind] = { ...C.enemies.grunt, name: `Mock ${i}` };
      mocks.push(kind);
    }
    C.defenses.mockTower = { ...C.defenses.cannon, name: 'Mock Tower' };
    C.fuelStation.spells.mockSpell = { ...C.fuelStation.spells.rage, name: 'Mock Spell' };
    try {
      const enemies = await import('../src/logic/enemies.js');
      const waves = await import('../src/logic/waves.js');
      const buildings = await import('../src/logic/buildings.js');
      const spells = await import('../src/logic/spells.js');
      const grid = await import('../src/howToPlayGrid.js');
      for (const k of mocks) {
        expect(enemies.ENEMY_KINDS).toContain(k);
        expect(waves.QUEUE_ORDER).toContain(k);
        expect(grid.allEnemyKinds()).toContain(k);
        expect(grid.enemyCategoryOf(k)).toBe('ground');
      }
      // The old kinds keep their order (wave rounding and draws don't change); the new ones come after.
      expect(enemies.ENEMY_KINDS.slice(0, ENEMY_KINDS.length)).toEqual(ENEMY_KINDS);
      const queues = waves.buildSpawnQueues({ grunt: 4, mock99: 6 }, ['north', 'south']);
      const all = [...queues.north, ...queues.south];
      expect(all.filter((k) => k === 'mock99')).toHaveLength(6);
      expect(all.filter((k) => k === 'grunt')).toHaveLength(4);
      expect(buildings.DEFENSE_TYPES.at(-1)).toBe('mockTower');
      expect(buildings.BUILDING_TYPES).toContain('mockTower');
      expect(spells.SPELL_KINDS.at(-1)).toBe('mockSpell');
    } finally {
      for (const k of mocks) delete C.enemies[k];
      delete C.defenses.mockTower;
      delete C.fuelStation.spells.mockSpell;
      vi.resetModules();
    }
  });
});
