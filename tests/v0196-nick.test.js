// v0.19.6: Nick Eh 30 (Brady's art and sounds), the fourth boss: his Family Friendly Filter censors the strongest
// defenses near him and they can't attack (src/logic/nick.js). Debuts leading the Boss Wave at wave 110.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ENEMY_KINDS } from '../src/logic/enemies.js';
import { stepDefenses } from '../src/logic/combat.js';
import { stepSpecialEnemies } from '../src/logic/specialEnemies.js';
import { censorStrength, censorTargets, stepCensorAbility, isCensored } from '../src/logic/nick.js';
import { bossDebutAt, bossesForWave, newBossKinds } from '../src/logic/bossSchedule.js';
import { bossWaveCars, scaledWaveComposition, waveStage } from '../src/logic/waves.js';
import { buildingEffects, EFFECT_COLORS, EFFECT_PRIORITY } from '../src/effectColors.js';
import { MARKED_EFFECTS } from '../src/objects/EffectMarks.js';
import { enemyAbility, enemyDebutWave, enemyCategory, ENEMY_DESCRIPTIONS } from '../src/enemyText.js';
import { enemyTabKinds } from '../src/howToPlayGrid.js';
import { IMAGE_FILES, AUDIO_FILES } from '../src/assetManifest.js';
import { TIPS } from '../src/logic/tips.js';
import { makeStateWithTownHall, addEnemy, addBuilding } from './helpers.js';

const N = CONFIG.enemies.nick;
const C = N.censor;

/** Nick beside four defenses of different strength, a trap, a F.L.O.C.K Tower and a far cannon. */
function village() {
  const s = makeStateWithTownHall({}, 10);
  const mortar = addBuilding(s, 'mortar', 10, 10, 5);
  const cannon = addBuilding(s, 'cannon', 13, 10, 5);
  const archer = addBuilding(s, 'archer', 10, 13, 1);
  const weak = addBuilding(s, 'cannon', 13, 13, 1);
  const trap = addBuilding(s, 'mousetrap', 12, 15);
  const flock = addBuilding(s, 'flock', 15, 12);
  const far = addBuilding(s, 'cannon', 30, 30, 10);
  const nick = addEnemy(s, 'nick', 12, 12, { hp: 1000, maxHp: 1000 });
  return { s, mortar, cannon, archer, weak, trap, flock, far, nick };
}

