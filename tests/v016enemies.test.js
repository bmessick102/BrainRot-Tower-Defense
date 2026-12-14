// v0.16.0 enemies (design sections 1, 5, 6, 6b, 8): Ballerina Cappuccina's Pirouette, Bobrini Cocosini's Coconut
// Water, Fruli Frula's packs, Glurbo Fruttodrillo, the Space stat, capacity-based waves and the debut schedule.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS, createEnemy, stepEnemy, pickTarget } from '../src/logic/enemies.js';
import { fireDefense, stepProjectiles, applySplash, isSpinning } from '../src/logic/combat.js';
import { coconutWater, MISS_FLOAT_GAP } from '../src/logic/specialEnemies.js';
import { stepBeams } from '../src/logic/beams.js';
import { ensureHero, stepHero } from '../src/logic/hero.js';
import { ensureQueen, stepQueen } from '../src/logic/queen.js';
import { ensureMage, stepMage, mageStats } from '../src/logic/mage.js';
import { footprintCenter } from '../src/logic/grid.js';
import {
  enemySpace, waveSpace, stageCapacity, waveCapacity, waveRamp, waveStage, scaledWaveComposition, themedComposition,
  themesAt, applyCrowdCap, bossWaveCars, babyCarCount, themeInfo, nextWaveInfo, nextWaveComposition, triggerWave,
  withPacks, stepWaveSpawning
} from '../src/logic/waves.js';
import { enemyDebutWave, enemyCategory } from '../src/enemyText.js';
import { killResearchPoints } from '../src/logic/researchPoints.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

const E = CONFIG.enemies;
const NEW = ['ballerina', 'fruli', 'glurbo', 'bobrini'];
const tough = { hp: 1e6, maxHp: 1e6, speed: 0 };
const missed = (s) => s.events.filter((x) => x.name === 'enemyMissed').length;
const fly = (s, seconds = 3, dt = 0.02) => { for (let t = 0; t < seconds - 1e-9; t += dt) stepProjectiles(s, dt); };
const activeWave = (s) => { s.wave = { ...s.wave, phase: 'active', number: 9, queues: {}, paths: [], bountyEarned: 0 }; };
/** A spinning Ballerina (spinT held up: the tests don't step her) at (x, y). */
const spinner = (s, x, y) => addEnemy(s, 'ballerina', x, y, { ...tough, spinT: 99, spinNext: 99 });

describe('the four new enemies (config)', () => {
  it('have the design\'s stats, bounty and Shakes (round(bounty / 10), at least 1)', () => {
    const want = {
      ballerina: { type: 'ground', hp: 140, speed: 1.35, damage: 12, attackInterval: 1, space: 2, fromWave: 8, bounty: 10 },
      fruli: { type: 'air', hp: 70, speed: 1.5, damage: 9, attackInterval: 0.6, space: 1, fromWave: 9, bounty: 4 },
      glurbo: { type: 'ground', hp: 2400, speed: 0.5, damage: 300, attackInterval: 2.5, space: 15, fromWave: 31, bounty: 60 },
      bobrini: { type: 'ground', hp: 650, speed: 0.8, damage: 16, attackInterval: 1.5, space: 5, fromWave: 16, bounty: 20 }
    };
    for (const [k, v] of Object.entries(want)) {
      expect(ENEMY_KINDS).toContain(k);
      for (const [key, val] of Object.entries(v)) expect([k, key, E[k][key]]).toEqual([k, key, val]);
    }
    expect(['ballerina', 'fruli', 'glurbo', 'bobrini'].map(killResearchPoints)).toEqual([1, 0.4, 6, 2]);
    expect(E.ballerina.pirouette).toEqual({ every: 5, seconds: 2, firstMin: 1, firstMax: 3 });
    expect(E.bobrini.heal).toEqual({ radius: 2.5, pct: 0.04, bossPct: 0.01 });
    expect(E.fruli.pack).toEqual({ min: 4, max: 6, gap: 0.15 });
    expect(E.fruli.melee).toBe(true);
    expect(E.glurbo.targetsWalls).toBe(true);
  });

  it('every enemy has a Space (a whole number, at least 1); the design\'s values', () => {
    for (const k of ENEMY_KINDS) {
      expect(Number.isInteger(E[k].space)).toBe(true);
      expect(E[k].space).toBeGreaterThanOrEqual(1);
      expect(enemySpace(k)).toBe(E[k].space);
    }
    const want = { grunt: 1, slinger: 2, thief: 1, bomber: 3, shark: 2, breaker: 2, balloon: 6, tank: 5, pork: 4, toilet: 3, bicus: 4, skeleton: 5, frigo: 6, babycar: 30, vaca: 8, quandale: 4, yahu: 6, bombo: 8, lirili: 35, patapim: 40, grimace: 12, neegy: 2, bones: 1, chimp: 1, ballerina: 2, fruli: 1, glurbo: 15, bobrini: 5,
      tropy: 35, steve: 3, rizzler: 3, keys: 1, sixseven: 4, nick: 40, cheese: 3 }; // (v0.17 boss; v0.17 supports; v0.19 Keys O Algo; v0.19.5 67 Kid; v0.22.2 Tim Cheese)
    expect(Object.fromEntries(ENEMY_KINDS.map((k) => [k, E[k].space]))).toEqual(want);
  });

  it('debut waves and How to Play categories (enemyDebutWave / enemyCategory)', () => {
    expect(NEW.map(enemyDebutWave)).toEqual([8, 9, 31, 16]);
    expect([enemyDebutWave('pork'), enemyDebutWave('patapim')]).toEqual([11, 90]); // (v0.19: a boss from wave 90)
    expect(NEW.map(enemyCategory)).toEqual(['ground', 'air', 'bosses', 'ground']);
    for (const k of ENEMY_KINDS) expect(['ground', 'air', 'spawned', 'bosses']).toContain(enemyCategory(k));
  });
});

