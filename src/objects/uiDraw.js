// Shared drawing for the chunky UI style: windows, glossy shapes, gradient cards, HUD pills, ribbons.
// Everything draws into a Phaser Graphics at the given coordinates; nothing here keeps state.
import { COLORS, shade, mix } from '../theme.js';
import { heroByAltar } from '../heroList.js';

/**
 * Vertical gradient inside a rounded rect (top -> bottom). Graphics can't gradient-fill rounded shapes,
 * so this stacks rects that are rounded only at the top, each a little shorter and lighter.
 */
export function fillGradientRounded(g, x, y, w, h, r, top, bottom, steps = 14) {
  g.fillStyle(bottom, 1).fillRoundedRect(x, y, w, h, r);
  const span = h - r;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const hh = span * (1 - t) + r;
    if (hh <= r) break;
    g.fillStyle(mix(bottom, top, t), 1).fillRoundedRect(x, y, w, hh, { tl: r, tr: r, bl: 0, br: 0 });
  }
}

/**
 * A light stone window with a dark frame and drop shadow.
 * `header` (px) adds a slate band across the top for the title and tabs.
 */
export function drawWindow(g, x, y, w, h, { header = 0, radius = 18, alpha = 1, flat = false } = {}) {
  const r = radius, b = 4;
  g.fillStyle(0x000000, 0.35 * alpha).fillRoundedRect(x + 2, y + 7, w, h, r);
  g.fillStyle(COLORS.frame, alpha).fillRoundedRect(x, y, w, h, r);
  const ix = x + b, iy = y + b, iw = w - b * 2, ih = h - b * 2, ir = r - b;
  g.fillStyle(COLORS.body, alpha).fillRoundedRect(ix, iy, iw, ih, ir);
  // Lower body a shade darker, for depth.
  if (!flat) {
    // Soft gradient into a darker lower body: bottom-anchored rects, each shorter and darker.
    const span = Math.max(ir * 2, ih * 0.6), steps = 16;
    for (let i = 1; i <= steps; i++) {
      const hh = span * (1 - (i - 1) / steps);
      if (hh <= ir) break;
      g.fillStyle(mix(COLORS.body, COLORS.bodyShade, i / steps), alpha)
        .fillRoundedRect(ix, iy + ih - hh, iw, hh, { tl: 0, tr: 0, bl: ir, br: ir });
    }
  }
  if (header > 0) {
    g.fillStyle(COLORS.header, alpha).fillRoundedRect(ix, iy, iw, header, { tl: ir, tr: ir, bl: 0, br: 0 });
    g.fillStyle(COLORS.headerLight, alpha).fillRoundedRect(ix, iy, iw, header * 0.45, { tl: ir, tr: ir, bl: 0, br: 0 });
    g.fillStyle(COLORS.frame, alpha).fillRect(ix, iy + header, iw, 3);
  }
}

/**
 * A beveled, glossy shape: dark outline, colored face sitting on a darker lip, light shine on top.
 * Used by buttons, tabs, and the footer strip. `circle` draws a round version inside the w x h box.
 */
export function drawGlossy(g, x, y, w, h, color, { radius = 12, lip = 4, shadow = true, circle = false } = {}) {
  if (circle) {
    const cx = x + w / 2, cy = y + h / 2, rad = Math.min(w, h) / 2;
    if (shadow) g.fillStyle(0x000000, 0.3).fillCircle(cx + 1, cy + 3, rad);
    g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, rad);
    g.fillStyle(shade(color, 0.68), 1).fillCircle(cx, cy, rad - 2);
    g.fillStyle(color, 1).fillCircle(cx, cy - lip / 2, rad - 2 - lip / 2);
    g.fillStyle(0xffffff, 0.35).fillEllipse(cx, cy - rad * 0.4, rad * 1.1, rad * 0.6);
    return;
  }
  const r = Math.min(radius, h / 2);
  if (shadow) g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 1, y + 4, w, h, r);
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, r);
  const fx = x + 2, fy = y + 2, fw = w - 4, fh = h - 4, fr = Math.max(1, r - 2);
  g.fillStyle(shade(color, 0.68), 1).fillRoundedRect(fx, fy, fw, fh, fr);           // lip
  g.fillStyle(color, 1).fillRoundedRect(fx, fy, fw, fh - lip, fr);                  // face
  const sr = Math.max(1, fr - 2);
  g.fillStyle(0xffffff, 0.3).fillRoundedRect(fx + 3, fy + 2, fw - 6, (fh - lip) * 0.42, { tl: sr, tr: sr, bl: 3, br: 3 }); // shine
}

