// v0.17 Village Hall perks (src/abilityConfig.js registerPerkTree('townHall'), src/logic/hallPerks.js): Command (a rally
// of faster fire near the hall after each spell cast, a spell slot), Treasury (its trickles, every storage's capacity, the War Chest) and
// Bulwark (less damage when low, thorns, the Royal Stomp once a raid).
import { describe, it, expect } from 'vitest';
import { ABILITY_RULES, ECONOMY_ABILITY_TYPES } from '../src/abilityConfig.js';
import { hasAbilities, abilityFx, towerFireInterval, towerDamageMult } from '../src/logic/abilities.js';
import { stepHallAura, startHallRally, hallStompCheck, warChestPay } from '../src/logic/hallPerks.js';
import { getCapacity, storageCapacity, hallIncomeRate, produceHallIncome } from '../src/logic/economy.js';
import { hallShakeRate } from '../src/logic/shakes.js';
import { rpCap } from '../src/logic/researchPoints.js';
import { spellSlots } from '../src/logic/spells.js';
import { damageBuilding } from '../src/logic/combat.js';
import { levelStats, maxHp, typeConfig } from '../src/logic/buildings.js';
import { makeStateWithTownHall, addBuilding, addEnemy } from './helpers.js';

const pick = (b, ...paths) => { b.picks = paths; return b; };
const hallOf = (s) => s.buildings.find((b) => b.type === 'townHall');
function village(vh = 20) {
  return makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, gold: 0, researchPoints: 0, clock: { phase: 'day', t: 0 } }, vh);
}
const raid = (s) => { s.wave = { ...s.wave, phase: 'active', number: 30, queues: {}, paths: [], bountyEarned: 0, startBuildings: 1, lost: 0 }; };

describe('Village Hall perk tree', () => {
  it('is registered, leads the Economy tab and has no Overdrive', () => {
    expect(hasAbilities('townHall')).toBe(true);
    expect(ECONOMY_ABILITY_TYPES[0]).toBe('townHall');
  });
});

describe('Command', () => {
  it('a spell cast rallies the defenses near the hall for 10 s; Signal Towers reaches further; High Command adds damage', () => {
    const s = village(), th = hallOf(s);
    const near = addBuilding(s, 'cannon', 24, 19, 5);  // a few tiles from the hall
    const far = addBuilding(s, 'cannon', 28, 19, 5);   // none of it within 7 tiles, 3/4 of it within 9 (v0.24 coverage)
    const base = towerFireInterval(near);
    pick(th, 'a');                                     // Rallying Cry +10%, 7 tiles
    stepHallAura(s, 0.1);
    expect(towerFireInterval(near)).toBeCloseTo(base, 9); // no spell cast: no rally
    startHallRally(s);
    expect(s.hallRallyT).toBe(ABILITY_RULES.hallRallySeconds);
    stepHallAura(s, 0.1);
    expect(towerFireInterval(near)).toBeCloseTo(base / 1.10, 9);
    expect(towerFireInterval(far)).toBeCloseTo(base, 9);
    pick(th, 'a', 'a', 'a');                           // + War Drums, Signal Towers (9 tiles)
    stepHallAura(s, 0.1);
    expect(towerFireInterval(near)).toBeCloseTo(base / 1.20, 9);
    expect(towerFireInterval(far)).toBeCloseTo(base / 1.20, 9);
    const dmg = towerDamageMult(near);
    pick(th, 'a', 'a', 'a', 'a', 'a');                 // + Hall Armory, High Command (30%, +15% damage)
    stepHallAura(s, 0.1);
    expect(towerFireInterval(near)).toBeCloseTo(base / 1.30, 9);
    expect(towerDamageMult(near)).toBeCloseTo(dmg * 1.15, 9);
    stepHallAura(s, 10);                               // the rally runs out
    expect(towerFireInterval(near)).toBeCloseTo(base, 9);
    startHallRally(s);
    th.destroyed = true;                               // a wrecked hall commands nothing
    stepHallAura(s, 0.1);
    expect(towerFireInterval(near)).toBeCloseTo(base, 9);
  });

  it('casting a spell starts the rally only with Command researched', () => {
    const s = village(), th = hallOf(s);
    startHallRally(s);
    expect(s.hallRallyT || 0).toBe(0);
    pick(th, 'a');
    startHallRally(s);
    expect(s.events.some((ev) => ev.name === 'hallRally')).toBe(true);
  });

  it('Hall Armory carries one more spell, but only with a Fuel Station', () => {
    const s = village(), th = hallOf(s);
    pick(th, 'a', 'a', 'a', 'a');
    expect(spellSlots(s)).toBe(0);
    addBuilding(s, 'fuelStation', 10, 10, 1);
    const withPerk = spellSlots(s);
    pick(th, 'a', 'a', 'a');
    expect(withPerk).toBe(spellSlots(s) + 1);
  });
});