describe('Pirouette (Ballerina Cappuccina)', () => {
  it('first spin 1-3 s after she spawns, then 2 s of spin every 5 s; she keeps walking while she spins', () => {
    const firsts = [];
    for (let seed = 0; seed < 12; seed++) {
      const s = makeStateWithTownHall({}, 6);
      let r = seed + 1; s.rng = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
      activeWave(s);
      const e = createEnemy(s, 'ballerina', 2, 19.5, 1);
      s.enemies.push(e);
      const starts = [];
      let t = 0, was = false, x0 = null, moved = false;
      for (; t < 14; t += 0.01) {
        stepEnemy(s, e, 0.01);
        const on = isSpinning(e);
        if (on && !was) { starts.push(t); x0 = e.x; }
        if (on && x0 !== null && Math.abs(e.x - x0) > 0.2) moved = true;
        was = on;
      }
      firsts.push(starts[0]);
      expect(starts.length).toBeGreaterThanOrEqual(2);
      expect(starts[1] - starts[0]).toBeCloseTo(5, 1);
      expect(moved).toBe(true);
      expect(s.events.filter((x) => x.name === 'enemySpin').length).toBe(starts.length);
    }
    for (const f of firsts) { expect(f).toBeGreaterThanOrEqual(0.99); expect(f).toBeLessThanOrEqual(3.01); }
    expect(new Set(firsts.map((f) => f.toFixed(2))).size).toBeGreaterThan(1); // a crowd doesn't spin in sync
  });

  it('a spin lasts 2 s', () => {
    const s = makeStateWithTownHall({}, 6);
    activeWave(s);
    const e = createEnemy(s, 'ballerina', 2, 19.5, 1);
    s.enemies.push(e);
    let on = 0;
    for (let t = 0; t < 4.99; t += 0.01) { stepEnemy(s, e, 0.01); if (isSpinning(e)) on += 0.01; }
    expect(on).toBeCloseTo(2, 1); // exactly one spin in her first 5 s
  });

  it('a Cannon shot (single target) misses her while she spins: MISS!, no damage; it hits once she stops', () => {
    const s = makeStateWithTownHall({}, 6);
    const b = addBuilding(s, 'cannon', 6, 10);
    const c = footprintCenter(b);
    const e = spinner(s, c.x + 3, c.y);
    fireDefense(s, b, e); fly(s);
    expect(e.hp).toBe(1e6);
    expect(missed(s)).toBe(1);
    e.spinT = 0;
    fireDefense(s, b, e); fly(s);
    expect(e.hp).toBeLessThan(1e6);
  });

  it('a Locklair arrow misses her too; a splash (Litman Mortar) still hits', () => {
    const s = makeStateWithTownHall({}, 6);
    const a = addBuilding(s, 'archer', 6, 10), c = footprintCenter(a);
    const e = spinner(s, c.x + 3, c.y);
    fireDefense(s, a, e); fly(s);
    expect(e.hp).toBe(1e6);
    applySplash(s, e.x, e.y, 1, 50, true, true);
    expect(e.hp).toBe(1e6 - 50);
    const m = addBuilding(s, 'mortar', 6, 16), mc = footprintCenter(m);
    const e2 = spinner(s, mc.x + 5, mc.y);
    fireDefense(s, m, e2); fly(s, 5);
    expect(e2.hp).toBeLessThan(1e6);
  });

  it('the opt-out (noDodge) hits her anyway', () => {
    const s = makeStateWithTownHall({}, 6);
    const b = addBuilding(s, 'cannon', 6, 10), c = footprintCenter(b);
    const e = spinner(s, c.x + 3, c.y);
    fireDefense(s, b, e, { noDodge: true }); fly(s);
    expect(e.hp).toBeLessThan(1e6);
    expect(missed(s)).toBe(0);
  });

  it('a Spear Thrower\'s first target slips it (the next in line takes the full hit); past the first, she is hit', () => {
    const dmg = CONFIG.defenses.spear.levels[0].damage;
    let s = makeStateWithTownHall();
    let b = addBuilding(s, 'spear', 10, 10);                         // center (11, 11)
    const her = spinner(s, 15, 11), behind = addEnemy(s, 'grunt', 16, 11, { ...tough });
    fireDefense(s, b, her); fly(s);
    expect(her.hp).toBe(1e6);
    expect(1e6 - behind.hp).toBeCloseTo(dmg, 5);
    s = makeStateWithTownHall();
    b = addBuilding(s, 'spear', 10, 10);
    const first = addEnemy(s, 'grunt', 15, 11, { ...tough }), her2 = spinner(s, 16, 11);
    fireDefense(s, b, first); fly(s);
    expect(1e6 - first.hp).toBeCloseTo(dmg, 5);
    expect(1e6 - her2.hp).toBeCloseTo(dmg * 0.75, 5);              // a pierce past the first still hits
  });

  it('the Tower of Rah\'s beam on her as its main target does nothing while she spins', () => {
    const s = makeStateWithTownHall({}, 6);
    s.wave.phase = 'active';
    const t = addBuilding(s, 'ra', 9, 16);
    const e = spinner(s, 11, 17);
    for (let i = 0; i < 40; i++) stepBeams(s, 0.05);
    expect(t.beamTargetId).toBe(e.id);
    expect(e.hp).toBe(1e6);
    expect(missed(s)).toBeLessThanOrEqual(Math.ceil(2 / MISS_FLOAT_GAP) + 1); // MISS! throttled
    e.spinT = 0;
    for (let i = 0; i < 20; i++) stepBeams(s, 0.05);
    expect(e.hp).toBeLessThan(1e6);
  });

  it('"MISS!" pops at most once per 0.25 s per Ballerina', () => {
    const s = makeStateWithTownHall({}, 6);
    const b = addBuilding(s, 'cannon', 6, 10), c = footprintCenter(b);
    const e = spinner(s, c.x + 3, c.y);
    for (let i = 0; i < 5; i++) fireDefense(s, b, e);
    fly(s);
    expect(missed(s)).toBe(1);
    expect(e.hp).toBe(1e6);
  });

  it('the Brisket King\'s swing misses her while she spins, then lands', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, clock: { phase: 'day', t: 0 } }, 6);
    const altar = addBuilding(s, 'altar', 10, 10, 1);
    ensureHero(s);
    activeWave(s);
    const home = footprintCenter(altar);
    const e = spinner(s, home.x + 2, home.y);
    for (let t = 0; t < 4; t += 0.05) stepHero(s, 0.05);
    expect(s.events.some((x) => x.name === 'heroHit')).toBe(true);
    expect(e.hp).toBe(1e6);
    e.spinT = 0;
    for (let t = 0; t < 3; t += 0.05) stepHero(s, 0.05);
    expect(e.hp).toBeLessThan(1e6);
  });

  it('the Hatsune Queen\'s bolt (its first hit) misses her while she spins', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, clock: { phase: 'day', t: 0 } }, 8);
    const altar = addBuilding(s, 'queenAltar', 10, 10, 1);
    ensureQueen(s);
    activeWave(s);
    const home = footprintCenter(altar);
    const e = spinner(s, home.x + 4, home.y);
    for (let t = 0; t < 3; t += 0.05) stepQueen(s, 0.05);
    expect(s.events.some((x) => x.name === 'queenShot')).toBe(true);
    expect(e.hp).toBe(1e6);
    e.spinT = 0;
    for (let t = 0; t < 3; t += 0.05) stepQueen(s, 0.05);
    expect(e.hp).toBeLessThan(1e6);
  });

  it('the Locklair Mage\'s zap misses her while she spins, then lands', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, clock: { phase: 'day', t: 0 } }, 10);
    const altar = addBuilding(s, 'mageAltar', 10, 10, 10);
    ensureMage(s);
    activeWave(s);
    const home = footprintCenter(altar);
    const e = spinner(s, home.x + 3, home.y);
    stepMage(s, 0.01);
    expect(s.events.some((x) => x.name === 'mageZap')).toBe(true);
    expect(e.hp).toBe(1e6);
    e.spinT = 0;
    for (let t = 0; t < CONFIG.mageAltar.hero.attackInterval + 0.1; t += 0.05) stepMage(s, 0.05);
    expect(1e6 - e.hp).toBeCloseTo(mageStats(altar).damage);
  });
});