/**
 * Shop-style showcase card: dark frame, blue (or grey when locked) gradient face, top shine,
 * a soft spotlight, and a light diamond tile centered at (x + w/2, tileY) for the subject to stand on.
 */
export function drawShowcaseCard(g, x, y, w, h, { locked = false, tileY, tileW = Math.min(64, w * 0.32) } = {}) {
  g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 1, y + 4, w, h, 12);
  g.fillStyle(locked ? COLORS.lockedEdge : COLORS.cardEdge, 1).fillRoundedRect(x, y, w, h, 12);
  fillGradientRounded(g, x + 3, y + 3, w - 6, h - 6, 10,
    locked ? COLORS.lockedTop : COLORS.cardTop, locked ? COLORS.lockedBottom : COLORS.cardBottom);
  g.fillStyle(0xffffff, 0.18).fillRoundedRect(x + 6, y + 5, w - 12, 18, { tl: 8, tr: 8, bl: 4, br: 4 });
  const cx = x + w / 2;
  const glowHeight = Math.min(120, h * 0.6);
  g.fillStyle(0xffffff, 0.12).fillEllipse(cx, tileY - glowHeight / 4, w * 0.85, glowHeight);
  g.fillStyle(0xffffff, 0.14).fillEllipse(cx, tileY - glowHeight / 6, w * 0.6, glowHeight * 2 / 3);
  const th = tileW / 2;
  const diamond = [{ x: cx, y: tileY - th }, { x: cx + tileW, y: tileY }, { x: cx, y: tileY + th }, { x: cx - tileW, y: tileY }];
  g.fillStyle(0xffffff, 0.22).fillPoints(diamond, true);
  g.lineStyle(2, 0xffffff, 0.45).strokePoints(diamond, true);
}

/** Dark rounded strip near a card's bottom (holds a price or bounty). */
export function drawCardStrip(g, x, y, w, h = 30) {
  g.fillStyle(COLORS.priceStrip, 0.72).fillRoundedRect(x, y, w, h, 8);
}

/** Rounded stat bar on the light window body: dark trough, colored fill with a shine. */
export function drawStatBar(g, x, y, w, frac, color, h = 12) {
  const f = Math.max(0, Math.min(1, frac));
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, h / 2);
  g.fillStyle(0x2c261f, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, (h - 4) / 2);
  if (f <= 0) return;
  const iw = Math.max(h - 4, (w - 4) * f);
  g.fillStyle(color, 1).fillRoundedRect(x + 2, y + 2, iw, h - 4, (h - 4) / 2);
  g.fillStyle(0xffffff, 0.35).fillRect(x + 6, y + 3, Math.max(0, iw - 8), 2);
}

/** Comparison meter: the lighter segment shows the projected gain, or the amount lost when it decreases. */
export function drawStatComparison(g, x, y, w, current, next, max, color, h = 12) {
  const scale = Math.max(max || 0, current, next) || 1;
  drawStatBar(g, x, y, w, Math.max(current, next) / scale, mix(color, 0xffffff, 0.55), h);
  const lower = Math.min(current, next);
  if (lower > 0) {
    const inner = h - 4;
    const fill = Math.max(inner, (w - 4) * lower / scale);
    g.fillStyle(color, 1).fillRoundedRect(x + 2, y + 2, fill, inner, inner / 2);
  }
}

/**
 * v0.24: a flat label pill (a tag, not a button): dark rim, colored face and a thin shine, but no bevel lip or drop
 * shadow, so it never reads as something to press. What's New's section tags and the perk status chips use it.
 */
export function drawLabelPill(g, x, y, w, h, color, { radius = h / 2, rim = COLORS.frame, rimAlpha = 1 } = {}) {
  const r = Math.min(radius, h / 2);
  g.fillStyle(rim, rimAlpha).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(color, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, Math.max(1, r - 2));
  g.fillStyle(0xffffff, 0.28).fillRoundedRect(x + 5, y + 3.5, w - 10, (h - 4) * 0.34, Math.max(1, r - 5));
}

