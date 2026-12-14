// v0.17 boss (docs/design/v0.17.0-design-bosses.md): Tropy, the flying cat lobster (built as the Brainrot Blimp; the
// Crocadillo Catapult, Skibidi Drill and Tung Tung Tronco were cut), its schedule (bossSchedule.js), the Bosses tab and
// boss facing.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS, spawnEnemy, stepEnemy, removeDeadEnemies, babyCarBurstSize } from '../src/logic/enemies.js';
import { stepBossShots, groundSpot } from '../src/logic/bosses.js';
import { bossKinds, newBossKinds, bossesForWave, bossDebutAt, rotationBoss, bossSpace, metBosses } from '../src/logic/bossSchedule.js';
import { nextWaveInfo, nextWaveComposition, waveCapacity, waveStage, babyCarCount, bossWaveCars, stepWaveSpawning } from '../src/logic/waves.js';
import { footprintCenter, distanceToFootprint } from '../src/logic/grid.js';
import { gridToScreen } from '../src/logic/iso.js';
import { enemyCategory } from '../src/enemyText.js';
import { enemyCategoryOf, enemyTabKinds } from '../src/howToPlayGrid.js';
import { makeStateWithTownHall, addBuilding } from './helpers.js';

const E = CONFIG.enemies;
const NEW = ['tropy'];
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

describe('the v0.17 boss (config and the Bosses tab)', () => {
  it('exist as boss: true with the agreed keys, debut waves and stats', () => {
    expect(bossKinds()).toEqual(['babycar', 'lirili', 'patapim', 'tropy', 'nick']); // (config order; v0.19: Brr Brr Patapim became a boss; v0.19.6: Nick Eh 30; v0.22.3: Lirili Larila)
    expect(newBossKinds()).toEqual(['lirili', 'tropy', 'patapim', 'nick']); // (v0.19: Patapim, wave 90; v0.19.6: Nick Eh 30, 110; v0.22.3: Lirili Larila, 40)
    expect(E.tropy.fromWave).toBe(60);
    expect(E.tropy.name).toBe('Tropy');
    for (const cut of ['drill', 'tronco', 'glurbocat', 'blimp']) expect(E[cut]).toBeUndefined(); // cut (or renamed) before release
    for (const k of NEW) {
      expect(ENEMY_KINDS).toContain(k);
      expect(E[k].boss).toBe(true);
      expect(E[k].space).toBeGreaterThanOrEqual(30);
    }
    expect(E.tropy.type).toBe('air');
    expect(E.tropy.deathSpawn).toBe(E.babycar.deathSpawn); // Tropy's army is Da Baby Car's burst (shared config)
  });

  it('the Bosses tab holds the bosses and, as before v0.17, the Space-10+ giants', () => {
    const giants = ['lirili', 'patapim', 'grimace', 'glurbo', 'nick']; // (v0.19.6: + Nick Eh 30, a boss with his own card)
    for (const k of ['babycar', ...NEW, ...giants]) {
      expect(enemyCategory(k)).toBe('bosses');
      expect(enemyCategoryOf(k)).toBe('bosses');
    }
    expect(enemyTabKinds('bosses').sort()).toEqual(['babycar', ...NEW, ...giants].sort());
    expect(enemyTabKinds('air')).not.toContain('tropy');
  });
});

describe('boss facing', () => {
  it('is set once from the side of the screen it spawns on, and never changes', () => {
    const s = stateAt(100, { debuted: ['tropy'] });
    const c = footprintCenter(hallOf(s));
    const hx = gridToScreen(c.x, c.y).x;
    for (const [path, kind] of [['left', 'tropy'], ['right', 'tropy'], ['stairsLeft', 'tropy'], ['cave', 'tropy'], ['stoneBridge', 'babycar'], ['right', 'babycar']]) {
      const e = spawnEnemy(s, kind, path);
      const left = gridToScreen(e.x, e.y).x > hx;
      expect([path, kind, e.faceLeft]).toEqual([path, kind, left]);
      run(s, e, 6);
      expect(e.faceLeft).toBe(left);
    }
  });
});

