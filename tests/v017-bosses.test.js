// v0.17 bosses (docs/design/v0.17.0-design-bosses.md): the Brainrot Blimp, Skibidi Drill, Tung Tung Tronco and Glurbo
// Catapult, their schedule (bossSchedule.js), the Bosses tab and boss facing.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS, spawnEnemy, stepEnemy, removeDeadEnemies, babyCarBurstSize } from '../src/logic/enemies.js';
import {
  catapultAmmo, drillMaxAlive, logHitDamage, stepBossShots, bellHitsDrill, plantDrill, groundSpot, drillToiletsAlive
} from '../src/logic/bosses.js';
import { bossKinds, newBossKinds, bossesForWave, bossDebutAt, rotationBoss, bossSpace, metBosses } from '../src/logic/bossSchedule.js';
import { nextWaveInfo, nextWaveComposition, waveCapacity, waveStage, babyCarCount, bossWaveCars, stepWaveSpawning } from '../src/logic/waves.js';
import { damageEnemy } from '../src/logic/combat.js';
import { footprintCenter, distanceToFootprint } from '../src/logic/grid.js';
import { gridToScreen } from '../src/logic/iso.js';
import { enemyCategory } from '../src/enemyText.js';
import { enemyCategoryOf, enemyTabKinds } from '../src/howToPlayGrid.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const E = CONFIG.enemies;
const NEW = ['blimp', 'drill', 'tronco', 'glurbocat'];
const hallOf = (s) => s.buildings.find((b) => b.type === 'townHall');
/** A state at wave n (the bosses read state.wave.number), its town hall tough enough to take every hit. */
function stateAt(n, extra = {}) {
  const s = makeStateWithTownHall({ debuted: [], ...extra });
  s.wave = { ...s.wave, phase: 'active', number: n, queues: {}, paths: [], bountyEarned: 0 };
  s.wavesCleared = n - 1;
  const h = hallOf(s);
  h.hp = h.maxHp = 1e7;
  return s;
}
const run = (s, e, seconds, dt = 0.05) => { for (let t = 0; t < seconds - 1e-9 && e.alive; t += dt) { stepEnemy(s, e, dt); stepBossShots(s, dt); } };
const events = (s, name) => s.events.filter((x) => x.name === name);

describe('the four bosses (config and the Bosses tab)', () => {
  it('exist as boss: true with the agreed keys, debut waves and stats', () => {
    expect(bossKinds()).toEqual(['babycar', ...NEW.filter((k) => ENEMY_KINDS.includes(k))].sort((a, b) => bossKinds().indexOf(a) - bossKinds().indexOf(b)));
    expect(newBossKinds()).toEqual(['blimp', 'drill', 'tronco', 'glurbocat']);
    expect(NEW.map((k) => E[k].fromWave)).toEqual([60, 70, 80, 100]);
    for (const k of NEW) {
      expect(ENEMY_KINDS).toContain(k);
      expect(E[k].boss).toBe(true);
      expect(E[k].space).toBeGreaterThanOrEqual(30);
    }
    expect(E.blimp.type).toBe('air');
    expect(E.blimp.deathSpawn).toBe(E.babycar.deathSpawn); // the Blimp's army is Da Baby Car's burst (shared config)
  });

  it('the Bosses tab holds only boss: true enemies; the old heavy enemies are on Ground', () => {
    for (const k of ['babycar', ...NEW]) {
      expect(enemyCategory(k)).toBe('bosses');
      expect(enemyCategoryOf(k)).toBe('bosses');
    }
    for (const k of ['lirili', 'patapim', 'grimace', 'glurbo']) expect(enemyCategoryOf(k)).toBe('ground');
    expect(enemyTabKinds('bosses').sort()).toEqual(['babycar', ...NEW].sort());
    expect(enemyTabKinds('air')).not.toContain('blimp');
  });

  it('standoffs are inside Litman Mortar range (Level 1), so a long-range defense can always answer', () => {
    const mortar = CONFIG.defenses.mortar.range;
    for (const k of ['tronco', 'glurbocat']) expect(E[k].standoff).toBeLessThan(mortar);
  });
});

