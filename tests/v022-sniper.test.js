// v0.22: the Sniper Tower (docs/design/v0.22.0-sniper-tower.md) and its merge, the Railgun Spire.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { stepDefenses, stepProjectiles, enemyWeaken, toughestTargets } from '../src/logic/combat.js';
import { stepEnemyStatus } from '../src/logic/abilityEffects.js';
import { unlockTownHall, maxLevel, capacityWeight, upgradeHallRequirement, levelStats, DEFENSE_TYPES } from '../src/logic/buildings.js';
import { defaultPriority, priorityOf } from '../src/logic/targeting.js';
import { mergeBuildings, syncMastery } from '../src/logic/merge.js';
import { railStats, stepRailShots, disruptEnemy } from '../src/logic/railShot.js';
import { enemyEffects } from '../src/effectColors.js';
import { effectInfo } from '../src/effectText.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';
import { migrateV16 } from '../src/logic/save.js';

const DT = 0.05;
const village = () => makeStateWithTownHall({ gold: 1e7, researchPoints: 1e5, tutorialDone: true, tutorialStep: 99 }, 20);
/** A Sniper Tower at Level `level` with perk picks `picks` (['a', 'a', ...]), and its footprint center. */
const sniper = (s, level = 10, picks = []) => {
  const b = addBuilding(s, 'sniper', 13, 15, level);
  b.picks = picks;
  return { b, cx: b.col + b.size / 2, cy: b.row + b.size / 2 };
};
const enemy = (s, x, y, hp, kind = 'grunt') => addEnemy(s, kind, x, y, { hp, maxHp: hp });
/** Run the fight for `seconds`: the defenses aim and fire, shots fly, effects run down. */
const fight = (s, seconds) => {
  for (let i = 0; i < seconds / DT; i++) { stepDefenses(s, DT); stepProjectiles(s, DT); stepRailShots(s, DT); stepEnemyStatus(s, DT); }
};
const events = (s, name) => s.events.filter((e) => e.name === name);

describe('Sniper Tower: the defense', () => {
  it('opens at Village Hall 13, before the Diddypult, 10 levels, 2 Defense Capacity, ground and air', () => {
    const cfg = CONFIG.defenses.sniper;
    expect(unlockTownHall('sniper')).toBe(13);
    expect(DEFENSE_TYPES.slice(-3)).toEqual(['sniper', 'catapult', 'boomerang']); // (v0.23: the Blade Tower, Village Hall 16)
    expect(maxLevel('sniper')).toBe(10);
    for (let l = 2; l <= 10; l++) expect(upgradeHallRequirement('sniper', l)).toBe(l); // (all open at Village Hall 13)
    expect(capacityWeight('sniper')).toBe(2);
    expect(cfg).toMatchObject({ hitsGround: true, hitsAir: true, fireInterval: 4, range: 11, splashRadius: 0 });
    expect(levelStats('sniper', 10).damage).toBeGreaterThan(levelStats('spear', 10).damage * 3); // the hardest single hit
    expect([6, 7, 8, 9, 10].map((l) => levelStats('sniper', l).damage)).toEqual([1000, 1250, 1560, 1950, 2440]); // (v0.22.0's Levels 1-5)
  });

  it('starts on Strong: it shoots the toughest enemy in range, not the closest', () => {
    expect(defaultPriority('sniper')).toBe('strong');
    const s = village();
    const { b, cx, cy } = sniper(s);
    expect(priorityOf(b)).toBe('strong');
    const near = enemy(s, cx + 2, cy, 500), far = enemy(s, cx + 9, cy, 50000);
    fight(s, 0.5);
    expect(near.hp).toBe(500);
    expect(far.hp).toBe(50000 - 2440);
  });

  it('Finishing Shot: a hit that leaves an enemy under 15% finishes it (bosses under 5%)', () => {
    const s = village();
    const { cx, cy } = sniper(s, 10, ['a', 'a', 'a', 'a']);
    const e = enemy(s, cx + 4, cy, 10000);
    e.hp = 5500; // the Opening Shot (1.75 x 2,440) leaves 1,230, under 15% of 10,000
    fight(s, 0.5);
    expect(e.alive).toBe(false);
    expect(events(s, 'enemyFinished')).toHaveLength(1);
    // Without the tier it lives.
    const s2 = village();
    const { cx: x2, cy: y2 } = sniper(s2, 10, ['a', 'a', 'a']);
    const e2 = enemy(s2, x2 + 4, y2, 10000);
    e2.hp = 5500;
    fight(s2, 0.5);
    expect(e2.alive).toBe(true);
  });

  it('Carry Over: a kill\'s leftover damage hits the next toughest enemy in range', () => {
    const s = village();
    const { cx, cy } = sniper(s, 10, ['b']);
    const first = enemy(s, cx + 4, cy, 600), second = enemy(s, cx + 5, cy, 1500);
    fight(s, 0.5);
    expect(first.alive).toBe(false);
    expect(second.alive).toBe(false); // 2,440 - 600 = 1,840 left over
    expect(events(s, 'sniperCarry')).toHaveLength(1);
  });

  it('Double Tap fires a second shot for 40%; Triple Tap hits the 3 toughest for 70% each', () => {
    const s = village();
    const { cx, cy } = sniper(s, 10, ['b', 'b']);
    const big = enemy(s, cx + 4, cy, 1e6);
    fight(s, 1);
    expect(1e6 - big.hp).toBeCloseTo(2440 * 1.4);
    const s3 = village();
    const { b, cx: x3, cy: y3 } = sniper(s3, 10, ['b', 'b', 'b', 'b', 'b']);
    const foes = [1e6, 9e5, 8e5, 7e5].map((hp, i) => enemy(s3, x3 + 3 + i, y3, hp));
    expect(toughestTargets(s3, b, 3)).toEqual(foes.slice(0, 3));
    fight(s3, 0.2);
    expect(foes.slice(0, 3).map((e) => e.maxHp - e.hp)).toEqual([1708, 1708, 1708]);
    expect(foes[3].hp).toBe(7e5);
  });

  it('Warning Shot rattles (it deals 25% less); Marked for Death makes every defense shoot the marked enemy first', () => {
    const s = village();
    const { cx, cy } = sniper(s, 10, ['c', 'c', 'c', 'c', 'c']);
    const marked = enemy(s, cx + 4, cy, 1e6), close = enemy(s, cx + 1, cy + 5, 1e6);
    const cannon = addBuilding(s, 'cannon', 15, 18, 10); // in reach of both, closer to `close` than to `marked`
    fight(s, 0.3);
    expect(enemyWeaken(marked)).toBe(0.25);
    expect(marked.sniperMarkT).toBeGreaterThan(0);
    expect(enemyEffects(marked)).toEqual(expect.arrayContaining(['marked', 'rattled']));
    const before = close.hp; // (the Cannon's first shot, before anything was marked, went to the closer one)
    fight(s, 2);
    expect(cannon.targetId).toBe(marked.id);
    expect(close.hp).toBe(before);
  });
});

