// v0.14: Shakes (research points, `rp`, shown as Shakes): Shake Collectors, the Village Hall's trickle, the cap from the
// hall plus Shake Storages (the RV Lab no longer sets it), the counts per hall, the "biggest price fits" rule, and older
// saves over the new cap.
import { withDecor } from '../src/logic/decor.js';
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { checkBuy, checkUpgrade, limitFor, maxLevel, levelStats, ECONOMY_TYPES } from '../src/logic/buildings.js';
import { rpCap, addResearchPoints, spendResearchPoints, hallShakeCapacity, shakeStorageCapacity, rpText, RP_NAME } from '../src/logic/researchPoints.js';
import {
  produceShakeCollectors, collectShakes, collectorShowsIcon, collectorStockCap, produceHallShakes, hallShakeRate,
  shakeFill, shakeStorageDrainAmount
} from '../src/logic/shakes.js';
import { damageBuilding } from '../src/logic/combat.js';
import { simulate } from '../src/logic/simulate.js';
import { serializeGame, parseSave } from '../src/logic/save.js';
import { GameState } from '../src/state/GameState.js';
import { villageStats } from '../src/logic/achievements.js';
import { createBuilding, footprintDims } from '../src/logic/buildings.js';
import { canPlaceRect } from '../src/logic/grid.js';
import { TUTORIAL_DONE_STEP } from '../src/logic/tutorial.js';
import { MAP } from '../src/mapTiles.js';
import { makeStateWithTownHall, addBuilding, shakeCapAt, shakePricesAt, maxShakePriceAt, topLevelAt } from './helpers.js';

const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
/** A fresh GameState at Village Hall `th` with the tutorial done (as accountsAndSaves.test.js). */
function village(th) {
  const gs = new GameState({ storage: memoryStorage(), rng: () => 0.5 });
  gs.startNew();
  gs.buildings[0].level = th;
  gs.tutorialDone = true;
  gs.tutorialStep = TUTORIAL_DONE_STEP;
  return gs;
}
/** Put a building on the first free grass spot. */
function place(state, type, level = 1) {
  const { w, h } = footprintDims(type);
  for (let row = 0; row < MAP.rows; row++) for (let col = 0; col < MAP.cols; col++) {
    if (canPlaceRect(withDecor(state), col, row, w, h).ok) { // (v0.16: not on a tree)
      const b = createBuilding(state, type, col, row, level);
      state.buildings.push(b);
      return b;
    }
  }
  throw new Error(`no room for ${type}`);
}
const activeWave = (s) => { s.wave = { ...s.wave, phase: 'active', number: 3 }; };

