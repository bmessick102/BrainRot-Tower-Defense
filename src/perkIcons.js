// The RV Lab's perk icons (v0.19). Each type's icons come in one picture, its sheet (scripts/prepare-art.mjs packs
// them; src/perkSheetMeta.js says where each icon sits), so a type's 15-25 icons are one download instead of 25. A
// sheet loads when something first shows its icons (or a little before: prefetchPerkIcons). Until then each icon's
// place shows a soft glow in its path's color that pulses, and the icon fades in where it belongs when the sheet
// arrives, without redrawing the window.
import { PERK_SHEETS } from './perkSheetMeta.js';
import { requestImages } from './assetLoader.js';
import { fitIcon } from './objects/uiDraw.js';

const PERK_KEY = /^ui_perk_([A-Za-z]+)_[abcmn][1-5]$/;
const typeOfKey = (key) => (PERK_KEY.exec(key || '') || [])[1] || null;
/** The sheet holding this perk icon, or null (not a perk icon, or no art for it yet). */
function sheetOf(key) {
  const type = typeOfKey(key), sheet = type && PERK_SHEETS[type];
  return sheet && sheet.frames[key] ? sheet : null;
}

/** Is there art for this perk icon? */
export const hasPerkArt = (key) => !!sheetOf(key);
/** A type's sheet texture key, or null when it has no icons yet (the RV Lab's own tree). */
export const perkSheetKey = (type) => (PERK_SHEETS[type] ? PERK_SHEETS[type].key : null);

/** Is the sheet loaded (the real picture)? The first time, its icons are added to it as frames named by their keys. */
function sheetReady(scene, sheet) {
  if (!scene.textures.exists(sheet.key)) return false;
  const tex = scene.textures.get(sheet.key), src = tex.source[0];
  if (!src || src.width !== sheet.w || src.height !== sheet.h) return false;
  const keys = Object.keys(sheet.frames);
  if (!tex.has(keys[0])) for (const k of keys) { const [x, y, w, h] = sheet.frames[k]; tex.add(k, 0, x, y, w, h); }
  return true;
}

/**
 * What to draw this icon with, [texture, frame]: a perk icon from its loaded sheet, else any loaded picture by its
 * key; null when it isn't loaded (or doesn't exist).
 */
export function iconTexture(scene, key) {
  if (!key) return null;
  const sheet = sheetOf(key);
  if (sheet) return sheetReady(scene, sheet) ? [sheet.key, key] : null;
  return scene.textures.exists(key) ? [key, undefined] : null;
}

/** Load these types' icon sheets (front: ahead of everything queued). Resolves true when they're all ready. */
export function loadPerkIcons(types, { front = false } = {}) {
  const keys = [...new Set(types.map(perkSheetKey).filter(Boolean))];
  return keys.length ? requestImages(keys, { front }) : Promise.resolve(true);
}

/**
 * Fetch a type's icons a little before they're needed (its building was tapped: the Research button is a tap away)
 * and, behind everything else, its neighbours in the RV Lab's strip.
 */
export function prefetchPerkIcons(type, neighbours = []) {
  loadPerkIcons([type], { front: true });
  loadPerkIcons(neighbours);
}

const FADE_MS = 180, PULSE_MS = 650;

/**
 * An icon at (x, y), fitted to `size`, its objects handed to `add` (a window's add). Drawn at once when its picture is
 * loaded. A perk icon whose sheet is still on its way gets a glow in `color` pulsing in its place, then fades in there
 * when the sheet arrives (nothing happens if the window was redrawn or closed meanwhile). `fallback` (a picture's key)
 * stands in for an icon that has no art, or whose sheet failed: at `fallbackSize`, `fallbackY` lower, tinted
 * `fallbackTint`. Returns the icon's image, or null when there's nothing to draw.
 */
export function placeIcon(scene, add, x, y, key, size, opts = {}) {
  const { alpha = 1, color = 0xffffff, fallback = null, fallbackSize = size, fallbackY = 0, fallbackTint = null } = opts;
  const show = (img, tex) => fitIcon(img.setTexture(tex[0], tex[1]).setPosition(x, y), size).setVisible(true);
  const standIn = (img) => {
    if (!fallback || !scene.textures.exists(fallback)) return img ? img.setVisible(false) : null;
    const pic = img || add(scene.add.image(x, y, fallback));
    fitIcon(pic.setTexture(fallback).setPosition(x, y + fallbackY), fallbackSize).setVisible(true).setAlpha(alpha);
    if (fallbackTint !== null) pic.setTint(fallbackTint);
    return pic;
  };
  const tex = iconTexture(scene, key);
  if (tex) return show(add(scene.add.image(x, y, tex[0], tex[1])), tex).setAlpha(alpha);
  if (!sheetOf(key)) return standIn(null);

  // Loading: the glow pulses (its tween ends with it), the image waits hidden in its layer for the sheet.
  const r = size * 0.42;
  const glow = add(scene.add.graphics());
  glow.fillStyle(color, 0.28).fillCircle(x, y, r);
  glow.fillStyle(color, 0.22).fillCircle(x, y, r * 0.62);
  glow.fillStyle(0xffffff, 0.55).fillEllipse(x - r * 0.28, y - r * 0.34, r * 0.6, r * 0.34);
  glow.setAlpha(0.35);
  const pulse = scene.tweens.add({ targets: glow, alpha: 0.95, duration: PULSE_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const img = add(scene.add.image(x, y, '__DEFAULT').setVisible(false));
  for (const o of [glow, img]) o.once('destroy', () => scene.tweens.killTweensOf(o)); // (a redraw mid-pulse or mid-fade)
  loadPerkIcons([typeOfKey(key)], { front: true }).then(() => {
    if (!img.scene) return; // (redrawn or closed while it loaded)
    pulse.remove();
    const ready = iconTexture(scene, key);
    if (!ready) { glow.setVisible(false); standIn(img); return; }
    show(img, ready).setAlpha(0);
    scene.tweens.add({ targets: img, alpha, duration: FADE_MS, ease: 'Quad.easeOut' });
    scene.tweens.add({ targets: glow, alpha: 0, duration: FADE_MS, onComplete: () => { if (glow.scene) glow.setVisible(false); } });
  });
  return img;
}
