// v0.19: a second Mastery path for every merged defense (Path B), picked like the perk paths: the first tier researched
// locks the type to its path, a paid Reset path clears it (no refund), and older saves keep their tiers on Path A.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { maxLevel, levelStats, masteryFxOf } from '../src/logic/buildings.js';
import { towerFireInterval } from '../src/logic/abilities.js';
import {
  mergeBuildings, checkMastery, masteryLevel, masteryPathOf, masteryPathName, masteryTier, masteryRespecCost, checkMasteryRespec,
  syncMastery, MERGE_TYPES
} from '../src/logic/merge.js';
import { stepDefenses, stepProjectiles } from '../src/logic/combat.js';
import { serializeGame, parseSave, deserializeGame } from '../src/logic/save.js';
import { GameState } from '../src/state/GameState.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';
import { netStats, fireNets, stepSkyNets } from '../src/logic/skyNet.js';
import { wallStats, raiseWalls, stepWizardWalls } from '../src/logic/wizardWall.js';
import { zapStats, zap } from '../src/logic/flockZap.js';
import { harpoonStats } from '../src/logic/harpoon.js';
import { barrelStats } from '../src/logic/barrelBurst.js';
import { lanceStats, lanceLine } from '../src/logic/solarLance.js';
import { spinStats } from '../src/logic/multiTurret.js';
import { masteryBars } from '../src/logic/perkStats.js';

const village = (extra = {}) => {
  const s = makeStateWithTownHall({ gold: 2000000, researchPoints: 9000, research: {}, tutorialDone: true, tutorialStep: 99, ...extra }, 15); // (v0.24: VH15 opens every Mastery tier)
  addBuilding(s, 'rvlab', 21, 11, 10);
  return s;
};
const merged = (s, type) => {
  const a = addBuilding(s, type, 13, 15, maxLevel(type)), b = addBuilding(s, type, 21, 15, maxLevel(type));
  mergeBuildings(s, a.id, b.id);
  return a;
};
/** A merged `type` with `n` Mastery tiers on `path`. */
const mastered = (type, n, path = 'b') => {
  const s = village();
  const b = merged(s, type);
  s.mastery = { [type]: n };
  s.masteryPath = path === 'b' ? { [type]: 'b' } : {};
  syncMastery(s);
  s.wave.phase = 'active';
  return { s, b };
};
const tough = (s, kind, x, y) => addEnemy(s, kind, x, y, { hp: 1e7, maxHp: 1e7 });
const gameState = () => {
  const gs = new GameState({ storage: null });
  Object.assign(gs, village(), { emit: GameState.prototype.emit, listeners: new Map() });
  return gs;
};

describe('Mastery paths: data', () => {
  it('every merged type has a named Path A and a Path B of five tiers, each with its own name and text', () => {
    for (const t of MERGE_TYPES) {
      const M = CONFIG.merges[t].mastery;
      expect(M.pathName, t).toBeTruthy();
      expect(M.pathB.name, t).toBeTruthy();
      expect(M.pathB.tiers).toHaveLength(5);
      const names = [...M.tiers, ...M.pathB.tiers].map((x) => x.name);
      expect(new Set(names).size, t).toBe(10);
      for (const tier of M.pathB.tiers) {
        expect(tier.desc, tier.name).not.toMatch(/[()]/);
        expect(tier.desc.length, tier.name).toBeLessThanOrEqual(110);
        expect(Object.keys(tier.fx).length, tier.name).toBeGreaterThan(0);
      }
      expect(masteryPathName(t, 'a')).toBe(M.pathName);
      expect(masteryPathName(t, 'b')).toBe(M.pathB.name);
      expect(masteryTier(t, 1, 'b').name).toBe(M.pathB.tiers[0].name);
      expect(masteryTier(t, 1, 'b').cost).toBe(M.costs[0]); // both paths cost the same
    }
  });

  it('Path A works as before: a later tier replaces an earlier one, and every Path A number only rises', () => {
    for (const t of MERGE_TYPES) {
      for (let n = 1; n <= 5; n++) {
        const old = {};
        for (const tier of CONFIG.merges[t].mastery.tiers.slice(0, n)) for (const [k, v] of Object.entries(tier.fx)) old[k] = old[k] === undefined ? v : Math.max(old[k], v);
        expect(masteryFxOf({ type: t, merged: true, level: maxLevel(t), mastery: n }), `${t} ${n}`).toEqual(old);
      }
    }
  });
});