/** Small glossy tag pill. Returns its width so callers can lay tags out in a row. */
export function drawTag(scene, container, x, y, text, color, style) {
  const label = scene.add.text(0, 0, text, style).setOrigin(0.5);
  const w = Math.round(label.width + 22), h = 26;
  const g = scene.add.graphics();
  drawGlossy(g, x, y, w, h, color, { radius: 8, lip: 3, shadow: false });
  label.setPosition(x + w / 2, y + h / 2 - 2);
  container.add([g, label]);
  return w;
}

/** Translucent dark pill for HUD text over the map (wave status, hints). */
export function drawHudPill(g, x, y, w, h) {
  const r = h / 2;
  g.fillStyle(COLORS.hudPill, 0.55).fillRoundedRect(x, y, w, h, r);
  g.lineStyle(2, 0x000000, 0.7).strokeRoundedRect(x, y, w, h, r);
  g.fillStyle(0xffffff, 0.08).fillRoundedRect(x + 4, y + 3, w - 8, h * 0.4, { tl: r - 3, tr: r - 3, bl: 2, br: 2 });
}

/** Orange ribbon banner with folded tails, centered on cx. */
export function drawRibbon(g, cx, y, w, h, color = COLORS.button) {
  const x = cx - w / 2, tail = 26, drop = 10, dark = shade(color, 0.62);
  // Tails sit behind the body, a little lower, with a V notch cut into the outer end.
  for (const side of [-1, 1]) {
    const inner = side < 0 ? x + 20 : x + w - 20;
    const outer = side < 0 ? x - tail : x + w + tail;
    const notch = outer - side * 12;
    const top = y + drop, bot = y + h + drop, mid = (top + bot) / 2;
    const pts = [{ x: inner, y: top }, { x: outer, y: top }, { x: notch, y: mid }, { x: outer, y: bot }, { x: inner, y: bot }];
    g.fillStyle(dark, 1).fillPoints(pts, true);
    g.lineStyle(3, COLORS.frame, 1).strokePoints(pts, true);
  }
  drawGlossy(g, x, y, w, h, color, { radius: 10, lip: 5 });
}

/** Red notification badge with a white rim. Returns nothing; draw the count text on top yourself. */
export function drawBadge(g, cx, cy, r = 12) {
  g.fillStyle(0x000000, 0.35).fillCircle(cx + 1, cy + 2, r + 2);
  g.fillStyle(0xffffff, 1).fillCircle(cx, cy, r + 2);
  g.fillStyle(COLORS.badge, 1).fillCircle(cx, cy, r);
  g.fillStyle(0xffffff, 0.3).fillEllipse(cx, cy - r * 0.45, r * 1.2, r * 0.6);
}

/** Bold triangle arrow (white with a dark outline) centered on cx, cy; dir -1 points left, 1 right. */
export function drawArrow(g, cx, cy, size, dir) {
  const s = size / 2, nudge = dir * s * 0.15; // shift right/left so the triangle looks centered
  const pts = [{ x: cx + nudge + dir * s, y: cy }, { x: cx + nudge - dir * s * 0.7, y: cy - s }, { x: cx + nudge - dir * s * 0.7, y: cy + s }];
  g.lineStyle(5, COLORS.frame, 1).strokePoints(pts, true);
  g.fillStyle(0xffffff, 1).fillPoints(pts, true);
}

/**
 * A bold arrow with a shaft (white, dark outline) centered on cx, cy, pointing at screen angle `ang`.
 * (A plain triangle turned to the map's shallow diagonals just reads as up / down.)
 */
export function drawAngledArrow(g, cx, cy, size, ang) {
  const L = size / 2, hl = L * 0.95, hw = L * 0.8, sw = L * 0.3;
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const at = (u, v) => ({ x: cx + ux * u - uy * v, y: cy + uy * u + ux * v });
  const pts = [at(L, 0), at(L - hl, hw), at(L - hl, sw), at(-L, sw), at(-L, -sw), at(L - hl, -sw), at(L - hl, -hw)];
  g.lineStyle(4, COLORS.frame, 1).strokePoints(pts, true);
  g.fillStyle(0xffffff, 1).fillPoints(pts, true);
}

// ---------- guide highlight (v0.18, Brady: the tutorial's ring and arrow in the game's own look) ----------
const GUIDE_GOLD = 0xffc93c, GUIDE_GOLD_DARK = 0xe39a1c, GUIDE_SHINE = 0xfff4c2;

/**
 * The ring the guides put around what they point at: the rect (x, y, w, h) inside a chunky rounded frame (dark
 * outline, glossy gold band with a light shine) and a soft gold glow that breathes with `pulse` (0..1).
 */