describe('Shakes: the name and the buildings', () => {
  it('v0.16 (1 Shake = 10 Bitcoin): a Shake Storage holds a same-level Bitcoin Storage / 10, growing every level', () => {
    for (let l = 1; l <= maxLevel('shakeStorage'); l++) {
      expect(shakeStorageCapacity(l), `Lv${l}`).toBe(levelStats('storage', l).capacity / 10);
      if (l > 1) expect(shakeStorageCapacity(l)).toBeGreaterThan(shakeStorageCapacity(l - 1));
    }
    expect(CONFIG.shakeStorage.levels.map((x) => x.capacity)).toEqual([100, 200, 350, 550, 800, 1200, 1800, 2700, 4050, 6100, 7300, 8500, 9700, 10900, 12100, 13300, 14500, 15700, 16900, 18100]);
    expect(shakeCapAt(20)).toBe(37_150); // 950 (the hall) + 2 x 18,100 (v0.24: 20 levels; v0.23: 27,550)
  });

  it('v0.16: Shakes are worth 10 Bitcoin (rebuilding a Shake-priced level counts each Shake as 10)', () => {
    expect(CONFIG.rules.shakeGoldValue).toBe(10);
  });

  it('players read Shakes', () => {
    expect(RP_NAME).toBe('Shakes');
    expect(rpText(1)).toBe('1 Shake');
    expect(rpText(2500)).toBe('2,500 Shakes');
  });

  it('two new economy buildings: Shake Collector (10 levels) and Shake Storage (20 levels since v0.24), from Village Hall 3, for gold', () => {
    expect(ECONOMY_TYPES).toEqual(expect.arrayContaining(['shakeCollector', 'shakeStorage']));
    expect(maxLevel('shakeCollector')).toBe(10);
    expect(maxLevel('shakeStorage')).toBe(20);
    for (const t of ['shakeCollector', 'shakeStorage']) {
      expect(CONFIG[t].unlockTownHall).toBe(3);
      expect(CONFIG[t].levels.every((l) => !l.costCurrency)).toBe(true); // gold
      const s2 = makeStateWithTownHall({ gold: 1e6 }, 2);
      expect(checkBuy(s2, t)).toMatchObject({ ok: false, reason: 'Requires VH3' });
      expect(checkBuy(makeStateWithTownHall({ gold: 1e6 }, 3), t).ok).toBe(true);
    }
  });

  it('Collectors take 1 Economy Capacity from VH3 (v0.18, a free mix with Mines); Storages 1 at VH3, 2 at VH8 (never more)', () => {
    const at = (t) => Array.from({ length: 20 }, (_, i) => limitFor(t, i + 1));
    expect(at('shakeCollector')).toEqual(at('mine').map((n, i) => (i + 1 >= 3 ? n : 0)));
    expect(CONFIG.capacity.weights.shakeCollector).toBe(CONFIG.capacity.weights.mine);
    expect(at('shakeStorage')).toEqual([0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]);
    const s = makeStateWithTownHall({ gold: 1e6 }, 7);
    addBuilding(s, 'shakeStorage', 5, 5);
    expect(checkBuy(s, 'shakeStorage')).toMatchObject({ ok: false, reason: 'Limit reached' });
    s.buildings[0].level = 8;
    expect(checkBuy(s, 'shakeStorage').ok).toBe(true);
  });

  it('each level needs the usual Village Hall (no higher than the hall)', () => {
    const s = makeStateWithTownHall({ gold: 1e6 }, 4);
    const c = addBuilding(s, 'shakeCollector', 5, 5, 4);
    expect(checkUpgrade(s, c)).toMatchObject({ ok: false, reason: 'Requires VH5', currency: 'gold' });
    c.level = 3;
    expect(checkUpgrade(s, c)).toMatchObject({ ok: true, currency: 'gold', cost: levelStats('shakeCollector', 4).cost });
  });

  it('v0.16: a Collector makes and holds exactly a same-level Bitcoin Mine / 10 (production and stock)', () => {
    for (let l = 1; l <= 10; l++) {
      expect(levelStats('shakeCollector', l).production, `Lv${l}`).toBeCloseTo(levelStats('mine', l).production / 10, 10);
      expect(levelStats('shakeCollector', l).stockCap, `Lv${l}`).toBe(levelStats('mine', l).stockCap / 10);
    }
    expect(CONFIG.shakeCollector.levels.map((x) => x.production)).toEqual([0.2, 0.4, 0.6, 0.9, 1.2, 1.8, 2.4, 3.1, 3.9, 4.8]);
    expect(CONFIG.shakeCollector.levels.map((x) => x.stockCap)).toEqual([12, 30, 54, 90, 144, 242, 361, 522, 736, 1015]);
  });
});

