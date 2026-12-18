// v0.16.0: Bitcoin : Shakes = 10 : 1 (design doc section 9) and gnomes at Shake Collectors (section 9b). The income
// and storage numbers, kill Shakes, the wave clear and the old-save clamp are in shakes.test.js and researchPoints.test.js;
// this file pins the new Shake prices and the gnome rules.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { ABILITY_COSTS } from '../src/abilityConfig.js';
import { levelStats } from '../src/logic/buildings.js';
import { repairCost } from '../src/logic/economy.js';
import { rpCap } from '../src/logic/researchPoints.js';
import {
  assignGnomes, workersPerTarget, stepGnomeMining, nearestDropoff, tripTime, gnomeMiningRate, GNOME_WORKPLACES
} from '../src/logic/villagers.js';
import { makeStateWithTownHall, addBuilding, shakeCapAt } from './helpers.js';

const V = CONFIG.villagers;
const play = (extra = {}, th = 5) => makeStateWithTownHall({ tutorialDone: true, tutorialStep: 10, clock: { phase: 'day', t: 0 }, ...extra }, th);
const rpCosts = (type) => CONFIG[type].levels.slice(1).map((l) => l.cost);

describe('v0.16 Shake prices (1.5x the v0.15 prices, trimmed to fit each hall\'s cap)', () => {
  it('RV Lab research tiers and Levels 2-10 (v0.18: 10 levels, were 450 / 1,200 / 1,800 / 5,000 for Levels 2-5)', () => {
    expect(ABILITY_COSTS.research).toEqual([120, 360, 900, 1800, 4500]);
    expect(rpCosts('rvlab')).toEqual([500, 900, 1400, 2500, 4000, 6000, 8000, 10000, 12000]);
    expect(CONFIG.rvlab.levels.slice(1).every((l) => l.costCurrency === 'rp')).toBe(true);
  });

  it('Fuel Station Levels 2-10 and brewing (v0.24: 10 levels; v0.18: 12, were 150 ... 4,500 for Levels 2-8)', () => {
    expect(rpCosts('fuelStation')).toEqual([150, 300, 500, 900, 1400, 2100, 3200, 5000, 7500]);
    const brew = Object.fromEntries(Object.entries(CONFIG.fuelStation.spells).map(([k, s]) => [k, s.brewCost]));
    expect(brew).toMatchObject({ rage: 60, heal: 75, freeze: 120, heat: 150, invisibility: 180, lightning: 270 });
  });

  it("merges cost 4,500 Shakes (Diddy Trebuchet 5,250); their Bitcoin part is the type's last upgrade (v0.18 prices)", () => {
    const gold = { cannon: 115200, archer: 115200, catapult: 460800, ra: 345600, ksi: 230400 };
    for (const [type, m] of Object.entries(CONFIG.merges)) {
      expect(m.cost.rp, type).toBe(type === 'catapult' ? 5250 : 4500);
      if (gold[type]) expect(m.cost.gold, type).toBe(gold[type]);
    }
  });

  it('Mastery costs 2,000 ... 12,000 Shakes for every merge, and Bitcoin by its merge fee (v0.19.3; v0.24.3 steeper)', () => {
    for (const [type, m] of Object.entries(CONFIG.merges)) {
      expect(m.mastery.costs, type).toEqual([2000, 4000, 6500, 9000, 12000]);
      expect(m.mastery.goldCosts, type).toEqual([0.15, 0.3, 0.6, 1, 1.6].map((s) => Math.round(m.cost.gold * s)));
    }
    expect(CONFIG.merges.cannon.mastery.goldCosts).toEqual([17280, 34560, 69120, 115200, 184320]);
    expect(CONFIG.merges.catapult.mastery.goldCosts).toEqual([69120, 138240, 276480, 460800, 737280]);
  });

  it('hero levels: the Locklair Mage 3,000 ... 15,000 (+750 a level), then 15,000 x2', () => {
    expect(rpCosts('mageAltar')).toEqual([...Array.from({ length: 17 }, (_, i) => 3000 + 750 * i), 15000, 15000]);
    expect(rpCosts('altar').at(-1)).toBe(15000);
    expect(rpCosts('queenAltar').at(-1)).toBe(15000);
  });

  it('rebuilding a Shake-priced level counts each Shake as 10 Bitcoin', () => {
    const s = makeStateWithTownHall({}, 8);
    const lab = addBuilding(s, 'rvlab', 5, 5, 5);
    expect(repairCost(lab)).toBe(Math.round(2500 * 10 * CONFIG.rules.rebuildCostShare)); // 7,500 (v0.18: Level 5 costs 2,500 Shakes)
    const fuel = addBuilding(s, 'fuelStation', 9, 5, 2);
    expect(repairCost(fuel)).toBe(Math.round(Math.max(levelStats('fuelStation', 1).cost, 150 * 10) * CONFIG.rules.rebuildCostShare));
  });

  it('the most a VH8 village can hold covers its biggest prices (5,750)', () => {
    expect(shakeCapAt(8)).toBe(5750);
  });
});

