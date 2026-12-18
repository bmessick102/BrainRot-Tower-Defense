// v0.16: the MultiTurret (volleys of single balls), its RV Lab tree, the Barrage Bastion's Spin-Up and Mastery
// (src/logic/multiTurret.js), and the merge-partner highlight helper (src/logic/mergeHighlight.js).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { DEFENSE_TYPES, BUILDING_TYPES, limitFor } from '../src/logic/buildings.js';
import { towerFireInterval, towerRange, abilityFx } from '../src/logic/abilities.js';
import { ABILITIES } from '../src/abilityConfig.js';
import { stepDefenses, stepProjectiles } from '../src/logic/combat.js';
import { fightStats } from '../src/logic/merge.js';
import { footprintCenter } from '../src/logic/grid.js';
import { isHugeEnemy, volleyStats, spinStats, chainFeedKill } from '../src/logic/multiTurret.js';
import { MERGE_PULSE, MERGE_ARROW, mergePulseTint, mergeArrowPose, mergeArrowDiff } from '../src/logic/mergeHighlight.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

const T = CONFIG.defenses.multiTurret;
const DT = 0.01;

/** A fighting village with a Level 10 MultiTurret (perks `picks`; merged with `mastery` tiers when `merged`). */
function setup({ picks, merged = false, mastery = 0, level = 10 } = {}) {
  const s = makeStateWithTownHall({ gold: 1e6, tutorialDone: true, tutorialStep: 99 }, 12);
  const b = addBuilding(s, 'multiTurret', 13, 15, level);
  if (picks) b.picks = picks;
  if (merged) { b.merged = true; b.mastery = mastery; }
  s.wave.phase = 'active';
  s.wave.number = 1;
  const c = footprintCenter(b);
  return { s, b, c };
}
const tough = (s, kind, x, y, extra = {}) => addEnemy(s, kind, x, y, { hp: 1e7, maxHp: 1e7, ...extra });
const balls = (s, b) => s.projectiles.filter((p) => p.sourceId === b.id);
/** Step the defenses only (balls stay in flight, so they can be counted). */
const run = (s, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) stepDefenses(s, DT); };
/** Let every ball in flight land. */
const land = (s, seconds = 2) => { for (let i = 0; i < seconds / 0.02; i++) stepProjectiles(s, 0.02); };