describe('Railgun Spire: Rail Shot', () => {
  const spire = (mastery = 0, path = 'a') => {
    const s = village();
    const a = addBuilding(s, 'sniper', 13, 15, 10), b = addBuilding(s, 'sniper', 21, 15, 10);
    mergeBuildings(s, a.id, b.id);
    if (mastery) { s.mastery = { sniper: mastery }; s.masteryPath = path === 'b' ? { sniper: 'b' } : {}; syncMastery(s); }
    return { s, t: a, cx: a.col + a.size / 2, cy: a.row + a.size / 2 };
  };
  const rail = (s, seconds) => { for (let i = 0; i < seconds / DT; i++) stepRailShots(s, DT); };

  it('every 10 s it locks a laser on the toughest enemy, then hits it for 4x a merged shot', () => {
    const { s, t, cx, cy } = spire();
    const big = enemy(s, cx + 6, cy, 1e7), small = enemy(s, cx + 2, cy, 1e5);
    const R = CONFIG.merges.sniper.rail;
    rail(s, R.every - 0.2);
    expect(events(s, 'railLock')).toHaveLength(0);
    rail(s, 0.3);
    expect(s.railLocks).toHaveLength(1);
    expect(s.railLocks[0].targetId).toBe(big.id);
    rail(s, R.aim + 0.1);
    expect(events(s, 'railShot')).toHaveLength(1);
    expect(1e7 - big.hp).toBeCloseTo(levelStats('sniper', 10).damage * CONFIG.merges.sniper.damageMult * R.mult);
    expect(railStats(t).damage).toBeCloseTo(1e7 - big.hp);
    expect(small.hp).toBe(1e5);
  });

  it('Capacitor: sooner and harder Rail Shots, two at once from Twin Rails', () => {
    const { t } = spire(5, 'a');
    expect(railStats(t)).toMatchObject({ every: 6, mult: 7, targets: 2 });
  });

  it('Disruptor: the slug Disrupts its target (no ability; bosses half as long), and a spin in progress stops', () => {
    const { s, t, cx, cy } = spire(3, 'b');
    expect(railStats(t)).toMatchObject({ disrupt: 8, radius: 2 });
    const big = enemy(s, cx + 5, cy, 1e8, 'ballerina'), beside = enemy(s, cx + 6, cy, 100, 'grunt');
    big.spinT = 2;
    rail(s, CONFIG.merges.sniper.rail.every + CONFIG.merges.sniper.rail.aim + 0.2);
    expect(big.disruptT).toBeGreaterThan(7);
    expect(big.spinT).toBe(0);
    expect(beside.disruptT).toBeGreaterThan(7); // Scatter Charge: within 2 tiles
    expect(enemyEffects(big)).toContain('disrupted');
    const boss = enemy(s, cx + 3, cy, 1e8, 'nick');
    disruptEnemy(s, boss, 8);
    expect(boss.disruptT).toBe(4);
  });

  it('the three new effects are in How to Play', () => {
    for (const k of ['rattled', 'marked', 'disrupted']) expect(effectInfo(k)).toMatchObject({ key: k, tab: 'weak' });
  });
});

describe('Sniper Tower: 10 levels (v0.22.1)', () => {
  it("a v0.22.0 save's Sniper Towers (5 levels) move up 5: the same damage and health, a merged one stays at the top", () => {
    const old = { version: 16, buildings: [{ type: 'sniper', level: 1 }, { type: 'sniper', level: 5, merged: true }, { type: 'cannon', level: 3 }] };
    const v17 = migrateV16(old);
    expect(v17.version).toBe(17);
    expect(v17.buildings.map((b) => b.level)).toEqual([6, 10, 3]);
    expect(v17.buildings[1].merged).toBe(true);
  });

});
