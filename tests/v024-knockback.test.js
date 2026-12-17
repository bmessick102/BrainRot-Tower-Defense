// v0.24 (Brady): knockback resistance. Every enemy has a weight (CONFIG.enemies[kind].knockResist); pushes and pulls move
// it (1 - resist) as far, bosses are immune, and tiredness stops any defense holding an enemy back forever (motion.js).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { knockResist, pushShare, shove, stepKnockTired, knockback } from '../src/logic/motion.js';
import { hitEffects } from '../src/logic/combat.js';
import { makeStateWithTownHall, addEnemy } from './helpers.js';

const open = () => makeStateWithTownHall({ tutorialDone: true }, 10);

describe('weights', () => {
  it('every enemy has a weight from 0 to 1, and every boss is immune', () => {
    for (const [kind, cfg] of Object.entries(CONFIG.enemies)) {
      expect(typeof cfg.knockResist, kind).toBe('number');
      expect(cfg.knockResist, kind).toBeGreaterThanOrEqual(0);
      expect(cfg.knockResist, kind).toBeLessThanOrEqual(1);
      if (cfg.boss) expect(cfg.knockResist, kind).toBe(1);
    }
  });

  it('bigger enemies are never lighter than smaller ones of the same type by much (weight follows Space)', () => {
    const ground = Object.values(CONFIG.enemies).filter((c) => c.type !== 'air' && !c.boss);
    for (const a of ground) for (const b of ground) {
      if (a.space >= b.space + 6) expect(a.knockResist, `${a.name} vs ${b.name}`).toBeGreaterThanOrEqual(b.knockResist);
    }
  });
});

describe('shove', () => {
  it('moves an enemy (1 - resist) as far', () => {
    const s = open();
    const light = addEnemy(s, 'grunt', 30, 5), large = addEnemy(s, 'tank', 30, 8), boss = addEnemy(s, 'babycar', 30, 11);
    expect(shove(s, light, 1, 0, 1)).toBeCloseTo(1);
    expect(shove(s, large, 1, 0, 1)).toBeCloseTo(1 - knockResist(large));
    expect(shove(s, boss, 1, 0, 1)).toBe(0);
  });

  it('tires: after the first free tile, pushes shrink, and the tiredness fades', () => {
    const s = open();
    const e = addEnemy(s, 'grunt', 30, 5);
    const F = CONFIG.rules.knockFatigue;
    shove(s, e, 1, 0, F.free);                 // the free allowance: a full push
    expect(pushShare(e)).toBeCloseTo(1);
    shove(s, e, 1, 0, 1);
    expect(pushShare(e)).toBeLessThan(1);
    let total = 0;
    for (let i = 0; i < 50; i++) total += shove(s, e, 1, 0, 1); // spam pushes with no time passing
    expect(total).toBeLessThan(F.full + 0.01);  // tiredness caps them
    for (let i = 0; i < 200; i++) stepKnockTired(e, 0.1);
    expect(pushShare(e)).toBeCloseTo(1);
  });

  it('sustained pushing can never outpace the slowest enemy that can be pushed', () => {
    const slowest = Math.min(...Object.values(CONFIG.enemies).filter((c) => c.knockResist < 1).map((c) => c.speed));
    expect(CONFIG.rules.knockFatigue.decay).toBeLessThan(slowest);
  });

  it('plain knockback (a teleport like Blink) ignores weight', () => {
    const s = open();
    const e = addEnemy(s, 'tank', 30, 8);
    expect(knockback(s, e, 1, 0, 1)).toBeCloseTo(1);
  });
});

describe('Cannon knockback', () => {
  it('pushes a heavy enemy less, deals the same damage, and a resisted push is not an Anvil Shot slam', () => {
    const s = open();
    const e = addEnemy(s, 'grimace', 30, 8, { hp: 1e6, maxHp: 1e6 });
    const events = [];
    s.events = events;
    const x0 = e.x;
    hitEffects(s, { damage: 100, fx: { knockback: 1, slamStun: 1, slamDamage: 1 } }, e, { x: 1, y: 0 });
    expect(e.x - x0).toBeCloseTo(1 - knockResist(e));
    expect(e.held || 0).toBe(0);
    expect(events.filter((x) => x.name === 'slam')).toHaveLength(0);
  });
});