describe('Coconut Water (Bobrini Cocosini)', () => {
  it('heals every enemy within 2.5 tiles (itself too) by 4% of max health, a boss by 1%; armor stays broken', () => {
    const s = makeStateWithTownHall({}, 6);
    const bob = addEnemy(s, 'bobrini', 10, 10, { hp: 300, maxHp: 650 });
    const near = addEnemy(s, 'grunt', 12, 10, { hp: 100, maxHp: 1000 });
    const full = addEnemy(s, 'grunt', 10, 11, { hp: 1000, maxHp: 1000 });
    const almost = addEnemy(s, 'grunt', 9, 10, { hp: 995, maxHp: 1000 });
    const far = addEnemy(s, 'grunt', 12.6, 10, { hp: 100, maxHp: 1000 });
    const boss = addEnemy(s, 'babycar', 10, 12, { hp: 1000, maxHp: 10000 });
    const bicus = addEnemy(s, 'bicus', 11, 11, { hp: 500, maxHp: 1000, armor: 0, maxArmor: 400 });
    coconutWater(s, bob, E.bobrini);
    expect(bob.hp).toBeCloseTo(300 + 650 * 0.04);
    expect(near.hp).toBeCloseTo(140);
    expect(full.hp).toBe(1000);
    expect(almost.hp).toBe(1000);       // never past max health
    expect(far.hp).toBe(100);           // out of reach
    expect(boss.hp).toBeCloseTo(1100);  // Da Baby Car: 1%
    expect(bicus.hp).toBeCloseTo(540);
    expect(bicus.armor).toBe(0);
    expect(near.healFlashT).toBeCloseTo(0.4);
    expect(full.healFlashT || 0).toBe(0);
    const ev = s.events.find((x) => x.name === 'enemyHeal');
    expect(ev.data.radius).toBe(2.5);
    expect(ev.data.healed.map((h) => h.id).sort()).toEqual([bob.id, near.id, almost.id, boss.id, bicus.id].sort());
  });

  it('goes off on each of its attacks', () => {
    const s = makeStateWithTownHall({}, 6);
    activeWave(s);
    const wall = addBuilding(s, 'cannon', 10, 10);
    const bob = createEnemy(s, 'bobrini', 9.3, 10.5, 1);
    bob.targetId = wall.id;
    s.enemies.push(bob);
    const hurt = addEnemy(s, 'grunt', 9, 11, { hp: 10, maxHp: 100000, speed: 0 });
    for (let t = 0; t < 5; t += 0.05) stepEnemy(s, bob, 0.05);
    const attacks = s.events.filter((x) => x.name === 'enemyAttack' && x.data.id === bob.id).length;
    expect(attacks).toBeGreaterThanOrEqual(2);
    expect(s.events.filter((x) => x.name === 'enemyHeal').length).toBe(attacks);
    expect(hurt.hp).toBeCloseTo(10 + attacks * 4000);
  });
});