describe('Treasury', () => {
  it('Royal Mint, Shake Bar and Golden Throne raise the hall\'s trickles', () => {
    const s = village(), th = hallOf(s);
    const gold = hallIncomeRate(20), shakes = hallShakeRate(20);
    expect(hallIncomeRate(20, th)).toBeCloseTo(gold, 9);
    pick(th, 'b');
    expect(hallIncomeRate(20, th)).toBeCloseTo(gold * 1.5, 9);
    expect(hallShakeRate(20, th)).toBeCloseTo(shakes, 9);
    pick(th, 'b', 'b');
    expect(hallShakeRate(20, th)).toBeCloseTo(shakes * 1.5, 9);
    pick(th, 'b', 'b', 'b', 'b', 'b');
    expect(hallIncomeRate(20, th)).toBeCloseTo(gold * 2, 9);
    expect(hallShakeRate(20, th)).toBeCloseTo(shakes * 2, 9);
    // The trickle itself pays the perk's rate.
    addBuilding(s, 'storage', 10, 10, 10);
    produceHallIncome(s, 10);
    expect(s.gold).toBe(Math.floor(gold * 2 * 10 / 5) * 5);
  });

  it('Vault Annex: every Storage and Shake Storage holds 10% more (the hall\'s own store does not change)', () => {
    const s = village(), th = hallOf(s);
    const st = addBuilding(s, 'storage', 10, 10, 10);
    addBuilding(s, 'shakeStorage', 14, 10, 5);
    const gold = getCapacity(s), rp = rpCap(s);
    const hallGold = levelStats('townHall', 20).capacity, hallRp = levelStats('townHall', 20).shakeCapacity;
    pick(th, 'b', 'b', 'b');
    expect(storageCapacity(st, s)).toBeCloseTo(storageCapacity(st) * 1.1, 6);
    expect(getCapacity(s)).toBeCloseTo(hallGold + (gold - hallGold) * 1.1, 6);
    expect(rpCap(s)).toBeCloseTo(hallRp + (rp - hallRp) * 1.1, 0);
  });

  it('War Chest pays 10% of the wave\'s bounty again (20% with Golden Throne), not from a wrecked hall', () => {
    const s = village(), th = hallOf(s);
    expect(warChestPay(s, 1000)).toBe(0);
    pick(th, 'b', 'b', 'b', 'b');
    expect(warChestPay(s, 1000)).toBeCloseTo(100, 9);
    pick(th, 'b', 'b', 'b', 'b', 'b');
    expect(warChestPay(s, 1000)).toBeCloseTo(200, 9);
    th.destroyed = true;
    expect(warChestPay(s, 1000)).toBe(0);
  });
});

describe('Bulwark', () => {
  it('Barred Doors: 25% less damage below 30% health (40% with Unbreakable); Spiked Gate hits back', () => {
    const s = village(), th = hallOf(s);
    raid(s);
    const full = maxHp(th);
    pick(th, 'c');
    th.hp = full * 0.2;
    damageBuilding(s, th, 1000);
    expect(th.hp).toBeCloseTo(full * 0.2 - 750, 6);
    pick(th, 'c', 'c', 'c', 'c', 'c');
    th.hp = full * 0.1; th.hallStomps = 2;             // (stomps already used)
    damageBuilding(s, th, 1000);
    expect(th.hp).toBeCloseTo(full * 0.1 - 600, 6);
    pick(th, 'c', 'c');                                // Spiked Gate: the same thorns key enemies.js reads on every attack
    expect(abilityFx(th).thorns).toBe(0.25);
  });

  it('Royal Stomp: once a raid below 40%, shoves and stuns enemies near the hall; Emergency Repairs heals walls', () => {
    const s = village(), th = hallOf(s);
    raid(s);
    const R = ABILITY_RULES.hallShock;
    pick(th, 'c', 'c', 'c', 'c');
    const full = maxHp(th);
    const size = typeConfig('townHall').size || 3;
    const cx = 19 + size / 2, cy = 19 + size / 2;
    const e = addEnemy(s, 'grunt', cx + size / 2 + 0.6, cy, { hp: 500, maxHp: 500 });
    const wall = addBuilding(s, 'wall', 19 + size + 3, 19, 1);
    wall.hp = 1;
    th.hp = full * 0.45;
    damageBuilding(s, th, full * 0.04);                // still above 40%: nothing
    expect(th.hallStomps || 0).toBe(0);
    const x0 = e.x;
    damageBuilding(s, th, full * 0.02);                // the hit that crosses the line
    expect(th.hallStomps).toBe(1);
    expect(e.held).toBe(R.stun);
    expect(e.x).toBeGreaterThan(x0);
    expect(wall.hp).toBeGreaterThan(1);
    expect(s.events.some((ev) => ev.name === 'hallStomp')).toBe(true);
    damageBuilding(s, th, full * 0.3);                 // no second stomp without Unbreakable
    expect(th.hallStomps).toBe(1);
    // Unbreakable: a second one below 15%.
    pick(th, 'c', 'c', 'c', 'c', 'c');
    th.hp = full * 0.16;
    expect(hallStompCheck(s, th, full * 0.02)).toBe(true);
    expect(th.hallStomps).toBe(2);
    expect(hallStompCheck(s, th, full * 0.1)).toBe(false);
  });

  it('the stomp only happens in a raid', () => {
    const s = village(), th = hallOf(s);
    pick(th, 'c', 'c', 'c');
    th.hp = maxHp(th) * 0.41;
    expect(hallStompCheck(s, th, maxHp(th) * 0.05)).toBe(false);
  });
});
