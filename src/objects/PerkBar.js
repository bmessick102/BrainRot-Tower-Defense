// v0.24 (Brady: "more like our current RV Lab, bigger and clearer"): the building panel's perk bar, in the Stats tab.
// A small copy of the RV Lab's rows: a label block in the path's color (its letter, name and "3 / 5 on"), then a node
// per tier (the tier's icon in a ring of the path's color, its number badge, a green tick while it works on this
// building) with a status chip under it (StatusChip.js): "On", "Lv 7" (researched, this building's level too low),
// or nothing yet. A merged building gets a gold Mastery row the same way. Tapping a node shows its name and what it
// does; tapping the label block opens the RV Lab on this type. Sizes follow the panel's room (`nodeD`).
import { PATH_COLORS, MASTERY_COLORS, perkLevelFor, maxTierOf } from '../abilityConfig.js';
import { pathKeysOf, pathName, labPicks, tierInfo, tierCountOf } from '../logic/abilities.js';
import { masteryLevel, masteryTierCount, masteryTier, masteryPathName, checkMastery } from '../logic/merge.js';
import { placeIcon } from '../perkIcons.js';
import { perkIconKey } from './AbilityWindow.js';
import { addStatusChip } from './StatusChip.js';
import { drawHeaderBand, drawCard, fitWidth } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle, mix, shade } from '../theme.js';
import { playClick } from '../audio.js';

const LABEL_W = 86, CHIP_H = 20;

/** One row: the label block and the nodes. `tiers` [{ icon, state: 'on'|'waits'|'off', chip, name, desc }]. */
function drawRow(scene, add, x, y, w, { color, letter, title, count, tiers, nodeD, onLabel, onTip }) {
  const rowH = nodeD + CHIP_H + 12;
  const g = add(scene.add.graphics());
  drawCard(g, x, y, w, rowH, { radius: 10, face: mix(0xfffaf0, color, 0.08) });
  // The label block: the path's color, its letter, name and how many tiers work here.
  drawHeaderBand(g, x + 4, y + 4, LABEL_W, rowH - 8, shade(color, 0.85));
  add(scene.add.text(x + 4 + LABEL_W / 2, y + 6, letter, textStyle(Math.round(nodeD * 0.5))).setOrigin(0.5, 0));
  const name = add(scene.add.text(x + 4 + LABEL_W / 2, y + rowH / 2 + 3, title, textStyle(11.5)).setOrigin(0.5));
  fitWidth(name, LABEL_W - 8);
  add(scene.add.text(x + 4 + LABEL_W / 2, y + rowH - 10, count, textStyle(12, '#fff6d8')).setOrigin(0.5, 1));
  const zone = add(scene.add.zone(x + 4, y + 4, LABEL_W, rowH - 8).setOrigin(0).setInteractive({ useHandCursor: true }));
  zone.on('pointerdown', () => { playClick(scene); onLabel(); });
  // The nodes, joined by a line in the path's color as far as they work.
  const left = x + LABEL_W + 14, slot = (w - (left - x) - 6) / tiers.length, cy = y + 6 + nodeD / 2, r = nodeD / 2;
  const cxOf = (i) => left + slot * i + slot / 2;
  for (let i = 0; i < tiers.length - 1; i++) {
    const on = tiers[i + 1].state === 'on';
    g.lineStyle(5, COLORS.frame, 0.28).lineBetween(cxOf(i), cy, cxOf(i + 1), cy);
    g.lineStyle(3, on ? color : 0xc9c0ae, 1).lineBetween(cxOf(i), cy, cxOf(i + 1), cy);
  }
  tiers.forEach((t, i) => {
    const cx = cxOf(i), on = t.state === 'on', waits = t.state === 'waits';
    g.fillStyle(0x000000, 0.22).fillCircle(cx + 1, cy + 2, r + 2);
    g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, r + 1);
    g.fillStyle(on ? color : waits ? mix(color, 0xb9b1a2, 0.4) : mix(color, 0xcfc6b3, 0.75), 1).fillCircle(cx, cy, r - 1);
    g.fillStyle(on ? mix(0xfff6dc, color, 0.3) : 0xebe4d5, 1).fillCircle(cx, cy, r - 4);
    g.fillStyle(0xffffff, 0.3).fillEllipse(cx, cy - r * 0.45, r * 1.1, r * 0.45);
    if (t.icon) placeIcon(scene, add, cx, cy, t.icon, (r - 5) * 2, { alpha: on ? 1 : waits ? 0.7 : 0.4, color });
    // The tier number (top left) and a green tick while it works here (top right), like the RV Lab's nodes.
    const br = Math.max(8, Math.round(r * 0.36)), bx = cx - r * 0.74, by = cy - r * 0.74;
    g.fillStyle(COLORS.frame, 1).fillCircle(bx, by, br + 1.5);
    g.fillStyle(on || waits ? shade(color, 0.85) : 0x8f887a, 1).fillCircle(bx, by, br);
    add(scene.add.text(bx, by, String(i + 1), textStyle(Math.round(br * 1.3))).setOrigin(0.5));
    if (on) {
      g.fillStyle(COLORS.frame, 1).fillCircle(cx + r * 0.74, by, br + 1.5);
      g.fillStyle(0x4caf50, 1).fillCircle(cx + r * 0.74, by, br);
      add(scene.add.text(cx + r * 0.74, by, '✔', textStyle(Math.round(br * 1.2))).setOrigin(0.5));
    }
    if (t.chip) addStatusChip(scene, add, cx, y + 6 + nodeD + 4 + CHIP_H / 2, slot - 4, { ...t.chip, h: CHIP_H, size: 11.5, color });
    const z = add(scene.add.zone(cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4).setOrigin(0).setInteractive({ useHandCursor: true }));
    z.on('pointerdown', () => { playClick(scene); onTip(t, cx, cy - r); });
  });
  return y + rowH;
}

