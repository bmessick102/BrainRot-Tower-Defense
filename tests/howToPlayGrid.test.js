// v0.16.0: How to Play's category tabs and reflowing card grids (src/howToPlayGrid.js).
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import {
  ENEMY_TABS, BUILDING_TABS, allEnemyKinds, fallbackEnemyCategory, enemyCategoryOf, enemyTabKinds, enemyDebut, enemySpace,
  enemyCardLine, buildingCategoryOf, buildingTabKinds, allBuildingTypes, buildingCardLine, gridLayout, CARD_MIN
} from '../src/howToPlayGrid.js';
import { BUILDING_TYPES, unlockTownHall } from '../src/logic/buildings.js';
import { VIEW_W } from '../src/renderScale.js';

describe('enemy tabs', () => {
  it('Ground / Air / Ranged / Bosses / Spawned, as the design doc lists them (the existing enemies)', () => {
    expect(ENEMY_TABS.map((t) => t.label)).toEqual(['Ground', 'Air', 'Ranged', 'Bosses', 'Spawned']);
    const doc = {
      // (v0.17: the Bosses tab is boss: true only; Lirili Larila, Brr Brr Patapim and Grimace Golem moved to Ground.)
      ground: ['grunt', 'thief', 'breaker', 'shark', 'tank', 'pork', 'toilet', 'bicus', 'skeleton', 'frigo', 'quandale', 'lirili', 'patapim', 'grimace'],
      air: ['bomber', 'balloon', 'vaca', 'bombo'],
      ranged: ['slinger', 'yahu'],
      bosses: ['babycar', 'blimp', 'drill', 'tronco', 'glurbocat'],
      spawned: ['neegy', 'bones', 'chimp']
    };
    for (const [tab, kinds] of Object.entries(doc)) {
      for (const k of kinds) expect(fallbackEnemyCategory(k), k).toBe(tab);
      expect(enemyTabKinds(tab).filter((k) => kinds.includes(k)).sort()).toEqual([...kinds].sort());
    }
  });

  it('every enemy is in exactly one tab, and a new one lands by its data', () => {
    const all = allEnemyKinds();
    expect(all.length).toBeGreaterThanOrEqual(24);
    const inTabs = ENEMY_TABS.flatMap((t) => enemyTabKinds(t.key));
    expect([...inTabs].sort()).toEqual([...all].sort());
    CONFIG.enemies.zzFlyer = { ...CONFIG.enemies.bomber, name: 'Test Flyer' };
    CONFIG.enemies.zzGiant = { ...CONFIG.enemies.grunt, name: 'Test Giant', space: 15, boss: true }; // (v0.17: boss: true, not Space)
    CONFIG.enemies.zzShooter = { ...CONFIG.enemies.grunt, name: 'Test Shooter', attackRange: 4 };
    try {
      expect(enemyCategoryOf('zzFlyer')).toBe('air');
      expect(enemyCategoryOf('zzGiant')).toBe('bosses');
      expect(enemyCategoryOf('zzShooter')).toBe('ranged');
      expect(enemyTabKinds('air')).toContain('zzFlyer');
      expect(enemySpace('zzGiant')).toBe(15);
    } finally {
      delete CONFIG.enemies.zzFlyer; delete CONFIG.enemies.zzGiant; delete CONFIG.enemies.zzShooter;
    }
  });

  it('cards say the debut wave (spawned troops: who brings them) and the Space', () => {
    expect(enemyDebut('grunt')).toBe(1);
    expect(enemyDebut('babycar')).toBe(CONFIG.rules.babyCar.fromWave);
    expect(enemyDebut('neegy')).toBeNull();
    expect(enemyCardLine('grunt')).toBe('Wave 1');
    expect(enemyCardLine('neegy')).toBe(`From ${CONFIG.enemies.balloon.name}`);
    expect(enemySpace('grunt')).toBe(CONFIG.enemies.grunt.space ?? '?');
    // In the order a player meets them.
    const ground = enemyTabKinds('ground');
    const waves = ground.map(enemyDebut);
    expect([...waves].sort((a, b) => a - b)).toEqual(waves);
    expect(ground[0]).toBe('grunt');
  });
});

