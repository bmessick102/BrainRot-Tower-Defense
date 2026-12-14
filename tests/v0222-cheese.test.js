// v0.22.2: Tim Cheese, the Trap Saboteur (src/logic/cheese.js).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { stepTraps, springTrap, resetTraps } from '../src/logic/traps.js';
import { stepEnemy } from '../src/logic/enemies.js';
import { enemyDebutWave, enemyCategory, enemyAbility, ENEMY_DESCRIPTIONS } from '../src/enemyText.js';
import { disruptEnemy } from '../src/logic/railShot.js';
import { metEnemies } from '../src/logic/plazaCast.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

const C = CONFIG.enemies.cheese;
const attack = () => { const s = makeStateWithTownHall({}, 8); s.wave.phase = 'active'; return s; };
const tim = (s, x, y) => addEnemy(s, 'cheese', x, y, { hp: C.hp, maxHp: C.hp });
const run = (s, seconds) => { for (let i = 0; i < seconds / 0.05; i++) { for (const e of s.enemies) stepEnemy(s, e, 0.05); stepTraps(s, 0.05); } };

describe('Tim Cheese', () => {
  it('a melee ground Trap Saboteur from wave 26, in How to Play\'s Special tab with his Cheese Heist', () => {
    expect(C).toMatchObject({ name: 'Tim Cheese', role: 'Trap Saboteur', type: 'ground', trapProof: true });
    expect(C.attackRange).toBeLessThanOrEqual(0.5);
    expect(enemyDebutWave('cheese')).toBe(26);
    expect(enemyCategory('cheese')).toBe('ground');
    expect(enemyAbility('cheese')).toMatchObject({ name: 'Cheese Heist', icon: 'ui_enemy_ability_cheese' });
    expect(ENEMY_DESCRIPTIONS.cheese).toMatch(/Mousetrap/);
    expect(metEnemies(26)).toContain('cheese'); // (he joins the menu's parade once a village reaches wave 26)
    expect(metEnemies(25)).not.toContain('cheese');
  });

  it('walks to the nearest set Mousetrap and steals its cheese: sprung and defused, nobody caught', () => {
    const s = attack();
    const trap = addBuilding(s, 'mousetrap', 9, 16); // center (9.5, 16.5)
    const t = tim(s, 6.5, 16.5), grunt = addEnemy(s, 'grunt', 9.6, 17.4, { hp: 500, maxHp: 500 });
    run(s, 4);
    expect(trap.sprung).toBe(true);
    expect(trap.defused).toBe(true);
    expect(s.events.some((e) => e.name === 'trapDefused' && e.data.id === trap.id)).toBe(true);
    expect(s.events.some((e) => e.name === 'trapSprung')).toBe(false); // no snap: the grunt beside it was never caught
    expect(grunt.hp).toBe(500);
    expect(t.hp).toBe(C.hp);
    resetTraps(s);
    expect(trap.sprung || trap.defused).toBe(false); // set again after the wave
  });

  it('is trap-proof: standing on a trap doesn\'t spring it, and another enemy\'s snap doesn\'t hold him', () => {
    const s = attack();
    const trap = addBuilding(s, 'mousetrap', 9, 16);
    const t = tim(s, 9.5, 16.5);
    stepTraps(s, 0.05);
    expect(trap.sprung).toBeFalsy();
    springTrap(s, trap);
    expect(t.held || 0).toBe(0);
    expect(t.hp).toBe(C.hp);
  });

  it('Business Partners: faster near John Pork; a Disrupted Tim Cheese loses it', () => {
    const s = attack();
    const t = tim(s, 10, 10);
    run(s, 0.05);
    expect(t.speedBoost).toBe(1);
    addEnemy(s, 'pork', 12, 10, { hp: 1e6, maxHp: 1e6 });
    run(s, 0.05);
    expect(t.speedBoost).toBeCloseTo(1 + C.partner.speedPct / 100);
    disruptEnemy(s, t, 5);
    expect(t.speedBoost).toBe(1);
  });
});
