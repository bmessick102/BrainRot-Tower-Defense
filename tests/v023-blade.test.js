// v0.23: the Blade Tower (type `boomerang`, docs/design/v0.23.0-blade-tower.md) and its merge, the Cyclone Glaive.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { stepDefenses, stepProjectiles, enemyWeaken } from '../src/logic/combat.js';
import { stepEnemyStatus } from '../src/logic/abilityEffects.js';
import { unlockTownHall, maxLevel, capacityWeight, upgradeHallRequirement, levelStats, DEFENSE_TYPES, buildingName } from '../src/logic/buildings.js';
import { defaultPriority, priorityOf } from '../src/logic/targeting.js';
import { mergeBuildings, syncMastery, MERGE_TYPES } from '../src/logic/merge.js';
import { boomerangStats, fullCircleStats } from '../src/logic/boomerang.js';
import { ABILITIES } from '../src/abilityConfig.js';
import { BUILDING_DESCRIPTIONS } from '../src/buildingText.js';
import { effectInfo } from '../src/effectText.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

const DT = 0.05;
const CURVE = [225, 450, 900, 1800, 3600, 7200, 14400, 28800, 57600, 115200];
const village = () => makeStateWithTownHall({ gold: 1e7, researchPoints: 1e5, tutorialDone: true, tutorialStep: 99 }, 20);
/** A Blade Tower at Level `level` with perk picks `picks` (['a', 'a', ...]), and its footprint center. */
const blade = (s, level = 10, picks = []) => {
  const b = addBuilding(s, 'boomerang', 13, 15, level);
  b.picks = picks;
  return { b, cx: b.col + b.size / 2, cy: b.row + b.size / 2 };
};
const enemy = (s, x, y, hp, kind = 'grunt') => addEnemy(s, kind, x, y, { hp, maxHp: hp });
/** Run the fight for `seconds`: the tower throws, boomerangs fly, effects run down. */
const fight = (s, seconds) => {
  for (let i = 0; i < seconds / DT; i++) { stepDefenses(s, DT); stepProjectiles(s, DT); stepEnemyStatus(s, DT); }
};
const events = (s, name) => s.events.filter((e) => e.name === name);
const hitsOn = (s, e) => s.events.filter((v) => v.name === 'enemyHit' && v.data.id === e.id).length;
const D10 = () => levelStats('boomerang', 10).damage;