describe('boss facing', () => {
  it('is set once from the side of the screen it spawns on, and never changes', () => {
    const s = stateAt(80, { debuted: ['blimp', 'drill', 'tronco'] });
    const c = footprintCenter(hallOf(s));
    const hx = gridToScreen(c.x, c.y).x;
    for (const [path, kind] of [['left', 'tronco'], ['right', 'tronco'], ['stairsLeft', 'blimp'], ['cave', 'blimp'], ['stoneBridge', 'drill'], ['right', 'babycar']]) {
      const e = spawnEnemy(s, kind, path);
      const left = gridToScreen(e.x, e.y).x > hx;
      expect([path, kind, e.faceLeft]).toEqual([path, kind, left]);
      run(s, e, 6);
      expect(e.faceLeft).toBe(left);
    }
  });
});

describe('Brainrot Blimp', () => {
  it('flies a straight line to the Village Hall over everything and bombs it', () => {
    const s = stateAt(60);
    addBuilding(s, 'wall', 30, 12); // in the way: ignored
    const e = spawnEnemy(s, 'blimp', 'right');
    expect(e.routeT).toBe(E.blimp.routeSeconds);
    const x0 = e.x, y0 = e.y, c = footprintCenter(hallOf(s));
    for (let i = 0; i < 400; i++) {
      run(s, e, 1);
      // Always on the line from where it appeared to the hall's center.
      const cross = (c.x - x0) * (e.y - y0) - (c.y - y0) * (e.x - x0);
      expect(Math.abs(cross) / Math.hypot(c.x - x0, c.y - y0)).toBeLessThan(1e-6);
      if (e.attacking) break;
    }
    expect(e.routeT).toBe(0);
    expect(e.attacking).toBe(true);
    const hp = hallOf(s).hp;
    run(s, e, E.blimp.attackInterval + CONFIG.projectiles.bomber.dropTime + 0.2);
    expect(events(s, 'blimpBomb').length).toBeGreaterThan(0);
    expect(hallOf(s).hp).toBeLessThan(hp);
  });

  it('shot down, it crashes on what is below and drops Da Baby Car\'s army on free ground', () => {
    const s = stateAt(60);
    const hall = hallOf(s), c = footprintCenter(hall);
    const near = addBuilding(s, 'cannon', hall.col + 4, hall.row); // within crash.radius of the hall's edge?
    const e = spawnEnemy(s, 'blimp', 'right');
    e.x = c.x; e.y = c.y;
    const nearHp = near.hp, hallHp = hall.hp, before = new Set(s.enemies.map((o) => o.id));
    e.alive = false; e.hp = 0;
    removeDeadEnemies(s);
    expect(events(s, 'blimpCrash').length).toBe(1);
    expect(hallHp - hall.hp).toBe(E.blimp.crash.damage);
    if (distanceToFootprint(near, c.x, c.y) <= E.blimp.crash.radius) expect(near.hp).toBeLessThan(nearHp);
    else expect(near.hp).toBe(nearHp);
    const troops = s.enemies.filter((o) => !before.has(o.id));
    expect(troops.length).toBe(Math.min(babyCarBurstSize(E.blimp, 60), E.blimp.deathSpawn.maxCount));
    for (const t of troops) expect(E[t.kind].type).not.toBe('air');
    const spot = groundSpot(s, c.x, c.y);
    expect(distanceToFootprint(hall, spot.x, spot.y)).toBeGreaterThan(0); // never inside the hall it crashed on
  });
});

