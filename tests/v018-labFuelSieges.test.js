// v0.18 (Brady, 2026-12-11): the RV Lab has 10 levels (odd levels open perk tiers, even levels Mastery tiers), the Fuel
// Station 12 (odd levels add a spell, even levels make spells stronger), older saves move up so they keep every tier
// and spell (save 14, migrateV13), and two hard boss waves come before the Final Siege: The First Siege (wave 50) and
// The Second Siege (wave 100).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { GameState } from '../src/state/GameState.js';
import { createBuilding, maxLevel } from '../src/logic/buildings.js';
import { serializeGame, parseSave, migrateV13, migrateV18, levelAllowance, SAVE_VERSION } from '../src/logic/save.js';
import { checkResearch, labMaxTier } from '../src/logic/abilities.js';
import { masteryTier } from '../src/logic/merge.js';
import { SPELL_KINDS, spellUnlocked } from '../src/logic/spells.js';
import { nextWaveInfo, nextWaveComposition, themeInfo, waveThemeKey } from '../src/logic/waves.js';
import { waveStage } from '../src/logic/enemies.js';
import { siegeAt, isSiegeKey } from '../src/logic/finale.js';
import { tipEvent, TIPS } from '../src/logic/tips.js';
import { achievementById } from '../src/logic/achievements.js';
import { makeStateWithTownHall, addBuilding, shakeCapAt, topLevelAt } from './helpers.js';

describe('RV Lab: 10 levels', () => {
  it('odd levels open the perk tiers (a Level 1-2 lab researches Tier 1 only); Mastery follows the Village Hall (v0.24)', () => {
    expect(maxLevel('rvlab')).toBe(10);
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(labMaxTier)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect([1, 2, 3, 4, 5].map((t) => masteryTier('cannon', t).townHall)).toEqual([1, 12, 13, 14, 15]);
    const s = makeStateWithTownHall({ researchPoints: 1e6 }, 13);
    const lab = addBuilding(s, 'rvlab', 5, 5, 2);
    s.research = { cannon: ['a'] };
    expect(checkResearch(s, 'cannon', 'a').reason).toBe('Needs RV Lab level 3');
    s.research = { cannon: ['a', 'a', 'a', 'a'] };
    lab.level = 8;
    expect(checkResearch(s, 'cannon', 'a').reason).toBe('Needs RV Lab level 9');
    lab.level = 9;
    expect(checkResearch(s, 'cannon', 'a')).toMatchObject({ ok: true, tier: 5 });
  });

  it('every lab level is priced in Shakes the village can hold at its Village Hall', () => {
    for (let l = 2; l <= 10; l++) {
      const row = CONFIG.rvlab.levels[l - 1];
      expect(row.cost, `Lv${l}`).toBeLessThanOrEqual(shakeCapAt(row.townHall));
    }
    expect(topLevelAt('rvlab', 13)).toBe(10);
  });
});

describe('Fuel Station: 10 levels (v0.24; 12 in v0.18-0.23)', () => {
  const station = (level) => {
    const s = makeStateWithTownHall({}, 13);
    addBuilding(s, 'fuelStation', 5, 5, level);
    return s;
  };
  it('a new spell on every odd level, and the last on the top level', () => {
    const open = (l) => SPELL_KINDS.filter((k) => spellUnlocked(station(l), k)).length;
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(open)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 6]);
  });
  it('every level is priced in Shakes the village can hold at its Village Hall', () => {
    for (let l = 2; l <= 10; l++) {
      const row = CONFIG.fuelStation.levels[l - 1];
      expect(row.cost, `Lv${l}`).toBeLessThanOrEqual(shakeCapAt(row.townHall));
    }
  });
});