/**
 * The perk bar for building `b` at (x, y), `w` wide: its perk path row, and a merged building's Mastery row. Returns the
 * y below it. `onOpenLab` opens the RV Lab on its type; `onTip(tier, x, y)` shows a tier's name and text.
 */
export function drawPerkBar(scene, add, gs, b, x, y, w, { nodeD = 44, onOpenLab = () => {}, onTip = () => {} } = {}) {
  const type = b.type;
  if (!maxTierOf(type)) return y;
  const research = labPicks(gs, type), path = research[0] || null, on = (b.picks || []).length;
  if (!path) {
    // No perk yet: one short row that says so (it opens the RV Lab).
    const g = add(scene.add.graphics());
    drawCard(g, x, y, w, 38, { radius: 10 });
    add(scene.add.text(x + 14, y + 19, 'No perks yet', textStyle(15)).setOrigin(0, 0.5));
    add(scene.add.text(x + w - 14, y + 19, 'Open the RV Lab to pick a path', bodyStyle(13, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(1, 0.5));
    const z = add(scene.add.zone(x, y, w, 38).setOrigin(0).setInteractive({ useHandCursor: true }));
    z.on('pointerdown', () => { playClick(scene); onOpenLab(false); });
    y += 44;
  } else {
    const n = tierCountOf(type, path), color = PATH_COLORS[path];
    const tiers = [];
    for (let t = 1; t <= n; t++) {
      const info = tierInfo(type, path, t), lv = perkLevelFor(type, t);
      const state = t <= on ? 'on' : t <= research.length ? 'waits' : 'off';
      const chip = state === 'on' ? { tone: 'owned', text: 'On' } : state === 'waits' ? { tone: 'locked', text: `Lv ${lv}` } : null;
      tiers.push({ icon: perkIconKey(type, path, t), state, chip, name: info.name, desc: info.desc,
        why: state === 'waits' ? `Turns on at Level ${lv}.` : state === 'off' ? 'Not researched yet.' : '' });
    }
    y = drawRow(scene, add, x, y, w, { color, letter: path.toUpperCase(), title: pathName(type, path), count: `${on} / ${n} on`, tiers, nodeD,
      onLabel: () => onOpenLab(false), onTip }) + 6;
  }
  if (b.merged && masteryTierCount(type)) {
    const have = masteryLevel(gs, type), n = masteryTierCount(type), pathB = have > 0 && b.masteryPath === 'b';
    const mp = pathB ? 'b' : 'a', color = MASTERY_COLORS[mp];
    const tiers = [];
    for (let t = 1; t <= n; t++) {
      const info = masteryTier(type, t, mp), owned = t <= have;
      const c = !owned && t === have + 1 ? checkMastery(gs, type, t, mp) : null;
      const chip = owned ? { tone: 'owned', text: 'On' }
        : c && c.labLock ? { tone: 'locked', text: c.reason.replace(/^Needs RV Lab level /, 'RV Lab ') }
          : c && c.needsPath ? { tone: 'locked', text: 'Path first' }
            : c ? { tone: 'note', text: 'Ready' } : null;
      tiers.push({ icon: perkIconKey(type, pathB ? 'n' : 'm', t), state: owned ? 'on' : c ? 'waits' : 'off', chip, name: info.name, desc: info.desc,
        why: owned ? '' : c ? `${c.reason}.` : 'Not researched yet.' });
    }
    y = drawRow(scene, add, x, y, w, { color, letter: '★', title: have ? masteryPathName(type, mp) : 'Mastery', count: `${have} / ${n}`, tiers, nodeD,
      onLabel: () => onOpenLab(true), onTip }) + 6;
  }
  return y;
}
