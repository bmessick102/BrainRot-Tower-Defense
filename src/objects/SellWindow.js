// The "Sell this building?" window (v0.18, the Sell button on a capacity building: UIScene.onSell). Always asked first
// (design decision 22). Built from the Upgrade window's parts (PurchasePreview.js): the building on its grass tile, what
// selling gives back (50% of what it cost: src/logic/sell.js), the capacity it frees, that research stays with the type,
// and, when the refund would go past the storage, a red warning that the extra is lost if not spent before leaving.
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { currencyCost } from './CurrencyCost.js';
import { buildingPictureKey } from './BuildingView.js';
import { drawShowcaseTile } from './PurchasePreview.js';
import { addCapacityBadge, fitWidth } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { SFX } from '../assetKeys.js';
import { playSfx, playSfxCapped } from '../audio.js';
import { checkSell } from '../logic/sell.js';
import { buildingName, displayName, capacityGroupOf, buildingWeight, CAPACITY_NAMES } from '../logic/buildings.js';
import { hasAbilities } from '../logic/abilities.js';

const W = 720, H = 450;
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

export function openSellWindow(scene, gs, id, { onSold = null } = {}) {
  const b0 = gs.getBuilding(id);
  if (!b0) return null;
  const m = new Modal(scene, { width: W, height: H, title: `Sell ${displayName(b0)}?`, header: 56, onClose: () => scene.refreshInfo?.() });

  const sell = () => {
    const r = gs.sellBuilding(id);
    if (!r.ok) { playSfxCapped(scene, SFX.invalid, 1); draw(); return; }
    playSfx(scene, SFX.sell);
    m.destroy();
    onSold?.(r);
  };

  const draw = () => {
    if (!m.frame) return;
    const b = gs.getBuilding(id);
    if (!b) { m.close(); return; }
    const check = checkSell(gs, b);
    m.clear();
    const g = m.add(scene.add.graphics());
    // Left: the building on its tile, with the capacity it takes on its shield.
    const lx = m.x + 170, tileY = m.y + 250;
    drawShowcaseTile(scene, m, g, { cx: lx, tileY, hw: 112, picture: { key: buildingPictureKey(scene, b) }, box: [210, 150], topY: m.y + 70 });
    const group = capacityGroupOf(b.type);
    if (group) m.add(addCapacityBadge(scene, lx + 104, m.y + 96, 40, group, buildingWeight(b)));
    fitWidth(m.add(scene.add.text(lx, m.y + 322, `Level ${b.level}${b.merged ? ' · Merged' : ''}`, textStyle(20)).setOrigin(0.5)), 280);

    // Right: what comes back, and what selling means.
    const rx = m.x + 340, rw = W - 340 - 30;
    let y = m.y + 84;
    m.add(scene.add.text(rx, y, 'You get back:', bodyStyle(18, COLORS.inkDim, { fontStyle: 'bold' })));
    y += 30;
    const costs = [{ currency: 'gold', amount: check.refund.gold }, ...(check.refund.rp ? [{ currency: 'rp', amount: check.refund.rp }] : [])];
    m.add(currencyCost(scene, costs, textStyle(26, COLORS.text, { stroke: '#2a1a08', strokeThickness: 5 }), '', 30).setPosition(rx, y + 16));
    y += 52;
    const free = !check.refund.gold && !check.refund.rp; // (the skip-tutorial starter base came free)
    const lines = [
      [free ? 'It came free, so nothing comes back.' : `Half of what it cost${b.merged ? ' (both copies and the merge)' : ''}.`, COLORS.ink],
      ...(group ? [[`Frees ${buildingWeight(b)} ${CAPACITY_NAMES[group]}.`, COLORS.ink]] : []),
      ...(hasAbilities(b.type) ? [[`Research${b.merged ? ', Mastery' : ''} and Overdrive stay with the ${buildingName(b.type)} type.`, COLORS.inkDim]] : [])
    ];
    // Past the storage: the extra can be spent now, but a reload trims it (save.js), so say so.
    const over = [check.over.gold > 0 && `${fmt(check.over.gold)} Bitcoin`, check.over.rp > 0 && `${fmt(check.over.rp)} Shakes`].filter(Boolean);
    if (over.length) {
      const one = over.length === 1 && check.over.gold > 0; // ("Bitcoin goes ... it's", "Shakes go ... they're")
      lines.push([`${over.join(' and ')} ${one ? 'goes' : 'go'} past your storage: spend ${one ? 'it' : 'them'} before you leave, or ${one ? "it's" : "they're"} lost.`, COLORS.inkBad]);
    }
    for (const [text, color] of lines) {
      const t = m.add(scene.add.text(rx, y, text, bodyStyle(17, color, { wordWrap: { width: rw }, lineSpacing: 2, fontStyle: color === COLORS.inkBad ? 'bold' : 'normal' })));
      y += t.height + 8;
    }
    if (!check.ok) m.add(scene.add.text(rx, y + 4, `${check.reason}.`, bodyStyle(17, COLORS.inkBad, { fontStyle: 'bold', wordWrap: { width: rw } })));

    // Sell (red) / Cancel.
    const by = m.y + H - 50;
    m.add(new Button(scene, m.cx - 120, by, 210, 58, 'Sell', sell, { color: COLORS.buttonDanger, fontSize: 23, invalidFeedback: true })).setEnabled(check.ok);
    m.add(new Button(scene, m.cx + 120, by, 210, 58, 'Cancel', () => m.close(), { color: COLORS.buttonDark, fontSize: 23 }));
  };

  draw();
  for (const event of ['goldChanged', 'researchPointsChanged', 'waveStarted', 'gameOver', 'buildingDestroyed', 'buildingUpgraded']) gs.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { gs.offContext(m); destroy(); };
  return m;
}
