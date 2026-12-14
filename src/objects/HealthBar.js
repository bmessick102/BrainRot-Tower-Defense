// Shop-style HP bar drawn over a building, wall or enemy: dark rounded frame, glossy team-colored fill
// (green = yours, red = enemy), a pale "damage trail" that drains after each hit, a quick flash + bump
// on a hit, and an optional level badge on the left end. Hidden until draw() is called with visible = true.
import { COLORS, textStyle, shade, mix } from '../theme.js';
import { drawGlossy } from './uiDraw.js';
import { TEX } from '../assetKeys.js';

export const HP_TEAM = { player: COLORS.buttonGood, enemy: COLORS.buttonDanger };

const TRAIL_COLOR = 0xfff1cf;
const TRAIL_HOLD_MS = 260;   // the lost chunk lingers this long before it starts draining
const TRAIL_DRAIN_MS = 110;  // then shrinks toward the real value (exponential time constant)
const FLASH_MS = 220;        // how long a hit brightens and bumps the bar
const GEAR_GAP = 4;          // between a merged building's gear and the level badge
const BUMP = 0.16;           // extra scale at the start of a hit

export class HealthBar {
  /**
   * @param {object} opts
   * @param {number} [opts.width] bar length in px (not counting the badge)
   * @param {number} [opts.height] outer height in px, frame included
   * @param {number} [opts.depth]
   * @param {number} [opts.color] fill color (use HP_TEAM)
   * @param {boolean} [opts.badge] draw a level badge on the left end
   * @param {number} [opts.badgeColor] the badge's color (buildings: blue; enemies: dark red)
   */
  constructor(scene, { width = 60, height = 12, depth = 5000, color = HP_TEAM.player, badge = false, badgeColor = COLORS.buttonBlue, badgeStyle = 'circle' } = {}) {
    this.scene = scene;
    this.badgeColor = badgeColor;
    this.badgeStyle = badgeStyle; // 'circle', or 'crown' (the Brisket King: a dark purple crown with his level)
    this.width = width;
    this.height = height;
    this.color = color;
    this.container = scene.add.container(0, 0).setDepth(depth).setVisible(false);
    this.gfx = scene.add.graphics();
    this.container.add(this.gfx);
    if (badge) {
      // The hero's crown is a picture (TEX.heroCrown) when it's loaded; the level number is drawn on top of it.
      if (badgeStyle === 'crown' && scene.textures.exists(TEX.heroCrown)) {
        this.crownImg = scene.add.image(0, 0, TEX.heroCrown);
        this.container.add(this.crownImg);
      }
      this.badgeR = Math.round(height * 0.85);
      this.badgeText = scene.add.text(0, 0, '', textStyle(Math.round(this.badgeR * 1.25))).setOrigin(0.5);
      this.container.add(this.badgeText);
    }
    this.last = null;   // HP fraction seen last frame (null until the first draw)
    this.trail = 0;     // where the pale damage chunk currently ends
    this.holdUntil = 0;
    this.flashAt = -Infinity;
    this.lastTime = 0;
    this.drawnKey = '';
  }

  /**
   * A small picture to the left of the level badge (a merged defense's gear, `ui_merge_gear`), riding with the bar; null
   * removes it. `size` in px.
   */
  setGear(key, size = 28) {
    const want = key && this.scene.textures.exists(key) ? key : null;
    if (!want) {
      if (this.gearImg) { this.gearImg.destroy(); this.gearImg = null; }
      if (this.gearBg) { this.gearBg.destroy(); this.gearBg = null; }
      return;
    }
    if (!this.gearBg) { this.gearBg = this.scene.add.graphics(); this.container.addAt(this.gearBg, 0); }
    if (!this.gearImg) { this.gearImg = this.scene.add.image(0, 0, want); this.container.addAt(this.gearImg, 1); }
    const br = this.badgeR || 0;
    this.gearImg.setScale((size - 4) / Math.max(this.gearImg.frame.width, this.gearImg.frame.height));
    // Left of the badge (or of the bar's left end when there's no badge) with a small gap (the badge's left edge is at
    // x - 0.6 br), on a dark disc with a gold rim and glow so it reads on any background.
    const gx = -this.width / 2 - br * 0.6 - GEAR_GAP - size / 2;
    this.gearImg.setPosition(gx, 0);
    this.gearBg.clear();
    this.gearBg.fillStyle(0xffc83a, 0.3).fillCircle(gx, 0, size / 2 + 3);
    this.gearBg.fillStyle(0x1d1812, 0.9).fillCircle(gx, 0, size / 2);
    this.gearBg.lineStyle(2, 0xffc83a, 1).strokeCircle(gx, 0, size / 2);
  }

  /**
   * Show or hide the armor shield picture (TEX.armorShield), made the first time it's needed. Returns true when the
   * picture is showing (false when it's hidden or its art isn't loaded, so the caller draws the kite instead).
   */
  armorShield(show) {
    if (!show) { if (this.shieldImg) this.shieldImg.setVisible(false); return false; }
    if (!this.shieldImg) {
      if (!this.scene.textures.exists(TEX.armorShield)) return false;
      this.shieldImg = this.scene.add.image(0, 0, TEX.armorShield);
      this.container.add(this.shieldImg);
    }
    this.shieldImg.setVisible(true);
    return true;
  }