describe('Fruli Frula and Glurbo Fruttodrillo', () => {
  it('Fruli bites buildings directly (a flyer in melee, no projectile)', () => {
    const s = makeStateWithTownHall({}, 6);
    activeWave(s);
    const b = addBuilding(s, 'cannon', 10, 10);
    const e = createEnemy(s, 'fruli', 9.5, 10.5, 1);
    e.targetId = b.id;
    s.enemies.push(e);
    const hp = b.hp;
    for (let t = 0; t < 2; t += 0.05) stepEnemy(s, e, 0.05);
    expect(b.hp).toBeLessThan(hp);
    expect((s.enemyProjectiles || []).length).toBe(0);
  });

  it('Glurbo goes for the nearest of anything, a wall included', () => {
    const s = makeStateWithTownHall({}, 6);
    const cannon = addBuilding(s, 'cannon', 10, 10);
    const wall = addBuilding(s, 'wall', 6, 10);
    const g = addEnemy(s, 'glurbo', 5, 10.5);
    expect(pickTarget(s, g).id).toBe(wall.id);
    const grunt = addEnemy(s, 'grunt', 5, 10.5);
    expect(pickTarget(s, grunt).id).not.toBe(wall.id);
    g.x = 13; // now the cannon is nearer
    expect(pickTarget(s, g).id).toBe(cannon.id);
  });

  it('Fruli come in packs of 4-6 (whole packs, the same for the preview and the wave)', () => {
    for (const n of [12, 20, 33, 47]) {
      const comp = withPacks({ fruli: 13 }, n);
      expect(comp.packSizes.fruli.every((p) => p >= 4 && p <= 6)).toBe(true);
      expect(comp.packSizes.fruli.reduce((a, b) => a + b, 0)).toBe(comp.fruli);
      expect(withPacks({ fruli: 13 }, n)).toEqual(comp); // seeded by the wave number
    }
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, wavesCleared: 11, clock: { phase: 'day', t: 0 } }, 6);
    s.debuted = ENEMY_KINDS.slice();
    const preview = nextWaveComposition(s);
    expect(preview.fruli).toBeGreaterThan(0);
    const w = triggerWave(s);
    expect(Object.values(w.counts).reduce((sum, c) => sum + (c.fruli || 0), 0)).toBe(preview.fruli);
    // Each entrance's Fruli are queued back to back in its packs.
    const all = [];
    for (const p of w.paths) {
      const q = w.queues[p], runs = [];
      for (let i = 0; i < q.length; i++) if (q[i] === 'fruli') { if (i > 0 && q[i - 1] === 'fruli') runs[runs.length - 1]++; else runs.push(1); }
      expect(runs.reduce((a, b) => a + b, 0)).toBe(w.packs[p].reduce((a, b) => a + b, 0));
      all.push(...w.packs[p]);
    }
    expect(all.sort()).toEqual([...preview.packSizes.fruli].sort());
  });

  it('a pack comes out of one entrance 0.15 s apart', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, wavesCleared: 11, clock: { phase: 'day', t: 0 } }, 6);
    s.debuted = ENEMY_KINDS.slice();
    const w = triggerWave(s, 0);
    const path = w.paths.find((p) => w.queues[p].includes('fruli'));
    const size = w.packs[path][0];
    w.queues = { [path]: Array(size).fill('fruli') };
    w.paths = [path];
    w.open = 1;
    w.packs = { [path]: [size] };
    w.phase = 'active';
    const times = [];
    let t = 0;
    for (; t < 3; t += 0.01) {
      const before = s.enemies.length;
      stepWaveSpawning(s, 0.01);
      for (let i = before; i < s.enemies.length; i++) times.push(t);
    }
    expect(times.length).toBe(size);
    for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeCloseTo(0.15, 1);
  });
});