describe('Tropy', () => {
  it('flies a straight line to the Village Hall over everything and bombs it', () => {
    const s = stateAt(60);
    addBuilding(s, 'wall', 30, 12); // in the way: ignored
    const e = spawnEnemy(s, 'tropy', 'right');
    expect(e.routeT).toBe(E.tropy.routeSeconds);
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
    run(s, e, E.tropy.attackInterval + CONFIG.projectiles.bomber.dropTime + 0.2);
    expect(events(s, 'tropyBomb').length).toBeGreaterThan(0);
    expect(hallOf(s).hp).toBeLessThan(hp);
  });

  it('shot down, it crashes on what is below and drops Da Baby Car\'s army on free ground', () => {
    const s = stateAt(60);
    const hall = hallOf(s), c = footprintCenter(hall);
    const near = addBuilding(s, 'cannon', hall.col + 4, hall.row); // within crash.radius of the hall's edge?
    const e = spawnEnemy(s, 'tropy', 'right');
    e.x = c.x; e.y = c.y;
    const nearHp = near.hp, hallHp = hall.hp, before = new Set(s.enemies.map((o) => o.id));
    e.alive = false; e.hp = 0;
    removeDeadEnemies(s);
    expect(events(s, 'tropyCrash').length).toBe(1);
    expect(hallHp - hall.hp).toBe(E.tropy.crash.damage);
    if (distanceToFootprint(near, c.x, c.y) <= E.tropy.crash.radius) expect(near.hp).toBeLessThan(nearHp);
    else expect(near.hp).toBe(nearHp);
    const troops = s.enemies.filter((o) => !before.has(o.id));
    expect(troops.length).toBe(Math.min(babyCarBurstSize(E.tropy, 60), E.tropy.deathSpawn.maxCount));
    for (const t of troops) expect(E[t.kind].type).not.toBe('air');
    const spot = groundSpot(s, c.x, c.y);
    expect(distanceToFootprint(hall, spot.x, spot.y)).toBeGreaterThan(0); // never inside the hall it crashed on
  });
});

describe('boss schedule', () => {
  it('every kind it returns is a boss in the config, at every wave and any met set', () => {
    for (const debuted of [[], ['tropy']]) {
      for (let n = 1; n <= 220; n++) {
        for (const [k, c] of Object.entries(bossesForWave(n, { debuted }))) {
          expect(E[k] && E[k].boss).toBe(true);
          expect(c).toBeGreaterThan(0);
        }
      }
    }
  });

  it('Tropy leads its first Boss Wave (an old save past wave 60 meets it at its next Boss Wave)', () => {
    const L = ['lirili']; // (v0.22.3: Lirili Larila leads Boss Wave 40, before Tropy)
    expect(bossDebutAt({ debuted: [] }, 40)).toBe('lirili');
    expect(bossDebutAt({ debuted: L }, 60)).toBe('tropy');
    expect(bossDebutAt({ debuted: L }, 59)).toBe(null);
    expect(bossDebutAt({ debuted: [...L, 'tropy', 'patapim'] }, 100)).toBe(null); // met: no more debuts (v0.19: Patapim too)
    expect(bossDebutAt({ debuted: L }, 80)).toBe('tropy'); // an old save at wave 75 meets it at 80
    expect(bossDebutAt({ debuted: [] }, 60)).toBe('lirili'); // (one new boss per Boss Wave, in debut order)
    const w60 = bossesForWave(60, { debuted: L }, 'boss');
    expect(w60).toEqual({ babycar: bossWaveCars(60), lirili: 1, tropy: 1 });
    const w100 = bossesForWave(100, { debuted: [...L, 'tropy', 'patapim'] }, 'boss');
    expect(w100).toEqual({ babycar: bossWaveCars(100), lirili: 1, tropy: 1, patapim: 1 });
  });

  it('regular slots: Da Baby Car first, the 2nd takes turns among the met bosses (Lirili Larila, then Tropy too)', () => {
    for (let n = 42; n < 60; n += 2) { // (v0.22.3: Lirili Larila met at 40, alone in the rotation until Tropy)
      if (babyCarCount(n) < 2) continue;
      expect(bossesForWave(n, { debuted: ['lirili'] }, null)).toEqual({ babycar: 1, lirili: 1 });
    }
    const debuted = ['lirili', 'tropy'];
    expect(metBosses({ debuted })).toEqual(['lirili', 'tropy']);
    for (let n = 62; n < 90; n += 2) { // (v0.19: from wave 90 Brr Brr Patapim debuts and joins the rotation)
      if (babyCarCount(n) < 2) continue;
      const b = bossesForWave(n, { debuted }, null);
      const second = rotationBoss({ debuted }, n);
      expect(['lirili', 'tropy']).toContain(second);
      expect(b).toEqual({ babycar: 1, [second]: 1 });
    }
    expect(rotationBoss({ debuted: [] }, 50)).toBe('babycar');
    // Air Raid (pure, flyers only) brings just one Tropy on the boss schedule once it's met; Underground has no boss of its own.
    expect(bossesForWave(104, { debuted }, 'air')).toEqual({ tropy: 1 });
    expect(bossesForWave(104, { debuted }, 'underground')).toEqual({ babycar: 1, [rotationBoss({ debuted }, 104)]: 1 });
  });

  it('bosses come on top of the wave\'s capacity and are never packed', () => {
    const s = stateAt(1, { debuted: ['tropy'] });
    s.wavesCleared = 109; // (v0.18: wave 100 is The Second Siege)
    const info = nextWaveInfo(s);
    expect(info.number).toBe(110);
    expect(info.capacity).toBe(waveCapacity(110, waveStage(110)) + bossSpace(info.bosses));
    expect(info.bosses.tropy).toBe(1);
    const comp = nextWaveComposition(s);
    for (const [k, c] of Object.entries(info.bosses)) expect(comp[k]).toBe(c);
    const e = spawnEnemy(s, 'tropy', 'left', 1, 5);
    expect(e.pack).toBeUndefined();
  });
});
