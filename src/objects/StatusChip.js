// v0.24 (Brady, Images 1-2): the small chip under a perk or Mastery tier that says what it costs or what it waits for,
// in the game's label-pill look (uiDraw drawLabelPill: rim, face, shine, no bevel lip, so it never reads as a button).
// Tones:
//   price   cream face, the price in dark ink (Shakes / Bitcoin icons)
//   short   the same, the price in red: can't afford it yet
//   locked  grey face, a padlock and what it waits for ("RV Lab 5", "Village Hall 12", "Finish Path A", "Lv 7")
//   merge   grey face, the merge gear and "Merge first" (a Mastery tier before the type is merged)
//   owned   the path's color, white "✔ text" (researched, mastered)
//   note    grey face, plain text (anything else)
// Used by the RV Lab's perk rows (AbilityWindow drawPerkNode) and the building panel's perk bar.
import Phaser from 'phaser';
import { drawLabelPill, fitIcon } from './uiDraw.js';
import { currencyCost } from './CurrencyCost.js';
import { COLORS, bodyStyle, textStyle, shade } from '../theme.js';
import { MERGE_GEAR } from './BuildingView.js';

const FACE = { price: 0xfffaf0, short: 0xfffaf0, locked: 0xe6dfd2, merge: 0xe6dfd2, note: 0xe6dfd2 };
const INK = { price: COLORS.ink, short: COLORS.inkBad, locked: '#8a3a26', merge: '#6b5d48', note: COLORS.inkDim };

/** A small padlock centered at (x, y), s px tall. */
function lockIcon(g, x, y, s, color) {
  const bw = s * 0.78, bh = s * 0.55;
  g.lineStyle(Math.max(1.5, s * 0.14), color, 1);
  g.beginPath();
  g.arc(x, y - bh * 0.2, bw * 0.3, Math.PI, 0, false);
  g.strokePath();
  g.fillStyle(color, 1).fillRoundedRect(x - bw / 2, y - bh * 0.2, bw, bh, Math.max(1.5, s * 0.1));
}

/**
 * A status chip centered at (cx, cy), at most maxW wide (its text shrinks to fit). `add` puts each object in the
 * caller's container. { tone, text, costs, color } (`color`: the path's, for an owned chip). Returns its width.
 */
export function addStatusChip(scene, add, cx, cy, maxW, { tone = 'note', text = '', costs = null, color = 0x4caf50, h = 22, size = 13 } = {}) {
  const g = add(scene.add.graphics());
  const owned = tone === 'owned';
  const ink = owned ? '#ffffff' : INK[tone] || COLORS.inkDim;
  const style = owned ? textStyle(size) : bodyStyle(size, ink, { fontStyle: 'bold' });
  // Content: a price row, or an icon (padlock / gear / tick) and text.
  let content, iconW = 0;
  if ((tone === 'price' || tone === 'short') && costs && costs.length) {
    content = add(currencyCost(scene, costs.map((c) => ({ ...c, short: tone === 'short' })), style, '', size + 3));
  } else {
    content = add(scene.add.text(0, 0, owned ? `✔ ${text}` : text, style).setOrigin(0, 0.5));
    if (tone === 'locked' || tone === 'merge') iconW = size + 3;
  }
  const pad = 9, gap = iconW ? 4 : 0;
  const natural = content.width + iconW + gap + pad * 2;
  const k = Math.min(1, (maxW - iconW - gap - pad * 2) / Math.max(1, content.width));
  content.setScale(Math.max(0.6, k));
  const w = Math.min(maxW, Math.round(content.width * content.scaleX + iconW + gap + pad * 2));
  const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
  if (owned) drawLabelPill(g, x, y, w, h, shade(color, 0.92));
  else drawLabelPill(g, x, y, w, h, FACE[tone] || FACE.note, { rim: COLORS.frame, rimAlpha: 0.35 });
  const left = x + pad;
  if (tone === 'locked') lockIcon(g, left + iconW / 2, cy + 1, iconW * 0.95, Phaser.Display.Color.HexStringToColor(INK.locked).color);
  if (tone === 'merge' && scene.textures.exists(MERGE_GEAR)) add(fitIcon(scene.add.image(left + iconW / 2, cy, MERGE_GEAR), iconW + 2));
  content.setPosition(left + iconW + gap, cy);
  return natural > maxW ? maxW : w;
}