describe('Blade Tower: the defense', () => {
  it('opens at Village Hall 16, last in the shop, 10 levels, 2 Defense Capacity, curve prices, ground and air', () => {
    const cfg = CONFIG.defenses.boomerang;
    expect(buildingName('boomerang')).toBe('Blade Tower');
    expect(unlockTownHall('boomerang')).toBe(16);
    expect(DEFENSE_TYPES[DEFENSE_TYPES.length - 1]).toBe('boomerang');
    expect(maxLevel('boomerang')).toBe(10);
    for (let l = 2; l <= 10; l++) expect(upgradeHallRequirement('boomerang', l)).toBeLessThanOrEqual(16); // (all open at Village Hall 16)
    expect(capacityWeight('boomerang')).toBe(2);
    expect(cfg.levels.map((l) => l.cost)).toEqual(CURVE.map((c) => c * 2));
    expect(cfg).toMatchObject({ hitsGround: true, hitsAir: true, splashRadius: 0 });
    expect(BUILDING_DESCRIPTIONS.boomerang.length).toBeLessThanOrEqual(230);
    expect(BUILDING_DESCRIPTIONS.boomerang).not.toMatch(/[()]/);
  });

  it('starts on Last, and its boomerang hits an enemy once on the way out and once on the way back', () => {
    expect(defaultPriority('boomerang')).toBe('last');
    const s = village();
    const { b, cx, cy } = blade(s);
    expect(priorityOf(b)).toBe('last');
    const e = enemy(s, cx + 4, cy, 1e6);
    fight(s, 1.6); // one throw (the next comes 2.2 s after it)
    expect(events(s, 'projectileFired').filter((v) => v.data.kind === 'boomerang')).toHaveLength(1);
    expect(hitsOn(s, e)).toBe(2);
    expect(1e6 - e.hp).toBeCloseTo(2 * D10());
    expect(s.projectiles.some((p) => p.boomerang)).toBe(false); // caught
  });

  it('sweeps a crowd: everyone in its loop is hit, up to 6 enemies each way', () => {
    const s = village();
    const { b, cx, cy } = blade(s);
    b.priority = 'strong'; // (thrown at the toughest, the far end of the line)
    const crowd = [];
    for (let i = 0; i < 10; i++) crowd.push(enemy(s, cx + 2 + i * 0.4, cy, i === 9 ? 2e6 : 1e6));
    fight(s, 1.6);
    const hits = crowd.reduce((n, e) => n + hitsOn(s, e), 0);
    expect(hits).toBe(12);
    // One big enemy alone only takes its two small hits.
    expect(Math.max(...crowd.map((e) => hitsOn(s, e)))).toBe(2);
  });

  it('Glaive path: Return Fire hits harder on the way back; Razor Glaive hits up to 20 each way', () => {
    const s = village();
    const { cx, cy } = blade(s, 10, ['a', 'a', 'a']);
    const e = enemy(s, cx + 4, cy, 1e6);
    fight(s, 1.6);
    expect(1e6 - e.hp).toBeCloseTo(D10() * 1.25 * (1 + 1.5));
    const s2 = village();
    const { b } = blade(s2, 10, ['a', 'a', 'a', 'a', 'a']);
    expect(boomerangStats(b)).toMatchObject({ perPass: 20 });
    expect(boomerangStats(b).hitRadius).toBeCloseTo(boomerangStats(b).width / 2); // (Wide Loop: a wider sweep)
  });

  it('Juggler path: Twin Throw throws 2 boomerangs; Boomerang Storm sends 8 out in a ring every 4th throw', () => {
    const s = village();
    const { cx, cy } = blade(s, 10, ['b', 'b']);
    enemy(s, cx + 4, cy, 1e7);
    fight(s, 0.1);
    expect(s.projectiles.filter((p) => p.boomerang)).toHaveLength(2);
    const sides = s.projectiles.filter((p) => p.boomerang).map((p) => p.boomerang.side).sort();
    expect(sides).toEqual([-1, 1]);
    const s2 = village();
    const { b, cx: x2, cy: y2 } = blade(s2, 10, ['b', 'b', 'b', 'b', 'b']);
    enemy(s2, x2 + 4, y2, 1e7);
    b.throws = 3; // the next throw is the 4th
    fight(s2, 0.1);
    expect(s2.projectiles.filter((p) => p.boomerang)).toHaveLength(8);
    expect(events(s2, 'boomerangStorm')).toHaveLength(1);
  });

  it('Rebound: a knockout bounces the boomerang on to the nearest enemy', () => {
    const s = village();
    const { cx, cy } = blade(s, 10, ['b', 'b', 'b']);
    enemy(s, cx + 4, cy, 10);
    const off = enemy(s, cx + 4, cy + 1.8, 1e6); // outside the loop's reach, inside the bounce's
    fight(s, 0.6);
    expect(events(s, 'bladeBounce').length).toBeGreaterThan(0);
    expect(off.hp).toBeLessThan(1e6);
  });

  it('Guardian path: Bonk stuns on the second hit, Keen Eye reveals Mr. Least, Disarm rattles', () => {
    const s = village();
    const { cx, cy } = blade(s, 10, ['c']);
    const e = enemy(s, cx + 4, cy, 1e6);
    fight(s, 1.6);
    expect(events(s, 'bonk')).toHaveLength(1);
    const s2 = village();
    const { cx: x2, cy: y2 } = blade(s2, 10, ['c', 'c', 'c', 'c']);
    const ghost = enemy(s2, x2 + 4, y2, 1e6, 'thief'); // Mr. Least
    ghost.hidden = true;
    fight(s2, 1.6);
    expect(ghost.hidden).toBe(false);
    expect(ghost.hp).toBeLessThan(1e6);
    expect(enemyWeaken(ghost)).toBe(0.25);
    expect(effectInfo('rattled').causes.map((c) => c.icon.building)).toContain('boomerang');
    expect(e.alive).toBe(true);
  });

  it('Swat knocks enemy shots out of the air; Bodyguard knocks down a shot at a nearby building', () => {
    const s = village();
    const { b, cx, cy } = blade(s, 10, ['c', 'c', 'c']);
    const slinger = enemy(s, cx + 6, cy, 1e6);
    const shot = { id: 'p_x', owner: 'enemy', sourceId: slinger.id, kind: 'slinger', x: cx + 3, y: cy, startX: cx + 3, startY: cy, targetId: b.id, damage: 50, homing: true, speed: 0.01, done: false };
    s.projectiles.push(shot);
    fight(s, 1);
    expect(shot.swatted).toBe(true);
    expect(events(s, 'shotSwatted').length).toBeGreaterThan(0);
    const s2 = village();
    const { b: g, cx: x2, cy: y2 } = blade(s2, 10, ['c', 'c', 'c', 'c', 'c']);
    const far = enemy(s2, x2 - 12, y2, 1e6); // out of the tower's range: no throws
    const q = { id: 'p_y', owner: 'enemy', sourceId: far.id, kind: 'slinger', x: x2 - 8, y: y2, startX: x2 - 8, startY: y2, targetId: g.id, damage: 50, homing: true, speed: 0.01, done: false };
    s2.projectiles.push(q);
    fight(s2, 1.1);
    expect(q.swatted).toBe(true);
    expect(events(s2, 'shotSwatted').some((v) => v.data.guard)).toBe(true);
  });

  it('has three paths of five perks, each with a picture', () => {
    for (const p of ['a', 'b', 'c']) expect(ABILITIES.boomerang[p].tiers).toHaveLength(5);
    expect(ABILITIES.boomerang.a.name).toBe('Glaive');
    expect(ABILITIES.boomerang.b.name).toBe('Juggler');
    expect(ABILITIES.boomerang.c.name).toBe('Guardian');
  });
});

