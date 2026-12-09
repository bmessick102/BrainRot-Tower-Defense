// v0.17 bosses (docs/design/v0.17.0-design-bosses.md): the Brainrot Blimp and the Crocadillo Catapult (the Skibidi Drill
// and Tung Tung Tronco were cut), their schedule (bossSchedule.js), the Bosses tab and boss facing.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS, spawnEnemy, stepEnemy, removeDeadEnemies, babyCarBurstSize } from '../src/logic/enemies.js';
import { catapultAmmo, stepBossShots, groundSpot } from '../src/logic/bosses.js';
import { bossKinds, newBossKinds, bossesForWave, bossDebutAt, rotationBoss, bossSpace, metBosses } from '../src/logic/bossSchedule.js';
import { nextWaveInfo, nextWaveComposition, waveCapacity, waveStage, babyCarCount, bossWaveCars, stepWaveSpawning } from '../src/logic/waves.js';
import { damageEnemy } from '../src/logic/combat.js';
import { footprintCenter, distanceToFootprint } from '../src/logic/grid.js';
import { gridToScreen } from '../src/logic/iso.js';
import { enemyCategory } from '../src/enemyText.js';
import { enemyCategoryOf, enemyTabKinds } from '../src/howToPlayGrid.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const E = CONFIG.enemies;
const NEW = ['blimp', 'glurbocat'];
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

describe('the two v0.17 bosses (config and the Bosses tab)', () => {
  it('exist as boss: true with the agreed keys, debut waves and stats', () => {
    expect(bossKinds()).toEqual(['babycar', ...NEW.filter((k) => ENEMY_KINDS.includes(k))].sort((a, b) => bossKinds().indexOf(a) - bossKinds().indexOf(b)));
    expect(newBossKinds()).toEqual(['blimp', 'glurbocat']);
    expect(NEW.map((k) => E[k].fromWave)).toEqual([60, 100]);
    expect(E.blimp.name).toBe('Brainrot Blimp');
    expect(E.glurbocat.name).toBe('Crocadillo Catapult');
    for (const cut of ['drill', 'tronco']) expect(E[cut]).toBeUndefined(); // cut before release
    for (const k of NEW) {
      expect(ENEMY_KINDS).toContain(k);
      expect(E[k].boss).toBe(true);
      expect(E[k].space).toBeGreaterThanOrEqual(30);
    }
    expect(E.blimp.type).toBe('air');
    expect(E.blimp.deathSpawn).toBe(E.babycar.deathSpawn); // the Blimp's army is Da Baby Car's burst (shared config)
  });

  it('the Bosses tab holds the bosses and, as before v0.17, the Space-10+ giants', () => {
    const giants = ['lirili', 'patapim', 'grimace', 'glurbo'];
    for (const k of ['babycar', ...NEW, ...giants]) {
      expect(enemyCategory(k)).toBe('bosses');
      expect(enemyCategoryOf(k)).toBe('bosses');
    }
    expect(enemyTabKinds('bosses').sort()).toEqual(['babycar', ...NEW, ...giants].sort());
    expect(enemyTabKinds('air')).not.toContain('blimp');
  });

  it('standoffs are inside Litman Mortar range (Level 1), so a long-range defense can always answer', () => {
    const mortar = CONFIG.defenses.mortar.range;
    expect(E.glurbocat.standoff).toBeLessThan(mortar);
  });
});

describe('boss facing', () => {
  it('is set once from the side of the screen it spawns on, and never changes', () => {
    const s = stateAt(100, { debuted: ['blimp', 'glurbocat'] });
    const c = footprintCenter(hallOf(s));
    const hx = gridToScreen(c.x, c.y).x;
    for (const [path, kind] of [['left', 'glurbocat'], ['right', 'glurbocat'], ['stairsLeft', 'blimp'], ['cave', 'blimp'], ['stoneBridge', 'glurbocat'], ['right', 'babycar']]) {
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

describe('Crocadillo Catapult', () => {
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
    for (const debuted of [[], ['blimp'], ['blimp', 'glurbocat']]) {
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
    expect(bossDebutAt({ debuted: ['blimp'] }, 90)).toBe(null); // the Catapult waits for wave 100
    expect(bossDebutAt({ debuted: ['blimp'] }, 100)).toBe('glurbocat');
    expect(bossDebutAt({ debuted: [] }, 150)).toBe('blimp'); // an old save at wave 150: the Blimp first
    expect(bossDebutAt({ debuted: ['blimp'] }, 160)).toBe('glurbocat'); // ...the Catapult at the next Boss Wave
    const w60 = bossesForWave(60, { debuted: [] }, 'boss');
    expect(w60).toEqual({ babycar: bossWaveCars(60), blimp: 1 });
    const w100 = bossesForWave(100, { debuted: ['blimp'] }, 'boss');
    expect(w100).toEqual({ babycar: bossWaveCars(100), blimp: 1, glurbocat: 1 });
  });

  it('regular slots: Da Baby Car first, the 2nd cycles through the met bosses', () => {
    const debuted = ['blimp', 'glurbocat'];
    expect(metBosses({ debuted })).toEqual(['blimp', 'glurbocat']);
    const seen = new Set();
    for (let n = 102; n < 120; n += 2) {
      if (babyCarCount(n) < 2) continue;
      const b = bossesForWave(n, { debuted }, null);
      expect(b.babycar).toBe(1);
      const second = rotationBoss({ debuted }, n);
      expect(second).toBe(debuted[Math.floor(n / 2) % 2]);
      expect(b[second]).toBe(second === 'babycar' ? undefined : 1);
      seen.add(second);
    }
    expect(seen.size).toBe(2);
    expect(rotationBoss({ debuted: [] }, 50)).toBe('babycar');
    // Air Raid (pure, flyers only) brings just one Blimp on the boss schedule once it's met; Underground has no boss of its own.
    expect(bossesForWave(104, { debuted }, 'air')).toEqual({ blimp: 1 });
    expect(bossesForWave(104, { debuted }, 'underground')).toEqual({ babycar: 1, [rotationBoss({ debuted }, 104)]: 1 });
  });

  it('bosses come on top of the wave\'s capacity and are never packed', () => {
    const s = stateAt(1, { debuted: ['blimp'] });
    s.wavesCleared = 99;
    const info = nextWaveInfo(s);
    expect(info.number).toBe(100);
    expect(info.capacity).toBe(waveCapacity(100, waveStage(100)) + bossSpace(info.bosses));
    expect(info.bosses.glurbocat).toBe(1);
    const comp = nextWaveComposition(s);
    for (const [k, c] of Object.entries(info.bosses)) expect(comp[k]).toBe(c);
    const e = spawnEnemy(s, 'glurbocat', 'left', 1, 5);
    expect(e.pack).toBeUndefined();
  });
});

describe('boss kills', () => {
  it('a thrown Glurbo pays half', () => {
    const s = stateAt(100, { gold: 0, maxGold: 1e9 });
    for (const [kind, extra, mult] of [['glurbo', { lootMult: 0.5, dazed: true }, 0.5]]) {
      const e = { id: `t${kind}`, kind, x: 5, y: 5, hp: 1, maxHp: 1, alive: true, ...extra };
      s.enemies.push(e);
      damageEnemy(s, e, 10);
      const k = events(s, 'enemyKilled').at(-1).data;
      expect(k.bounty).toBe(Math.round(E[kind].bounty * mult));
    }
  });
});
