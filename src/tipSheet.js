// The How to Play tips sheet (v0.22.2): the Basics and Upgrades tabs' pictures in one loaded picture (src/tipSheetKeys.js
// lists them, scripts/prepare-art.mjs packs them, src/tipSheetMeta.js says where each sits). The sheet is a core image,
// loaded with the game, so every tip's picture is ready, at once, when the tab opens.
import { TIP_SHEET } from './tipSheetMeta.js';

/** Is the sheet loaded (the real picture)? The first time, its pictures are added to it as frames named by their keys. */
function sheetReady(scene) {
  if (!scene.textures.exists(TIP_SHEET.key)) return false;
  const tex = scene.textures.get(TIP_SHEET.key), src = tex.source[0];
  if (!src || src.width !== TIP_SHEET.w || src.height !== TIP_SHEET.h) return false; // (a placeholder)
  const keys = Object.keys(TIP_SHEET.frames);
  if (keys.length && !tex.has(keys[0])) for (const k of keys) { const [x, y, w, h] = TIP_SHEET.frames[k]; tex.add(k, 0, x, y, w, h); }
  return true;
}

/** [texture, frame] for this picture from the tips sheet, or null when the sheet doesn't hold it or isn't loaded. */
export function tipSheetTexture(scene, key) {
  return key && TIP_SHEET.frames[key] && sheetReady(scene) ? [TIP_SHEET.key, key] : null;
}
