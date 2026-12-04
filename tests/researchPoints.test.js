import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { damageEnemy } from '../src/logic/combat.js';
import { checkWaveCleared } from '../src/logic/waves.js';
import { explode } from '../src/logic/combat.js';
import { validateSave, serializeGame } from '../src/logic/save.js';
import { makeStateWithTownHall, addEnemy, addBuilding } from './helpers.js';
import { killResearchPoints, addKillResearchPoints, waveResearchPoints } from '../src/logic/researchPoints.js';

describe('research points', () => {
  it('every enemy kind gives Shakes when defeated: its Bitcoin bounty / 10 (v0.16), tougher ones more', () => {
    for (const kind of Object.keys(CONFIG.enemies)) {
      expect(killResearchPoints(kind), kind).toBeGreaterThan(0);
      expect(killResearchPoints(kind), kind).toBeCloseTo(CONFIG.enemies[kind].bounty / 10, 10);
    }
    expect(killResearchPoints('grunt')).toBeCloseTo(0.3, 10);
    expect(killResearchPoints('babycar')).toBe(15);
    expect(killResearchPoints('tank')).toBeGreaterThan(killResearchPoints('grunt'));
    // A kind with no per-kind Shakes field (as the v0.16 enemies) still pays from its bounty.
    const before = CONFIG.enemies.tank.researchPoints;
    delete CONFIG.enemies.tank.researchPoints;
    try { expect(killResearchPoints('tank')).toBe(2.5); } finally { if (before !== undefined) CONFIG.enemies.tank.researchPoints = before; }
    const s = makeStateWithTownHall({}, 3);
    s.wave.phase = 'active';
    const babycar = addEnemy(s, 'babycar', 5, 5, { hp: 10, maxHp: 10 });
    damageEnemy(s, babycar, 50);
    expect(s.researchPoints).toBe(15);
    expect(s.events.find((e) => e.name === 'enemyKilled').data.rp).toBe(15);
  });

  it('fractions of a Shake carry over from kill to kill (ten grunts at 0.3 pay 3)', () => {
    const s = makeStateWithTownHall({}, 3);
    s.wave.phase = 'active';
    const paid = [];
    for (let i = 0; i < 10; i++) {
      const g = addEnemy(s, 'grunt', 5, 5, { hp: 1, maxHp: 1 });
      damageEnemy(s, g, 5);
      paid.push(s.events.filter((e) => e.name === 'enemyKilled').at(-1).data.rp);
    }
    expect(s.researchPoints).toBe(3);
    expect(paid).toEqual([0, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
    expect(s.rpFrac).toBeCloseTo(0, 9);
    // addKillResearchPoints directly: 0.75 + 0.75 = 1.5 -> 1 now, 0.5 waiting.
    const t = makeStateWithTownHall({}, 3);
    expect(addKillResearchPoints(t, 0.75)).toBe(0);
    expect(addKillResearchPoints(t, 0.75)).toBe(1);
    expect(t.rpFrac).toBeCloseTo(0.5, 9);
    expect(t.researchPoints).toBe(1);
  });

  it('a packed enemy pays for all it stands for; Data Leech adds a whole Shake per kill', () => {
    const s = makeStateWithTownHall({}, 3);
    s.wave.phase = 'active';
    const packed = addEnemy(s, 'grunt', 5, 5, { hp: 1, maxHp: 1, pack: 10 });
    damageEnemy(s, packed, 5);
    expect(s.researchPoints).toBe(3);
    const leech = addEnemy(s, 'grunt', 5, 5, { hp: 1, maxHp: 1, leechRp: 1 });
    damageEnemy(s, leech, 5);
    expect(s.researchPoints).toBe(4); // 1.3: 1 now, 0.3 waiting
    expect(s.rpFrac).toBeCloseTo(0.3, 9);
  });

  it('a Wall Breaker blowing itself up gives nothing (it wasn\'t defeated)', () => {
    const s = makeStateWithTownHall({}, 3);
    const b = addEnemy(s, 'breaker', 5, 5);
    explode(s, b, CONFIG.enemies.breaker);
    expect(s.researchPoints || 0).toBe(0);
  });

  it('surviving a night gives researchPointsPerWave (33, v0.16) x the wave number, on top of the kills', () => {
    expect(CONFIG.rules.researchPointsPerWave).toBe(33);
    expect(waveResearchPoints(10)).toBe(330);
    const s = makeStateWithTownHall({}, 3);
    addBuilding(s, 'shakeStorage', 9, 9, 3); // (room: Village Hall 3 alone holds 100 Shakes)
    s.wave = { ...s.wave, phase: 'active', number: 4, queues: {}, paths: [], bountyEarned: 0, startBuildings: 1, lost: 1 }; // 1 star: no star bonus
    const g = addEnemy(s, 'grunt', 5, 5, { hp: 1, maxHp: 1 });
    damageEnemy(s, g, 5);
    expect(checkWaveCleared(s)).toBe(true);
    const night = CONFIG.rules.researchPointsPerWave * 4;
    expect(s.researchPoints).toBe(night); // (the grunt's 0.3 waits for the next kill)
    expect(s.events.find((e) => e.name === 'waveCleared').data.rp).toBe(night);
  });

  it('is saved with the village; older saves without it load with 0, and bad values are rejected', () => {
    const s = makeStateWithTownHall({ gold: 100, tutorialDone: true, tutorialStep: 10, researchPoints: 37 }, 3);
    const obj = serializeGame(s);
    expect(obj.researchPoints).toBe(37);
    expect(validateSave(obj)).toBe(true);
    delete obj.researchPoints;
    expect(validateSave(obj)).toBe(true);
    for (const bad of [-1, 1.5, '5']) expect(validateSave({ ...obj, researchPoints: bad })).toBe(false);
  });
});
