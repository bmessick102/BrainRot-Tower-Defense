// v0.22.3 (Brady): Lirili Larila is a boss, with its quake and Time Stop (src/logic/lirili.js).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { stepEnemies } from '../src/logic/enemies.js';
import { stepSpecialEnemies } from '../src/logic/specialEnemies.js';
import { bossDebutAt, newBossKinds } from '../src/logic/bossSchedule.js';
import { scaledWaveComposition, waveStage } from '../src/logic/waves.js';
import { migrateV17, SAVE_VERSION } from '../src/logic/save.js';
import { enemyAbility } from '../src/enemyText.js';
import { TIPS } from '../src/logic/tips.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

const L = CONFIG.enemies.lirili;
const attack = () => { const s = makeStateWithTownHall({ gold: 0 }, 15); s.wave.phase = 'active'; return s; };
const run = (s, seconds, dt = 0.05) => { for (let i = 0; i < Math.round(seconds / dt); i++) { stepSpecialEnemies(s, dt); stepEnemies(s, dt); } };

describe('Lirili Larila, the time boss', () => {
  it('is a boss from Boss Wave 40, never in a normal wave', () => {
    expect(L.boss).toBe(true);
    expect(L.fromWave).toBe(40);
    expect(L.baseCount).toBeUndefined();
    expect(newBossKinds()[0]).toBe('lirili');
    expect(bossDebutAt({ debuted: [] }, 40)).toBe('lirili');
    expect(bossDebutAt({ debuted: [] }, 30)).toBe(null);
    for (const n of [34, 40, 60, 90, 140]) expect(scaledWaveComposition(waveStage(n), n).lirili || 0).toBe(0);
    expect(CONFIG.waveThemes.order).not.toContain('earthshaker');
    expect(TIPS.liriliBoss()).toMatch(/Lirili Larila/);
    expect(enemyAbility('lirili').name).toBe('Time Stop');
  });

  it('Time Stop stops the defenses in reach (not traps or heroes), after its first wait, then its quake still comes', () => {
    const s = attack();
    const T = L.timeStop;
    const near = addBuilding(s, 'cannon', 12, 10, 5);
    const trap = addBuilding(s, 'mousetrap', 13, 12, 1);
    const far = addBuilding(s, 'cannon', 30, 30, 5);
    const e = addEnemy(s, 'lirili', 11, 11, { hp: 1e7, maxHp: 1e7 });
    run(s, T.first - 0.3);
    expect(s.events.some((x) => x.name === 'timeStop')).toBe(false);
    run(s, 0.6);
    const ev = s.events.find((x) => x.name === 'timeStop');
    expect(ev).toBeTruthy();
    expect(ev.data.ids).toContain(near.id);
    expect(ev.data.ids).not.toContain(trap.id);
    expect(ev.data.ids).not.toContain(far.id);
    expect(near.stunT).toBeGreaterThan(T.seconds - 0.7);
    expect(far.stunT || 0).toBe(0);
    // It holds its pose, then its quake (every quake.every s) still fires.
    run(s, L.quake.every + 1);
    expect(s.events.some((x) => x.name === 'quake')).toBe(true);
    expect(e.alive).toBe(true);
  });

  it('a Disrupted Lirili uses neither', () => {
    const s = attack();
    addBuilding(s, 'cannon', 12, 10, 5);
    addEnemy(s, 'lirili', 11, 11, { hp: 1e7, maxHp: 1e7, disruptT: 60 });
    run(s, 8);
    expect(s.events.some((x) => x.name === 'timeStop' || x.name === 'quake')).toBe(false);
  });

  it('save 18: a village that met it in a wave meets it again as a boss', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(18);
    const out = migrateV17({ version: 17, debuted: ['toilet', 'lirili', 'grimace'] });
    expect(out.version).toBe(18);
    expect(out.debuted).toEqual(['toilet', 'grimace']);
    expect(migrateV17({ version: 17 }).version).toBe(18);
  });
});
