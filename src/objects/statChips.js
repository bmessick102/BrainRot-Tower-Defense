// The info panel's Stats tab chips (v0.20, Brady: the visited-village card's look, in less room): short tags for what
// a building is ("Ground & air", "Ready"), a chip per researched perk path with its tier icons, and Mastery in one
// chip row. Each helper draws from (x, y) across `width`, hands its objects to `add` and returns the y below.
import { ABILITIES, PATH_COLORS, MASTERY_BUTTONS } from '../abilityConfig.js';
import { MASTERY_ICON } from '../assetKeys.js';
import { pathKeysOf, pathName, pathTiers } from '../logic/abilities.js';
import { masteryLevel, masteryTierCount, masteryPathName } from '../logic/merge.js';
import { placeIcon } from '../perkIcons.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { drawGlossy, fitWidth, fitIcon } from './uiDraw.js';
import { perkIconKey } from './AbilityWindow.js';

const MASTERY_GOLD = 0xd9a21b;

/** Lay chips of these widths into rows: [{ x, y }] from (x, y), wrapping at `width`. */
function flow(widths, x, y, width, h, gap) {
  let cx = x, cy = y;
  return widths.map((w) => {
    if (cx > x && cx + w > x + width) { cx = x; cy += h + gap; }
    const at = { x: cx, y: cy };
    cx += Math.min(w, width) + gap;
    return at;
  });
}

/**
 * Short tags as pale pills that wrap across the panel: [{ text, ink }] (ink: the text's color, for "Ready" in green or
 * "Over the cap" in red).
 */
export function drawTags(scene, add, tags, x, y, width, { h = 24, size = 13, gap = 6 } = {}) {
  if (!tags.length) return y;
  const g = add(scene.add.graphics());
  const texts = tags.map((t) => add(scene.add.text(0, 0, t.text, bodyStyle(size, t.ink || COLORS.ink, { fontStyle: 'bold' })).setOrigin(0, 0.5)));
  texts.forEach((t) => fitWidth(t, width - 20));
  const at = flow(texts.map((t) => t.displayWidth + 20), x, y, width, h, gap);
  texts.forEach((t, i) => {
    const w = t.displayWidth + 20, { x: tx, y: ty } = at[i];
    g.fillStyle(0x000000, 0.12).fillRoundedRect(tx, ty + 2, w, h, h / 2);
    g.fillStyle(0xfffaf0, 1).fillRoundedRect(tx, ty, w, h, h / 2);
    g.lineStyle(1.5, COLORS.frame, 0.35).strokeRoundedRect(tx, ty, w, h, h / 2);
    t.setPosition(tx + 10, ty + h / 2);
  });
  return at[at.length - 1].y + h;
}

/**
 * A chip per perk path the building has researched, in its path's color: the path's name and an icon for each tier
 * it took. Paths with no tier get no chip. Returns y unchanged when there's none.
 */
export function drawPerkChips(scene, add, b, x, y, width, { h = 32, gap = 6, size = 14 } = {}) {
  const paths = pathKeysOf(b.type).map((p) => ({ p, tiers: pathTiers(b, p) })).filter((r) => r.tiers.length && ABILITIES[b.type]);
  if (!paths.length) return y;
  const icon = h - 8, step = icon + 2;
  const parts = paths.map(({ p, tiers }) => {
    const label = scene.add.text(0, 0, pathName(b.type, p), textStyle(size)).setOrigin(0, 0.5);
    fitWidth(label, Math.max(60, width - 24 - tiers.length * step));
    return { p, tiers, label, w: 12 + label.displayWidth + 8 + tiers.length * step + 6 };
  });
  const at = flow(parts.map((c) => c.w), x, y, width, h, gap);
  parts.forEach((c, i) => {
    const { x: cx, y: cy } = at[i], w = Math.min(c.w, width);
    const g = add(scene.add.graphics());
    drawGlossy(g, cx, cy, w, h, PATH_COLORS[c.p], { radius: 10, lip: 3, shadow: false });
    add(c.label.setPosition(cx + 12, cy + h / 2 - 1));
    let ix = cx + 12 + c.label.displayWidth + 8 + icon / 2;
    for (const t of c.tiers) {
      g.fillStyle(0x000000, 0.18).fillCircle(ix, cy + h / 2 - 1, icon / 2);
      placeIcon(scene, add, ix, cy + h / 2 - 1, perkIconKey(b.type, c.p, t), icon - 2, { color: 0xffffff });
      ix += step;
    }
  });
  return at[at.length - 1].y + h;
}

/**
 * A merged defense's Mastery in one chip row: a chip in its path's color (gold A, emerald B) with Mastery's icon, its
 * path and how many tiers it has, then a round slot per tier: the tier's icon once researched, empty before.
 */
export function drawMasteryChips(scene, add, gs, b, x, y, width, { h = 32, size = 14 } = {}) {
  const have = masteryLevel(gs, b.type), n = masteryTierCount(b.type);
  if (!n) return y;
  const pathB = have > 0 && b.masteryPath === 'b';
  const color = have ? (pathB ? MASTERY_BUTTONS.b : MASTERY_GOLD) : 0x8f8678;
  const g = add(scene.add.graphics());
  const slot = h - 4, step = slot + 4, slotsW = n * step;
  const name = have ? `Mastery ${pathB ? 'B' : 'A'} · ${masteryPathName(b.type, pathB ? 'b' : 'a')}` : 'Mastery';
  const label = add(scene.add.text(0, 0, `${name}  ${have}/${n}`, textStyle(size)).setOrigin(0, 0.5));
  const iconW = scene.textures.exists(MASTERY_ICON) ? h - 6 : 0;
  fitWidth(label, Math.max(60, width - slotsW - iconW - 30));
  const w = 10 + iconW + (iconW ? 6 : 0) + label.displayWidth + 12;
  drawGlossy(g, x, y, w, h, color, { radius: 10, lip: 3, shadow: false });
  if (iconW) add(fitIcon(scene.add.image(x + 10 + iconW / 2, y + h / 2 - 1, MASTERY_ICON), iconW));
  label.setPosition(x + 10 + iconW + (iconW ? 6 : 0), y + h / 2 - 1);
  let sx = x + w + 6 + slot / 2;
  for (let t = 1; t <= n; t++) {
    const done = t <= have, cy = y + h / 2;
    g.fillStyle(COLORS.frame, done ? 1 : 0.35).fillCircle(sx, cy, slot / 2);
    g.fillStyle(done ? color : 0xe9e1d2, 1).fillCircle(sx, cy, slot / 2 - 2);
    if (done) placeIcon(scene, add, sx, cy, perkIconKey(b.type, pathB ? 'n' : 'm', t), slot - 6, { color: 0xffffff });
    else add(scene.add.text(sx, cy, String(t), bodyStyle(13, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0.5));
    sx += step;
  }
  return y + h;
}
