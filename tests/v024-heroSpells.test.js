// v0.24 (Brady): Rage, Heal and Invisibility reach the walking heroes in their circle (by point) and the Locklair Mage's
// altar; Freeze, Heat and Lightning stay enemy-only. Effects show on the hero and end when it goes down.
import { describe, it, expect } from 'vitest';
import { stepSpells } from '../src/logic/spells.js';
import { fightableHeroes, hitHero } from '../src/logic/heroes.js';
import { rageRate, rageDamage } from '../src/logic/heroSpells.js';
import { heroEffects } from '../src/effectColors.js';
import { CONFIG } from '../src/config.js';
import { makeStateWithTownHall } from './helpers.js';

const S = CONFIG.fuelStation.spells;
const zone = (kind, x, y, extra = {}) => ({ id: `z${kind}`, kind, x, y, radius: 3, t: 5, stats: { ...S[kind], ...extra } });
const setup = () => {
  const s = makeStateWithTownHall({ tutorialDone: true }, 10);
  s.hero = { kind: 'brisket', status: 'ready', x: 10, y: 10, hp: 100, hpMax: 400 };
  s.queen = { kind: 'queen', status: 'ready', x: 30, y: 30, hp: 100, hpMax: 400 };
  s.wave.phase = 'active';
  return s;
};

describe('friendly spells on heroes', () => {
  it('Rage makes a hero inside attack faster and hit harder; one outside is untouched', () => {
    const s = setup();
    s.activeSpells = [zone('rage', 10, 10)];
    stepSpells(s, 0.1);
    expect(rageRate(s.hero)).toBeCloseTo(1 + S.rage.fireRatePct / 100);
    expect(rageDamage(s.hero)).toBeCloseTo(1 + S.rage.damagePct / 100);
    expect(rageRate(s.queen)).toBe(1);
    expect(heroEffects(s.hero)).toContain('rage');
  });

  it('Heal heals a hero up to its max', () => {
    const s = setup();
    s.activeSpells = [zone('heal', 10, 10)];
    for (let i = 0; i < 50; i++) stepSpells(s, 0.1);
    expect(s.hero.hp).toBeGreaterThan(100);
    expect(s.hero.hp).toBeLessThanOrEqual(400);
    expect(s.queen.hp).toBe(100);
  });

  it('Invisibility hides a hero: enemies can\'t target or hurt it', () => {
    const s = setup();
    s.activeSpells = [zone('invisibility', 10, 10)];
    stepSpells(s, 0.1);
    expect(fightableHeroes(s)).not.toContain(s.hero);
    const hp = s.hero.hp;
    hitHero(s, s.hero, 50);
    expect(s.hero.hp).toBe(hp);
    expect(heroEffects(s.hero)).toContain('hidden');
  });

  it('a hero that goes down loses its spell marks; marks fade once out of the circle', () => {
    const s = setup();
    s.activeSpells = [zone('rage', 10, 10)];
    stepSpells(s, 0.1);
    s.hero.status = 'down';
    s.activeSpells = [];
    stepSpells(s, 0.05);
    expect(s.hero.spellRageT).toBe(0);
    expect(rageRate(s.hero)).toBe(1);
  });

  it('enemy-only spells never touch heroes', () => {
    const s = setup();
    s.activeSpells = [zone('heat', 10, 10), zone('freeze', 10, 10)];
    for (let i = 0; i < 10; i++) stepSpells(s, 0.1);
    expect(s.hero.hp).toBe(100);
    expect(heroEffects(s.hero)).toEqual([]);
  });
});
