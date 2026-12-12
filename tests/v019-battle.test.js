// v0.19 (Brady): target priority on every aiming defense, each defense's damage and kills, and the 3-star streak.
import { describe, it, expect } from 'vitest';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';
import { chooseTarget, damageEnemy, stepDefenses, stepProjectiles } from '../src/logic/combat.js';
import { footprintCenter } from '../src/logic/grid.js';
import { PRIORITIES, hasPriority, defaultPriority, priorityOf, setPriority, validPriority } from '../src/logic/targeting.js';
import { attackBy, credit, resetWaveStats, waveRank, hasBattleStats } from '../src/logic/battleStats.js';
import { streakShare } from '../src/logic/waveStars.js';
import { DEFENSE_TYPES } from '../src/logic/buildings.js';
import { serializeGame, validateSave, deserializeGame } from '../src/logic/save.js';
import { GameState } from '../src/state/GameState.js';

/** A Level 10 Cannon 4 tiles from the hall and three enemies in its range at known spots. */
function field() {
  const state = makeStateWithTownHall({}, 5);
  const cannon = addBuilding(state, 'cannon', 25, 20, 10);
  const hall = footprintCenter(state.buildings[0]), c = footprintCenter(cannon);
  // near the hall (furthest along), next to the cannon (closest), and a tough one on the far side.
  const nearHall = addEnemy(state, 'grunt', c.x - 2.5, c.y, { hp: 50, maxHp: 50 });
  const nearTower = addEnemy(state, 'grunt', c.x + 0.6, c.y, { hp: 40, maxHp: 40 });
  const tough = addEnemy(state, 'grunt', c.x + 2, c.y + 1, { hp: 400, maxHp: 400 });
  return { state, cannon, hall, nearHall, nearTower, tough };
}

describe('target priority', () => {
  it('every aiming defense has one; traps and support towers do not', () => {
    for (const t of DEFENSE_TYPES) expect(hasPriority(t), t).toBe(t !== 'mousetrap' && t !== 'flock');
    expect(defaultPriority('ra')).toBe('strong');
    expect(defaultPriority('cannon')).toBe('close');
    expect(PRIORITIES).toEqual(['first', 'last', 'close', 'strong']);
  });

  it('picks by the chosen priority', () => {
    const { state, cannon, nearHall, nearTower, tough } = field();
    expect(chooseTarget(state, cannon)).toBe(nearTower);
    cannon.priority = 'strong';
    expect(chooseTarget(state, cannon)).toBe(tough);
    cannon.priority = 'first';
    expect(chooseTarget(state, cannon)).toBe(nearHall);
    cannon.priority = 'last';
    expect(chooseTarget(state, cannon)).toBe(tough);
  });

  it('Close keeps its target while in range; the others look again', () => {
    const { state, cannon, nearTower, tough } = field();
    cannon.targetId = tough.id;
    expect(chooseTarget(state, cannon)).toBe(tough); // Close: sticky
    cannon.priority = 'first';
    expect(chooseTarget(state, cannon)).not.toBe(tough);
    expect(nearTower).toBeTruthy();
  });

  it('setPriority saves only valid choices and drops the default', () => {
    const { state, cannon } = field();
    expect(setPriority(state, cannon.id, 'sideways')).toBe(false);
    expect(setPriority(state, cannon.id, 'strong')).toBe(true);
    expect(cannon.priority).toBe('strong');
    expect(setPriority(state, cannon.id, 'close')).toBe(true);
    expect(cannon.priority).toBeUndefined();
    expect(priorityOf(cannon)).toBe('close');
    expect(validPriority('mousetrap', 'first')).toBe(false);
  });
});