  /** Change the fill color (redrawn on the next draw). */
  setColor(color) {
    if (color === this.color) return;
    this.color = color;
    this.drawnKey = '';
  }

  /**
   * (x, y) is the top-center of the bar. Tracks damage even while hidden so the first visible hit animates.
   * `armor` (0..1, or null): an armored enemy's armor left (Bri Bri Bicus Dicus): a steel bar over the health bar
   * and a shield at its end while any is left.
   */
  draw(x, y, fraction, visible = true, level = null, armor = null) {
    const now = this.scene.time.now;
    const dt = Math.min(100, Math.max(0, now - this.lastTime));
    this.lastTime = now;
    const f = Math.max(0, Math.min(1, fraction));

    if (this.last === null) {
      this.last = this.trail = f; // first sight (e.g. a damaged building loaded from a save): no animation
    } else if (f < this.last - 1e-6) {
      this.trail = Math.max(this.trail, this.last);
      this.holdUntil = now + TRAIL_HOLD_MS;
      this.flashAt = now;
    }
    this.last = f;
    if (f >= this.trail) this.trail = f; // healed / repaired: no trail
    else if (now >= this.holdUntil) {
      this.trail = f + (this.trail - f) * Math.exp(-dt / TRAIL_DRAIN_MS);
      if (this.trail - f < 0.002) this.trail = f;
    }

    this.container.setVisible(visible);
    if (!visible) return;

    const flash = Math.max(0, 1 - (now - this.flashAt) / FLASH_MS);
    this.container.setPosition(x, y + this.height / 2).setScale(1 + BUMP * flash * flash);

    // Redrawn only when something moves by a pixel (or the flash by a tenth): a busy wave has hundreds of bars.
    const px = (v) => (v > 0 ? Math.round(v * this.width) + 1 : 0); // (any health left still shows a sliver)
    const a = armor == null ? null : Math.max(0, Math.min(1, armor));
    const key = `${px(f)}|${px(this.trail)}|${flash.toFixed(1)}|${level}|${a == null ? '-' : px(a)}`;
    if (key === this.drawnKey) return;
    this.drawnKey = key;
    this.redraw(f, flash, level, a);
  }

  redraw(f, flash, level, armor = null) {
    const g = this.gfx;
    const w = this.width, h = this.height;
    const x = -w / 2, y = -h / 2, r = h / 2;
    // With a badge, the trough starts at the badge's right edge so the badge never hides any of the fill. `level` false
    // (v0.22.3: a building's ring badge stands beside the bar and carries the level): the bar without its badge.
    const noBadge = level === false;
    const br = noBadge ? 0 : this.badgeR || 0, bx = x + br * 0.4;
    const ix = br ? bx + br - 2 : x + 2;
    const iy = y + 2, iw = x + w - 2 - ix, ih = h - 4, ir = ih / 2;
    g.clear();
    g.fillStyle(0x000000, 0.3).fillRoundedRect(x + 1, y + 2, w, h, r);   // drop shadow
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, r);          // outline
    g.fillStyle(0x2c261f, 1).fillRoundedRect(ix, iy, iw, ih, ir);         // empty trough

    // Rounded rects need at least their height in width, so tiny slivers are drawn as a pill end.
    const span = (frac) => (frac <= 0 ? 0 : Math.max(ih, iw * frac));
    const tw = span(this.trail);
    if (tw > 0 && this.trail > f) g.fillStyle(TRAIL_COLOR, 1).fillRoundedRect(ix, iy, tw, ih, ir);

    const fw = span(f);
    if (fw > 0) {
      const face = mix(this.color, 0xffffff, 0.65 * flash);
      const lip = ih >= 6 ? 2 : 1;
      g.fillStyle(shade(face, 0.7), 1).fillRoundedRect(ix, iy, fw, ih, ir);        // darker underside
      g.fillStyle(face, 1).fillRoundedRect(ix, iy, fw, ih - lip, Math.min(ir, (ih - lip) / 2));
      if (fw > ih) g.fillStyle(0xffffff, 0.4).fillRect(ix + ir, iy + 1, fw - ih, Math.max(1, Math.round(ih * 0.28))); // shine
    }

