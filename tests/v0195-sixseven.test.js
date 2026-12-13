// v0.19.5: the 67 Kid (Brady's art and sound), a ranged debuffer: every 7th throw is a charged 67 that splits onto the
// two nearest buildings and leaves all three Brainrotted, attacking 40% slower (src/logic/sixSeven.js).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS } from '../src/logic/enemies.js';
import { fireEnemyProjectile, stepProjectiles } from '../src/logic/combat.js';
import { towerFireInterval } from '../src/logic/abilities.js';
import { slowPctOf, splitTargets, stepBrainrot } from '../src/logic/sixSeven.js';
import { stepChillAuras } from '../src/logic/specialEnemies.js';
import { nextWaveComposition } from '../src/logic/waves.js';
import { buildingEffects, EFFECT_COLORS } from '../src/effectColors.js';
import { MARKED_EFFECTS } from '../src/objects/EffectMarks.js';
import { enemyAbility, enemyDebutWave, enemyCategory, ENEMY_DESCRIPTIONS, ENEMY_CATEGORIES } from '../src/enemyText.js';
import { IMAGE_FILES, AUDIO_FILES } from '../src/assetManifest.js';
import { makeStateWithTownHall, addEnemy, addBuilding } from './helpers.js';

const K = CONFIG.enemies.sixseven;

/** A village with a cannon to throw at and two defenses and a mine beside it. */
function village() {
  const s = makeStateWithTownHall({}, 10);
  const target = addBuilding(s, 'cannon', 10, 10);
  const near1 = addBuilding(s, 'archer', 13, 10);
  const near2 = addBuilding(s, 'mortar', 10, 13);
  const mine = addBuilding(s, 'mine', 12, 12);
  const far = addBuilding(s, 'wizard', 25, 25);
  const kid = addEnemy(s, 'sixseven', 16, 16);
  return { s, target, near1, near2, mine, far, kid };
}

/** Throw `n` times at `b` and let every shot (and its pieces) land. */
function throwAt(s, kid, b, n) {
  for (let i = 0; i < n; i++) fireEnemyProjectile(s, kid, b);
  for (let i = 0; i < 400 && s.projectiles.length; i++) stepProjectiles(s, 0.05);
}

