// v0.6.2: what loads up front and what streams in later (src/assetPlan.js).
import { CONFIG } from '../src/config.js';
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { IMAGE_FILES, AUDIO_FILES } from '../src/assetManifest.js';
import {
  isDeferredImage, isDeferredAudio, coreImages, coreAudio, artGroup, levelArtKey, villageImageKeys, reachableImageKeys,
  artTierOf, ART_LEVELS
} from '../src/assetPlan.js';
import { artTier, LEVELS_PER_ART } from '../src/objects/BuildingView.js';
import { BUILDING_TYPES, maxLevel } from '../src/logic/buildings.js';
import { PATCH_RELEASES } from '../src/patchNotes.js';
import sharp from 'sharp';
import { PERK_SHEETS } from '../src/perkSheetMeta.js';
import { ABILITY_TYPES } from '../src/logic/abilities.js';
import { isMergeable, masteryTierCount } from '../src/logic/merge.js';

// Every perk icon key a type shows (AbilityWindow.js perkIconKeys, which needs the browser).
const perkIconKeys = (type) => [...['a', 'b', 'c'].flatMap((p) => [1, 2, 3, 4, 5].map((t) => `ui_perk_${type}_${p}${t}`)),
  ...(isMergeable(type) ? ['m', 'n'].flatMap((p) => Array.from({ length: masteryTierCount(type) }, (_, i) => `ui_perk_${type}_${p}${i + 1}`)) : [])];

const keys = new Set(IMAGE_FILES.map((f) => f.key));