    // Armor (Bri Bri Bicus Dicus): a steel bar riding on top of the health bar, and a shield at its right end.
    if (armor > 0) {
      const sh = Math.max(4, Math.round(h * 0.45)), sy = y - sh + 1;
      g.fillStyle(COLORS.frame, 1).fillRoundedRect(ix - 1, sy - 1, iw + 2, sh + 2, (sh + 2) / 2);
      g.fillStyle(0x2c261f, 1).fillRoundedRect(ix, sy, iw, sh, sh / 2);
      g.fillStyle(0xb9c9d8, 1).fillRoundedRect(ix, sy, Math.max(sh, iw * armor), sh, sh / 2);
      g.fillStyle(0xffffff, 0.45).fillRect(ix + sh / 2, sy + 1, Math.max(0, iw * armor - sh), 1);
      // Shield past the bar's right end: the picture (TEX.armorShield) when it's loaded, else a small kite shape.
      const cx = x + w + 6, cy = y + h / 2 - 1, s = h * 0.95;
      if (this.armorShield(true)) {
        const img = this.shieldImg, sz = h * 1.75;
        img.setScale(sz / Math.max(img.frame.width, img.frame.height)).setPosition(cx + 1, cy - s * 0.1);
      } else {
        g.fillStyle(COLORS.frame, 1).fillPoints([{ x: cx - s * 0.62, y: cy - s * 0.72 }, { x: cx + s * 0.62, y: cy - s * 0.72 }, { x: cx + s * 0.62, y: cy - s * 0.05 }, { x: cx, y: cy + s * 0.85 }, { x: cx - s * 0.62, y: cy - s * 0.05 }], true);
        g.fillStyle(0x8fa6bd, 1).fillPoints([{ x: cx - s * 0.45, y: cy - s * 0.55 }, { x: cx + s * 0.45, y: cy - s * 0.55 }, { x: cx + s * 0.45, y: cy - s * 0.08 }, { x: cx, y: cy + s * 0.6 }, { x: cx - s * 0.45, y: cy - s * 0.08 }], true);
        g.fillStyle(0xe6eef5, 1).fillRect(cx - 1, cy - s * 0.5, 2, s * 0.95);
      }
    } else this.armorShield(false);

    if (this.badgeText && noBadge) {
      this.badgeText.setText('');
      if (this.crownImg) this.crownImg.setVisible(false);
    } else if (this.badgeText && this.badgeStyle === 'crown') {
      if (this.crownImg) this.crownImg.setVisible(true);
      if (this.crownImg) {
        const cw = br * 2.9;
        this.crownImg.setScale(cw / this.crownImg.frame.width).setPosition(bx, -br * 0.12);
      } else drawCrown(g, bx, br);
      const label = level == null ? '' : String(level);
      this.badgeText.setText(label).setPosition(bx, br * 0.12).setScale(label.length >= 2 ? 1 : 1.2)
        .setStroke('#120a18', Math.max(3, Math.round(br * 0.4)));
    } else if (this.badgeText) {
      drawGlossy(g, bx - br, -br, br * 2, br * 2, this.badgeColor, { circle: true, lip: 2, shadow: true });
      const label = level == null ? '' : String(level);
      // Three digits or more (very late enemies): smaller, so the number stays inside the badge.
      this.badgeText.setText(label).setPosition(bx, -1).setScale(label.length >= 3 ? 0.72 : 1);
    }
  }

  setAlpha(a) {
    this.container.setAlpha(a);
  }

  setDepth(d) {
    this.container.setDepth(d);
  }

  destroy() {
    this.container.destroy();
  }
}

/**
 * A hero's level badge: a dark purple crown (flared corner points, a flat raised middle) with a thin lavender
 * rim, a slightly lighter top and a faint band near the bottom, wider than tall, centered on (cx, 0) with `r`
 * the round badge's radius. The level number sits on it in big white figures.
 */
function drawCrown(g, cx, r) {
  const w = r * 2.5, tip = -r * 1.08, side = -r * 0.3, notch = -r * 0.62, mid = -r * 0.86, bottom = r * 0.98;
  const pts = (o) => [
    { x: cx - w / 2 - o, y: bottom + o }, { x: cx - w / 2 - o, y: side },
    { x: cx - w / 2 - r * 0.24 - o, y: tip - o }, { x: cx - w * 0.27, y: notch - o },
    { x: cx - w * 0.16, y: mid - o }, { x: cx + w * 0.16, y: mid - o },
    { x: cx + w * 0.27, y: notch - o }, { x: cx + w / 2 + r * 0.24 + o, y: tip - o },
    { x: cx + w / 2 + o, y: side }, { x: cx + w / 2 + o, y: bottom + o }
  ];
  g.fillStyle(0x000000, 0.35).fillPoints(pts(0).map((p) => ({ x: p.x + 1, y: p.y + 2 })), true); // shadow
  g.fillStyle(0x0c0610, 1).fillPoints(pts(2.2), true);                                         // dark outline
  g.fillStyle(0x8f7ba6, 1).fillPoints(pts(1), true);                                           // lavender rim
  g.fillStyle(0x2a1838, 1).fillPoints(pts(0), true);                                           // body
  g.fillStyle(0x3d2652, 1).fillPoints(pts(0).map((p) => ({ x: p.x, y: Math.min(p.y, -r * 0.05) })), true); // lighter top
  g.fillStyle(0x6e5888, 0.9).fillRect(cx - w / 2 + 2, bottom - r * 0.3, w - 4, Math.max(1.5, r * 0.12)); // band
}
