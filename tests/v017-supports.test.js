// v0.17 supports: Steve (CONFIG.enemies.steve.levelUp, src/logic/levelUp.js) levels up the enemies around him, and the
// Rizzler (CONFIG.enemies.rizzler.dazzle, src/logic/dazzle.js) dazzles the defense he throws cookies at, so it shoots
// the village's other defenses for a while at reduced damage.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS, enemyLevel } from '../src/logic/enemies.js';
import { levelUpEnemy, levelUpFactor, stepLevelUp } from '../src/logic/levelUp.js';
import { canDazzle, dazzleBuilding, stepDazzleAbility, stepDazzled, dazzledShotDamage, dazzledInterval } from '../src/logic/dazzle.js';
import { damageBuilding, stepDefenses } from '../src/logic/combat.js';
import { enrageFactor } from '../src/logic/enrage.js';
import { checkWaveCleared } from '../src/logic/waves.js';
import { levelStats } from '../src/logic/buildings.js';
import { towerFireInterval, towerDamageMult, syncAbilityPicks } from '../src/logic/abilities.js';
import { typeConfig } from '../src/logic/buildings.js';
import { EFFECT_COLORS, buildingEffects, topEffect } from '../src/effectColors.js';
import { enemyCategory, enemyAbility, ENEMY_DESCRIPTIONS } from '../src/enemyText.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

const E = CONFIG.enemies;
const L = E.steve.levelUp, D = E.rizzler.dazzle;
function village() {
  const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10 }, 15);
  s.events = [];
  s.emit = (name, data) => s.events.push({ name, data });
  return s;
}

describe('the two supports (config)', () => {
  it('are fragile for their Space (supports, not tanks): less health per Space than Bobrini Cocosini', () => {
    const perSpace = (k) => E[k].hp / E[k].space;
    for (const k of ['steve', 'rizzler']) {
      expect(ENEMY_KINDS).toContain(k);
      expect(perSpace(k)).toBeLessThan(perSpace('bobrini'));
      expect(CONFIG.waveThemes.headlinerCap.kinds).toContain(k); // a theme never floods a wave with them
    }
    expect(E.steve).toMatchObject({ type: 'ground', fromWave: 42, hp: 320, space: 3, attackRange: 0.5 });
    expect(E.rizzler).toMatchObject({ type: 'ranged', shot: 'cookie', fromWave: 45, hp: 280, space: 3, attackRange: 5.5 });
    expect(CONFIG.projectiles.cookie.speed).toBeGreaterThan(0);
  });

  it('How to Play: both on the Ground tab, with a description and an ability line from the config', () => {
    for (const k of ['steve', 'rizzler']) {
      expect(enemyCategory(k)).toBe('ground');
      expect(ENEMY_DESCRIPTIONS[k].length).toBeGreaterThan(40);
    }
    expect(enemyAbility('steve').text).toContain(`Every ${L.every} s`);
    expect(enemyAbility('rizzler').text).toContain(`${Math.round(D.damageMult * 100)}% damage`);
  });
});

describe('Steve: Level Up!', () => {
  it('each level adds health (healed by the same amount), damage and speed, up to maxLevel', () => {
    const s = village();
    const g = addEnemy(s, 'grunt', 10, 10, { hp: 50, maxHp: 100 });
    expect(levelUpEnemy(g)).toBe(true);
    expect(g.maxHp).toBe(Math.round(100 * (1 + L.hpPer)));
    expect(g.hp).toBe(50 + (g.maxHp - 100)); // the added health is healed, the damage it took stays
    expect(levelUpFactor(g)).toEqual({ damage: 1 + L.damagePer, speed: 1 + L.speedPer });
    for (let i = 1; i < L.maxLevel; i++) levelUpEnemy(g);
    expect(levelUpEnemy(g)).toBe(false); // capped
    expect(g.boosts).toBe(L.maxLevel);
    expect(g.maxHp).toBe(Math.round(100 * (1 + L.maxLevel * L.hpPer))); // from its health before any level
  });

  it('enrageFactor (every attack and step) carries the levels', () => {
    const s = village();
    const g = addEnemy(s, 'grunt', 10, 10);
    const before = enrageFactor(s, g);
    levelUpEnemy(g); levelUpEnemy(g);
    const after = enrageFactor(s, g);
    expect(after.damage / before.damage).toBeCloseTo(1 + 2 * L.damagePer, 9);
    expect(after.speed / before.speed).toBeCloseTo(1 + 2 * L.speedPer, 9);
  });

  it('bosses never level up; the health bar level adds the levels', () => {
    const s = village();
    const car = addEnemy(s, 'babycar', 10, 10, { hp: E.babycar.hp, maxHp: E.babycar.hp });
    expect(levelUpEnemy(car)).toBe(false);
    const g = addEnemy(s, 'grunt', 10, 10, { hp: E.grunt.hp * 3, maxHp: E.grunt.hp * 3 });
    expect(enemyLevel(g)).toBe(3);
    levelUpEnemy(g);
    expect(enemyLevel(g)).toBe(4);
  });

  it('his shout levels every enemy within the radius, himself too, on his timer', () => {
    const s = village();
    const steve = addEnemy(s, 'steve', 10, 10, { hp: E.steve.hp, maxHp: E.steve.hp });
    const near = addEnemy(s, 'grunt', 10 + L.radius - 0.5, 10);
    const far = addEnemy(s, 'grunt', 10 + L.radius + 1, 10);
    stepLevelUp(s, steve, E.steve, L.firstMin - 0.01);
    expect(near.boosts || 0).toBe(0); // not before firstMin
    stepLevelUp(s, steve, E.steve, L.firstMax - L.firstMin + 0.02);
    expect(steve.boosts).toBe(1);
    expect(near.boosts).toBe(1);
    expect(far.boosts || 0).toBe(0);
    expect(steve.abilityPoseT).toBe(L.poseSeconds);
    const ev = s.events.find((x) => x.name === 'enemyLevelUp');
    expect(ev.data.ids.sort()).toEqual([steve.id, near.id].sort());
    stepLevelUp(s, steve, E.steve, L.every);
    expect(near.boosts).toBe(2); // again every `every` s
  });
});