describe('Tung Tung Tronco: Log Roll', () => {
  it('stops at its standoff and rolls logs: 25% less per hit, walls count, 4 hits, 9 tiles', () => {
    expect([0, 1, 2, 3].map((i) => logHitDamage(E.tronco, i))).toEqual([300, 225, 150, 75]);
    const s = stateAt(80);
    const hall = hallOf(s), c = footprintCenter(hall);
    const e = spawnEnemy(s, 'tronco', 'right');
    e.entry = null; e.route = [];
    e.x = c.x + 14; e.y = c.y; // straight east of the hall, on open ground
    e.targetId = hall.id;
    for (let i = 0; i < 80 && !e.inRange; i++) run(s, e, 0.5);
    const d = Math.hypot(e.x - c.x, e.y - c.y);
    expect(d).toBeLessThanOrEqual(E.tronco.standoff + 1e-6);
    expect(d).toBeGreaterThanOrEqual(E.tronco.standoff - E.tronco.standoffMargin - 0.3);
    // Now three walls between it and the hall: the log hits each, then the hall (4 hits).
    const hallEdge = Math.max(...[0, 1, 2, 3, 4, 5, 6].filter((k) => distanceToFootprint(hall, c.x + k, c.y) === 0)) + 1;
    const walls = [0, 1, 2].map((k) => addBuilding(s, 'wall', Math.floor(c.x + hallEdge + k), Math.floor(c.y)));
    for (const w of walls) { w.hp = w.maxHp = 1e5; }
    run(s, e, E.tronco.logRoll.every + 2);
    expect(events(s, 'logRolled').length).toBeGreaterThan(0);
    const hits = events(s, 'logHit');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.length).toBeLessThanOrEqual(E.tronco.logRoll.hits);
    expect(hits.slice(0, 3).map((h) => h.data.wall)).toEqual([true, true, true]); // walls take a hit and don't stop it
    expect(walls.map((w) => 1e5 - w.hp).sort((a, b) => b - a)).toEqual([300, 225, 150]);
    expect(hits[3].data.targetId).toBe(hall.id);
    expect(events(s, 'logBroke').length).toBe(1);
  });

  it('a log rolls logRoll.length tiles at most', () => {
    const s = stateAt(80);
    s.bossShots = [{ id: 'bs1', kind: 'log', ownerId: null, x: 2.5, y: 2.5, dx: 1, dy: 0, left: E.tronco.logRoll.length, hits: 0, hitIds: [], heroIds: [], mult: 1, rolled: 0 }];
    const shot = s.bossShots[0];
    for (let i = 0; i < 100; i++) stepBossShots(s, 0.1);
    expect(shot.rolled).toBeCloseTo(E.tronco.logRoll.length, 6);
    expect(s.bossShots.length).toBe(0);
  });

  it('three Tung Tung Tung Sahurs jump out when it breaks', () => {
    const s = stateAt(80);
    const e = spawnEnemy(s, 'tronco', 'left');
    const before = new Set(s.enemies.map((o) => o.id));
    e.alive = false; e.hp = 0;
    removeDeadEnemies(s);
    const out = s.enemies.filter((o) => !before.has(o.id));
    expect(out.length).toBe(E.tronco.deathTroops.count);
    expect(out.every((t) => t.kind === E.tronco.deathTroops.kind)).toBe(true);
  });
});