describe('MultiTurret: the defense', () => {
  it('has the design numbers: 10 levels, range 6.5, a volley of 4 balls 0.15 s apart every 2.5 s, ground and air, VH11 (v0.18)', () => {
    expect(T).toMatchObject({ range: 6.5, fireInterval: 2.5, hitsGround: true, hitsAir: true, splashRadius: 0, unlockTownHall: 11, volley: { balls: 4, gap: 0.15 } });
    expect(T.levels).toHaveLength(10);
    expect(T.levels.map((l) => l.cost)).toEqual([225, 450, 900, 1800, 3600, 7200, 14400, 28800, 57600, 115200]); // (v0.18: the weight-1 curve)
    expect(T.levels.map((l) => l.hp)).toEqual([350, 438, 547, 684, 854, 1068, 1335, 1669, 2086, 2608]);
    expect(T.levels.map((l) => l.damage)).toEqual([18, 23, 28, 35, 44, 55, 69, 86, 107, 134]);
    expect(T.lightShot).toMatchObject({ space: 10, mult: 0.5 });
    expect(CONFIG.projectiles.multiball.speed).toBe(14);
    expect(DEFENSE_TYPES).toContain('multiTurret');
    expect(BUILDING_TYPES).toContain('multiTurret');
    expect(DEFENSE_TYPES[DEFENSE_TYPES.length - 1]).toBe('boomerang'); // (v0.23: the Blade Tower, Village Hall 16)
    expect(limitFor('multiTurret', 10)).toBe(0);
    expect(CONFIG.capacity.weights.multiTurret).toBe(1);
  });

  it('a volley spreads its balls over the enemies in range, nearest first, starting over when all were shot', () => {
    const { s, b, c } = setup();
    const near = tough(s, 'grunt', c.x + 1, c.y), mid = tough(s, 'grunt', c.x + 2, c.y), far = tough(s, 'grunt', c.x + 3, c.y);
    tough(s, 'grunt', c.x + 9, c.y); // out of range
    run(s, DT);
    expect(balls(s, b).map((p) => p.targetId)).toEqual([near.id]);
    expect(balls(s, b)[0].kind).toBe('multiball');
    run(s, 0.6);
    expect(balls(s, b).map((p) => p.targetId)).toEqual([near.id, mid.id, far.id, near.id]);
    expect(b.aimId).toBe(near.id); // it turns to each ball's target
  });

  it('balls go 0.15 s apart and the next volley starts 2.5 s after the last one started', () => {
    const { s, b, c } = setup();
    tough(s, 'grunt', c.x + 2, c.y);
    run(s, DT);
    expect(balls(s, b)).toHaveLength(1);
    run(s, 0.13);
    expect(balls(s, b)).toHaveLength(1);
    run(s, 0.03);
    expect(balls(s, b)).toHaveLength(2);
    run(s, 0.3);
    expect(balls(s, b)).toHaveLength(4); // one enemy takes all 4
    run(s, 1.9);
    expect(balls(s, b)).toHaveLength(4);
    run(s, 0.2);
    expect(balls(s, b)).toHaveLength(5);
    expect(towerFireInterval(b)).toBeCloseTo(2.5);
  });

  it('Light Shot: huge enemies (Space 10+, or the fallback list) take half a ball; Armor Breaker removes it', () => {
    expect(['lirili', 'patapim', 'grimace', 'babycar'].every((k) => isHugeEnemy({ kind: k }))).toBe(true);
    expect(isHugeEnemy({ kind: 'grunt' })).toBe(false);
    const hit = (kind, picks) => {
      const { s, b, c } = setup({ picks });
      const e = tough(s, kind, c.x + 2, c.y);
      run(s, DT);
      s.projectiles = s.projectiles.slice(0, 1);
      land(s);
      return 1e7 - e.hp;
    };
    const full = hit('grunt'), huge = hit('lirili');
    expect(full).toBeGreaterThan(0);
    expect(huge).toBeCloseTo(full * 0.5, 5);
    const ab = ['b', 'b', 'b', 'b'];
    expect(hit('lirili', ab)).toBeCloseTo(hit('grunt', ab), 5);
  });
});

