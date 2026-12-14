// The title menu's round buttons (v0.21): a glossy circle with a picture, its name underneath, and a red count or a
// "New" ribbon on its corner. The picture is the first of `icons` that is loaded: Brady's ui_menu_<id> once it exists,
// then a picture the game already has; with none, `draw` paints a simple shape (or `glyph` is written) instead.
import Phaser from 'phaser';
import { COLORS, textStyle } from '../theme.js';
import { drawGlossy, drawBadge, drawRibbon, fitIcon, fitOrTrim } from './uiDraw.js';
import { playClick } from '../audio.js';

const HOVER_SCALE = 1.07, PRESS_SCALE = 0.92;
/** How far from the middle a picture's visible pixels may reach, as a share of the radius (the rim starts near 0.89). */
const ICON_REACH = 0.78;
const FACE_LIFT = 2; // the face's middle sits a little above the circle's (the lip is at the bottom)

const reachCache = new Map();
/**
 * How far a picture's visible pixels (alpha > 40) reach from a point of it (ax, ay as shares of its width and height),
 * in its own pixels. Measured once per picture and point; with no canvas to read, half its diagonal.
 */
export function iconReach(scene, key, ax = 0.5, ay = 0.5) {
  const id = `${key}|${ax}|${ay}`;
  if (reachCache.has(id)) return reachCache.get(id);
  const frame = scene.textures.getFrame(key), w = frame.cutWidth, h = frame.cutHeight, px = ax * w, py = ay * h;
  let reach = Math.hypot(w, h) / 2;
  try {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(frame.source.image, frame.cutX, frame.cutY, w, h, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    let best = 0;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      if (data[(yy * w + xx) * 4 + 3] > 40) best = Math.max(best, Math.hypot(xx + 0.5 - px, yy + 0.5 - py));
    }
    if (best > 0) reach = best;
  } catch (e) { /* keep the diagonal */ }
  reachCache.set(id, reach);
  return reach;
}

/**
 * A round menu button centered on (x, y), radius `r`. Returns the container; `onClick` runs after the press bounce.
 * opts: color, icons [texture keys], iconFill (the most of the circle's width the picture's box may take), draw(g, r) /
 * glyph, label, labelSize, labelW, badge (a count), ribbon (text on a small ribbon over the top), enabled() (false:
 * ignore taps), anchors { [texture key]: { x, y } } (the point of that picture, as shares of its size, that goes in the
 * middle: PLAY's triangle rather than the triangle with its spark), reach (default ICON_REACH).
 * A picture is sized so its visible pixels stay `reach` of the radius from the middle, inside the rim.
 */