describe('asset plan', () => {
  it('every manifest file exists, and the game ships WebP pictures (no PNGs left)', () => {
    for (const f of [...IMAGE_FILES, ...AUDIO_FILES]) expect(fs.existsSync(path.join('public', f.path))).toBe(true);
    expect(IMAGE_FILES.every((f) => f.path.endsWith('.webp'))).toBe(true);
  });

  it('only building pictures past Level 1 wait (not walls or the Village Hall); every Level 1 picture is core', () => {
    expect(isDeferredImage('bld_cannon_lv2')).toBe(true);
    expect(isDeferredImage('bld_cannon_lv2_dl')).toBe(true);
    expect(isDeferredImage('bld_storage_lv3_fill2')).toBe(true);
    for (const k of ['bld_cannon_lv1', 'bld_cannon_lv1_dl', 'bld_wall_lv5', 'bld_townHall_lv4', 'bld_cannon_destroyed', 'enemy_tank', 'ui_coin', 'game_map_grid_night']) {
      expect(isDeferredImage(k)).toBe(false);
    }
    const core = new Set(coreImages().map((f) => f.key));
    for (const t of BUILDING_TYPES) if (keys.has(`bld_${t}_lv1`)) expect(core.has(`bld_${t}_lv1`)).toBe(true);
    // The title backdrop's art and the patch notes' building icons never wait.
    for (const k of keys) if (/^(title|enemy|hero|ui|proj|villager|game_map)_/.test(k) && !k.startsWith('ui_perk') && !k.startsWith('title_splash')) expect(core.has(k)).toBe(true);
    // (v0.22.4: the loading splashes wait; PreloadScene loads the one picked at random.)
    for (const k of ['title_splash', 'title_splash_alt1', 'title_splash_night', 'title_splash_dawn']) expect(isDeferredImage(k)).toBe(true);
    // (v0.18) The RV Lab's perk icons wait: the window asks for a type's when it shows that type.
    for (const k of ['ui_perk_cannon_a1', 'ui_perk_queenAltar_c5', 'ui_perk_cannon_m3']) expect(isDeferredImage(k)).toBe(true);
    expect(isDeferredImage('ui_perksheet_cannon')).toBe(true);
    for (const e of PATCH_RELEASES.flatMap((r) => r.entries)) if (e.icon.building) expect(isDeferredImage(levelArtKey(e.icon.building, e.icon.level || 1))).toBe(false);
  });

  it('the perk and Mastery icons (v0.19): one small sheet per type, never at startup or in the background', async () => {
    const sheets = IMAGE_FILES.filter((f) => f.key.startsWith('ui_perk'));
    expect(sheets.length).toBe(Object.keys(PERK_SHEETS).length);
    expect(sheets.every((f) => /^ui_perksheet_[A-Za-z]+$/.test(f.key))).toBe(true); // (no loose icons left)
    expect(coreImages().some((f) => f.key.startsWith('ui_perk'))).toBe(false);
    for (let hall = 1; hall <= 20; hall++) expect(reachableImageKeys(hall).some((k) => k.startsWith('ui_perk'))).toBe(false);
    // Every icon a type shows is in its sheet, inside it, in cells that don't overlap.
    for (const type of ABILITY_TYPES) {
      const sheet = PERK_SHEETS[type];
      // A type whose icons aren't made yet (v0.22: the Sniper Tower) has no sheet; its perks show their path's glow.
      if (!sheet) { expect(IMAGE_FILES.some((f) => f.key.startsWith(`ui_perk_${type}_`)), type).toBe(false); continue; }
      expect(Object.keys(sheet.frames).sort()).toEqual([...perkIconKeys(type)].sort());
      const file = path.join('public', IMAGE_FILES.find((f) => f.key === sheet.key).path);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height]).toEqual([sheet.w, sheet.h]);
      const boxes = Object.values(sheet.frames);
      for (const [x, y, w, h] of boxes) expect(x >= 0 && y >= 0 && x + w <= sheet.w && y + h <= sheet.h && w <= 128 && h <= 128).toBe(true);
      // Each icon is baked into a circle on a square (prepare-art.mjs circleFit), so it fits inside its perk circle.
      for (const [, , w, h] of boxes) expect(w).toBe(h);
      for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) {
        expect(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1]).toBe(true);
      }
      expect(fs.statSync(file).size).toBeLessThan(300 * 1024); // one download of about 130-260 KB
    }
  });

  it('music and ambience load when they play (not the title music); sound effects are core', () => {
    expect(isDeferredAudio('music_attack')).toBe(true);
    expect(isDeferredAudio('ambient_day')).toBe(true);
    expect(isDeferredAudio('music_title')).toBe(false);
    expect(isDeferredAudio('sfx_cannon_fire')).toBe(false);
    expect(coreAudio().some((f) => f.key === 'music_village')).toBe(false);
  });

  it('art tiers match BuildingView (the same picture is asked for as is drawn)', () => {
    expect(ART_LEVELS.default).toBe(LEVELS_PER_ART);
    for (const t of BUILDING_TYPES) for (let l = 1; l <= maxLevel(t); l++) expect(artTierOf(l, t)).toBe(artTier(l, t));
  });

  it('a level picture comes with its variants (facings, fills)', () => {
    expect(artGroup('bld_cannon_lv2').sort()).toEqual(['bld_cannon_lv2', 'bld_cannon_lv2_dl', 'bld_cannon_lv2_dr', 'bld_cannon_lv2_ul', 'bld_cannon_lv2_ur']);
    expect(artGroup('bld_storage_lv2')).toHaveLength(4);
    expect(artGroup('bld_nope_lv2')).toEqual([]);
  });

  it("a village asks for exactly its buildings' current pictures; Level 1 ones and walls are already in", () => {
    const v = villageImageKeys([{ type: 'cannon', level: 5 }, { type: 'mine', level: 1 }, { type: 'wall', level: 8 }, { type: 'townHall', level: 6 }]);
    expect(v.sort()).toEqual(artGroup(levelArtKey('cannon', 5)).sort());
    expect(villageImageKeys([])).toEqual([]);
  });

  it('the background set is what the Village Hall can build (one level past it), growing with the hall', () => {
    const vh3 = reachableImageKeys(3), vh10 = reachableImageKeys(10);
    expect(vh3.length).toBeLessThan(vh10.length);
    expect(vh3).toContain('bld_cannon_lv2');           // levels 3-4
    expect(vh3).not.toContain(levelArtKey('cannon', 9)); // not yet
    expect(vh3.every(isDeferredImage)).toBe(true);
    // At the top hall it's every deferred building picture (the heroes' altars reach their last picture at Level 17,
    // v0.11); the perk icons wait for the RV Lab to ask (above).
    expect(new Set(reachableImageKeys(CONFIG.rules.maxTownHallLevel))).toEqual(new Set(IMAGE_FILES.map((f) => f.key).filter((k) => isDeferredImage(k) && !k.startsWith('ui_perk') && !k.startsWith('title_splash'))));
  });
});