export function drawGuideRing(g, x, y, w, h, pulse = 1, { radius = 14, pad = 7 } = {}) {
  const rx = x - pad, ry = y - pad, rw = w + pad * 2, rh = h + pad * 2, r = radius + pad / 2;
  g.lineStyle(14 + 6 * pulse, GUIDE_GOLD, 0.16 + 0.2 * pulse).strokeRoundedRect(rx, ry, rw, rh, r);  // the glow
  g.lineStyle(10, COLORS.frame, 1).strokeRoundedRect(rx, ry, rw, rh, r);                           // the dark outline
  g.lineStyle(5, GUIDE_GOLD, 1).strokeRoundedRect(rx, ry, rw, rh, r);                              // the gold band
  g.lineStyle(1.5, GUIDE_SHINE, 0.9).strokeRoundedRect(rx - 1, ry - 1, rw + 2, rh + 2, r + 1);      // its shine
}

/**
 * The guides' pointing arrow: a fat glossy gold arrow (dark outline, white shine on the shaft, drop shadow) with its
 * tip at (tipX, tipY), pointing 'down' (the default), 'up', 'left' or 'right'. `size` scales it (1: 56 px long).
 */
export function drawGuideArrow(g, tipX, tipY, dir = 'down', size = 1) {
  const hw = 21 * size, hl = 24 * size, sw = 9 * size, sl = 32 * size;
  // In arrow space the tip is at (0, 0) and the arrow points down (+v); turned to `dir` on screen.
  const turn = { down: [1, 0], up: [-1, 0], right: [0, 1], left: [0, -1] }[dir] || [1, 0];
  const at = (u, v, ox = 0, oy = 0) => ({ x: tipX + ox + u * turn[0] + v * turn[1], y: tipY + oy - u * turn[1] + v * turn[0] });
  const shape = (ox = 0, oy = 0) => [at(0, 0, ox, oy), at(-hw, -hl, ox, oy), at(-sw, -hl, ox, oy), at(-sw, -hl - sl, ox, oy),
    at(sw, -hl - sl, ox, oy), at(sw, -hl, ox, oy), at(hw, -hl, ox, oy)];
  g.fillStyle(0x000000, 0.28).fillPoints(shape(2, 4), true);              // the drop shadow
  g.lineStyle(8, COLORS.frame, 1).strokePoints(shape(), true, true);      // the dark outline
  g.fillStyle(GUIDE_GOLD, 1).fillPoints(shape(), true);
  // The far half a darker gold (a rounded, glossy look), and a shine down the shaft's near side.
  g.fillStyle(GUIDE_GOLD_DARK, 1).fillPoints([at(0, 0), at(hw * 0.55, -hl * 0.45), at(hw * 0.92, -hl * 0.92), at(sw * 0.15, -hl * 0.92)], true);
  g.fillStyle(GUIDE_GOLD_DARK, 1).fillPoints([at(sw * 0.15, -hl), at(sw * 0.75, -hl), at(sw * 0.75, -hl - sl + 3 * size), at(sw * 0.15, -hl - sl + 3 * size)], true);
  g.fillStyle(GUIDE_SHINE, 0.85).fillPoints([at(-sw * 0.7, -hl + 2 * size), at(-sw * 0.25, -hl + 2 * size), at(-sw * 0.25, -hl - sl + 5 * size), at(-sw * 0.7, -hl - sl + 5 * size)], true);
}

/** Bold "X" icon (white with a dark outline) centered on cx, cy. */
export function drawCross(g, cx, cy, size) {
  const s = size / 2;
  g.lineStyle(Math.max(6, size * 0.42), COLORS.frame, 1);
  g.lineBetween(cx - s, cy - s, cx + s, cy + s).lineBetween(cx - s, cy + s, cx + s, cy - s);
  g.lineStyle(Math.max(3, size * 0.24), 0xffffff, 1);
  g.lineBetween(cx - s, cy - s, cx + s, cy + s).lineBetween(cx - s, cy + s, cx + s, cy - s);
}

/**
 * An eye (v0.7, "view this player's village"): a white eye with a blue iris and a glint, on a dark outline.
 */