describe('MultiTurret: the RV Lab tree', () => {
  it('3 paths of 5 tiers with unique names (Barrage, Caliber, Tracking)', () => {
    const tree = ABILITIES.multiTurret;
    expect(['a', 'b', 'c'].map((p) => tree[p].name)).toEqual(['Barrage', 'Caliber', 'Tracking']);
    const names = ['a', 'b', 'c'].flatMap((p) => tree[p].tiers.map((t) => t.name));
    expect(names).toHaveLength(15);
    expect(new Set(names).size).toBe(15);
  });

  it('Barrage: Extra Drum 5 balls, Quick Loader 30% closer and -10% cooldown, Double Drum 6', () => {
    const vs = (picks) => volleyStats(setup({ picks }).b);
    expect(vs(['a']).balls).toBe(5);
    expect(vs(['a', 'a']).gap).toBeCloseTo(0.105);
    expect(towerFireInterval(setup({ picks: ['a', 'a'] }).b)).toBeCloseTo(2.25);
    expect(vs(['a', 'a', 'a']).balls).toBe(6);
  });

  it('Chain Feed: a kill during a volley adds a ball to it, up to 3', () => {
    const { s, b, c } = setup({ picks: ['a', 'a', 'a', 'a'] });
    tough(s, 'grunt', c.x + 2, c.y);
    run(s, DT);
    const p = balls(s, b)[0];
    for (let i = 0; i < 5; i++) chainFeedKill(s, p);
    expect(b.volley.total).toBe(6 + 3);
  });

  it('Bullet Storm: every 4th volley fires 12 balls', () => {
    const { s, b, c } = setup({ picks: ['a', 'a', 'a', 'a', 'a'] });
    tough(s, 'grunt', c.x + 2, c.y);
    const sizes = [];
    for (let v = 0; v < 4; v++) { b.cooldown = 0; b.volley = null; run(s, DT); sizes.push(b.volley.total); }
    expect(sizes).toEqual([6, 6, 6, 12]);
  });

  it('Caliber: Shrapnel Shell splashes 0.5 tile for 30%; Siege Rounds stuns with the last ball of a volley', () => {
    const { s, b, c } = setup({ picks: ['b', 'b', 'b'] });
    const e = tough(s, 'grunt', c.x + 2, c.y), side = tough(s, 'grunt', c.x + 2, c.y + 0.3);
    run(s, DT);
    s.projectiles = s.projectiles.slice(0, 1);
    land(s);
    const main = 1e7 - e.hp;
    expect(1e7 - side.hp).toBeGreaterThan(0);
    expect((1e7 - side.hp) / main).toBeCloseTo(0.3 / 1.3, 2); // the target takes its ball plus the 30% splash
    const w = setup({ picks: ['b', 'b', 'b', 'b', 'b'] });
    tough(w.s, 'grunt', w.c.x + 2, w.c.y);
    run(w.s, 0.5);
    const stuns = balls(w.s, w.b).map((p) => (p.fx && p.fx.stun) || 0);
    expect(stuns).toEqual([0, 0, 0, 0.5]);
  });

  it('Tracking: +1 / +1 range, Sky Sweeper +30% to flyers, Proximity Fuse hits a spinning target, Flak Screen slows and marks flyers', () => {
    expect(towerRange(setup({ picks: ['c'] }).b)).toBeCloseTo(7.5);
    expect(towerRange(setup({ picks: ['c', 'c', 'c'] }).b)).toBeCloseTo(8.5);
    expect(abilityFx(setup({ picks: ['c', 'c'] }).b).flyerPct).toBe(30);
    const pf = setup({ picks: ['c', 'c', 'c', 'c'] });
    tough(pf.s, 'grunt', pf.c.x + 2, pf.c.y);
    run(pf.s, DT);
    expect(balls(pf.s, pf.b)[0].noDodge).toBe(true);
    expect(abilityFx(pf.b).seeInvisible).toBeTruthy();
    const fl = setup({ picks: ['c', 'c', 'c', 'c', 'c'] });
    const bird = tough(fl.s, 'bomber', fl.c.x + 2, fl.c.y);
    run(fl.s, DT);
    land(fl.s);
    expect(bird.slow).toBeCloseTo(0.3);
    expect(bird.vuln).toBeCloseTo(0.15);
  });
});

describe('Barrage Bastion: Spin-Up and Mastery', () => {
  it('the merge entry: 115,200 Bitcoin + 4,500 Shakes, x2 health, x1.7 damage (v0.24), +0.5 range, Spin-Up 4 x -15%', () => {
    const m = CONFIG.merges.multiTurret;
    expect(m).toMatchObject({ name: 'Barrage Bastion', ability: 'Spin-Up', cost: { gold: 115200, rp: 4500 }, hpMult: 2, rangeAdd: 0.5, damageMult: 1.7, fireIntervalMult: 1 });
    expect(m.spinUp).toEqual({ steps: 4, cut: 0.15, coolSeconds: 1 });
    expect(m.mastery.tiers.map((t) => t.name)).toEqual(['Belt Feed', 'Hot Start', 'Incendiary Rounds', 'Flak Curtain', 'Meltdown']);
    const { b } = setup({ merged: true });
    const f = fightStats(b);
    expect(f).toMatchObject({ shots: 4, volley: true });
    expect(Math.round(f.damage)).toBe(228); // (134 x 1.7, v0.24; 268 before)
  });

  it('every volley in range adds a step (cooldown -15% each, up to -60%); with nothing in range it loses a step a second', () => {
    const { s, b, c } = setup({ merged: true });
    const e = tough(s, 'grunt', c.x + 2, c.y);
    const cds = [];
    for (let v = 0; v < 5; v++) { b.cooldown = 0; b.volley = null; run(s, DT); cds.push(Math.round(b.cooldown * 1000) / 1000); }
    expect(b.spin).toBe(4);
    expect(cds).toEqual([2.125, 1.75, 1.375, 1, 1]);
    e.alive = false;
    b.volley = null;
    run(s, 1.005);
    expect(b.spin).toBe(3);
    run(s, 3);
    expect(b.spin).toBe(0);
  });

  it('Belt Feed: 6 balls a volley', () => {
    expect(volleyStats(setup({ merged: true, mastery: 1 }).b).balls).toBe(6);
  });

  it('Hot Start: each wave starts at 2 steps (held until its first volley), then cools a step every 2 s', () => {
    const { s, b, c } = setup({ merged: true, mastery: 2 });
    run(s, 5);
    expect(b.spin).toBe(2); // held: no enemy yet
    const e = tough(s, 'grunt', c.x + 2, c.y);
    run(s, DT);
    expect(b.spin).toBe(3);
    e.alive = false;
    run(s, 1.9);
    expect(b.spin).toBe(3);
    run(s, 0.2);
    expect(b.spin).toBe(2);
    expect(spinStats(b).cool).toBe(2);
  });

  it('Incendiary Rounds and Flak Curtain: at full Spin-Up, balls burn 10%/s for 3 s and ground flyers 2 s', () => {
    const { s, b, c } = setup({ merged: true, mastery: 4 });
    tough(s, 'grunt', c.x + 2, c.y);
    b.spin = 4;
    b.cooldown = 1; // not a new volley: the one in progress is at full spin
    b.volley = { kind: 'volley', left: 1, total: 4, timer: 0, gap: 0.15, shot: [], added: 0 };
    run(s, DT);
    const p = balls(s, b)[0];
    expect(p.fx).toMatchObject({ bleedOnHit: 0.1, bleedSeconds: 3, groundFlyers: 2 });
    const cold = setup({ merged: true, mastery: 4 });
    tough(cold.s, 'grunt', cold.c.x + 2, cold.c.y);
    run(cold.s, DT); // first volley: 1 step
    expect(balls(cold.s, cold.b)[0].fx && balls(cold.s, cold.b)[0].fx.bleedOnHit).toBeFalsy();
  });

  it('Meltdown: at full Spin-Up, every 6 s a sweep of 12 balls', () => {
    const { s, b, c } = setup({ merged: true, mastery: 5 });
    tough(s, 'grunt', c.x + 2, c.y);
    b.spin = 4;
    run(s, 5.9);
    expect(b.sweep).toBeFalsy();
    run(s, 0.2);
    expect(b.sweep).toMatchObject({ kind: 'sweep', total: 12 });
  });
});