describe('Mastery paths: picking, the lock and Reset path', () => {
  it('the first tier picks the path; the other path is locked until a paid reset, with no refund', () => {
    const gs = gameState();
    gs.research = { wizard: ['b', 'b', 'b', 'b', 'b'] }; // (v0.22.3: Mastery waits for a finished perk path)
    const a = merged(gs, 'wizard');
    gs.researchPoints = 20000; // (the merge cost Shakes; v0.24.3: enough for two dearer tiers and the reset)
    expect(masteryPathOf(gs, 'wizard')).toBeNull();
    expect(checkMastery(gs, 'wizard', 1, 'b').ok).toBe(true);
    const r = gs.researchMastery('wizard', 1, 'b');
    expect(r).toMatchObject({ ok: true, tier: 1, path: 'b' });
    expect(masteryPathOf(gs, 'wizard')).toBe('b');
    expect(a).toMatchObject({ mastery: 1, masteryPath: 'b' });
    expect(wallStats(a).every).toBe(7);                                            // Quick Cast
    expect(checkMastery(gs, 'wizard', 2, 'a')).toMatchObject({ ok: false, reason: 'Locked to Mastery B. Reset Mastery to switch' });
    expect(gs.researchMastery('wizard', 2, 'a').ok).toBe(false);
    expect(gs.researchMastery('wizard').ok).toBe(true);                            // the next tier, on its own path
    expect(masteryLevel(gs, 'wizard')).toBe(2);
    // Reset: half the tiers' Shakes, the tiers gone, either path open again.
    const cost = Math.round((CONFIG.merges.wizard.mastery.costs[0] + CONFIG.merges.wizard.mastery.costs[1]) * CONFIG.rules.respecShare);
    expect(masteryRespecCost(gs, 'wizard')).toBe(cost);
    const rp = gs.researchPoints;
    expect(gs.respecMastery('wizard')).toMatchObject({ ok: true, cost });
    expect(gs.researchPoints).toBe(rp - cost);
    expect(masteryLevel(gs, 'wizard')).toBe(0);
    expect(masteryPathOf(gs, 'wizard')).toBeNull();
    expect(a.mastery).toBeUndefined();
    expect(a.masteryPath).toBeUndefined();
    expect(checkMasteryRespec(gs, 'wizard').reason).toBe('Nothing to reset');
    gs.researchPoints = 8000;
    expect(gs.researchMastery('wizard', 1, 'a')).toMatchObject({ ok: true, path: 'a' });
    expect(a.masteryPath).toBeUndefined();
    expect(wallStats(a).length).toBe(CONFIG.merges.wizard.wall.length + 1.5); // Wider Wall
  });

  it('Reset path waits for the wave to end and needs the Shakes', () => {
    const gs = gameState();
    gs.research = { flock: ['a', 'a', 'a', 'a', 'a'] };
    merged(gs, 'flock');
    gs.researchMastery('flock', 1, 'b');
    gs.wave.phase = 'active';
    expect(checkMasteryRespec(gs, 'flock').reason).toBe('Not during a wave');
    gs.wave.phase = 'idle';
    gs.researchPoints = 0;
    expect(checkMasteryRespec(gs, 'flock').ok).toBe(false);
  });

  it('a building merged later gets its type\'s Mastery path too', () => {
    const s = village();
    s.mastery = { spear: 2 }; s.masteryPath = { spear: 'b' };
    const b = merged(s, 'spear');
    expect(b).toMatchObject({ mastery: 2, masteryPath: 'b' });
    expect(harpoonStats(b).mult).toBe(2);
  });
});