export function drawEye(g, cx, cy, size) {
  const w = size, h = size * 0.6;
  g.fillStyle(COLORS.frame, 1).fillEllipse(cx, cy, w + 6, h + 6);
  g.fillStyle(0xffffff, 1).fillEllipse(cx, cy, w, h);
  const r = h * 0.44;
  g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, r + 2);
  g.fillStyle(0x3d8bdc, 1).fillCircle(cx, cy, r);
  g.fillStyle(0x0f1720, 1).fillCircle(cx, cy, r * 0.48);
  g.fillStyle(0xffffff, 1).fillCircle(cx - r * 0.3, cy - r * 0.32, Math.max(1.5, r * 0.22));
}

/**
 * Full screen icon: four corner brackets pointing out (or in, when `exit`), white on a dark outline.
 */
export function drawFullscreenIcon(g, cx, cy, size, exit = false) {
  const s = size / 2, arm = size * 0.36;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [w, color] of [[Math.max(6, size * 0.3), COLORS.frame], [Math.max(3, size * 0.16), 0xffffff]]) {
    g.lineStyle(w, color, 1);
    for (const [dx, dy] of corners) {
      // The bracket's corner sits at the box corner (enter) or pulled in toward the middle (exit).
      const x = cx + dx * (exit ? s * 0.3 : s), y = cy + dy * (exit ? s * 0.3 : s);
      const ax = exit ? dx * arm : -dx * arm, ay = exit ? dy * arm : -dy * arm;
      g.beginPath().moveTo(x + ax, y).lineTo(x, y).lineTo(x, y + ay).strokePath();
    }
  }
}

// ---------- fitting things into a box (these set the object's scale) ----------
/** Shrink a text (or any object with a width) to at most maxW px wide; one that fits keeps its scale. */
export function fitWidth(obj, maxW) {
  if (obj.width > maxW) obj.setScale(maxW / obj.width);
  return obj;
}

/**
 * fitWidth, but never below `minScale` (v0.19.8): a name too long even then is cut with an ellipsis, so long content
 * stays readable instead of shrinking to a smudge.
 */
export function fitOrTrim(obj, maxW, minScale = 0.72) {
  fitWidth(obj, maxW);
  if (obj.scaleX >= minScale) return obj;
  obj.setScale(minScale);
  const full = obj.text;
  let lo = 0, hi = full.length;
  while (lo < hi) { // the longest start of the text that fits with the ellipsis
    const mid = Math.ceil((lo + hi) / 2);
    obj.setText(`${full.slice(0, mid).trimEnd()}…`);
    if (obj.width * minScale <= maxW) lo = mid; else hi = mid - 1;
  }
  obj.setText(`${full.slice(0, lo).trimEnd()}…`);
  return obj;
}

/** A wrapped text taller than maxH loses words from the end (with an ellipsis) until it fits (v0.19.8). */
export function clampHeight(obj, maxH) {
  if (obj.height <= maxH) return obj;
  const words = obj.text.split(' ');
  while (words.length > 1 && obj.height > maxH) { words.pop(); obj.setText(`${words.join(' ')}…`); }
  return obj;
}

/** Scale an image to fit a w x h box (square by default), keeping its proportions (art isn't all square). */
export function fitIcon(img, w, h = w) {
  return img.setScale(Math.min(w / img.frame.width, h / img.frame.height));
}

// Hero portraits: the head (crown included) out of the standing picture, in its pixels. The Brisket King's
// (hero_brisket) on a gold chip, the Hatsune Queen's (hero_queen, v0.8) on a teal one.
const HERO_FACES = {
  brisket: { key: 'hero_brisket', x: 44, y: 0, w: 100, h: 96, chip: 0xe0a82e, back: 0x3a2412 },
  queen: { key: 'hero_queen', x: 61, y: 0, w: 70, h: 64, chip: 0x2fc7c0, back: 0x123a3a },
  mage: { key: 'bld_mageAltar_lv1', x: 150, y: 48, w: 76, h: 70, chip: 0x9b4dff, back: 0x2a1240 }, // (his face on his Level 1 statue, v0.12)
  caseo: { key: 'hero_caseo', x: 40, y: 22, w: 70, h: 66, chip: 0x7a6bff, back: 0x1c1840 } // (his helmet, v0.18)
};

/** Which hero an altar type holds ('brisket' for 'altar', 'queen' for 'queenAltar', 'mage' for 'mageAltar', 'caseo' for 'caseoAltar'). */
export const heroKindOf = (type) => heroByAltar(type)?.kind || 'brisket'; // (v0.19.10: src/heroList.js)

