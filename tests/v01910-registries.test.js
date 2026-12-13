// v0.19.10 (scalability audit follow-up): heroes and enemy abilities come from lists, and lookups by id use an index
// that always gives the same answer as Array.find.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { HEROES, HERO_ALTARS, WALKING_HEROES, walkingHeroesOf, heroEntryOf } from '../src/heroList.js';
import { HERO_LOGIC, stepHeroes, heroesWaveStarted, heroesAfterWave, fightableHeroes, hitHero, heroOfAltar } from '../src/logic/heroes.js';
import { HERO_TYPES } from '../src/logic/buildings.js';
import { ART_LEVELS } from '../src/assetPlan.js';
import { SFX } from '../src/assetKeys.js';
import { BUILDING_DESCRIPTIONS } from '../src/buildingText.js';
import { ABILITIES } from '../src/abilityConfig.js';
import { EVERY_STEP_ABILITIES, MOVEMENT_MODES, SPECIAL_ATTACKS, stepEnemy } from '../src/logic/enemies.js';
import { ACTION_ABILITIES } from '../src/logic/specialEnemies.js';
import { enemyById, buildingById } from '../src/logic/lookup.js';
import { seededRng, makeStateWithTownHall, addEnemy } from './helpers.js';

describe('the hero list', () => {
  it('every hero is complete', () => {
    expect(HERO_TYPES).toEqual(HERO_ALTARS);
    expect(new Set(HEROES.map((h) => h.kind)).size).toBe(HEROES.length);
    for (const h of HEROES) {
      expect(CONFIG[h.altar], h.altar).toBeTruthy();
      expect(BUILDING_DESCRIPTIONS[h.altar], h.altar).toBeTruthy();
      expect(ABILITIES[h.altar], `${h.altar} perk tree`).toBeTruthy();
      expect(ART_LEVELS[h.altar]).toBe(h.artLevels);
      const logic = HERO_LOGIC[h.kind];
      for (const hook of ['ensure', 'step', 'waveStarted', 'afterWave', 'stats']) expect(typeof logic[hook], `${h.kind}.${hook}`).toBe('function');
      if (h.walks) {
        expect(typeof logic.targetable, `${h.kind}.targetable`).toBe('function');
        expect(typeof logic.damage, `${h.kind}.damage`).toBe('function');
        expect(SFX[h.selectSfx], `${h.kind} select sound`).toBeTruthy();
      }
    }
  });

  it('a new hero needs only its row and its hooks', () => {
    const calls = [];
    const log = (name) => () => calls.push(name);
    HEROES.push({ kind: 'mock', altar: 'mockAltar', stateKey: 'mockHero', walks: true, title: 'the Mock', pic: null, targets: 'Ground', selectSfx: null, abilityFx: null, artLevels: 4 });
    WALKING_HEROES.push(HEROES.at(-1));
    HERO_LOGIC.mock = { ensure: log('ensure'), step: log('step'), waveStarted: log('waveStarted'), afterWave: log('afterWave'), stats: () => ({}),
      targetable: (h) => !!h && h.ready, damage: (state, amount) => { state.mockHero.hp -= amount; } };
    try {
      const s = makeStateWithTownHall({}, 10);
      s.mockHero = { altarId: 'm1', hp: 100, ready: true };
      stepHeroes(s, 0.1);
      heroesWaveStarted(s);
      heroesAfterWave(s);
      expect(calls).toEqual(['step', 'waveStarted', 'afterWave']);
      expect(walkingHeroesOf(s)).toContain(s.mockHero);
      expect(fightableHeroes(s)).toContain(s.mockHero);
      hitHero(s, s.mockHero, 30);
      expect(s.mockHero.hp).toBe(70);
      expect(heroEntryOf(s, s.mockHero).kind).toBe('mock');
      expect(heroOfAltar(s, { id: 'm1', type: 'mockAltar' })).toBe(s.mockHero);
    } finally {
      HEROES.pop();
      WALKING_HEROES.pop();
      delete HERO_LOGIC.mock;
    }
  });
});

describe('enemy abilities by config field', () => {
  it('every listed field is used by an enemy, and each list has one row per field', () => {
    for (const list of [EVERY_STEP_ABILITIES, MOVEMENT_MODES, SPECIAL_ATTACKS, ACTION_ABILITIES]) {
      const fields = list.map((a) => a.field);
      expect(new Set(fields).size).toBe(fields.length);
      for (const f of fields) expect(Object.values(CONFIG.enemies).some((c) => c[f]), f).toBe(true);
    }
  });

  it('a new every-step ability is one row', () => {
    const s = makeStateWithTownHall({}, 10);
    s.wave.phase = 'active';
    CONFIG.enemies.grunt.mockGlow = true;
    EVERY_STEP_ABILITIES.push({ field: 'mockGlow', step: (state, e, cfg, dt) => { e.glowT = (e.glowT || 0) + dt; } });
    try {
      const e = addEnemy(s, 'grunt', 5, 5);
      stepEnemy(s, e, 0.1);
      stepEnemy(s, e, 0.1);
      expect(e.glowT).toBeCloseTo(0.2);
    } finally {
      EVERY_STEP_ABILITIES.pop();
      delete CONFIG.enemies.grunt.mockGlow;
    }
  });
});

describe('lookups by id', () => {
  it('always give the same answer as Array.find, whatever happens to the list', () => {
    const rng = seededRng(7);
    const s = { enemies: [], buildings: [] };
    let next = 1;
    const same = () => {
      for (let id = 0; id <= next + 2; id++) {
        expect(enemyById(s, id)).toBe(s.enemies.find((e) => e.id === id) || null);
        expect(buildingById(s, `b${id}`)).toBe(s.buildings.find((b) => b.id === `b${id}`) || null);
      }
    };
    for (let i = 0; i < 400; i++) {
      const r = rng();
      if (r < 0.35) { s.enemies.push({ id: next }); s.buildings.push({ id: `b${next}` }); next++; }
      else if (r < 0.5 && s.enemies.length) s.enemies.splice(Math.floor(rng() * s.enemies.length), 1);
      else if (r < 0.6) s.enemies = s.enemies.filter(() => rng() > 0.3);
      else if (r < 0.7 && s.buildings.length) s.buildings.pop();
      else if (r < 0.8 && s.enemies.length > 2) { const [x] = s.enemies.splice(1, 1); s.enemies.push(x); } // reordered
      else if (r < 0.9 && s.enemies.length) { s.enemies.splice(0, 1); s.enemies.push({ id: next++ }); } // same length
      same();
    }
    expect(enemyById(s, null)).toBe(null);
    expect(buildingById({}, 'b1')).toBe(null);
  });

  it('the index stays out of saves and copies', () => {
    const s = makeStateWithTownHall({}, 3);
    buildingById(s, s.buildings[0].id);
    expect(Object.keys(s)).not.toContain('_buildingIndex');
    expect({ ...s }._buildingIndex).toBe(undefined);
  });
});