describe('Nick Eh 30', () => {
  it('is a melee boss from wave 110, with his pictures, icon and sounds', () => {
    expect(ENEMY_KINDS).toContain('nick');
    expect(N).toMatchObject({ name: 'Nick Eh 30', role: 'Family Friendly Boss', boss: true, type: 'ground', fromWave: 110, attackRange: 0.6 });
    expect(N.baseCount).toBeUndefined(); // a boss never fills a wave's capacity
    expect(C).toEqual({ first: 3, every: 10, radius: 5, count: 3, seconds: 4, hurtAt: 0.5, hurtCount: 5, poseSeconds: 0.8 });
    const images = new Set(IMAGE_FILES.map((f) => f.key));
    for (const k of ['enemy_nick', 'enemy_nick_attack', 'enemy_nick_death', 'ui_enemy_ability_nick']) expect(images.has(k), k).toBe(true);
    for (const k of ['sfx_nick_arrive', 'sfx_nick_censor']) expect(AUDIO_FILES.some((f) => f.key === k), k).toBe(true);
  });

  it('debuts leading the first free Boss Wave after Brr Brr Patapim, never in a normal wave', () => {
    expect(newBossKinds()).toEqual(['lirili', 'tropy', 'patapim', 'nick']); // (v0.22.3: Lirili Larila first, wave 40)
    expect(bossDebutAt({ debuted: ['lirili', 'tropy'] }, 90)).toBe('patapim');
    expect(bossDebutAt({ debuted: ['lirili', 'tropy', 'patapim'] }, 110)).toBe('nick');
    expect(bossesForWave(110, { debuted: ['lirili', 'tropy', 'patapim'] }, 'boss')).toEqual({ babycar: bossWaveCars(110), lirili: 1, tropy: 1, patapim: 1, nick: 1 });
    for (const n of [60, 110, 140]) expect(scaledWaveComposition(waveStage(n), n).nick || 0).toBe(0);
    const at = (w) => CONFIG.rules.sieges.find((x) => x.wave === w).bosses.nick || 0;
    expect([at(25), at(50), at(75), at(100), at(125)]).toEqual([0, 0, 0, 0, 1]);
    expect(CONFIG.rules.finale.bosses.nick).toBe(2);
    expect(TIPS.nick()).toMatch(/Nick Eh 30/);
  });

  it('has his own card in How to Play\'s Bosses tab, with the Family Friendly Filter line', () => {
    expect(enemyCategory('nick')).toBe('bosses');
    expect(enemyTabKinds('bosses')).toContain('nick');
    expect(enemyTabKinds('bosses').at(-1)).toBe('nick'); // the last one a player meets
    expect(enemyDebutWave('nick')).toBe(110);
    expect(ENEMY_DESCRIPTIONS.nick).toMatch(/Family Friendly Boss/);
    expect(enemyAbility('nick')).toMatchObject({ name: 'Family Friendly Filter', icon: 'ui_enemy_ability_nick',
      text: 'Every 10 s, your 3 top defenses in 5 tiles can\'t attack for 4 s.' });
  });

  it('censors the 3 strongest defenses in reach: never traps, the F.L.O.C.K Tower or ones out of reach', () => {
    const { s, mortar, cannon, archer, weak, trap, flock, far, nick } = village();
    expect(censorStrength(trap)).toBe(0);
    expect(censorStrength(flock)).toBe(0);
    expect(censorStrength(cannon)).toBeGreaterThan(censorStrength(weak));
    const want = [mortar, cannon, archer, weak].sort((a, b) => censorStrength(b) - censorStrength(a)).slice(0, 3);
    expect(censorTargets(s, nick)).toEqual(want);
    stepCensorAbility(s, nick, N, C.first - 0.1);
    expect(s.buildings.some(isCensored)).toBe(false); // not yet
    stepCensorAbility(s, nick, N, 0.2);
    for (const b of want) expect(b.censorT).toBeCloseTo(C.seconds, 6);
    for (const b of [trap, flock, far, ...[mortar, cannon, archer, weak].filter((x) => !want.includes(x))]) expect(b.censorT || 0).toBe(0);
    expect(nick.censorCd).toBe(C.every);
    expect(nick.censorPoseT).toBe(C.poseSeconds); // his attack picture as he censors
    const ev = s.events.find((x) => x.name === 'familyFriendly');
    expect(ev.data.ids.sort()).toEqual(want.map((b) => b.id).sort());
  });

  it('a censored defense can\'t attack until the bar comes off', () => {
    const s = makeStateWithTownHall({}, 10);
    const cannon = addBuilding(s, 'cannon', 10, 10, 3);
    addEnemy(s, 'grunt', 11.5, 11.5, { hp: 5000, maxHp: 5000 });
    cannon.censorT = C.seconds;
    for (let i = 0; i < 20; i++) stepDefenses(s, 0.1);
    expect(s.projectiles.length).toBe(0);
    expect(buildingEffects(cannon)).toContain('censored');
    for (let i = 0; i < 41; i++) stepSpecialEnemies(s, 0.1); // the bar runs down here (stepDefenses never shortens it)
    expect(cannon.censorT).toBe(0);
    expect(s.events.some((x) => x.name === 'buildingUncensored')).toBe(true);
    for (let i = 0; i < 20; i++) stepDefenses(s, 0.1);
    expect(s.projectiles.length).toBeGreaterThan(0);
  });

  it('badly hurt, he shouts once and censors 5 at a time', () => {
    const { s, nick } = village();
    for (let i = 0; i < 3; i++) addBuilding(s, 'archer', 8 + i * 2, 8, 2);
    nick.hp = nick.maxHp * 0.4;
    stepCensorAbility(s, nick, N, C.first + 0.01);
    stepCensorAbility(s, nick, N, 0.01);
    expect(s.buildings.filter(isCensored).length).toBe(C.hurtCount);
    expect(s.events.filter((x) => x.name === 'nickHype').length).toBe(1);
  });

  it('waits while disarmed or still on the path in', () => {
    const { s, nick } = village();
    nick.entry = { x: 0, y: 0 };
    stepCensorAbility(s, nick, N, 20);
    nick.entry = null;
    nick.disarmT = 2;
    stepCensorAbility(s, nick, N, 20);
    expect(s.buildings.some(isCensored)).toBe(false);
  });

  it('Censored is an effect: its color, its marker and its place', () => {
    expect(EFFECT_COLORS.censored).toBeDefined();
    expect(EFFECT_PRIORITY).toContain('censored');
    expect(MARKED_EFFECTS.has('censored')).toBe(true);
    expect(buildingEffects({ censorT: 1 })).toEqual(['censored']);
    expect(buildingEffects({ censorT: 0 })).toEqual([]);
  });
});