/**
 * A hero's badge, shown wherever its altar is (shop card and info, How to Play, building info, RV Lab list): a
 * glossy chip with the hero's portrait, centered on (x, y), `size` px square. `kind`: 'brisket' (default) or
 * 'queen'. Returns a container (empty if the art isn't loaded) for the caller to add to its layer.
 */
export function addHeroBadge(scene, x, y, size = 40, kind = 'brisket') {
  const c = scene.add.container(x, y);
  const f = HERO_FACES[kind] || HERO_FACES.brisket;
  if (!scene.textures.exists(f.key)) return c;
  const g = scene.add.graphics();
  drawGlossy(g, -size / 2, -size / 2, size, size, f.chip, { radius: Math.round(size * 0.28), lip: 3 });
  g.fillStyle(f.back, 1).fillRoundedRect(-size / 2 + 4, -size / 2 + 4, size - 8, size - 11, Math.round(size * 0.2));
  const img = scene.add.image(0, 0, f.key).setOrigin(0, 0);
  const inner = size - 10;
  const scale = Math.min(inner / f.w, inner / f.h);
  img.setCrop(f.x, f.y, f.w, f.h).setScale(scale);
  img.setPosition(-(f.x + f.w / 2) * scale, -(f.y + f.h / 2) * scale - 2);
  c.add([g, img]);
  return c;
}

// ---------- v0.18: Defense, Economy and Trap Capacity ----------
/** Each capacity's color: its shield badge and meter. */
// (v0.18: toned toward Brady's shield pictures, a little lighter so white text on the bars and tags still reads)
export const CAPACITY_COLORS = { defense: 0x2a56c8, economy: 0x2e8a36, trap: 0xa0521c };
/** A capacity group's shield picture (v0.18, Brady's art: art-source/ui/ui_capacity_<group>.png), when it exists. */
export const capacityIconKey = (group) => `ui_capacity_${CAPACITY_COLORS[group] !== undefined ? group : 'defense'}`;

/**
 * The group's shield at (cx, cy), `size` px tall: its picture when there is one (added to `c`), else drawn into `g`.
 * Returns where a number sits on it (y offset from cy): the picture's crest takes its top, so its plain panel is lower.
 */
// Where each picture's plain panel is centered, as a share of its height from the middle (measured on the art: its
// biggest box clear of the rim; v0.18 fix, the number sat 8% low and too small).
const SHIELD_PANEL_Y = { defense: -0.01, economy: -0.04, trap: -0.02 };
function placeShield(scene, c, g, cx, cy, size, group) {
  const key = capacityIconKey(group);
  if (scene.textures.exists(key)) {
    c.add(fitIcon(scene.add.image(cx, cy, key), size, size));
    return size * (SHIELD_PANEL_Y[group] ?? 0);
  }
  drawShield(g, cx, cy, size, CAPACITY_COLORS[group] ?? CAPACITY_COLORS.defense);
  return -size * 0.06;
}

/** A small heraldic shield centered on (cx, cy), `size` px tall, in `color` with a white rim and a glossy top. */
export function drawShield(g, cx, cy, size, color) {
  const w = size * 0.86, h = size, top = cy - h / 2;
  const pts = (inset) => {
    const x0 = cx - w / 2 + inset, x1 = cx + w / 2 - inset, y0 = top + inset, yMid = top + h * 0.55, yTip = top + h - inset * 1.4;
    return [{ x: x0, y: y0 + h * 0.08 }, { x: cx, y: y0 }, { x: x1, y: y0 + h * 0.08 }, { x: x1, y: yMid }, { x: cx, y: yTip }, { x: x0, y: yMid }];
  };
  g.fillStyle(0x000000, 0.35).fillPoints(pts(0).map((p) => ({ x: p.x + 1, y: p.y + 2 })), true);
  g.fillStyle(0xffffff, 1).fillPoints(pts(0), true);
  g.fillStyle(color, 1).fillPoints(pts(2.5), true);
  g.fillStyle(0xffffff, 0.22).fillEllipse(cx, top + h * 0.3, w * 0.62, h * 0.24);
}

/**
 * A capacity badge: the group's shield with the number on it (a capacity building's weight, on its shop card, How to
 * Play card and info). Centered on (x, y), `size` px tall. Returns a container.
 */
