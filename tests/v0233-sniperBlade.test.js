// v0.23.3 (Brady): the Sniper Tower and Railgun Spire keep one picture (never mirrored), every Sniper and Blade Tower
// picture has its measured muzzle (the rifle's mouth, the boomerang in Blade's hand), and their shots are big enough to see.
import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { MERGED_MUZZLE, RAIL_EYE } from '../src/objects/BuildingView.js';
import { IMAGE_FILES } from '../src/assetManifest.js';

const pictures = (type) => IMAGE_FILES.map((f) => f.key).filter((k) => new RegExp(`^bld_${type}_(lv\\d+|merged)$`).test(k));

describe('Sniper Tower and Blade Tower pictures', () => {
  it('never mirror toward their target', () => {
    for (const type of ['sniper', 'boomerang']) {
      expect(CONFIG.defenses[type].mirrorToward, type).toBeFalsy();
      expect(CONFIG.merges[type].art.mirrorToward, type).toBeFalsy();
    }
  });

  it('have a measured muzzle on every level picture and the merged one, inside the picture', () => {
    for (const type of ['sniper', 'boomerang']) {
      const keys = pictures(type);
      expect(keys.length, type).toBe(6); // 5 level pictures and the merged one
      for (const k of keys) {
        const m = MERGED_MUZZLE[k];
        expect(m, k).toBeTruthy();
        expect(m.x > 0 && m.x < 1 && m.y > 0 && m.y < 1, k).toBe(true);
      }
    }
  });

  it("fire the Sniper's rounds from the rifle, mid-height, and Rail Shot from the Spire's eye on its roof", () => {
    for (const k of pictures('sniper')) expect(MERGED_MUZZLE[k].y, k).toBeLessThan(0.55);
    expect(RAIL_EYE.bld_sniper_merged.y).toBeGreaterThan(0.8);
  });

  it("throw the boomerang from Blade's raised hand, near the top left", () => {
    for (const k of pictures('boomerang')) {
      expect(MERGED_MUZZLE[k].y, k).toBeGreaterThan(0.8);
      expect(MERGED_MUZZLE[k].x, k).toBeLessThan(0.4);
    }
  });

  it('keep the Sniper round slow enough to see, still the fastest shot', () => {
    const speeds = Object.entries(CONFIG.projectiles).filter(([, p]) => p && p.speed).map(([k, p]) => [k, p.speed]);
    const sniper = CONFIG.projectiles.sniper.speed;
    expect(sniper).toBeLessThanOrEqual(30);
    for (const [k, s] of speeds) if (k !== 'sniper') expect(sniper, k).toBeGreaterThanOrEqual(s);
  });
});
