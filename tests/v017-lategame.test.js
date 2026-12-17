import { describe, expect, it } from 'vitest';
import { GameState } from '../src/state/GameState.js';
import { CONFIG } from '../src/config.js';
import { maxTierOf } from '../src/abilityConfig.js';
import { SAVE_KEYS, SAVE_VERSION, loadGame, parseSave, serializeGame, validateSave, restoreCheckpoint } from '../src/logic/save.js';
import { damageEnemy, fireDefense } from '../src/logic/combat.js';
import { checkWaveCleared, nextWaveInfo, nextWaveComposition, scaledWaveComposition, triggerWave, stepWaveSpawning } from '../src/logic/waves.js';
import { emptyEndless, endlessHealth, rewardRate } from '../src/logic/endless.js';
import { siegeBosses } from '../src/logic/finale.js';
import { createBuilding, DEFENSE_TYPES, HERO_TYPES, maxHp, maxLevel, limitFor } from '../src/logic/buildings.js';
import { overdriveBonus, overdriveCost, overdrivePower, overdriveOffer } from '../src/logic/overdrive.js';
import { getCapacity } from '../src/logic/economy.js';
import { addResearchPoints } from '../src/logic/researchPoints.js';
import { heroStats } from '../src/logic/hero.js';
import { queenStats } from '../src/logic/queen.js';
import { mageStats } from '../src/logic/mage.js';
import { tipEvent, dismissTip } from '../src/logic/tips.js';
import { SupabaseBackend } from '../src/net/supabaseBackend.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';
import { addBuilding, addEnemy, seededRng, shakeCapAt } from './helpers.js';