export function addRoundButton(scene, x, y, r, onClick, opts = {}) {
  const { color = COLORS.button, icons = [], iconFill = 0.8, draw = null, glyph = null, label = '', labelSize = 20,
    labelW = r * 2 + 44, badge = 0, ribbon = null, enabled = () => true, depth = 5, anchors = {}, reach = ICON_REACH } = opts;
  const c = scene.add.container(x, y).setDepth(depth);
  const face = scene.add.container(0, 0); // (scales on hover and press; the label stays put)
  c.add(face);
  const g = scene.add.graphics();
  drawGlossy(g, -r, -r, r * 2, r * 2, color, { circle: true, lip: Math.max(4, Math.round(r / 9)) });
  face.add(g);
  const key = icons.find((k) => k && scene.textures.exists(k));
  if (key) {
    const a = anchors[key] || { x: 0.5, y: 0.5 };
    const img = fitIcon(scene.add.image(0, -FACE_LIFT, key).setOrigin(a.x, a.y), r * 2 * iconFill);
    img.setScale(Math.min(img.scale, (r * reach) / iconReach(scene, key, a.x, a.y)));
    face.add(img);
  }
  else if (draw) { const d = scene.add.graphics(); draw(d, r); face.add(d); }
  else if (glyph) face.add(scene.add.text(0, -2, glyph, textStyle(Math.round(r * 0.95))).setOrigin(0.5));
  if (label) c.add(fitOrTrim(scene.add.text(0, r + 4 + labelSize * 0.6, label, textStyle(labelSize)).setOrigin(0.5), labelW));
  const mark = [];
  if (ribbon) {
    const rg = scene.add.graphics(), rw = Math.max(60, ribbon.length * 11 + 26), ry = -r - 14;
    drawRibbon(rg, 0, ry, rw, 24, COLORS.badge);
    mark.push(rg, scene.add.text(0, ry + 11, ribbon, textStyle(15)).setOrigin(0.5));
  } else if (badge) {
    const bx = r * 0.72, by = -r * 0.72, bg = scene.add.graphics();
    drawBadge(bg, bx, by, 15);
    mark.push(bg, scene.add.text(bx, by, badge > 99 ? '99+' : String(badge), textStyle(16)).setOrigin(0.5));
  }
  c.add(mark);
  /** Take the count or ribbon off (seen). */
  c.clearMark = () => { mark.forEach((o) => o.destroy()); mark.length = 0; };

  const hit = scene.add.zone(0, 0, r * 2, r * 2).setInteractive(new Phaser.Geom.Circle(r, r, r + 6), Phaser.Geom.Circle.Contains);
  hit.input.cursor = 'pointer';
  c.add(hit);
  let pressed = false;
  const to = (s, ms = 140) => scene.tweens.add({ targets: face, scale: s, duration: ms, ease: 'Back.easeOut' });
  hit.on('pointerover', () => { if (!pressed) to(HOVER_SCALE); });
  hit.on('pointerout', () => { if (!pressed) to(1); });
  hit.on('pointerdown', (p, lx, ly, event) => {
    if (event) event.stopPropagation();
    if (pressed || !enabled()) return;
    pressed = true;
    playClick(scene);
    scene.tweens.killTweensOf(face);
    scene.tweens.add({
      targets: face, scale: PRESS_SCALE, duration: 80, yoyo: true, ease: 'Quad.easeOut',
      onComplete: () => { pressed = false; face.setScale(1); onClick(); }
    });
  });
  return c;
}

// ---------- shapes for buttons whose picture isn't in yet ----------
/** PLAY: a white triangle pointing right. */
export function drawPlayShape(g, r) {
  const s = r * 0.5;
  g.fillStyle(0x000000, 0.25).fillTriangle(-s * 0.55 + 3, -s + 4, -s * 0.55 + 3, s + 4, s + 3, 4);
  g.fillStyle(0xffffff, 1).fillTriangle(-s * 0.55, -s, -s * 0.55, s, s, 0);
  g.lineStyle(4, COLORS.frame, 1).strokeTriangle(-s * 0.55, -s, -s * 0.55, s, s, 0);
}

/** Find Players: a magnifying glass. */
export function drawSearchShape(g, r) {
  const lens = r * 0.3, cx = -r * 0.1, cy = -r * 0.12, a = Math.PI / 4;
  const hx = cx + Math.cos(a) * lens, hy = cy + Math.sin(a) * lens, len = r * 0.42;
  g.lineStyle(r * 0.2, COLORS.frame, 1).lineBetween(hx, hy, hx + Math.cos(a) * len, hy + Math.sin(a) * len);
  g.lineStyle(r * 0.13, 0xffffff, 1).lineBetween(hx, hy, hx + Math.cos(a) * len, hy + Math.sin(a) * len);
  g.fillStyle(0xbfe6ff, 0.9).fillCircle(cx, cy, lens);
  g.lineStyle(r * 0.16, COLORS.frame, 1).strokeCircle(cx, cy, lens);
  g.lineStyle(r * 0.09, 0xffffff, 1).strokeCircle(cx, cy, lens);
}

/** Settings: a gear. */
export function drawGearShape(g, r) {
  const outer = r * 0.5, inner = r * 0.36, teeth = 8, hole = r * 0.15;
  const pts = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2 - Math.PI / 2;
    const rad = (i % 4 === 1 || i % 4 === 2) ? outer : inner;
    pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
  }
  g.fillStyle(0x000000, 0.25).fillPoints(pts.map((p) => ({ x: p.x + 2, y: p.y + 3 })), true);
  g.fillStyle(0xe9edf2, 1).fillPoints(pts, true);
  g.lineStyle(3, COLORS.frame, 1).strokePoints(pts, true);
  g.fillStyle(0x4a5159, 1).fillCircle(0, 0, hole);
  g.lineStyle(3, COLORS.frame, 1).strokeCircle(0, 0, hole);
}