describe('Shake Collectors: production and collecting', () => {
  it('fills its stock at its rate up to the cap, not while destroyed', () => {
    const s = makeStateWithTownHall({}, 5);
    const c = addBuilding(s, 'shakeCollector', 5, 5, 3);
    produceShakeCollectors(s, 50);
    expect(c.stock).toBeCloseTo(levelStats('shakeCollector', 3).production * 50, 6);
    produceShakeCollectors(s, 1e6);
    expect(c.stock).toBe(collectorStockCap(c));
    c.stock = 0; c.destroyed = true;
    produceShakeCollectors(s, 1000);
    expect(c.stock).toBe(0);
  });

  it('shows its Shake from the mine coin threshold, and a click collects into the balance', () => {
    const s = makeStateWithTownHall({ researchPoints: 0 }, 5);
    const c = addBuilding(s, 'shakeCollector', 5, 5, 1);
    c.stock = collectorStockCap(c) * CONFIG.rules.mineCoinIconThreshold - 1;
    expect(collectorShowsIcon(c)).toBe(false);
    c.stock = 40.7;
    expect(collectorShowsIcon(c)).toBe(true);
    expect(collectShakes(s, c)).toEqual({ collected: 40, full: false });
    expect(s.researchPoints).toBe(40);
    expect(c.stock).toBeCloseTo(0.7, 6);
    expect(s.events.some((e) => e.name === 'shakesCollected' && e.data.amount === 40)).toBe(true);
  });

  it('is locked during a wave (it keeps filling), and only collects up to the room under the cap', () => {
    const s = makeStateWithTownHall({ researchPoints: 0 }, 5);
    const c = addBuilding(s, 'shakeCollector', 5, 5, 5);
    c.stock = 100;
    activeWave(s);
    expect(collectShakes(s, c)).toMatchObject({ collected: 0, waveActive: true });
    produceShakeCollectors(s, 10);
    expect(c.stock).toBeGreaterThan(100);
    s.wave.phase = 'idle';
    c.stock = 100;
    s.researchPoints = rpCap(s) - 30;
    expect(collectShakes(s, c).collected).toBe(30);
    expect(c.stock).toBe(70);
    expect(collectShakes(s, c)).toEqual({ collected: 0, full: true });
  });

  it('GameState.collect works for a Collector and says why when it can\'t', () => {
    const gs = village(5);
    const c = place(gs, 'shakeCollector', 2);
    c.stock = 50;
    gs.researchPoints = 0;
    expect(gs.collect(c.id)).toMatchObject({ ok: true, collected: 50 });
    c.stock = 50;
    gs.researchPoints = rpCap(gs);
    expect(gs.collect(c.id)).toMatchObject({ ok: false, reason: 'Shakes full' });
  });

  it.each(['mine', 'shakeCollector'])('%s: with that storage full a tap collects nothing and says so; room turns Collect back on (v0.15.7)', (type) => {
    const gs = village(5);
    const b = place(gs, type);
    const shakes = type === 'shakeCollector';
    const fill = () => { if (shakes) gs.researchPoints = rpCap(gs); else gs.gold = gs.capacity; };
    const told = [];
    gs.on('collectFull', (d) => told.push(d));
    fill();
    b.stock = 50;
    // Full: the Collect button is off (it reads collectionStatus's reason), and a tap moves nothing.
    expect(gs.collectionStatus(b.id)).toEqual({ shakes, amount: 0, reason: 'Storage full' });
    expect(gs.collect(b.id)).toMatchObject({ ok: false, collected: 0, reason: shakes ? 'Shakes full' : 'Storage full' });
    expect(b.stock).toBe(50);
    expect(told).toEqual([{ id: b.id, shakes }]); // -> "Bitcoin storage full!" / "Shake storage full!" and the invalid sound
    // Spending makes room: Collect is on again and fills just that room; the rest stays in the building.
    if (shakes) gs.researchPoints -= 12; else gs.gold -= 12;
    expect(gs.collectionStatus(b.id)).toEqual({ shakes, amount: 12, reason: '' });
    expect(gs.collect(b.id)).toMatchObject({ ok: true, collected: 12, reason: '' });
    expect(b.stock).toBe(38);
    expect(gs.collectionStatus(b.id).reason).toBe('Storage full');
    expect(told.length).toBe(1); // (a collect that fits says nothing)
  });

  it.each(['mine', 'shakeCollector'])('collects %s once, saves the transfer, and keeps partial stock', (type) => {
    const gs = village(5);
    const b = place(gs, type);
    const shakes = type === 'shakeCollector';
    if (shakes) gs.researchPoints = rpCap(gs) - 3;
    else gs.gold = gs.capacity - 3;
    b.stock = 19.5;
    expect(gs.collectionStatus(b.id)).toEqual({ shakes, amount: 3, reason: '' });
    expect(gs.collect(b.id)).toMatchObject({ ok: true, collected: 3 });
    expect(gs.collectionStatus(b.id)).toEqual({ shakes, amount: 0, reason: 'Storage full' });
    for (let i = 0; i < 5; i++) expect(gs.collect(b.id).ok).toBe(false);
    expect(gs.collect('another-village-id').ok).toBe(false);
    expect(b.stock).toBe(16.5);
    const saved = parseSave(gs.storage.getItem('ibtd.save'));
    expect(saved.status).toBe('ok');
    expect(saved.data.buildings.find((x) => x.id === b.id).stock).toBe(16.5);
    expect(shakes ? saved.data.researchPoints : saved.data.gold).toBe(shakes ? rpCap(gs) : gs.capacity);
    activeWave(gs);
    expect(gs.collectionStatus(b.id).reason).toBe('Not during a wave');
    expect(gs.collect(b.id).ok).toBe(false);
  });

  it('its stock is saved and comes back (clamped to its cap)', () => {
    const gs = village(5);
    const c = place(gs, 'shakeCollector', 2);
    c.stock = 23.333;
    const saved = serializeGame(gs);
    expect(saved.buildings.find((b) => b.type === 'shakeCollector').stock).toBe(23.33);
    const p = parseSave(JSON.stringify(saved));
    expect(p.status).toBe('ok');
    const back = new GameState({ storage: memoryStorage() });
    back.loadFromSave(p.data);
    expect(back.buildings.find((b) => b.type === 'shakeCollector').stock).toBe(23.33);
    // A stock on a building that has none is a broken save.
    saved.buildings.find((b) => b.type === 'townHall').stock = 5;
    expect(parseSave(JSON.stringify(saved)).status).not.toBe('ok');
  });
});