export function addCapacityBadge(scene, x, y, size, group, n) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  c.add(g);
  const numberY = placeShield(scene, c, g, 0, 0, size, group);
  const t = scene.add.text(0, numberY, String(n), {
    fontFamily: 'Arial Black, Arial, sans-serif', fontSize: `${Math.round(size * 0.6)}px`, color: '#ffffff',
    stroke: '#1a2230', strokeThickness: Math.max(2, Math.round(size * 0.1))
  }).setOrigin(0.5);
  t.setScale(Math.min(1, (size * 0.56) / t.width)); // (a wide number like "+10" shrinks to stay on the panel)
  c.add(t);
  return c;
}

/**
 * A capacity meter: the shield, "Defense Capacity" and "34 / 41" over a bar, at (x, y) (left, vertical middle), `w` px
 * wide. `over`: the bar turns gold and the count reads past the capacity. Returns a container.
 */
export function addCapacityMeter(scene, x, y, w, group, name, used, cap, textStyle) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  c.add(g);
  placeShield(scene, c, g, 12, 0, 24, group);
  const label = scene.add.text(30, -1, name, textStyle(15)).setOrigin(0, 0.5);
  const count = scene.add.text(w, -1, `${used} / ${cap}`, textStyle(15, used > cap ? COLORS.textGold : COLORS.text)).setOrigin(1, 0.5);
  const bx = 30 + label.width + 10, bw = Math.max(30, w - count.width - 10 - bx), frac = cap > 0 ? Math.min(1, used / cap) : 1;
  g.fillStyle(0x000000, 0.45).fillRoundedRect(bx, -6, bw, 12, 6);
  if (frac > 0) g.fillStyle(used >= cap ? 0xffc83a : CAPACITY_COLORS[group], 1).fillRoundedRect(bx + 1, -5, Math.max(10, (bw - 2) * frac), 10, 5);
  g.fillStyle(0xffffff, 0.25).fillRoundedRect(bx + 3, -4, Math.max(6, (bw - 6) * frac), 3, 2);
  c.add([label, count]);
  return c;
}

// ---------- The RV Lab / Fuel Station look (v0.19.7, Brady: every window in it) ----------
// The parts the Fuel Station window draws by hand (FuelStationWindow.js), shared so the other windows match it.

/**
 * A light card (the Fuel Station's spell nodes, the RV Lab's panels): a soft frame, a cream face, and a colored
 * `stripe` down the left edge or `band` across the top. `selected` draws the gold outline, `good` the green one.
 */
export function drawCard(g, x, y, w, h, { stripe = null, band = null, selected = false, good = false, face = 0xfffaf0, radius = 11, frameAlpha = 0.32 } = {}) {
  g.fillStyle(COLORS.frame, selected ? 1 : frameAlpha).fillRoundedRect(x, y, w, h, radius);
  g.fillStyle(face, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 5, radius - 1);
  if (stripe !== null) g.fillStyle(stripe, 1).fillRoundedRect(x + 2, y + 2, 6, h - 5, 3);
  if (band !== null) g.fillStyle(band, 1).fillRoundedRect(x + 2, y + 2, w - 4, 8, { tl: radius - 1, tr: radius - 1, bl: 0, br: 0 });
  if (selected) g.lineStyle(3, 0xffc83a, 1).strokeRoundedRect(x - 2, y - 2, w + 4, h + 4, radius + 2);
  else if (good) g.lineStyle(3, 0x6cbf2c, 1).strokeRoundedRect(x - 2, y - 2, w + 4, h + 4, radius + 2);
}

/**
 * v0.24: a section card in the RV Lab / Fuel Station look: drawCard with a header band of `color` across its top (the
 * caller writes the title on it, at y + 4 + BAND_H / 2). Returns the y where its content starts.
 */
export const BAND_H = 30;
export function drawBandCard(g, x, y, w, h, color = COLORS.header) {
  drawCard(g, x, y, w, h, { radius: 12, frameAlpha: 0.4 });
  drawHeaderBand(g, x + 4, y + 4, w - 8, BAND_H, color);
  return y + BAND_H + 12;
}

/** The glossy header band over a column (the Fuel Station's "Spells" bar, the RV Lab's path headers). */
export function drawHeaderBand(g, x, y, w, h, color) {
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, 10);
  g.fillStyle(color, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 9);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(x + 6, y + 4, w - 12, Math.min(7, h * 0.2), 4);
}

/** The recessed tray (the Fuel Station's "Next raid" strip): buttons and totals sit in it at the bottom of a window. */
export function drawTray(g, x, y, w, h) {
  g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, h, 12);
  g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, h - 5, 11);
}
