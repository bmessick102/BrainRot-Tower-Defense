// v0.19 (Brady): Brr Brr Patapim is the third boss. He left the normal waves, debuts leading the Boss Wave at wave 90,
// drops more and stronger Chimpanzinis, and roars for a pack as his health falls. Older saves meet him afresh.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { spawnEnemy, stepEnemy } from '../src/logic/enemies.js';
import { bossDebutAt, bossesForWave, newBossKinds } from '../src/logic/bossSchedule.js';
import { scaledWaveComposition, waveStage, bossWaveCars } from '../src/logic/waves.js';
import { migrateV14, parseSave, serializeGame, SAVE_VERSION } from '../src/logic/save.js';
import { GameState } from '../src/state/GameState.js';
import { makeStateWithTownHall } from './helpers.js';

const P = CONFIG.enemies.patapim;

describe('Brr Brr Patapim, the third boss', () => {
  it('is a boss from wave 90, never in a normal wave', () => {
    expect(P.boss).toBe(true);
    expect(P.fromWave).toBe(90);
    expect(P.baseCount).toBeUndefined();
    expect(newBossKinds()).toEqual(['lirili', 'tropy', 'patapim', 'nick']); // (v0.19.6: + Nick Eh 30; v0.22.3: Lirili Larila first)
    for (const n of [41, 60, 90, 120, 149]) expect(scaledWaveComposition(waveStage(n), n).patapim || 0).toBe(0);
    expect(CONFIG.waveThemes.order).not.toContain('jungle');
  });

  it('debuts leading the first Boss Wave at or after wave 90, after Tropy', () => {
    const met = ['lirili', 'tropy']; // (v0.22.3: Lirili Larila leads Boss Wave 40, before Tropy)
    expect(bossDebutAt({ debuted: met }, 80)).toBe(null);
    expect(bossDebutAt({ debuted: met }, 90)).toBe('patapim');
    expect(bossesForWave(90, { debuted: met }, 'boss')).toEqual({ babycar: bossWaveCars(90), lirili: 1, tropy: 1, patapim: 1 });
    // A village that met none yet meets them one per Boss Wave, in debut order: Lirili Larila, Tropy, then Patapim.
    expect(bossDebutAt({ debuted: [] }, 90)).toBe('lirili');
    expect(bossDebutAt({ debuted: ['lirili'] }, 90)).toBe('tropy');
    expect(bossDebutAt({ debuted: met }, 110)).toBe('patapim');
  });

  it('is left out of the Sieges before his debut and leads the later ones', () => {
    const at = (w) => CONFIG.rules.sieges.find((s) => s.wave === w).bosses.patapim || 0;
    expect([at(25), at(50), at(75)]).toEqual([0, 0, 0]);
    expect([at(100), at(125)]).toEqual([1, 1]);
    expect(CONFIG.rules.finale.bosses.patapim).toBe(2);
  });

  it('roars for a pack each time his health falls below a threshold', () => {
    const s = makeStateWithTownHall({}, 10);
    s.wave = { ...s.wave, phase: 'active', number: 90 };
    const e = spawnEnemy(s, 'patapim', 'right');
    e.entry = false;
    const count = () => s.enemies.filter((o) => o.kind === 'chimp').length;
    stepEnemy(s, e, 0.05);
    const before = count();
    e.hp = e.maxHp * 0.6;
    stepEnemy(s, e, 0.05);
    expect(count() - before).toBeGreaterThanOrEqual(P.spawn.roar.count);
    expect(s.events.some((x) => x.name === 'jungleRoar')).toBe(true);
    const mid = count();
    stepEnemy(s, e, 0.05); // no second roar for the same threshold
    expect(count() - mid).toBeLessThan(P.spawn.roar.count);
    e.hp = e.maxHp * 0.2;
    stepEnemy(s, e, 0.05);
    expect(e.roars).toBe(2);
  });
});

describe('older saves (save 14 -> 15)', () => {
  it('forget a Patapim met in a wave, so he debuts as a boss', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(15); // (v0.19.5: 16)
    expect(migrateV14({ version: 14, debuted: ['pork', 'patapim', 'tropy'] })).toEqual({ version: 15, debuted: ['pork', 'tropy'] });
    expect(migrateV14({ version: 14 })).toEqual({ version: 15 });
    const gs = new GameState();
    gs.startNew();
    gs.debuted = ['pork', 'tropy'];
    const v14 = { ...JSON.parse(JSON.stringify(serializeGame(gs))), version: 14, debuted: ['pork', 'patapim', 'tropy'] };
    const r = parseSave(JSON.stringify(v14));
    expect(r.status).toBe('ok');
    expect(r.data.debuted).toEqual(['pork', 'tropy']);
  });
});