describe('older saves (save 13 -> 14)', () => {
  const v13 = (hall, lab, fuel) => {
    const gs = new GameState({ storage: null });
    gs.startNew();
    gs.buildings[0].level = hall; gs.tutorialDone = true; gs.tutorialStep = 10;
    gs.buildings.push(createBuilding(gs, 'rvlab', 13, 15, lab), createBuilding(gs, 'fuelStation', 17, 15, fuel));
    gs.research = { cannon: ['b', 'b', 'b', 'b', 'b'] };
    return { ...JSON.parse(JSON.stringify(serializeGame(gs))), version: 13 };
  };
  const lv = (data, type) => data.buildings.find((b) => b.type === type).level;

  it('the lab keeps its tiers (Level L -> 2L - 1) and the station its spells, with at least the same strength', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(14); // (v0.19: 15)
    const out = migrateV13(v13(10, 3, 4));
    expect(out.version).toBe(14);
    expect([lv(out, 'rvlab'), lv(out, 'fuelStation')]).toEqual([5, 7]);
    // v0.17 station levels 1-8 -> 1, 3, 5, 7, 9, 10, 11, 12 (save 14), then 11 and 12 -> 10 (save 19): every spell
    // kept (v0.17: 1, 2, 3, 4, 5, 7); v0.24's Level 10 also opens Lightning, so old Level 6 gains it.
    const v017Spells = [1, 2, 3, 4, 5, 6, 6, 6];
    [1, 2, 3, 4, 5, 6, 7, 8].forEach((old, i) => {
      const s = makeStateWithTownHall({}, 13);
      addBuilding(s, 'fuelStation', 5, 5, lv(migrateV18({ ...migrateV13(v13(10, 1, old)), version: 18 }), 'fuelStation'));
      expect(SPELL_KINDS.filter((k) => spellUnlocked(s, k)).length, `old Lv${old}`).toBe(v017Spells[i]);
    });
  });

  it('a top village from v0.17 loads past its Village Hall level (VH8: lab 5 -> 9; VH10: station 8 -> 12 -> 10 in v0.24)', () => {
    expect(levelAllowance('rvlab', 8)).toBe(9);
    expect(levelAllowance('fuelStation', 10)).toBe(10);
    expect(levelAllowance('cannon', 8)).toBe(0);
    const p = parseSave(JSON.stringify(v13(8, 5, 7)));
    expect(p.status).toBe('ok');
    expect([lv(p.data, 'rvlab'), lv(p.data, 'fuelStation')]).toEqual([9, 10]);
    expect(p.data.research.cannon).toBe('bbbbb');
    const top = parseSave(JSON.stringify(v13(10, 5, 8)));
    expect(top.status).toBe('ok');
    expect(lv(top.data, 'fuelStation')).toBe(10);
  });

  it('a new save still may not put a lab past what its hall allows', () => {
    const save = { ...migrateV13(v13(8, 5, 1)) };
    save.buildings = save.buildings.map((b) => (b.type === 'rvlab' ? { ...b, level: 10 } : b));
    expect(parseSave(JSON.stringify(save)).status).not.toBe('ok');
  });
});