describe('gnomes at Shake Collectors (v0.16)', () => {
  it('gnomes work Mines and standing Shake Collectors, 2 each, one round at a time', () => {
    expect(GNOME_WORKPLACES).toEqual(['mine', 'shakeCollector']);
    const s = play();
    const mine = addBuilding(s, 'mine', 9, 16);
    const col = addBuilding(s, 'shakeCollector', 13, 20);
    addBuilding(s, 'house', 13, 11, 9); // 5 gnomes for 4 slots
    let per = workersPerTarget(assignGnomes(s), 'mine');
    expect(per.get(mine.id)).toBe(2);
    expect(per.get(col.id)).toBe(2);
    expect([...assignGnomes(s).values()].filter((g) => g.task === 'wander')).toHaveLength(1);
    // Fewer gnomes: every workplace gets one before any gets a second.
    s.buildings.find((b) => b.type === 'house').level = 3; // 2 gnomes
    per = workersPerTarget(assignGnomes(s), 'mine');
    expect(per.get(mine.id)).toBe(1);
    expect(per.get(col.id)).toBe(1);
    // A destroyed Collector gets none.
    col.destroyed = true;
    per = workersPerTarget(assignGnomes(s), 'mine');
    expect(per.get(col.id)).toBeUndefined();
    expect(per.get(mine.id)).toBe(2);
  });

  it('a gnome at a Collector mines exactly 1/10 of what it would mine at a same-level Mine', () => {
    for (let l = 1; l <= 10; l++) {
      for (const g of [1, 4, 10]) {
        expect(gnomeMiningRate({ type: 'shakeCollector', level: l }, g)).toBeCloseTo(gnomeMiningRate({ type: 'mine', level: l }, g) / 10, 10);
      }
    }
    // Side by side: the same house and spot, a Level 5 Mine in one village and a Level 5 Collector in the other.
    const run = (type) => {
      const s = play({ gold: 0, researchPoints: 0 });
      addBuilding(s, 'house', 13, 11, 4);
      const b = addBuilding(s, type, 9, 16, 5);
      addBuilding(s, 'shakeStorage', 9, 20, 5);
      const jobs = assignGnomes(s);
      stepGnomeMining(s, V.sackSeconds, jobs);
      const sacks = [...jobs.values()].filter((g) => g.task === 'mine').map((g) => s._gnomeWork.get(g.id).sack);
      return { s, b, sacks };
    };
    const m = run('mine'), c = run('shakeCollector');
    expect(c.sacks).toHaveLength(2);
    c.sacks.forEach((sack, i) => expect(sack).toBeCloseTo(m.sacks[i] / 10, 9));
  });

  it('carries the Shakes to the nearest Shake Storage (or the Village Hall), never to a Bitcoin Storage, and adds them as Shakes', () => {
    const s = play({ gold: 0, researchPoints: 0 });
    addBuilding(s, 'house', 13, 11, 3);                    // 2 gnomes, 30% each
    const col = addBuilding(s, 'shakeCollector', 9, 16, 5); // 1.2 a second
    const bitcoin = addBuilding(s, 'storage', 9, 19);       // closer, but it holds Bitcoin
    const shakes = addBuilding(s, 'shakeStorage', 14, 22, 3);
    expect(nearestDropoff(s, col).id).toBe(shakes.id);
    expect(nearestDropoff(s, { type: 'mine', col: 9, row: 16, w: 2, h: 2 }).id).toBe(bitcoin.id);
    const jobs = assignGnomes(s);
    stepGnomeMining(s, V.sackSeconds, jobs);
    const g = [...jobs.values()].find((x) => x.task === 'mine');
    expect(s._gnomeWork.get(g.id)).toMatchObject({ phase: 'carrying', dropId: shakes.id, shakes: true });
    stepGnomeMining(s, tripTime(col, shakes), jobs);
    const sack = 1.2 * 0.3 * V.sackSeconds;                  // 7.2 Shakes: 7 delivered, 0.2 kept
    expect(s.researchPoints).toBe(2 * Math.floor(sack));
    expect(s.gold).toBe(0);
    expect(col.stock || 0).toBe(0);                          // the Collector's own stock is separate
    const delivered = s.events.filter((e) => e.name === 'gnomeDelivered');
    expect(delivered.every((e) => e.data.shakes === true && e.data.dropId === shakes.id && e.data.added === 7)).toBe(true);
    // No Shake Storage standing: the Village Hall takes them.
    shakes.destroyed = true;
    expect(nearestDropoff(s, col).type).toBe('townHall');
  });

  it('respects the Shake cap (the rest of the sack is lost, like any Shakes past the cap)', () => {
    const s = play({ researchPoints: 0 });
    addBuilding(s, 'house', 13, 11, 3);
    const col = addBuilding(s, 'shakeCollector', 9, 16, 5);
    s.researchPoints = rpCap(s) - 3;
    const jobs = assignGnomes(s);
    stepGnomeMining(s, V.sackSeconds, jobs);
    const th = s.buildings.find((b) => b.type === 'townHall');
    stepGnomeMining(s, tripTime(col, th) + 0.01, jobs);
    expect(s.researchPoints).toBe(rpCap(s));
    const added = s.events.filter((e) => e.name === 'gnomeDelivered').map((e) => e.data.added);
    expect(added.reduce((a, b) => a + b, 0)).toBe(3);
  });

  it('a gnome moved from a Mine to a Collector drops its Bitcoin sack (it never turns into Shakes)', () => {
    const s = play({ researchPoints: 0 });
    addBuilding(s, 'house', 13, 11, 1); // 1 gnome
    const mine = addBuilding(s, 'mine', 9, 16, 5);
    let jobs = assignGnomes(s);
    stepGnomeMining(s, 5, jobs);
    const id = [...jobs.values()].find((g) => g.task === 'mine').id;
    expect(s._gnomeWork.get(id).sack).toBeGreaterThan(1);
    mine.destroyed = true;
    const col = addBuilding(s, 'shakeCollector', 13, 20, 5);
    jobs = assignGnomes(s);
    expect(jobs.get(id).targetId).toBe(col.id);
    stepGnomeMining(s, 1, jobs);
    expect(s._gnomeWork.get(id).sack).toBeCloseTo(gnomeMiningRate(col, 1), 9);
  });

  it('gnomes leave the Collectors during a wave (they repair then)', () => {
    const s = play();
    addBuilding(s, 'house', 13, 11, 3);
    addBuilding(s, 'shakeCollector', 9, 16, 5);
    s.wave.phase = 'active';
    expect([...assignGnomes(s).values()].some((g) => g.task === 'mine')).toBe(false);
  });
});
