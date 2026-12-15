// The "Sell this building?" window (v0.18, the Sell button on a capacity building: UIScene.onSell). Always asked first
// (design decision 22). Laid out like the Upgrade window (Brady: the same look), from the same parts
// (PurchasePreview.js): the building on its grass tile with its name and a yellow "Level" tag, bars for what selling
// changes (your Bitcoin and Shakes with the refund, the capacity used going down), number rows under them (Brady:
// "Amount returned: 50%", what comes back of what was paid, the capacity freed, the research the type keeps, and in
// red what would go past the storage and be lost if not spent before leaving), and the red Sell button with the
// refund on it. When it can't be sold, the button is grey and the red "Note!" band says why. The X closes it.
import { Modal } from './Modal.js';
import { buildingPictureKey, showcaseFooting } from './BuildingView.js';
import { drawShowcase, drawStatBars, drawFacts, drawPurchaseFooter, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { addCapacityBadge } from './uiDraw.js';
import { COLORS } from '../theme.js';
import { SFX } from '../assetKeys.js';
import { playSfx, playSfxCapped } from '../audio.js';
import { checkSell, paidFor, SELL_SHARE } from '../logic/sell.js';
import { getCapacity } from '../logic/economy.js';
import { rpCap } from '../logic/researchPoints.js';
import { buildingName, displayName, capacityGroupOf, buildingWeight, capacityFor, capacityFree, getTownHall, CAPACITY_NAMES } from '../logic/buildings.js';
import { hasAbilities } from '../logic/abilities.js';

const fmt = (n) => Math.floor(n).toLocaleString('en-US');

export function openSellWindow(scene, gs, id, { onSold = null } = {}) {
  const b0 = gs.getBuilding(id);
  if (!b0) return null;
  const m = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title: `Sell ${displayName(b0)}?`, onClose: () => scene.refreshInfo?.() });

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
    const check = checkSell(gs, b), { refund } = check;
    const group = capacityGroupOf(b.type), weight = buildingWeight(b);
    m.clear();
    const g = m.add(scene.add.graphics());

    // Left: the building on its tile, its name and level, with the capacity it takes on its shield (top right).
    drawShowcase(scene, m, g, {
      name: buildingName(b.type),
      picture: { key: buildingPictureKey(scene, b), level: b.level, footing: b.merged ? null : showcaseFooting(b.type, b.level) },
      tag: { small: b.merged ? 'Merged · Level' : 'Level', big: String(b.level) }
    });
    if (group) m.add(addCapacityBadge(scene, m.x + 302, m.y + 140, 46, group, weight));

    // Right: what selling changes, as bars (the refund as the gain).
    const bars = [{ label: 'Bitcoin', icon: 'coin', value: Math.floor(gs.gold), next: Math.floor(gs.gold) + refund.gold, max: getCapacity(gs) }];
    if (refund.rp) {
      const rp = Math.floor(gs.researchPoints || 0);
      bars.push({ label: 'Shakes', icon: 'shake', value: rp, next: rp + refund.rp, max: rpCap(gs) });
    }
    if (group) { // the capacity used, going down by its weight (the drop in green)
      const cap = capacityFor(group, getTownHall(gs)?.level || 0), used = cap - capacityFree(gs, group);
      bars.push({ label: `${CAPACITY_NAMES[group]} used`, icon: `capacity_${group}`, value: used, next: used - weight, max: cap, lowerIsBetter: true });
    }
    drawStatBars(scene, m, g, bars);

    // Under them: the numbers (Brady, v0.18: "Amount returned: 50%").
    const paid = paidFor(b);
    const money = (o) => [o.gold || !o.rp ? `${fmt(o.gold)} Bitcoin` : '', o.rp ? `${fmt(o.rp)} Shakes` : ''].filter(Boolean).join(' + ');
    const facts = [
      { label: 'Amount returned', value: `${Math.round(SELL_SHARE * 100)}%` },
      { label: 'You get back', value: !paid.gold && !paid.rp ? '0 Bitcoin: it came free' // (the skip-tutorial starter village)
        : `${money(refund)} of ${money(paid)} paid${b.merged ? ' (both copies and the merge)' : ''}` }
    ];
    if (group) facts.push({ label: `${CAPACITY_NAMES[group]} freed`, value: String(weight) });
    if (hasAbilities(b.type)) {
      const perks = (gs.research?.[b.type] || []).filter(Boolean).length, mastery = gs.mastery?.[b.type] || 0, od = gs.overdrive?.[b.type] || 0;
      const kept = [`${perks} perk${perks === 1 ? '' : 's'}`, mastery && `Mastery ${mastery}`, od && `Overdrive ${od}`].filter(Boolean).join(' · ');
      facts.push({ label: `Kept by the ${buildingName(b.type)} type`, value: kept });
    }
    // Past the storage: the extra can be spent now, but a reload trims it (save.js), so say so.
    if (check.over.gold > 0 || check.over.rp > 0) {
      facts.push({ label: 'Lost unless spent before you leave', value: money(check.over), ink: COLORS.inkBad });
    }
    drawFacts(scene, m, g, facts, 410, facts.length > 4 ? { rowH: 28, size: 17 } : {});

    // The red Sell button with the refund on it; grey with the red "Note!" band when it can't be sold now.
    drawPurchaseFooter(scene, m, g, {
      costs: [{ currency: 'gold', amount: refund.gold }, ...(refund.rp ? [{ currency: 'rp', amount: refund.rp }] : [])],
      label: 'Sell', notes: check.ok ? [] : [`${check.reason}.`], onConfirm: sell, color: COLORS.buttonDanger
    });
  };

  draw();
  for (const event of ['goldChanged', 'researchPointsChanged', 'waveStarted', 'waveCleared', 'gameOver', 'buildingDestroyed', 'buildingUpgraded', 'buildingPlaced', 'buildingSold']) gs.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { gs.offContext(m); destroy(); };
  return m;
}
