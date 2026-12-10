// Captain Case-O (v0.18, src/logic/caseo.js): his launch pad, the minigun's spin-up and overheat, Zero-G, his perks,
// and saves.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import {
  ensureCaseo, stepCaseo, caseoStats, fireRate, useZeroG, checkZeroG, caseoAfterWave, caseoWaveStarted, getCaseoAltar, damageCaseo
} from '../src/logic/caseo.js';
import { queenStats } from '../src/logic/queen.js';
import { fightableHeroes, heroOfAltar, heroStatsFor, heroAbilityProgress } from '../src/logic/heroes.js';
import { limitFor, checkBuy, levelStats, buildCost, HERO_TYPES, maxLevel } from '../src/logic/buildings.js';
import { hotbarSlots } from '../src/logic/hotbar.js';
import { footprintCenter } from '../src/logic/grid.js';
import { serializeGame, parseSave } from '../src/logic/save.js';
import { ABILITIES } from '../src/abilityConfig.js';
import { GameState } from '../src/state/GameState.js';
import { getCapacity } from '../src/logic/economy.js';
import { makeStateWithTownHall, addBuilding, addEnemy, shakeCapAt } from './helpers.js';

const H = CONFIG.caseoAltar.hero, M = H.minigun, Z = H.zeroG;
function village(level = 1, picks = null) {
  const s = makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, clock: { phase: 'day', t: 0 } }, 15);
  const altar = addBuilding(s, 'caseoAltar', 10, 10, level);
  if (picks) altar.picks = picks;
  const h = ensureCaseo(s);
  return { s, altar, h, home: footprintCenter(altar) };
}
const wave = (s) => { s.wave = { ...s.wave, phase: 'active', number: 3, queues: {}, paths: [], bountyEarned: 0 }; };
const run = (s, seconds, dt = 0.05) => { for (let t = 0; t < seconds - 1e-9; t += dt) stepCaseo(s, dt); };
const tough = { hp: 1e9, maxHp: 1e9 };
const shots = (s) => s.events.filter((ev) => ev.name === 'caseoShot').length;

describe('Captain Case-O: his launch pad', () => {
  it('1 allowed from Village Hall 15, a hero (20 levels)', () => {
    expect([1, 14, 15, 20].map((th) => limitFor('caseoAltar', th))).toEqual([0, 0, 1, 1]);
    expect(checkBuy(makeStateWithTownHall({ gold: 1e7 }, 14), 'caseoAltar').ok).toBe(false);
    expect(checkBuy(makeStateWithTownHall({ gold: 1e7 }, 15), 'caseoAltar').ok).toBe(true);
    expect(HERO_TYPES).toContain('caseoAltar');
    expect(maxLevel('caseoAltar')).toBe(20);
  });

  it('Level 1 costs Bitcoin (inside the Hall 15 store); Levels 2-20 cost Shakes that fit the Shake cap at their hall', () => {
    expect(buildCost('caseoAltar')).toBe(300000);
    expect(levelStats('caseoAltar', 1).costCurrency).toBeUndefined();
    const s = makeStateWithTownHall({}, 15);
    for (let i = 0; i < limitFor('storage', 15); i++) addBuilding(s, 'storage', i * 3, 0, maxLevel('storage'));
    expect(buildCost('caseoAltar')).toBeLessThan(getCapacity(s));
    for (let l = 2; l <= 20; l++) {
      const L = levelStats('caseoAltar', l);
      expect(L.costCurrency, `Lv${l}`).toBe('rp');
      expect(L.cost, `Lv${l}`).toBeLessThanOrEqual(shakeCapAt(L.townHall));
    }
    expect(CONFIG.caseoAltar.levels.map((l) => l.townHall)).toEqual([...Array(15).fill(15), 16, 17, 18, 19, 20]);
  });

  it('his stats come from the pad; at full spin he out-damages the Queen at the same level, with less spare at the start', () => {
    const { altar, h } = village(3);
    expect(h.hp).toBe(CONFIG.caseoAltar.levels[2].heroHp);
    const st = caseoStats(altar);
    expect(st.damage).toBe(CONFIG.caseoAltar.levels[2].heroDamage);
    expect(st.attackRange).toBe(5);
    expect(st.guardRange).toBe(8);
    for (const l of [1, 10, 20]) {
      const c = caseoStats({ type: 'caseoAltar', level: l }), q = queenStats({ type: 'queenAltar', level: l });
      const full = c.damage * fireRate(c, 1), cold = c.damage * fireRate(c, 0), queen = q.damage / q.attackInterval;
      expect(full / queen, `Lv${l}`).toBeGreaterThan(1.3);
      expect(cold / queen, `Lv${l}`).toBeLessThan(0.6);
    }
  });

  it('is one of the fightable heroes; heroes.js finds him from his pad', () => {
    const { s, altar, h } = village();
    expect(fightableHeroes(s)).toContain(h);
    expect(heroOfAltar(s, altar)).toBe(h);
    expect(heroStatsFor(altar).maxHp).toBe(h.hpMax);
    expect(heroAbilityProgress(altar).label).toBe('Zero-G duration');
  });
});

