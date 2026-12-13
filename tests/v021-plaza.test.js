// v0.21: who stands on the main menu's plaza (logic/plazaCast.js).
import { describe, it, expect } from 'vitest';
import { plazaHeroes, metEnemies, nextEnemy, paradeGroup, PARADE_MIN_KINDS } from '../src/logic/plazaCast.js';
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
});