describe('Skibidi Drill', () => {
  it('drills underground (only a F.L.O.C.K Tower sees it) to beside a building, erupts and plants', () => {
    const s = stateAt(70);
    const hall = hallOf(s);
    const e = spawnEnemy(s, 'drill', 'right');
    expect(e.underground).toBe(true);
    const hp = hall.hp;
    run(s, e, 120);
    expect(e.planted).toBe(true);
    expect(e.underground).toBe(false);
    expect(events(s, 'drillPlanted')[0].data.erupt).toBe(true);
    expect(hp - hall.hp).toBeGreaterThanOrEqual(E.drill.eruption.damage);
  });

  it('a Village Bell pulse forces it up dazed, then it plants where it is (no eruption)', () => {
    const s = stateAt(70);
    const hall = hallOf(s);
    const c = footprintCenter(hall);
    const e = spawnEnemy(s, 'drill', 'right');
    e.x = c.x + 5; e.y = c.y; // drilling in, a few tiles out
    run(s, e, 0.5);
    const at = { x: e.x, y: e.y }, hp = hall.hp;
    bellHitsDrill(s, e);
    expect(e.phase).toBe('dazed');
    expect(e.underground).toBe(false);
    run(s, e, E.drill.bellDaze - 0.2);
    expect(e.planted).toBeFalsy();
    run(s, e, 0.4);
    expect(e.planted).toBe(true);
    expect([e.x, e.y]).toEqual([at.x, at.y]);
    expect(events(s, 'drillPlanted').at(-1).data.erupt).toBe(false);
    expect(hall.hp).toBe(hp);
    // Planted, a pulse jams the hole instead.
    bellHitsDrill(s, e);
    expect(e.jamT).toBe(E.drill.hole.jamSeconds);
  });

  it('sends out Toilets on the hole timer, capped, paying a tenth and no Shakes; they never reset the stall clock', () => {
    const s = stateAt(70);
    const hall = hallOf(s), c = footprintCenter(hall);
    const e = spawnEnemy(s, 'drill', 'right');
    e.x = c.x + 3; e.y = c.y;
    plantDrill(s, e, E.drill, false);
    run(s, e, E.drill.hole.every + 0.05);
    expect(drillToiletsAlive(s, e)).toBe(1);
    const t = s.enemies.find((o) => o.ownerId === e.id);
    expect(t.kind).toBe('toilet');
    expect(t.lootMult).toBe(E.drill.hole.lootMult);
    expect(t.noShakes).toBe(true);
    // Hold every Toilet in place: the cap stops the hole.
    const cap = drillMaxAlive(E.drill, 70);
    for (let i = 0; i < 200; i++) {
      for (const o of s.enemies) if (o.ownerId === e.id) { o.landing = 99; }
      run(s, e, 1);
    }
    expect(drillToiletsAlive(s, e)).toBe(cap);
    // Nothing left in the queues: the stall clock runs on with the Toilets coming out (they aren't wave spawns).
    s.wave.stallTime = 5;
    stepWaveSpawning(s, 1);
    expect(s.wave.stallTime).toBeCloseTo(6, 6);
    expect(drillMaxAlive(E.drill, 70)).toBe(E.drill.hole.maxAlive);
    expect(drillMaxAlive(E.drill, 70 + E.drill.hole.perWaves)).toBe(E.drill.hole.maxAlive + 1);
    expect(drillMaxAlive(E.drill, 1000)).toBe(E.drill.hole.maxAliveCap);
  });

  it('with nothing standing near it, it digs back down and drills to the next building', () => {
    const s = stateAt(70);
    const e = spawnEnemy(s, 'drill', 'right');
    e.x = 3; e.y = 3; // far from the hall
    plantDrill(s, e, E.drill, false);
    run(s, e, 0.1);
    expect(e.planted).toBe(false);
    expect(e.underground).toBe(true);
    expect(events(s, 'drillRedrill').length).toBe(1);
  });
});

describe('Glurbo Catapult', () => {
  it('carries more Glurbos as the waves go on (4, +1 every 15 waves, up to 8)', () => {
    expect([100, 114, 115, 130, 160, 400].map((n) => catapultAmmo(E.glurbocat, n))).toEqual([4, 4, 5, 6, 8, 8]);
  });

  it('throws over walls from its standoff; each Glurbo lands dazed at 60% health and pays half', () => {
    const s = stateAt(100);
    const hall = hallOf(s), c = footprintCenter(hall);
    const e = spawnEnemy(s, 'glurbocat', 'right');
    e.entry = null; e.route = [];
    e.x = c.x + E.glurbocat.standoff - 0.5; e.y = c.y;
    e.targetId = hall.id;
    const hp = hall.hp, ammo = e.ammo;
    run(s, e, E.glurbocat.toss.every + E.glurbocat.toss.flightTime + 0.2);
    expect(e.ammo).toBe(ammo - 1);
    expect(hp - hall.hp).toBeGreaterThanOrEqual(E.glurbocat.toss.damage);
    const g = s.enemies.find((o) => o.kind === 'glurbo');
    expect(g.dazed).toBe(true);
    expect(g.lootMult).toBe(E.glurbocat.toss.lootMult);
    expect(g.maxHp).toBe(Math.round(E.glurbo.hp * E.glurbocat.toss.hpShare * (e.maxHp / E.glurbocat.hp)));
  });

  it('out of Glurbos it walks in and rams; destroyed early, the ones it carries spill out', () => {
    const s = stateAt(100);
    const e = spawnEnemy(s, 'glurbocat', 'left');
    const before = new Set(s.enemies.map((o) => o.id)), ammo = e.ammo;
    e.alive = false; e.hp = 0;
    removeDeadEnemies(s);
    const out = s.enemies.filter((o) => !before.has(o.id));
    expect(out.length).toBe(ammo);
    expect(out.every((t) => t.kind === 'glurbo' && t.dazed)).toBe(true);
    const s2 = stateAt(100);
    const e2 = spawnEnemy(s2, 'glurbocat', 'left');
    e2.ammo = 0;
    run(s2, e2, 1);
    expect(e2.aim).toBeFalsy();
  });
});