describe('the Village Hall makes a trickle of Shakes (like its gold)', () => {
  it('pays its rate in batches straight into the balance, day and night; nothing from the ruin', () => {
    expect(hallShakeRate(0)).toBe(0);
    // v0.16: the hall's Bitcoin income / 10, per second (0.1 at Village Hall 1, 1.05 at 20; was 1 to 10.5 a minute).
    for (let l = 1; l <= 20; l++) expect(hallShakeRate(l)).toBeCloseTo(1 / 10 + (0.5 / 10) * (l - 1), 10);
    expect(hallShakeRate(1)).toBeCloseTo(0.1, 10);
    expect(hallShakeRate(20)).toBeCloseTo(1.05, 10);
    const s = makeStateWithTownHall({ researchPoints: 0 }, 5);
    produceHallShakes(s, 600);
    expect(s.researchPoints).toBe(Math.floor(hallShakeRate(5) * 600));
    expect(s.events.filter((e) => e.name === 'hallShakes').length).toBe(s.researchPoints);
    const ruin = makeStateWithTownHall({ researchPoints: 0 }, 0);
    produceHallShakes(ruin, 600);
    expect(ruin.researchPoints).toBe(0);
  });

  it('runs in the simulation, and stops at the cap (no "lost" notes)', () => {
    const s = makeStateWithTownHall({ researchPoints: 0, clock: { phase: 'day', t: 0 } }, 3);
    for (let i = 0; i < 605; i++) simulate(s, 0.1); // a minute (and a bit) at Village Hall 3: 0.2 a second, 12 Shakes
    expect(s.researchPoints).toBe(12);
    s.researchPoints = rpCap(s);
    const before = s.events.length;
    for (let i = 0; i < 1200; i++) simulate(s, 0.1);
    expect(s.researchPoints).toBe(rpCap(s));
    expect(s.events.slice(before).some((e) => e.name === 'researchPointsChanged' && e.data.lost > 0)).toBe(false);
  });
});