describe('the 67 Kid', () => {
  it('is a ranged support from wave 38, with his pictures, throws, icon and sound', () => {
    expect(ENEMY_KINDS).toContain('sixseven');
    expect(K).toMatchObject({ name: '67 Kid', role: 'Brainrot Thrower', type: 'ranged', space: 4, fromWave: 38, hp: 400, attackRange: 5 });
    expect(K.charge).toEqual({ every: 7, damageMult: 2, poseSeconds: 0.6, split: { count: 2, radius: 3, damageMult: 1 }, brainrot: { seconds: 6.7, slowPct: 40 } });
    const images = new Set(IMAGE_FILES.map((f) => f.key));
    for (const k of ['enemy_sixseven', 'enemy_sixseven_ability', 'enemy_sixseven_death', 'proj_six7', 'proj_six7charged', 'proj_six', 'proj_seven', 'ui_enemy_ability_sixseven']) expect(images.has(k), k).toBe(true);
    expect(AUDIO_FILES.some((f) => f.key === 'sfx_sixseven')).toBe(true);
  });

  it('has a How to Play profile: Ground, wave 38, his text and the Charged 67 line', () => {
    expect(enemyDebutWave('sixseven')).toBe(38);
    expect(enemyCategory('sixseven')).toBe('ground'); // (like the Rizzler)
    expect(ENEMY_CATEGORIES.find((c) => c.key === 'special').kinds).toContain('sixseven'); // the How to Play tab
    expect(ENEMY_DESCRIPTIONS.sixseven).toMatch(/Brainrotted/);
    expect(enemyAbility('sixseven')).toMatchObject({ name: 'Charged 67', text: 'Every 7th 67 also hits 2 buildings nearby. All 3 attack 40% slower for 6.7 s.' });
  });

  it('six plain 67s, then a charged one: he glows before it, it hits twice as hard', () => {
    const { s, kid, target } = village();
    const hp0 = target.hp;
    throwAt(s, kid, target, 5);
    expect(kid.chargeReady).toBeFalsy();
    throwAt(s, kid, target, 1);
    expect(kid.chargeReady).toBe(true); // the 7th is next: he glows
    expect(hp0 - target.hp).toBeCloseTo(6 * K.damage, 6);
    expect(target.brainrotT || 0).toBe(0); // plain 67s never Brainrot
    const before = target.hp;
    fireEnemyProjectile(s, kid, target);
    expect(s.projectiles[0]).toMatchObject({ kind: 'six7charged', charged: true });
    expect(kid.chargeReady).toBe(false);
    expect(kid.abilityPoseT).toBe(K.charge.poseSeconds);
    expect(s.events.some((e) => e.name === 'sixSevenCharged')).toBe(true);
    throwAt(s, kid, target, 0);
    expect(before - target.hp).toBeCloseTo(2 * K.damage, 6);
  });

  it('the charged 67 splits into a 6 and a 7 onto the 2 nearest defenses, and Brainrots all three', () => {
    const { s, kid, target, near1, near2, mine, far } = village();
    const picks = splitTargets(s, target, K.charge.split);
    expect(picks).toHaveLength(2);
    expect(picks).not.toContain(mine); // defenses first
    expect(picks).not.toContain(far);  // out of reach
    const hp = [near1.hp, near2.hp];
    throwAt(s, kid, target, 7);
    for (const b of [target, near1, near2]) expect(b.brainrotT).toBeCloseTo(K.charge.brainrot.seconds, 6);
    expect(near1.hp).toBeCloseTo(hp[0] - K.damage, 6);
    expect(near2.hp).toBeCloseTo(hp[1] - K.damage, 6);
    expect(mine.brainrotT || 0).toBe(0);
    expect(far.brainrotT || 0).toBe(0);
    const split = s.events.find((e) => e.name === 'sixSevenSplit');
    expect(split.data.ids.sort()).toEqual([near1.id, near2.id].sort());
  });

  it('a split never goes for walls; with nothing in reach it just Brainrots the target', () => {
    const s = makeStateWithTownHall({}, 10);
    const target = addBuilding(s, 'cannon', 10, 10);
    addBuilding(s, 'wall', 12, 10);
    const kid = addEnemy(s, 'sixseven', 16, 16);
    throwAt(s, kid, target, 7);
    expect(target.brainrotT).toBeGreaterThan(0);
    expect(s.events.find((e) => e.name === 'sixSevenSplit').data.ids).toEqual([]);
  });

  it('Brainrotted: attacks 40% slower for 6.7 s, the stronger of it and Frigo\'s chill counts, and it shows', () => {
    const { s, kid, target } = village();
    const base = towerFireInterval(target);
    throwAt(s, kid, target, 7);
    expect(slowPctOf(target)).toBe(40);
    expect(towerFireInterval(target)).toBeCloseTo(base / 0.6, 6);
    expect(buildingEffects(target)).toContain('brainrot');
    expect(EFFECT_COLORS.brainrot).toBeDefined();
    expect(MARKED_EFFECTS.has('brainrot')).toBe(true);
    // Frigo Camillo's chill (35%) next to it: Brainrot is stronger, so 40% still.
    addEnemy(s, 'frigo', 10.5, 10.5);
    stepChillAuras(s);
    expect(target.frigoSlow).toBe(CONFIG.enemies.frigo.chillAura.slowPct);
    expect(slowPctOf(target)).toBe(40);
    // It wears off.
    stepBrainrot(s, 6.8);
    expect(target.brainrotT).toBe(0);
    expect(slowPctOf(target)).toBe(CONFIG.enemies.frigo.chillAura.slowPct);
    expect(buildingEffects(target)).not.toContain('brainrot');
  });

  it('joins the waves at 38, never before', () => {
    const at = (n) => nextWaveComposition(makeStateWithTownHall({ wavesCleared: n - 1 }, 15));
    expect(at(37).sixseven || 0).toBe(0);
    expect(at(38).sixseven).toBeGreaterThanOrEqual(1);
  });
});
