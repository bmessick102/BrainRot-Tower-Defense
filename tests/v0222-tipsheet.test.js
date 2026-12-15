// v0.22.2 (Brady): the How to Play Basics and Upgrades tabs draw their pictures from one sprite sheet.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { TIP_SHEET_KEYS, TIP_SHEET_KEY } from '../src/tipSheetKeys.js';
import { TIP_SHEET } from '../src/tipSheetMeta.js';
import { TEX, statIconKey, MASTERY_ICON, PERK_PATH_ICON, buildingLevelKey } from '../src/assetKeys.js';
import { artTierOf, isDeferredImage } from '../src/assetPlan.js';
import { IMAGE_FILES } from '../src/assetManifest.js';

/** The first picture of every tip on the two tabs, read from the scene's source (the rest of a list are fallbacks). */
function tabKeys() {
  const src = readFileSync('src/scenes/HowToPlayScene.js', 'utf8');
  const body = src.slice(src.indexOf('  buildBasics() {'), src.indexOf('  // ---------- browsers'));
  const resolve = (expr) => {
    expr = expr.trim();
    let m;
    if ((m = /^IS_TOUCH \? (\S+) : (\S+)$/.exec(expr))) return [...resolve(m[1]), ...resolve(m[2])];
    if ((m = /^TEX\.(\w+)$/.exec(expr))) return [TEX[m[1]]];
    if ((m = /^statIconKey\('(\w+)'\)$/.exec(expr))) return [statIconKey(m[1])];
    if ((m = /^pic\('(\w+)'(?:, (\d+))?\)$/.exec(expr))) return [buildingLevelKey(m[1], artTierOf(Number(m[2] || 1), m[1]))];
    if ((m = /^'([\w]+)'$/.exec(expr))) return [m[1]];
    if (expr === 'MASTERY_ICON') return [MASTERY_ICON];
    if (expr === 'PERK_PATH_ICON') return [PERK_PATH_ICON];
    if (expr === 'MERGE_GEAR') return ['ui_merge_gear'];
    throw new Error(`unknown picture expression: ${expr}`);
  };
  const out = [];
  for (const m of body.matchAll(/keys: \[([^\]]+)\]/g)) {
    const first = m[1].split(/,(?![^(]*\))/)[0];
    out.push(...resolve(first));
  }
  return out;
}

describe('the How to Play tips sheet', () => {
  it('holds the first picture of every tip on the Basics and Upgrades tabs', () => {
    const keys = tabKeys();
    expect(keys.length).toBeGreaterThan(25);
    for (const k of keys) expect(TIP_SHEET_KEYS, k).toContain(k);
  });

  it('its frame table is up to date with the list, and every frame is inside the sheet', async () => {
    expect(TIP_SHEET.key).toBe(TIP_SHEET_KEY);
    expect(Object.keys(TIP_SHEET.frames).sort()).toEqual([...new Set(TIP_SHEET_KEYS)].sort());
    for (const [k, [x, y, w, h]] of Object.entries(TIP_SHEET.frames)) {
      expect(x >= 0 && y >= 0 && x + w <= TIP_SHEET.w && y + h <= TIP_SHEET.h, k).toBe(true);
      expect(Math.max(w, h), k).toBeLessThanOrEqual(96);
    }
    const meta = await sharp(`public/assets/images/ui/${TIP_SHEET_KEY}.webp`).metadata();
    expect([meta.width, meta.height]).toEqual([TIP_SHEET.w, TIP_SHEET.h]);
  });

  it('loads with the game, so the tabs never wait for a picture', () => {
    expect(IMAGE_FILES.some((f) => f.key === TIP_SHEET_KEY)).toBe(true);
    expect(isDeferredImage(TIP_SHEET_KEY)).toBe(false);
  });
});