describe('capacity waves', () => {
  it('capacity = the stage\'s capacity x the count ramp; nextWaveInfo adds Da Baby Cars\' Space', () => {
    expect(CONFIG.rules.waveCapacity).toEqual([7, 17, 50, 71, 162, 193, 230, 265, 311, 351, 420, 443, 466, 479, 494]);
    for (const n of [1, 5, 10, 18, 30, 48, 60, 110]) { // (v0.18: 50 and 100 are Sieges, tests/v018-sieges.test.js)
      expect(waveCapacity(n)).toBe(Math.round(stageCapacity(waveStage(n)) * waveRamp(n).count));
      const s = makeStateWithTownHall({ wavesCleared: n - 1 }, 6);
      const info = nextWaveInfo(s);
      // (v0.17: every boss's Space comes on top, the new bosses too)
      expect(info.capacity).toBe(waveCapacity(n) + Object.entries(info.bosses).reduce((a, [k, c]) => a + c * E[k].space, 0));
    }
    expect(stageCapacity(99)).toBe(494);
  });

  it('a plain wave fills its capacity (each kind rounded to whole enemies)', () => {
    for (const n of [5, 10, 15, 20, 30, 40, 50, 60]) {
      const comp = scaledWaveComposition(waveStage(n), n);
      const kinds = ENEMY_KINDS.filter((k) => comp[k] > 0);
      const slack = kinds.reduce((sum, k) => sum + enemySpace(k), 0) / 2 + 1;
      expect(Math.abs(waveSpace(comp) - waveCapacity(n))).toBeLessThanOrEqual(slack);
    }
  });

  // The difficulty band (design 6b): total enemy HP and DPS of every wave type stays within +-10% of v0.15's.
  // Baseline: v0.15's algorithm with v0.16's debut moves (John Pork 11, Patapim 41), tests/fixtures. One exception:
  // wave 10 plain's DPS (+13%: one Fruli pack is the smallest she comes in); in order play wave 10 is a Boss Wave.
  it('wave HP and DPS stay within 10% of v0.15 at waves 5-60 (plain, every theme, Boss Waves)', () => {
    const before = JSON.parse(readFileSync('tests/fixtures/wave-strength-v0.15.json', 'utf8'));
    const strength = (c) => {
      let hp = 0, dps = 0;
      for (const k of ENEMY_KINDS) {
        const n = c[k] || 0; if (!n) continue;
        const pack = E[k].boss ? 1 : (c.pack || 1);
        hp += n * E[k].hp * c.hpMultiplier * pack; dps += n * (E[k].damage / E[k].attackInterval) * pack;
      }
      return { hp, dps };
    };
    const out = [];
    let checked = 0;
    for (const n of [5, 10, 15, 20, 30, 40, 50, 60]) {
      const stage = waveStage(n);
      const normal = { ...scaledWaveComposition(stage, n), babycar: 0 };
      for (const key of [null, ...themesAt(stage, n), ...(n % 10 === 0 ? ['boss'] : [])]) {
        const b = before[n][key || 'plain'];
        if (!b) continue;
        const info = themeInfo(key);
        const cars = key === 'boss' ? bossWaveCars(n) : info && info.pure ? 0 : babyCarCount(n);
        const a = strength(applyCrowdCap({ ...(key ? themedComposition(normal, key) : normal), babycar: cars }));
        // (v0.19: from wave 41 Brr Brr Patapim left the mix to become a boss; harder-hitting troops took his share, so DPS may
        // be up to 15% higher there. v0.22.3: Lirili Larila, the toughest troop per Space, left it too to become a boss,
        // so a themed wave there may have up to 12% less health; Lirili itself takes the second boss slot from wave 40.)
        const tol = (n === 10 && !key) ? { hp: 0.1, dps: 0.15 } : n >= 41 ? { hp: 0.12, dps: 0.15 } : { hp: 0.1, dps: 0.1 };
        checked++;
        if (Math.abs(a.hp / b.hp - 1) > tol.hp || Math.abs(a.dps / b.dps - 1) > tol.dps) out.push(`${n} ${key || 'plain'} hp ${(a.hp / b.hp).toFixed(3)} dps ${(a.dps / b.dps).toFixed(3)}`);
      }
    }
    expect(checked).toBeGreaterThan(60);
    expect(out).toEqual([]);
  });

  it('in order play (waves 1-60): Boss Waves at 10 and 40 (25: The Vanguard, so none at 20 or 30; 50: The First Siege), and every enemy gets its debut wave', () => {
    const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, clock: { phase: 'day', t: 0 } }, 10);
    s.debuted = [];
    const themes = {};
    for (let n = 1; n <= 60; n++) {
      s.wavesCleared = n - 1;
      themes[n] = nextWaveInfo(s).theme;
      triggerWave(s);
    }
    for (const n of [10, 40]) expect([n, themes[n]]).toEqual([n, 'boss']);
    for (const n of [20, 30]) expect([n, themes[n]]).not.toEqual([n, 'boss']); // v0.18: The Vanguard is at 25
    expect(themes[50]).toBe('siege1'); // (v0.18: The First Siege takes wave 50's Boss Wave)
    const debutAt = Object.fromEntries(Object.entries(themes).filter(([, t]) => t && t.startsWith('debut:')).map(([n, t]) => [t.slice(6), Number(n)]));
    expect(debutAt).toMatchObject({ ballerina: 8, fruli: 9, pork: 11, bobrini: 16, glurbo: 31 }); // (v0.19: no Patapim: a boss from 90)
    expect(debutAt.patapim).toBeUndefined();
    for (const k of ENEMY_KINDS) if (E[k].fromWave && E[k].baseCount && E[k].fromWave <= 60) expect(debutAt[k]).toBeGreaterThanOrEqual(E[k].fromWave);
  });
});
