// v0.18 (Brady): every building info page (the shop's "i", the info panel's Stats tab, a visited village's card and
// How to Play's building pages) shows the Upgrade and Research windows' standard stats (perkStats.js) in their look.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { upgradeBars, infoStatBars as infoBars } from '../src/logic/perkStats.js';
import { BUILDING_TYPES, buildingName } from '../src/logic/buildings.js';
import { withArticle } from '../src/buildingText.js';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const STAND_IN = { buildings: [], research: {}, overdrive: {}, mastery: {} };

describe('building info pages', () => {
  it('every building gets the standard bars, the same as the Upgrade window', () => {
    for (const type of BUILDING_TYPES) {
      const b = { type, level: 1, picks: [] };
      const bars = infoBars(STAND_IN, b, { count: 9 });
      expect(bars.length, type).toBeGreaterThan(0);
      expect(bars.map((r) => r.label), type).toEqual(upgradeBars(STAND_IN, b, 1, 1).map((r) => r.label));
    }
  });

  it('the info panel reads live health on the Hit points bar', () => {
    const b = { type: 'cannon', level: 3, picks: [], hp: 120 };
    expect(infoBars(STAND_IN, b, { live: true })[0]).toMatchObject({ label: 'Hit points', current: 120 });
    expect(infoBars(STAND_IN, { ...b, destroyed: true }, { live: true })[0].current).toBe(0);
  });

  it('each page draws its stats through infoBars, and the old rows are gone', () => {
    expect(src('scenes/UIScene.js')).toMatch(/infoBars\(this\.gs, b, \{ nextLevel/);
    expect(src('scenes/UIScene.js')).toMatch(/openBuildingInfo\(this, this\.gs, type/);
    expect(src('scenes/UIScene.js')).not.toMatch(/statRows\(|drawStats\(|SHOP_INFO_W/);
    expect(src('scenes/VisitHudScene.js')).toMatch(/infoBars\(this\.visit\.gs, b\)/);
    expect(src('scenes/VisitHudScene.js')).not.toMatch(/statRows\(/);
    expect(src('scenes/HowToPlayScene.js')).toMatch(/infoBars\(STAND_IN/);
  });

  it('the shop window asks "Build a Cannon?" with the right article', () => {
    expect(withArticle('Cannon')).toBe('a Cannon');
    expect(withArticle('Locklair Tower')).toBe('a Locklair Tower');
    expect(withArticle('RV Lab')).toBe('an RV Lab');
    expect(withArticle('Archer Hut')).toBe('an Archer Hut');
    expect(withArticle('The Diddypult')).toBe('The Diddypult');
    expect(withArticle("Captain Case-O's Launch Pad")).toBe("Captain Case-O's Launch Pad");
    expect(withArticle('DJ Babyface')).toBe('DJ Babyface');
    for (const type of BUILDING_TYPES) expect(withArticle(buildingName(type))).not.toMatch(/^a [AEIOU]/);
  });
});