describe('building tabs', () => {
  it('Economy (utility included) / Defenses (traps included) / Walls / Heroes; every building once', () => {
    expect(BUILDING_TABS.map((t) => t.label)).toEqual(['Economy', 'Defenses', 'Walls', 'Heroes']);
    for (const t of ['townHall', 'mine', 'rvlab', 'dj', 'fuelStation', 'shakeCollector']) expect(buildingCategoryOf(t), t).toBe('economy');
    for (const t of ['cannon', 'mousetrap', 'flock', 'catapult']) expect(buildingCategoryOf(t), t).toBe('defenses');
    expect(buildingCategoryOf('wall')).toBe('walls');
    expect(buildingCategoryOf('queenAltar')).toBe('heroes');
    expect(buildingCategoryOf('someNewThing')).toBe('economy'); // a new utility building lands in Economy
    const inTabs = BUILDING_TABS.flatMap((t) => buildingTabKinds(t.key));
    expect([...inTabs].sort()).toEqual([...new Set(BUILDING_TYPES)].sort());
    expect(allBuildingTypes()).toEqual(expect.arrayContaining(BUILDING_TYPES));
  });

  it('in unlock order, with the Village Hall first; cards say where they unlock', () => {
    const eco = buildingTabKinds('economy');
    expect(eco[0]).toBe('townHall');
    const halls = eco.map((t) => unlockTownHall(t));
    expect([...halls].sort((a, b) => a - b)).toEqual(halls);
    expect(buildingCardLine('townHall')).toBe('Your base');
    expect(buildingCardLine('cannon')).toBe(`Village Hall ${unlockTownHall('cannon')}`);
  });
});

describe('the card grid reflows to the screen', () => {
  const area = { areaW: 1128, areaH: 372 };
  // The game view (1280 x 720) fitted to a window: screen px per view px.
  const fit = (w, h) => Math.min(w, h * (16 / 9)) / VIEW_W;

  it('about 8 columns at 1280x720, 4 on an 844x390 phone, 2 on 390x844', () => {
    expect(gridLayout({ ...area, scale: fit(1280, 720), touch: false }).cols).toBe(8);
    expect(gridLayout({ ...area, scale: fit(844, 390), touch: true }).cols).toBe(4);
    expect(gridLayout({ ...area, scale: fit(390, 844), touch: true }).cols).toBe(2);
    expect(gridLayout({ ...area, scale: fit(390, 844), touch: false }).cols).toBe(2);
  });

  it('cards are never narrower than the minimum on the screen (120 px mouse, 130 px touch)', () => {
    for (const [w, h] of [[1280, 720], [1920, 1080], [844, 390], [390, 844], [1024, 768], [667, 375]]) {
      for (const touch of [false, true]) {
        const s = fit(w, h), g = gridLayout({ ...area, scale: s, touch, count: 20 });
        if (g.cols > 1) expect(g.cardW * s, `${w}x${h}`).toBeGreaterThanOrEqual(touch ? CARD_MIN.touch : CARD_MIN.mouse);
        expect(g.cardH).toBeLessThanOrEqual(area.areaH);
      }
    }
  });

  it('pages when a tab has more cards than fit', () => {
    const g = gridLayout({ ...area, scale: 1, count: 13 });
    expect(g.rows).toBe(2);
    expect(g.pages).toBe(Math.ceil(13 / g.perPage));
    const phone = gridLayout({ ...area, scale: fit(844, 390), touch: true, count: 13 });
    expect(phone.perPage).toBe(4);
    expect(phone.pages).toBe(4);
    expect(gridLayout({ ...area, count: 0 }).pages).toBe(1);
  });
});