describe('Mastery paths: saves', () => {
  it('Path B round-trips; an older save with Mastery and no path keeps its tiers on Path A', () => {
    const { s, b } = mastered('archer', 3, 'b');
    const saved = serializeGame(s);
    expect(saved.masteryPath).toEqual({ archer: 'b' });
    const data = deserializeGame(parseSave(JSON.stringify(saved)).data);
    expect(data.masteryPath).toEqual({ archer: 'b' });
    expect(data.buildings.find((x) => x.id === b.id)).toMatchObject({ mastery: 3, masteryPath: 'b' });
    const old = { ...saved };
    delete old.masteryPath;
    const parsed = parseSave(JSON.stringify(old));
    expect(parsed.status).toBe('ok');
    const gs = new GameState({ storage: null });
    gs.loadFromSave(parsed.data);
    expect(masteryLevel(gs, 'archer')).toBe(3);
    expect(masteryPathOf(gs, 'archer')).toBe('a');
    expect(gs.buildings.find((x) => x.id === b.id).masteryPath).toBeUndefined();
  });

  it('a broken Mastery path is rejected', () => {
    const { s } = mastered('archer', 1, 'b');
    const bad = (mut) => { const o = JSON.parse(JSON.stringify(serializeGame(s))); mut(o); return parseSave(JSON.stringify(o)).status; };
    expect(bad((o) => { o.masteryPath = { archer: 'c' }; })).toBe('invalid');
    expect(bad((o) => { o.masteryPath = { mousetrap: 'b' }; })).toBe('ok'); // (v0.19.9: a type that doesn't merge is set aside in `retired`)
    expect(bad((o) => { o.masteryPath = ['b']; })).toBe('invalid');
    expect(bad((o) => { o.masteryPath = { archer: 'a' }; })).toBe('ok');
  });
});