describe('Rizzler: Dazzle', () => {
  it('only standing defenses can be dazzled: never traps, walls, mines or rubble', () => {
    const s = village();
    expect(canDazzle(addBuilding(s, 'cannon', 22, 20, 5))).toBe(true);
    expect(canDazzle(addBuilding(s, 'mousetrap', 30, 30, 1))).toBe(false);
    expect(canDazzle(addBuilding(s, 'wall', 32, 32, 1))).toBe(false);
    expect(canDazzle(addBuilding(s, 'mine', 34, 30, 1))).toBe(false);
    const down = addBuilding(s, 'archer', 26, 26, 3);
    down.destroyed = true;
    expect(canDazzle(down)).toBe(false);
  });

  it('dazzles the defense he is throwing at once his timer runs out while attacking (a non-defense target: he waits)', () => {
    const s = village();
    const mine = addBuilding(s, 'mine', 34, 30, 1);
    const cannon = addBuilding(s, 'cannon', 22, 20, 5);
    const r = addEnemy(s, 'rizzler', 30, 30, { attacking: false });
    stepDazzleAbility(s, r, E.rizzler, 30);
    expect(r.dazzleNext).toBeUndefined(); // the timer only runs while he attacks
    r.attacking = true; r.targetId = mine.id;
    stepDazzleAbility(s, r, E.rizzler, D.firstMax + 1);
    expect(mine.dazzleT || 0).toBe(0); // a Mine: nothing, the dazzle waits
    r.targetId = cannon.id;
    stepDazzleAbility(s, r, E.rizzler, 0.01);
    expect(cannon.dazzleT).toBe(D.seconds);
    expect(r.dazzleNext).toBe(D.every);
    expect(r.abilityPoseT).toBe(D.poseSeconds);
    expect(s.events.some((x) => x.name === 'buildingDazzled' && x.data.id === cannon.id)).toBe(true);
  });

  it('a dazzled defense shoots the nearest other defense with its base attack x damageMult, once per base fire interval', () => {
    const s = village();
    const a = addBuilding(s, 'cannon', 22, 20, 5);
    const b = addBuilding(s, 'cannon', 25, 20, 5);
    dazzleBuilding(s, a, D.seconds);
    const hp0 = b.hp;
    stepDazzled(s, a, 0.01, damageBuilding);
    const want = levelStats('cannon', 5).damage * D.damageMult;
    expect(dazzledShotDamage(a)).toBeCloseTo(want, 9);
    expect(dazzledInterval(a)).toBe(typeConfig('cannon').fireInterval);
    expect(hp0 - b.hp).toBeCloseTo(want, 6);
    stepDazzled(s, a, 0.01, damageBuilding);
    expect(hp0 - b.hp).toBeCloseTo(want, 6); // not again until its fire interval has passed
    stepDazzled(s, a, dazzledInterval(a), damageBuilding);
    expect(hp0 - b.hp).toBeCloseTo(2 * want, 6);
    expect(s.events.filter((x) => x.name === 'dazzleShot')).toHaveLength(2);
  });

  it('base attacks only: its damage and fire-rate perks never count (and the Tower of Rah shoots its base beam per second)', () => {
    const s = village();
    s.labLevel = 99;
    const a = addBuilding(s, 'cannon', 22, 20, 5);
    const plain = { damage: dazzledShotDamage(a), interval: dazzledInterval(a) };
    s.research = { ...(s.research || {}), cannon: ['a', 'a', 'a', 'a', 'a'] };
    syncAbilityPicks(s);
    a.spellRageT = 5; a.spellRagePct = 50; // a Rage spell on it too
    expect(towerDamageMult(a) !== 1 || towerFireInterval(a) !== typeConfig('cannon').fireInterval).toBe(true); // the perks do something
    expect({ damage: dazzledShotDamage(a), interval: dazzledInterval(a) }).toEqual(plain);
    const ra = addBuilding(s, 'ra', 30, 20, 3);
    expect(dazzledInterval(ra)).toBe(1);
    expect(dazzledShotDamage(ra)).toBeCloseTo(levelStats('ra', 3).dps * D.damageMult, 9);
  });

  it('while dazzled it never fires at enemies; it shows the Dazzled pink; it wears off; every wave starts clear', () => {
    const s = village();
    const a = addBuilding(s, 'cannon', 22, 20, 5);
    addEnemy(s, 'grunt', 23.5, 21.5, { hp: 1000, maxHp: 1000 });
    dazzleBuilding(s, a, 1);
    expect(topEffect(buildingEffects(a, { defense: true }))).toBe('dazzled');
    expect(EFFECT_COLORS.dazzled).toBe(0xff3fa4);
    stepDefenses(s, 0.5);
    expect(s.projectiles.length).toBe(0);
    stepDefenses(s, 0.6);
    expect(a.dazzleT).toBe(0);
    stepDefenses(s, 0.1);
    expect(s.projectiles.length).toBeGreaterThan(0); // back to defending
    dazzleBuilding(s, a, D.seconds);
    s.enemies = [];
    s.wave = { ...s.wave, phase: 'active', number: 50, queues: {}, paths: [], bountyEarned: 0, startBuildings: 1, lost: 0 };
    expect(checkWaveCleared(s)).toBe(true);
    expect(a.dazzleT).toBe(0);
  });
});