describe('The First Siege (wave 50) and The Second Siege (wave 100)', () => {
  const at = (n, extra = {}) => makeStateWithTownHall({ wavesCleared: n - 1, debuted: ['tropy'], ...extra }, 12);

  it('come on their own wave numbers, with featured bosses and a bigger army, each harder than the one before', () => {
    const s50 = nextWaveInfo(at(50)), s100 = nextWaveInfo(at(100)), f150 = nextWaveInfo(at(150));
    expect([s50.theme, s100.theme, f150.theme]).toEqual(['siege1', 'siege2', 'finale']);
    expect(s50.specialInfo.name).toBe('The First Siege');
    expect(themeInfo('siege2').name).toBe('The Second Siege');
    expect(s50.bosses).toEqual({ babycar: 1, glurbo: 1, lirili: 1, grimace: 1 }); // (v0.19: Brr Brr Patapim is a boss from wave 90)
    expect(s100.bosses).toEqual({ babycar: 2, tropy: 1, glurbo: 1, lirili: 1, patapim: 1, grimace: 1 });
    expect(s50.capacity).toBeLessThan(s100.capacity);
    expect(s100.capacity).toBeLessThan(f150.capacity);
    // Harder than the waves around them.
    for (const [siege, n] of [[s50, 50], [s100, 100]]) {
      for (const m of [n - 1, n + 10]) expect(siege.capacity, `${n} vs ${m}`).toBeGreaterThan(nextWaveInfo(at(m)).capacity);
    }
    const comp = nextWaveComposition(at(50));
    expect(comp.special).toBe('siege1');
    expect(comp.featured).toEqual(s50.bosses);
    for (const k of ['glurbo', 'lirili', 'grimace']) expect(comp[k], k).toBeGreaterThanOrEqual(1);
  });

  it('a lost Siege is fought again on the same number; a village past it, or after the Final Siege, never meets it', () => {
    expect(siegeAt(at(50), 50).key).toBe('siege1');
    expect(nextWaveInfo(at(51)).theme).not.toBe('siege1');
    expect(siegeAt({ finaleBeaten: true }, 50)).toBeNull();
    expect(isSiegeKey('boss')).toBe(false);
  });

  it('pays double its bounty on top when won, warns the wave before, and has achievements', () => {
    expect(themeInfo('siege1').bonus).toBe(2);
    expect(themeInfo('boss').bonus).toBe(1);
    for (const [n, key] of [[50, 'siege1'], [100, 'siege2']]) {
      const s = at(n, { tutorialDone: true });
      tipEvent(s, 'waveCleared', {});
      expect(s.tipQueue, key).toContain(key);
    }
    expect(typeof TIPS.siege1()).toBe('string');
    expect(achievementById('wave50').desc).toContain('The First Siege');
    expect(achievementById('wave100')).toMatchObject({ stat: 'bestWave', goal: 100 });
  });
});

describe('A Siege every 25 waves: The Vanguard (25), The Onslaught (75) and The Warpath (125)', () => {
  const at = (n, extra = {}) => makeStateWithTownHall({ wavesCleared: n - 1, debuted: ['tropy'], ...extra }, 12);
  const ladder = [[25, 'vanguard'], [50, 'siege1'], [75, 'onslaught'], [100, 'siege2'], [125, 'warpath'], [150, 'finale']];

  it('every 25th wave is a Siege, each bigger than the last and a bigger step over the wave before it', () => {
    let last = 0, lastStep = 0;
    for (const [n, key] of ladder) {
      const info = nextWaveInfo(at(n)), before = nextWaveInfo(at(n - 1)).capacity;
      expect(info.theme, String(n)).toBe(key);
      expect(info.capacity, String(n)).toBeGreaterThan(last);
      expect(info.capacity / before, String(n)).toBeGreaterThan(lastStep);
      last = info.capacity; lastStep = info.capacity / before;
    }
    expect(nextWaveInfo(at(25)).bosses).toEqual({ babycar: 2 });
    expect(nextWaveInfo(at(125)).bosses).toMatchObject({ babycar: 2, tropy: 2 });
  });

  it('no Boss Wave within 5 waves of a small Siege; the other 10th waves keep theirs', () => {
    for (const n of [20, 30, 70, 80, 120, 130]) expect(waveThemeKey(waveStage(n), n), String(n)).not.toBe('boss');
    for (const n of [10, 40, 60, 90, 110, 140]) expect(waveThemeKey(waveStage(n), n), String(n)).toBe('boss');
  });

  it('warns the wave before and pays bonus Bitcoin when won', () => {
    for (const [n, key] of [[25, 'vanguard'], [75, 'onslaught'], [125, 'warpath']]) {
      const s = at(n, { tutorialDone: true });
      tipEvent(s, 'waveCleared', {});
      expect(s.tipQueue, key).toContain(key);
      expect(TIPS[key]()).toContain(`wave ${n}`);
      expect(themeInfo(key).bonus).toBe(1.5);
    }
    expect(TIPS.siege1()).toContain('wave 50');
  });
});