describe('Mastery Path B effects', () => {
  it('Mega Cannon, Bowling Ball: a wider ball that knocks enemies on and leaves them taking more damage', () => {
    const { s, b } = mastered('cannon', 5);
    const cx = b.col + 1, cy = b.row + 1;
    tough(s, 'grunt', cx + 3, cy);
    const inLine = tough(s, 'grunt', cx + 4.5, cy + 0.9); // outside the plain ball's 0.55, inside 0.55 x 2
    const x0 = inLine.x;
    b.cooldown = 0;
    stepDefenses(s, 0.01);
    for (let i = 0; i < 100; i++) stepProjectiles(s, 0.02);
    expect(inLine.hp).toBeLessThan(1e7);
    expect(inLine.x).toBeGreaterThan(x0 + 1);  // knocked on the way the ball rolled
    expect(inLine.vuln).toBe(0.35);            // Perfect Game
  });

  it('Locklair Citadel, Heavy Ballista: 7x bolts, two at once, bursting on the enemies around', () => {
    const { s, b } = mastered('archer', 5);
    const cx = b.col + 1, cy = b.row + 1;
    const t1 = tough(s, 'grunt', cx + 3, cy), t2 = tough(s, 'grunt', cx - 3, cy), near = tough(s, 'grunt', cx + 4.5, cy);
    t2.hp = 2e7; t2.maxHp = 2e7;
    b.boltCount = CONFIG.merges.archer.bolt.every - 1;
    b.cooldown = 0;
    stepDefenses(s, 0.01);
    const bolts = s.projectiles.filter((p) => p.bolt);
    expect(bolts).toHaveLength(2);
    expect(new Set(bolts.map((p) => p.targetId))).toEqual(new Set([t1.id, t2.id]));
    const shot = levelStats('archer', maxLevel('archer')).damage * CONFIG.merges.archer.fireIntervalMult;
    for (const p of bolts) expect(p.damage).toBeCloseTo(shot * 7 * CONFIG.merges.archer.damageMult / CONFIG.merges.archer.fireIntervalMult, 0);
    for (let i = 0; i < 100; i++) stepProjectiles(s, 0.02);
    expect(near.hp).toBeLessThan(1e7);         // Siege Bolt's burst, 2 tiles
    expect(s.events.some((e) => e.name === 'boltBurst' && e.data.radius === 2)).toBe(true); // (GameScene draws it)
  });

  it('Litman Triple Mortar, Carpet Bomb: five shells at 75%, each leaving a fire patch', () => {
    const { s, b } = mastered('mortar', 5);
    const cx = b.col + 1, cy = b.row + 1;
    for (let k = 0; k < 6; k++) tough(s, 'grunt', cx + 3 + k * 0.4, cy + (k % 2) * 1.5);
    b.cooldown = 0;
    stepDefenses(s, 0.01);
    const shells = s.projectiles.filter((p) => p.shellFire);
    expect(shells).toHaveLength(5);
    for (let i = 0; i < 150; i++) stepProjectiles(s, 0.02);
    expect(s.pools.filter((p) => p.kind === 'fire').length).toBeGreaterThanOrEqual(5);
  });

  it('Missile Silo, Flak Net: nets every 3 s that burst as they open and hurt every second', () => {
    const { s, b } = mastered('firework', 5);
    const st = netStats(b);
    expect(st.every).toBe(3);
    expect(st.burst).toBeGreaterThan(0);
    expect(st.dps).toBeCloseTo(st.burst / 6);
    const cx = b.col + 1, cy = b.row + 1;
    const flyer = tough(s, 'bomber', cx + 3, cy);
    expect(fireNets(s, b)).toHaveLength(1);
    stepSkyNets(s, st.flightTime + 0.01);
    expect(1e7 - flyer.hp).toBeGreaterThanOrEqual(st.burst * 0.99);
    const after = flyer.hp;
    stepSkyNets(s, 1);
    expect(after - flyer.hp).toBeGreaterThan(0);
  });

  it('Gandolf the Grand, Arcane Ward: held enemies take more damage, and a fading wall blasts', () => {
    const { s, b } = mastered('wizard', 5);
    const st = wallStats(b);
    expect(st.every).toBe(5);
    expect(st.vuln).toBe(0.4);
    const cx = b.col + 1, cy = b.row + 1;
    tough(s, 'grunt', cx + 3, cy);
    const walls = raiseWalls(s, b);
    expect(walls.length).toBe(1);
    const w = walls[0];
    const near = tough(s, 'grunt', (w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2);
    const hp0 = near.hp;
    stepWizardWalls(s, w.t + 0.01);
    expect(hp0 - near.hp).toBeGreaterThanOrEqual(st.blast * 0.99);
    expect(s.events.some((e) => e.name === 'wallBlast')).toBe(true);
  });

  it('F.L.O.C.K Mothership, Power Surge: harder, quicker zaps that slow', () => {
    const { s, b } = mastered('flock', 5);
    const st = zapStats(b);
    expect(st.every).toBe(0.6);
    expect(st.damage).toBeCloseTo(CONFIG.merges.flock.zap.damage * 2);
    const cx = b.col + 1, cy = b.row + 1;
    const e = tough(s, 'grunt', cx + 2, cy);
    zap(s, b);
    expect(e.slow).toBe(0.3);
    expect(e.slowTimer).toBe(1);
  });

  it('Harpoon Ballista, Barbed Harpoon; Diddy Trebuchet, Firebarrel; Great Pyramid, Sunfire; Barrage Bastion, Gatling', () => {
    const sp = mastered('spear', 5).b;
    expect(harpoonStats(sp)).toMatchObject({ every: 2, mult: 5, hold: 2.5 });
    const ca = mastered('catapult', 5).b;
    expect(barrelStats(ca)).toMatchObject({ mult: 1, poolDps: 2, poolTime: 2 });
    const { s, b: ra } = mastered('ra', 5);
    expect(lanceStats(ra)).toMatchObject({ mult: 1.5, reachAdd: 2, vuln: 0.35, vulnSeconds: 2 });
    const t = tough(s, 'grunt', ra.col + 4, ra.row + 1);
    const L = lanceLine(ra, t, 2), L0 = lanceLine(ra, t);
    expect(Math.hypot(L.x2 - L.x1, L.y2 - L.y1) - Math.hypot(L0.x2 - L0.x1, L0.y2 - L0.y1)).toBeCloseTo(2);
    const mt = mastered('multiTurret', 5).b;
    expect(spinStats(mt)).toMatchObject({ steps: 5, cut: 0.13, per: 2, cool: 3, fullMult: 1.5 });
    const idle = towerFireInterval({ ...mt, spin: 0 });
    expect(towerFireInterval({ ...mt, spin: 5 })).toBeCloseTo(idle * (1 - 0.65));
  });

  it('KSI Frost Fortress, Deep Freeze: every 3rd bottle freezes, and chilled enemies take more damage', () => {
    const { s, b } = mastered('ksi', 5);
    const cx = b.col + 1, cy = b.row + 1;
    const e = tough(s, 'grunt', cx + 3, cy);
    for (let k = 0; k < 3; k++) {
      b.cooldown = 0;
      stepDefenses(s, 0.01);
      for (let i = 0; i < 100; i++) stepProjectiles(s, 0.02);
    }
    expect(e.frozenT).toBeGreaterThan(0);
    expect(e.vuln).toBe(0.3);
  });

  it('the research window\'s bars show the tier\'s own number on its path', () => {
    const s = village();
    const b = merged(s, 'firework');
    const bars = masteryBars(s, b, 1, 'b');
    const own = bars.find((r) => r.label === 'Time between nets');
    expect(own).toMatchObject({ value: 6, next: 4.5, lowerIsBetter: true });
  });
});