describe('the Shake cap: the Village Hall\'s store plus every Shake Storage', () => {
  it('the hall holds its Bitcoin capacity / 10 (v0.16); each Storage adds its capacity; the RV Lab adds nothing', () => {
    expect(CONFIG.rules.rpCaps).toBeUndefined();
    for (let l = 1; l <= 20; l++) expect(hallShakeCapacity(l)).toBe(CONFIG.townHall.levels[l - 1].capacity / 10);
    expect(hallShakeCapacity(0)).toBe(50); // the ruin: 500 Bitcoin / 10
    expect([1, 2, 3, 4, 5, 10, 20].map(hallShakeCapacity)).toEqual([50, 75, 100, 150, 200, 450, 950]);
    const s = makeStateWithTownHall({}, 8);
    expect(rpCap(s)).toBe(350);
    addBuilding(s, 'rvlab', 30, 30, 5);
    expect(rpCap(s)).toBe(350);
    const a = addBuilding(s, 'shakeStorage', 5, 5, 4);
    const b = addBuilding(s, 'shakeStorage', 9, 5, 8);
    expect(rpCap(s)).toBe(350 + shakeStorageCapacity(4) + shakeStorageCapacity(8));
    a.destroyed = true; // ruins still count, so a raid never shrinks the cap
    expect(rpCap(s)).toBe(350 + shakeStorageCapacity(4) + shakeStorageCapacity(8));
    expect(b.level).toBe(8);
  });

  it('Shakes earned past the cap are lost and reported', () => {
    const s = makeStateWithTownHall({ researchPoints: 0 }, 3);
    const cap = rpCap(s);
    expect(addResearchPoints(s, cap + 50)).toBe(cap);
    expect(s.events.filter((e) => e.name === 'researchPointsChanged').at(-1).data.lost).toBe(50);
    expect(addResearchPoints(s, 10)).toBe(0);
    addBuilding(s, 'shakeStorage', 5, 5, 1);
    expect(addResearchPoints(s, 10)).toBe(10);
  });

  it('every Shake Storage shows the share of the cap the village holds (over the cap counts as full)', () => {
    const s = makeStateWithTownHall({ researchPoints: 0 }, 3);
    addBuilding(s, 'shakeStorage', 5, 5, 1);
    expect(shakeFill(s)).toBe(0);
    s.researchPoints = rpCap(s) / 2;
    expect(shakeFill(s)).toBe(0.5);
    s.researchPoints = rpCap(s) * 3;
    expect(shakeFill(s)).toBe(1);
  });

  it('an enemy hitting a Shake Storage spills Shakes (as a Storage spills gold); the hall\'s own store is never drained', () => {
    const s = makeStateWithTownHall({ researchPoints: 0, gold: 0 }, 5);
    const st = addBuilding(s, 'shakeStorage', 5, 5, 5);
    s.researchPoints = rpCap(s);
    const before = s.researchPoints;
    const lost = shakeStorageDrainAmount(s, st, st.hp);
    expect(lost).toBe(Math.round(CONFIG.rules.storageDrainOnDestroy * before * shakeStorageCapacity(5) / rpCap(s)));
    damageBuilding(s, st, st.hp);
    expect(st.destroyed).toBe(true);
    expect(s.researchPoints).toBe(before - lost);
    expect(s.events.some((e) => e.name === 'shakesDrained')).toBe(true);
  });

  it('Mr. Least goes for the Shake buildings too, like the gold ones', () => {
    expect(CONFIG.enemies.thief.prefers).toEqual(expect.arrayContaining(['mine', 'storage', 'shakeCollector', 'shakeStorage']));
  });
});