describe('boss schedule', () => {
  it('every kind it returns is a boss in the config, at every wave and any met set', () => {
    for (const debuted of [[], ['blimp'], ['blimp', 'drill', 'tronco', 'glurbocat']]) {
      for (let n = 1; n <= 220; n++) {
        for (const [k, c] of Object.entries(bossesForWave(n, { debuted }))) {
          expect(E[k] && E[k].boss).toBe(true);
          expect(c).toBeGreaterThan(0);
        }
      }
    }
  });

  it('a new boss leads its first Boss Wave, one per Boss Wave (an old save past the debuts meets them in turn)', () => {
    expect(bossDebutAt({ debuted: [] }, 60)).toBe('blimp');
    expect(bossDebutAt({ debuted: [] }, 59)).toBe(null);
    expect(bossDebutAt({ debuted: ['blimp'] }, 70)).toBe('drill');
    expect(bossDebutAt({ debuted: [] }, 150)).toBe('blimp'); // an old save at wave 150: the Blimp first
    expect(bossDebutAt({ debuted: ['blimp', 'drill'] }, 90)).toBe('tronco');
    expect(bossDebutAt({ debuted: ['blimp', 'drill', 'tronco'] }, 90)).toBe(null); // the Catapult waits for wave 100
    const w60 = bossesForWave(60, { debuted: [] }, 'boss');
    expect(w60).toEqual({ babycar: bossWaveCars(60), blimp: 1 });
    const w80 = bossesForWave(80, { debuted: ['blimp', 'drill'] }, 'boss');
    expect(w80).toEqual({ babycar: bossWaveCars(80), blimp: 1, drill: 1, tronco: 1 });
  });

  it('regular slots: Da Baby Car first, the 2nd cycles through the met bosses', () => {
    const debuted = ['blimp', 'drill', 'tronco'];
    expect(metBosses({ debuted })).toEqual(['blimp', 'drill', 'tronco']);
    const seen = new Set();
    for (let n = 82; n < 100; n += 2) {
      if (babyCarCount(n) < 2) continue;
      const b = bossesForWave(n, { debuted }, null);
      expect(b.babycar).toBe(1);
      const second = rotationBoss({ debuted }, n);
      expect(second).toBe(debuted[Math.floor(n / 2) % 3]);
      expect(b[second]).toBe(second === 'babycar' ? undefined : 1);
      seen.add(second);
    }
    expect(seen.size).toBe(3);
    expect(rotationBoss({ debuted: [] }, 50)).toBe('babycar');
    // A theme's own boss takes the 2nd slot once met (Underground: the Drill).
    expect(bossesForWave(84, { debuted }, 'underground')).toEqual({ babycar: 1, drill: 1 });
  });

  it('bosses come on top of the wave\'s capacity and are never packed', () => {
    const s = stateAt(1, { debuted: ['blimp', 'drill'] });
    s.wavesCleared = 79;
    const info = nextWaveInfo(s);
    expect(info.number).toBe(80);
    expect(info.capacity).toBe(waveCapacity(80, waveStage(80)) + bossSpace(info.bosses));
    expect(info.bosses.tronco).toBe(1);
    const comp = nextWaveComposition(s);
    for (const [k, c] of Object.entries(info.bosses)) expect(comp[k]).toBe(c);
    const e = spawnEnemy(s, 'tronco', 'left', 1, 5);
    expect(e.pack).toBeUndefined();
  });
});

describe('boss kills', () => {
  it("a Drill's Toilet pays a tenth of a Toilet's Bitcoin and no Shakes; a thrown Glurbo pays half", () => {
    const s = stateAt(70, { gold: 0, maxGold: 1e9 });
    for (const [kind, extra, mult] of [['toilet', { lootMult: E.drill.hole.lootMult, noShakes: true }, 0.1], ['glurbo', { lootMult: 0.5, dazed: true }, 0.5]]) {
      const e = { id: `t${kind}`, kind, x: 5, y: 5, hp: 1, maxHp: 1, alive: true, ...extra };
      s.enemies.push(e);
      damageEnemy(s, e, 10);
      const k = events(s, 'enemyKilled').at(-1).data;
      expect(k.bounty).toBe(Math.round(E[kind].bounty * mult));
      if (extra.noShakes) expect(k.rp).toBe(0);
    }
  });
});