function village() {
  const m = new Map();
  const storage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const g = new GameState({ storage, rng: seededRng(7) });
  g.startNew(); g.townHall.level = 20;
  g.tutorialStep = TUTORIAL_DONE_STEP; g.tutorialDone = true;
  g.decor = []; g.tipsOff = true; g.gold = 0; g.researchPoints = 0;
  return g;
}
function clear(g) {
  triggerWave(g);
  g.wave.phase = 'active';
  g.wave.queues = {};
  expect(checkWaveCleared(g)).toBe(true);
}
/** v0.24: Overdrive waits for a type's perk path and, if it merges, its Mastery. */
function finishTrees(g, type) {
  g.research = { ...g.research, [type]: Array(maxTierOf(type)).fill('a') };
  if (CONFIG.merges[type]) g.mastery = { ...g.mastery, [type]: CONFIG.merges[type].mastery.tiers.length };
}
function atCheckpoint(g, wave = 150) {
  g.finaleBeaten = true;
  g.wavesCleared = wave;
  g.endless = { start: 150, best: wave, checkpoint: wave };
  expect(g.save()).toBe(true);
}
describe('Final Siege and Endless', () => {
  it('spawns the featured Siege bosses and giants unpacked, at the front of their entrances (the army behind them packed)', () => {
    const g = village();
    g.wavesCleared = 149;
    triggerWave(g);
    expect(g.wave.pack).toBeGreaterThan(1);
    g.wave.phase = 'active'; g.wave.open = g.wave.paths.length;
    const want = Object.values(g.wave.lead).reduce((a, b) => a + b, 0);
    for (let i = 0; i < 400 && g.enemies.length < want + g.wave.paths.length; i++) stepWaveSpawning(g, 0.25);
    const featured = Object.keys(CONFIG.rules.finale.bosses);
    const first = g.enemies.slice(0, want);
    expect(first.every((e) => featured.includes(e.kind) && !e.pack)).toBe(true);
    expect(g.enemies.slice(want).some((e) => e.pack > 1)).toBe(true);
  });
  it('keeps earlier waves ordinary and grants the trophy only when the real Siege clears', () => {
    const g = village();
    g.wavesCleared = 148;
    expect(nextWaveInfo(g).theme).not.toBe('finale');
    clear(g);
    expect(g.finaleBeaten).toBe(false);
    const { bosses, theme, number } = nextWaveInfo(g);
    expect([theme, number]).toEqual(['finale', 150]);
    // v0.17: every enemy in How to Play's Bosses tab, 2 each (the raid bosses and the four giants).
    const expected = { ...CONFIG.rules.finale.bosses };
    expect(Object.keys(expected).sort()).toEqual(['babycar', 'glurbo', 'grimace', 'lirili', 'nick', 'patapim', 'tropy']); // (v0.19.6: + Nick Eh 30)
    expect(siegeBosses()).toEqual(expected);
    expect(bosses).toEqual(expected);
    const comp = nextWaveComposition(g);
    expect(comp.pack).toBeGreaterThan(comp.spawnPack);
    triggerWave(g);
    expect(g.finaleBeaten).toBe(false);
    const queued = (k) => Object.values(g.wave.queues).flat().filter(kind => kind === k).length;
    for (const [k, count] of Object.entries(expected)) {
      if (CONFIG.enemies[k].boss) expect(queued(k)).toBe(count);   // raid bosses: only the featured ones
      else expect(queued(k)).toBe(comp[k]);                       // giants: the army's own plus the featured 2
    }
    // The featured ones lead their entrances and spawn unpacked (wave.lead counts them per entrance).
    const total = Object.values(expected).reduce((a, b) => a + b, 0);
    expect(Object.values(g.wave.lead).reduce((a, b) => a + b, 0)).toBe(total);
    const fronts = Object.entries(g.wave.queues).flatMap(([p, q]) => q.slice(0, g.wave.lead[p]));
    for (const [k, count] of Object.entries(expected)) expect(fronts.filter(kind => kind === k)).toHaveLength(count);
    let victories = 0;
    g.on('waveCleared', event => { if (event.victory) victories++; });
    g.wave.phase = 'active'; g.wave.queues = {};
    checkWaveCleared(g);
    expect(g.endless).toEqual({ start: 150, checkpoint: 150, best: 150 });
    expect(loadGame(g.storage).data.finaleBeaten).toBe(true);
    expect(nextWaveInfo(g).theme).not.toBe('finale');
    clear(g);
    expect(victories).toBe(1);
  });
  it('skips unavailable boss keys and lets a returning village fight at its next wave', () => {
    const g = village(); g.wavesCleared = 173;
    expect(nextWaveInfo(g)).toMatchObject({ theme: 'finale', number: 174 });
    CONFIG.rules.finale.bosses.missingBoss = 2;
    try { expect(siegeBosses()).not.toHaveProperty('missingBoss'); }
    finally { delete CONFIG.rules.finale.bosses.missingBoss; }
    clear(g);
    expect(g.endless).toEqual({ start: 174, checkpoint: 174, best: 174 });
    for (let i = 0; i < 10; i++) clear(g);
    expect(g.endless.checkpoint).toBe(184);
  });
  it('warns once before wave 149 and respects dismissed tips', () => {
    const g = village();
    g.tipsOff = false; g.wavesCleared = 148;
    tipEvent(g, 'tipsChecked');
    expect(g.tipQueue).toContain('finalSiege');
    while (g.tipQueue.length) dismissTip(g);
    tipEvent(g, 'tipsChecked');
    expect(g.tipQueue).not.toContain('finalSiege');
  });
  it('compounds from the actual Siege without changing troop or pack counts', () => {
    const anchor = 1 + 149 * CONFIG.rules.waveRamp.hpPerWave;
    expect(endlessHealth(150, 150, anchor)).toBe(anchor);
    expect(endlessHealth(161, 150, 0) / endlessHealth(151, 150, 0)).toBeCloseTo(1.03 ** 10, 10);
    expect(endlessHealth(151, 0, 5)).toBe(5);
    const ordinary = scaledWaveComposition(20, 175);
    const late = scaledWaveComposition(20, 175, 150);
    expect(late.hpMultiplier).toBeGreaterThan(ordinary.hpMultiplier);
    expect({ ...late, hpMultiplier: 0 }).toEqual({ ...ordinary, hpMultiplier: 0 });
  });
  it('restores the boundary base before Quit or Retry, retaining best and lost purchases only in the old run', () => {
    const g = village(); g.gold = 10000; atCheckpoint(g, 180);
    for (let i=0; i<6; i++) clear(g);
    g.overdrive.cannon = 7; g.gold = 555; g.save();
    const reload = new GameState({ storage: g.storage }); reload.loadFromSave(loadGame(g.storage).data);
    expect(reload.startWave().ok).toBe(true);
    const loss = { wave: 187 };
    reload.gameOver = true; reload.emit('gameOver', loss);
    expect(loss).toMatchObject({ restartWave: 181, rewound: true });
    const saved = loadGame(g.storage).data;
    expect(saved).toMatchObject({ wavesCleared: 180, gold: 10000, endless: { checkpoint: 180, best: 186 } });
    expect(saved.overdrive).toEqual({});
    const retry = new GameState({ storage: g.storage }); retry.loadFromSave(saved);
    expect(nextWaveInfo(retry).number).toBe(181);
    expect(rewardRate(retry,186)).toBe(0.25);
    expect(rewardRate(retry,187)).toBe(1);
  });
  it('rejects a checkpoint from another village at the same wave', () => {
    const g = village(); atCheckpoint(g); clear(g);
    const interior = loadGame(g.storage).data;
    const other = village(); other.decorSeed = (g.decorSeed + 1) >>> 0; atCheckpoint(other);
    g.storage.setItem(SAVE_KEYS.checkpoint, other.storage.getItem(SAVE_KEYS.checkpoint));
    g.loadFromSave(interior);
    expect(g.endlessBase).toBeNull();
    expect(g.startWave().ok).toBe(false);
    expect(loadGame(g.storage).data.wavesCleared).toBe(151);
  });
  it('keeps pre-Siege Retry free and recovers an interrupted Endless boundary write on reload', () => {
    const g = village(); g.gold = 500; g.wavesCleared = 149;
    triggerWave(g); g.gold = 1;
    for(let i=0;i<2;i++) {
      expect(restoreCheckpoint(g.storage)).toBe(true);
      expect(loadGame(g.storage).data.gold).toBe(500);
    }
    g.wave.phase = 'idle'; atCheckpoint(g);
    const save = loadGame(g.storage).data;
    g.storage.removeItem(SAVE_KEYS.checkpoint);
    g.loadFromSave(save);
    expect(loadGame(g.storage,SAVE_KEYS.checkpoint).data.wavesCleared).toBe(150);
    g.storage.setItem = () => { throw Error('full'); };
    expect(g.startWave().ok).toBe(false);
  });
  it('discounts actual kill rewards and star/clear payouts once, preserving non-wave income', () => {
    function pay(replay) {
      const g = village(); atCheckpoint(g);
      addBuilding(g, 'shakeStorage', 10, 10, maxLevel('shakeStorage'));
      if (replay) g.endless.best = 151;
      triggerWave(g); g.wave.phase = 'active'; g.wave.queues = {};
      for (let i=0;i<40;i++) damageEnemy(g, addEnemy(g,'grunt',1,1),1e6);
      const loot = [g.gold,g.researchPoints];
      const before = g.researchPoints; addResearchPoints(g,8,'collector');
      expect(g.researchPoints-before).toBe(8);
      checkWaveCleared(g);
      return { loot, gold: g.gold, shakes: g.researchPoints-8 };
    }
    const full=pay(false), repeat=pay(true);
    expect(repeat.loot).toEqual(full.loot.map(n=>n/4));
    expect(Math.abs(repeat.gold-full.gold/4)).toBeLessThanOrEqual(1);
    expect(Math.abs(repeat.shakes-full.shakes/4)).toBeLessThanOrEqual(2);
  });
});
describe('verified village progress', () => {
  it.each([false, true])('reads paged, top-list and profile RPCs when migrated = %s', async migrated => {
    const late = migrated ? { finale_beaten: true, overdrive_power: '17' } : {};
    const row = { id: 'v', base_id: 'v', username: 'Player', rank: 1, pos: 1, best_wave: 150, ...late };
    const backend = Object.create(SupabaseBackend.prototype);
    backend.db = { rpc: async fn => ({ error: null, data: fn === 'get_player_profile' ? { bases: [row] } : [row] }) };
    const profile = await backend.playerProfile('Player');
    const page = await backend.leaderboardPage(0, 10);
    for (const village of [...await backend.leaderboard(10), ...page.rows, ...profile.bases]) {
      if (migrated) expect(village).toMatchObject({ finaleBeaten: true, overdrivePower: 17 });
      else {
        expect(village).not.toHaveProperty('finaleBeaten');
        expect(village).not.toHaveProperty('overdrivePower');
      }
    }
  });
});
describe('Overdrive and save compatibility', () => {
  it('fits all prices inside unresearched Hall 20 stores and approaches the bonus cap', () => {
    const g=village();
    for(let i=0;i<limitFor('storage',20);i++) addBuilding(g,'storage',i,0,maxLevel('storage'));
    expect(DEFENSE_TYPES.length+HERO_TYPES.length).toBe(18); // (v0.18: + Captain Case-O; v0.22: + the Sniper Tower; v0.23: + the Blade Tower)
    for(const l of [1,2,10,25,31,32,50,100,500,10000]) {
      expect(overdriveBonus(l)).toBeCloseTo(0.5*(1-0.97**l),10);
      expect(overdriveBonus(l)).toBeLessThan(0.5);
      expect(overdriveCost(l).bitcoin).toBeLessThan(getCapacity(g));
      expect(overdriveCost(l).shakes).toBeLessThan(shakeCapAt(20));
    }
    expect(overdriveCost(1)).toEqual({bitcoin:50000,shakes:1500});
    expect(overdriveCost(10000)).toEqual({bitcoin:900000,shakes:25000});
  });
  it('charges both balances once and applies a type purchase to current, future and merged copies', () => {
    const g=village(), a=addBuilding(g,'cannon',10,10,maxLevel('cannon')), b=addBuilding(g,'cannon',12,10,maxLevel('cannon'));
    b.merged=true; b.hp=maxHp(b);
    const hp=maxHp(b), target=addEnemy(g,'grunt',15,10);
    fireDefense(g,b,target);
    const dmg=g.projectiles.at(-1).damage;
    expect(overdriveOffer(g,a)).toBeNull();
    finishTrees(g,'cannon'); // v0.24: Overdrive needs the perks and the Mastery done
    atCheckpoint(g);g.gold=50000;g.researchPoints=1499;
    expect(g.upgradeOverdrive(a.id,0)).toBe(false);
    expect(g.gold).toBe(50000);
    g.researchPoints=1500;
    expect(g.upgradeOverdrive(a.id,0)).toBe(true);
    expect(g.upgradeOverdrive(a.id,0)).toBe(false);
    expect([g.gold,g.researchPoints,overdrivePower(g.overdrive)]).toEqual([0,0,1]);
    expect([a.overdrive,b.overdrive,createBuilding(g,'cannon',20,20).overdrive]).toEqual([1,1,1]);
    expect(maxHp(b)).toBe(Math.round(hp*1.015));
    fireDefense(g,b,target);
    expect(g.projectiles.at(-1).damage).toBeCloseTo(dmg*1.015,6);
    g.overdrive.cannon = Number.MAX_SAFE_INTEGER;
    expect(overdriveOffer(g,a).reason).toBe('Maximum Overdrive Power reached');
  });
  it.each([['altar',heroStats],['queenAltar',queenStats],['mageAltar',mageStats]])('applies health and damage to %s only past level 20', (type,stats) => {
    const g=village();finishTrees(g,type);atCheckpoint(g);
    const hero=addBuilding(g,type,10,10,19);
    g.gold=50000;g.researchPoints=1500;
    expect(g.upgradeOverdrive(hero.id,0)).toBe(false);
    hero.level=20;const before=stats(hero);
    expect(g.upgradeOverdrive(hero.id,0)).toBe(true);
    expect(stats(hero).damage).toBeCloseTo(before.damage*1.015,7);
    expect(stats(hero).maxHp).toBe(Math.round(before.maxHp*1.015));
    expect(hero.level).toBe(20);
  });
  it('migrates old saves without spending or granting late progress, and rejects inconsistent new saves', () => {
    const g=village();g.wavesCleared=168;g.gold=1234;
    const old=serializeGame(g);old.version=11;delete old.finaleBeaten;delete old.endless;delete old.overdrive;
    const {data}=parseSave(JSON.stringify(old));
    expect(data).toMatchObject({version:SAVE_VERSION,gold:1234,wavesCleared:168,finaleBeaten:false,endless:emptyEndless(),overdrive:{}});
    expect(validateSave({...data,overdrive:{cannon:1}})).toBe(false);
    const won={...data,finaleBeaten:true,endless:{start:168,checkpoint:168,best:168}};
    expect(validateSave(won)).toBe(true);
    for(const levels of [{mine:1},{altar:1},{cannon:-1},{cannon:0.5}]) expect(validateSave({...won,overdrive:levels})).toBe(false);
    expect(validateSave({...won,endless:{...won.endless,best:178}})).toBe(false);
  });
});