describe('balance: the biggest Shake price open at each Village Hall fits its Shake cap', () => {
  it('Village Halls 1-20: the hall plus its allowed Shake Storages at their top level hold every Shake price there', () => {
    const misses = [];
    for (let vh = 1; vh <= CONFIG.rules.maxTownHallLevel; vh++) {
      const cap = shakeCapAt(vh);
      for (const [what, price] of shakePricesAt(vh)) if (price > cap) misses.push(`VH${vh}: ${what} ${price} > cap ${cap}`);
    }
    expect(misses).toEqual([]);
  });

  it('the helper sees the real prices (hero levels to 15,000, merges, perks, the Fuel Station) and the real cap', () => {
    expect(maxShakePriceAt(2)).toBe(CONFIG.fuelStation.spells.rage.brewCost);
    expect(maxShakePriceAt(8)).toBe(5000); // Hatsune Queen Level 8 (v0.16; v0.18: the RV Lab's Level 5 costs 2,500)
    expect(maxShakePriceAt(15)).toBe(15000);
    // The largest Shake cap per hall (design doc v0.16 section 9).
    expect([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(shakeCapAt))
      .toEqual([450, 700, 1000, 1450, 2100, 5750, 8500, 12650, 15100, 17550, 20000, 22450, 24900]);
    expect(shakePricesAt(10).map(([w]) => w)).toEqual(expect.arrayContaining(['merge cannon', 'perk tier 4', 'path reset', 'mageAltar Lv10']));
    expect(shakePricesAt(12).map(([w]) => w)).toContain('perk tier 5'); // (v0.18: Tier 5 at RV Lab Level 9, Village Hall 12)
    // shakeCapAt matches what rpCap gives a village built that way.
    for (const vh of [3, 7, 8, 12, 20]) {
      const s = makeStateWithTownHall({}, vh);
      for (let i = 0; i < limitFor('shakeStorage', vh); i++) addBuilding(s, 'shakeStorage', 4 + i * 4, 4, topLevelAt('shakeStorage', vh));
      expect(rpCap(s)).toBe(shakeCapAt(vh));
    }
  });

  it('the cap only grows with the hall', () => {
    for (let vh = 2; vh <= 20; vh++) expect(shakeCapAt(vh)).toBeGreaterThan(shakeCapAt(vh - 1));
  });
});

describe('older saves (v0.16): Shakes and Collector stock are cut to the new caps on load', () => {
  it('a balance over the new cap is cut to it; one under it loads as it was', () => {
    // A Village Hall 10 village from v0.15 (cap 1,000 + 2 x 9,100 = 19,200 then): 19,000 Shakes, two Level 10 Shake Storages.
    const gs = village(10);
    place(gs, 'shakeStorage', 10);
    place(gs, 'shakeStorage', 10);
    gs.researchPoints = 19000;
    const p = parseSave(JSON.stringify(serializeGame(gs)));
    expect(p.status).toBe('ok');
    const back = new GameState({ storage: memoryStorage() });
    back.loadFromSave(p.data);
    expect(rpCap(back)).toBe(12650); // 450 + 2 x 6,100
    expect(back.researchPoints).toBe(12650);
    gs.researchPoints = 4000;
    const under = new GameState({ storage: memoryStorage() });
    under.loadFromSave(parseSave(JSON.stringify(serializeGame(gs))).data);
    expect(under.researchPoints).toBe(4000);
  });

  it('a v0.15-style save object (Collector stock and Shakes from the old, bigger caps) loads cut to the new ones', () => {
    const gs = village(12);
    place(gs, 'rvlab', 5);
    const c = place(gs, 'shakeCollector', 10);
    const saved = serializeGame(gs);
    saved.researchPoints = 9500;                                       // v0.13/v0.15: under the old cap, over the new
    saved.buildings.find((b) => b.id === c.id).stock = 1460;          // a full v0.15 Level 10 Collector
    const p = parseSave(JSON.stringify(saved));
    expect(p.status).toBe('ok');
    const back = new GameState({ storage: memoryStorage() });
    back.loadFromSave(p.data);
    expect(rpCap(back)).toBe(550);                                     // just the Village Hall 12's own store now
    expect(back.researchPoints).toBe(550);
    expect(back.buildings.find((b) => b.id === c.id).stock).toBe(collectorStockCap(back.buildings.find((b) => b.id === c.id)));
    expect(back.buildings.find((b) => b.id === c.id).stock).toBe(1015);
    expect(addResearchPoints(back, 100)).toBe(0); // full: no income
    expect(spendResearchPoints(back, 500)).toBe(true);
    expect(addResearchPoints(back, 100)).toBe(100);
    produceHallShakes(back, 3600);
    expect(back.researchPoints).toBe(550);
  });
});

describe('achievement: a Shake Storage at its top level', () => {
  it('counts as Shake Vault', () => {
    const s = makeStateWithTownHall({}, 12);
    const st = addBuilding(s, 'shakeStorage', 5, 5, 11);
    expect(villageStats(s).shakeVault).toBe(0);
    st.level = maxLevel('shakeStorage');
    expect(villageStats(s).shakeVault).toBe(1);
  });
});

describe('pictures: they grow every level and stay inside their plot', () => {
  it('levels that keep their picture grow (2, 4, 6 ...), and the top size stays inside the plot rim', async () => {
    const { levelSizeFactor, spriteScale, TIER_GROWTH, LEVEL_SIZE } = await import('../src/objects/BuildingView.js');
    for (const [type, top] of [['shakeCollector', 10], ['shakeStorage', 12]]) {
      for (let l = 2; l <= top; l++) {
        const grew = levelSizeFactor(l, top, type) > levelSizeFactor(l - 1, top, type);
        expect(grew, `${type} Lv${l}`).toBe(l % 2 === 0); // odd levels bring a new, bigger picture instead
      }
    }
    // The Collector's pictures get squatter, so each one is sized 4% taller than the last (TIER_GROWTH); measured on the
    // prepared art its Level 10 is about 73% of the footprint wide, the Storage's Level 12 about 71%: inside the rim (92%).
    expect(TIER_GROWTH.shakeCollector).toBe(0.04);
    expect(spriteScale('shakeCollector') * LEVEL_SIZE.min).toBeLessThan(0.75 * LEVEL_SIZE.min); // Level 1 smaller than a default building
    expect(spriteScale('shakeStorage') * LEVEL_SIZE.max).toBeLessThan(0.92);
  });
});