describe('his minigun: spin-up, overheat, cooling', () => {
  it('starts slow and spins up to the full rate over spinUpSeconds', () => {
    const { s, h, home } = village();
    wave(s);
    addEnemy(s, 'tank', home.x + 3, home.y, { ...tough });
    run(s, 1);
    const first = shots(s);
    expect(h.spin).toBeGreaterThan(0.3);
    expect(h.spin).toBeLessThan(0.5);
    run(s, M.spinUpSeconds);
    expect(h.spin).toBe(1);
    const before = shots(s);
    run(s, 1);
    expect(shots(s) - before).toBeGreaterThanOrEqual(M.maxRate - 1);
    expect(first).toBeLessThan(M.maxRate * 0.6); // the first second is much slower
  });

  it('overheats after heatMax shots: no shots for overheatSeconds, then heat 0 and the spin from 0', () => {
    const { s, h, home } = village();
    wave(s);
    addEnemy(s, 'tank', home.x + 3, home.y, { ...tough });
    let t = 0;
    while (!(h.overheatT > 0) && t < 30) { stepCaseo(s, 0.05); t += 0.05; }
    expect(h.overheatT).toBeGreaterThan(0);
    expect(shots(s)).toBe(M.heatMax / M.heatPerShot);
    expect(s.events.some((ev) => ev.name === 'caseoOverheat')).toBe(true);
    const n = shots(s);
    run(s, M.overheatSeconds - 0.1);
    expect(shots(s)).toBe(n);
    run(s, 0.2);
    expect(h.overheatT).toBe(0);
    expect(h.spin).toBeLessThan(0.2);
    expect(s.events.some((ev) => ev.name === 'caseoCooled')).toBe(true);
  });

  it('cools down once he stops firing for a moment, and winds down without a target', () => {
    const { s, h, home } = village();
    wave(s);
    const e = addEnemy(s, 'tank', home.x + 3, home.y, { ...tough });
    run(s, 4);
    const heat = h.heat;
    expect(heat).toBeGreaterThan(20);
    e.alive = false;
    run(s, M.coolDelay + 1);
    expect(h.heat).toBeCloseTo(Math.max(0, heat - M.coolPerSecond), 0);
    expect(h.spin).toBeLessThan(1 - M.spinDownPerSecond);
  });

  it('a Frigo Camillo chill turns the barrels slower', () => {
    const a = village(), b = village();
    for (const v of [a, b]) { wave(v.s); addEnemy(v.s, 'tank', v.home.x + 3, v.home.y, { ...tough }); }
    b.h.frigoSlow = 50;
    for (let i = 0; i < 40; i++) { b.h.frigoSlow = 50; stepCaseo(a.s, 0.05); stepCaseo(b.s, 0.05); }
    expect(b.h.spin).toBeLessThan(a.h.spin * 0.6);
  });

  it('shoots flyers too', () => {
    const { s, home } = village();
    wave(s);
    const f = addEnemy(s, 'bomber', home.x, home.y + 4, { hp: 5000, maxHp: 5000 });
    run(s, 3);
    expect(f.hp).toBeLessThan(5000);
  });
});