describe('Cyclone Glaive: Full Circle', () => {
  const glaive = (mastery = 0, path = 'a') => {
    const s = village();
    const a = addBuilding(s, 'boomerang', 13, 15, 10), b = addBuilding(s, 'boomerang', 21, 15, 10);
    mergeBuildings(s, a.id, b.id);
    if (mastery) { s.mastery = { boomerang: mastery }; s.masteryPath = path === 'b' ? { boomerang: 'b' } : {}; syncMastery(s); }
    return { s, t: a, cx: a.col + a.size / 2, cy: a.row + a.size / 2 };
  };

  it('merges two Level 10 Blade Towers into the Cyclone Glaive', () => {
    expect(MERGE_TYPES).toContain('boomerang');
    expect(CONFIG.merges.boomerang).toMatchObject({ name: 'Cyclone Glaive', ability: 'Full Circle', abilityIcon: 'ui_ability_full_circle' });
    expect(CONFIG.merges.boomerang.cost.gold).toBe(CONFIG.defenses.boomerang.levels[9].cost);
  });

  it('every 8 s the glaive circles the tower at the edge of its range, hitting each enemy on the ring once a lap for 2x', () => {
    const { s, t, cx, cy } = glaive();
    const F = fullCircleStats(t);
    expect(F).toMatchObject({ every: 8, laps: 1, mult: 2 });
    const r = 7 - F.half; // range 6.5 + 0.5 merged
    const ring = enemy(s, cx, cy + r, 1e8), inside = enemy(s, cx - 3, cy, 1e8);
    fight(s, F.every + F.lap + 0.3);
    expect(events(s, 'fullCircle')).toHaveLength(1);
    const glaiveHits = s.events.filter((v) => v.name === 'enemyHit' && v.data.source === 'glaive');
    expect(glaiveHits.filter((v) => v.data.id === ring.id)).toHaveLength(1);
    expect(glaiveHits.filter((v) => v.data.id === inside.id)).toHaveLength(0);
    expect(glaiveHits[0].data.amount).toBeCloseTo(D10() * CONFIG.merges.boomerang.damageMult * 2);
  });

  it('Tempest: three laps, a wider ring, every 6 s, 4x', () => {
    const { s, t, cx, cy } = glaive(5, 'a');
    expect(fullCircleStats(t)).toMatchObject({ every: 6, laps: 3, mult: 4, slow: 0.3 });
    const ring = enemy(s, cx + 7 - fullCircleStats(t).half, cy, 1e9);
    fight(s, 6 + 1.2 * 3 + 0.3);
    expect(s.events.filter((v) => v.name === 'enemyHit' && v.data.source === 'glaive' && v.data.id === ring.id)).toHaveLength(3);
  });

  it('Seeker: after its lap the glaive bounces between enemies in range', () => {
    const { s, t, cx, cy } = glaive(2, 'b');
    expect(fullCircleStats(t)).toMatchObject({ bounces: 5 });
    const foes = [2, 3, 4].map((d) => enemy(s, cx + d, cy + 1, 1e8));
    fight(s, 8 + 1.2 + 1.5);
    expect(events(s, 'glaiveBounce').length).toBe(5);
    for (const e of foes) expect(e.hp).toBeLessThan(1e8);
  });
});