describe('damage and kills per defense', () => {
  it('credits the building named by attackBy, armor included, kills by pack', () => {
    const { state, cannon, nearTower } = field();
    attackBy(cannon);
    damageEnemy(state, nearTower, 15);
    expect(cannon.waveDmg).toBe(15);
    nearTower.pack = 3;
    damageEnemy(state, nearTower, 999); // overkill counts what it had left
    attackBy(null);
    expect(cannon.waveDmg).toBe(40);
    expect(cannon.waveKills).toBe(3);
    expect(cannon.dmg).toBe(40);
    damageEnemy(state, field().tough, 10); // nobody's
    expect(cannon.dmg).toBe(40);
  });

  it('a shell counts for the tower that fired it', () => {
    const { state, cannon } = field();
    state.wave = { ...state.wave, phase: 'active' };
    for (let i = 0; i < 80 && !(cannon.dmg > 0); i++) { stepDefenses(state, 0.05); stepProjectiles(state, 0.05); }
    expect(cannon.dmg).toBeGreaterThan(0);
  });

  it('resets each wave, ranks the village, and every defense shows a Battle tab', () => {
    const { state, cannon } = field();
    const other = addBuilding(state, 'archer', 15, 15, 1);
    attackBy(other); credit(100); attackBy(cannon); credit(50); attackBy(null);
    expect(waveRank(state, cannon).rank).toBe(2);
    expect(waveRank(state, other)).toEqual({ rank: 1, of: 2 });
    resetWaveStats(state);
    expect(cannon.waveDmg).toBe(0);
    expect(cannon.dmg).toBe(50);
    for (const t of DEFENSE_TYPES) expect(hasBattleStats(t)).toBe(true);
    expect(hasBattleStats('mine')).toBe(false);
  });

  it('saves priority, damage and kills, and older saves load without them', () => {
    const gs = new GameState();
    gs.startNew();
    const hall = gs.buildings.find((b) => b.type === 'townHall');
    const c = gs.buildings.find((b) => b.type === 'cannon') || addBuilding(gs, 'cannon', hall.col + 5, hall.row, 1);
    c.priority = 'strong'; c.dmg = 1234.7; c.kills = 9.4;
    gs.starStreak = 4;
    const save = serializeGame(gs);
    const out = save.buildings.find((b) => b.id === c.id);
    expect(out).toMatchObject({ priority: 'strong', dmg: 1234, kills: 9 });
    expect(save.streak).toBe(4);
    expect(validateSave(save)).toBe(true);
    const back = deserializeGame(save);
    expect(back.buildings.find((b) => b.id === c.id)).toMatchObject({ priority: 'strong', dmg: 1234, kills: 9 });
    expect(back.starStreak).toBe(4);
    const old = { ...save, buildings: save.buildings.map(({ priority, dmg, kills, ...b }) => b) };
    delete old.streak;
    expect(validateSave(old)).toBe(true);
    expect(validateSave({ ...save, buildings: save.buildings.map((b) => (b.id === c.id ? { ...b, priority: 'up' } : b)) })).toBe(false);
    expect(validateSave({ ...save, streak: -1 })).toBe(false);
  });
});

describe('3-star streak', () => {
  it('pays 10% more Shakes for each 3-star wave after the first, up to 50%', () => {
    expect([0, 1, 2, 3, 6, 9].map(streakShare)).toEqual([0, 0, 0.1, 0.2, 0.5, 0.5]);
  });
});

describe('Ground Pound', () => {
  it('fills from his hits in a wave, then stomps, stuns and empties', async () => {
    const { ensureHero, checkPound, usePound, poundFill, heroStats, getAltar, heroWaveStarted } = await import('../src/logic/hero.js');
    const state = makeStateWithTownHall({}, 5);
    addBuilding(state, 'altar', 25, 20, 10);
    const h = ensureHero(state);
    h.status = 'ready';
    expect(checkPound(state).ok).toBe(false);
    state.wave = { ...state.wave, phase: 'active' };
    expect(checkPound(state).reason).toMatch(/Charging/);
    h.pound = heroStats(getAltar(state)).poundNeeded;
    expect(poundFill(state)).toBe(1);
    const near = addEnemy(state, 'grunt', h.x + 1, h.y, { hp: 1e6, maxHp: 1e6 });
    const far = addEnemy(state, 'grunt', h.x + 6, h.y, { hp: 1e6, maxHp: 1e6 });
    expect(usePound(state).ok).toBe(true);
    expect(near.hp).toBeLessThan(1e6);
    expect(near.held).toBeGreaterThan(0);
    expect(far.hp).toBe(1e6);
    expect(h.pound).toBe(0);
    h.pound = 5;
    heroWaveStarted(state);
    expect(h.pound).toBe(0);
  });
});