describe('Zero-G', () => {
  it('floats every non-boss enemy within its radius (held, +vulnPct% damage), slows bosses, vents the gun; once a wave', () => {
    const { s, h, home } = village();
    wave(s);
    caseoWaveStarted(s);
    const near = addEnemy(s, 'grunt', home.x + 2, home.y, { ...tough });
    const far = addEnemy(s, 'grunt', home.x + Z.radius + 2, home.y, { ...tough });
    const boss = addEnemy(s, 'tropy', home.x, home.y + 1, { ...tough, boss: true });
    h.heat = 90; h.overheatT = 1;
    expect(checkZeroG(s).ok).toBe(true);
    expect(useZeroG(s).ok).toBe(true);
    const st = caseoStats(getCaseoAltar(s));
    expect(near.floatT).toBeCloseTo(st.zeroGSeconds, 5);
    expect(near.held).toBeGreaterThan(0);
    expect(far.floatT || 0).toBe(0);
    expect(boss.floatT || 0).toBe(0);
    expect(h.heat).toBe(0);
    expect(h.overheatT).toBe(0);
    expect(s.zeroGFields).toHaveLength(1);
    expect(s.events.some((ev) => ev.name === 'caseoZeroG')).toBe(true);
    expect(checkZeroG(s)).toMatchObject({ ok: false });
    run(s, st.zeroGSeconds + 0.1);
    expect(near.floatT).toBe(0);
    expect(s.zeroGFields).toHaveLength(0);
  });

  it('is on the hotbar while he has a pad; only in a wave', () => {
    const { s } = village();
    expect(hotbarSlots(s).find((x) => x.id === 'zerog')).toBeTruthy();
    expect(checkZeroG(s).ok).toBe(false);
    wave(s);
    caseoWaveStarted(s);
    expect(hotbarSlots(s).find((x) => x.id === 'zerog').ready).toBe(true);
  });

  it('lasts longer every 5 pad levels', () => {
    const lo = caseoStats({ type: 'caseoAltar', level: 1 }).zeroGSeconds;
    const hi = caseoStats({ type: 'caseoAltar', level: 20 }).zeroGSeconds;
    expect(lo).toBe(Z.seconds);
    expect(hi).toBeCloseTo(Z.seconds + Z.secondsPerMilestone * Math.floor(20 / CONFIG.heroAbilityLevelInterval), 5);
  });
});

describe('his perks (RV Lab: Heavy Gunner, Gravity Well, Mission Control)', () => {
  it('three paths of five tiers', () => {
    expect(Object.keys(ABILITIES.caseoAltar).filter((k) => ['a', 'b', 'c'].includes(k))).toEqual(['a', 'b', 'c']);
    for (const p of ['a', 'b', 'c']) expect(ABILITIES.caseoAltar[p].tiers).toHaveLength(5);
    expect(ABILITIES.caseoAltar.a.name).toBe('Heavy Gunner');
  });

  it('Quick Spool spins up faster; Heat Sinks hold more heat and cool faster; Second Launch gives a second Zero-G', () => {
    const base = caseoStats({ type: 'caseoAltar', level: 1 });
    const a = caseoStats({ type: 'caseoAltar', level: 1, picks: ['a', 'a', 'a'] });
    expect(a.spinUpSeconds).toBeLessThan(base.spinUpSeconds);
    expect(a.heatMax).toBeGreaterThan(base.heatMax);
    expect(a.cool).toBeGreaterThan(base.cool);
    const b = caseoStats({ type: 'caseoAltar', level: 1, picks: ['b', 'b', 'b', 'b'] });
    expect(b.zeroGCharges).toBe(2);
    expect(b.zeroGRadius).toBeGreaterThan(base.zeroGRadius);
  });
});

describe('knockouts, naps and saves', () => {
  it('knocked out in a raid he stays down until it ends, then naps', () => {
    const { s, h } = village();
    wave(s);
    damageCaseo(s, 1e9);
    expect(h.status).toBe('down');
    expect(fightableHeroes(s)).not.toContain(h);
    s.wave.phase = 'idle';
    caseoAfterWave(s);
    expect(['asleep', 'ready', 'waking']).toContain(h.status);
  });

  it('round-trips: only his nap is saved, on his pad', () => {
    const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
    const gs = new GameState({ storage: store() });
    gs.startNew();
    gs.buildings[0].level = 15; gs.tutorialDone = true; gs.tutorialStep = 10;
    addBuilding(gs, 'caseoAltar', 12, 12, 4);
    ensureCaseo(gs);
    const saved = serializeGame(gs);
    const pad = saved.buildings.find((b) => b.type === 'caseoAltar');
    pad.heroSleep = 30;
    const json = JSON.stringify(saved);
    expect(json).not.toContain('overheatT');
    const back = new GameState({ storage: store() });
    back.loadFromSave(parseSave(json).data);
    expect(ensureCaseo(back).status).toBe('asleep');
    expect(ensureCaseo(back).sleepT).toBe(30);
    expect(getCaseoAltar(back).level).toBe(4);
  });
});