describe('merge-partner highlight (v0.16)', () => {
  it('pulses a light green between 0xa6eeae and 0xe6ffe6 (not gold, never darker than 65% red)', () => {
    expect(MERGE_PULSE).toMatchObject({ from: 0xa6eeae, to: 0xe6ffe6 });
    const seen = [0, 100, 196, 300, 400, 589].map(mergePulseTint);
    for (const c of seen) {
      const g = (c >> 8) & 0xff, r = c >> 16;
      expect(g).toBeGreaterThan(r); // always greener than red
      expect(r).toBeGreaterThanOrEqual(0xa6); // light enough that the picture doesn't go dark
    }
    expect(mergePulseTint(Math.PI / 2 / MERGE_PULSE.speed)).toBe(0xe6ffe6);
    expect(mergePulseTint(-Math.PI / 2 / MERGE_PULSE.speed)).toBe(0xa6eeae);
  });

  it('the arrow: 36 px wide, 30 px over the picture, bobbing 6 px over 1.2 s at 60-80% opacity', () => {
    expect(MERGE_ARROW).toMatchObject({ key: 'ui_merge_arrow', width: 36, above: 30, bob: 6, period: 1200 });
    const poses = Array.from({ length: 120 }, (_, i) => mergeArrowPose(i * 10));
    const dys = poses.map((p) => p.dy), as = poses.map((p) => p.alpha);
    expect(Math.max(...dys) - Math.min(...dys)).toBeCloseTo(6, 1);
    expect(Math.min(...as)).toBeCloseTo(0.6, 2);
    expect(Math.max(...as)).toBeCloseTo(0.8, 2);
    expect(mergeArrowPose(0)).toMatchObject({ alpha: 0.7 });
    expect(mergeArrowPose(1200).dy).toBeCloseTo(mergeArrowPose(0).dy);
  });

  it('adds arrows for new partners and removes them for ones that are gone', () => {
    expect(mergeArrowDiff(['b1', 'b2'], ['b2', 'b3'])).toEqual({ add: ['b3'], remove: ['b1'] });
    expect(mergeArrowDiff(new Map([['b1', 0]]).keys(), [])).toEqual({ add: [], remove: ['b1'] });
  });
});
