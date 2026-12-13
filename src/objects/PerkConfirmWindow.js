// The "Research <perk>?" window (v0.18, Brady: the RV Lab confirms like the Upgrade window). The RV Lab's Research
// button opens it for a path tier or a Mastery tier. Laid out from the Upgrade window's parts (PurchasePreview.js): the
// building on its grass tile with its name, the perk's medallion at the tile's top right (its icon, or the path's letter
// until Brady's icon exists), and the yellow tag (tiers researched, "1 -> 2"). On the right: what the perk does, then
// the building's stat bars (src/logic/perkStats.js: its category's standard stats, now and with the perk, out of the
// whole path, and the perk's own number; Mastery on the merged building). Under them, number rows (the path, the
// tier, which buildings get it, the path lock), and the Research button with its price. When it
// can't be researched the button is grey and the red "Note!" band says why. The X closes it.
import { Modal } from './Modal.js';
import { buildingPictureKey, buildingTextureKey, showcaseFooting } from './BuildingView.js';
import { drawShowcase, drawStatBars, drawFacts, drawPurchaseFooter, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { statIconFor } from './UpgradeWindow.js';
import { markShort } from './CurrencyCost.js';
import { fitIcon } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { SFX, MASTERY_ICON } from '../assetKeys.js';
import { playSfxCapped } from '../audio.js';
import { PATH_COLORS, MASTERY_BUTTONS } from '../abilityConfig.js';
import { tierCountOf, tierInfo, pathName, labPicks, checkResearch, lockedPath } from '../logic/abilities.js';
import { masteryTier, masteryTierCount, masteryLevel, masteryPathOf, masteryPathName, checkMastery, masteryPrice } from '../logic/merge.js';
import { buildingName, mergeConfig } from '../logic/buildings.js';
import { perkBars, masteryBars, trimBars } from '../logic/perkStats.js';
import { placeIcon, iconTexture, hasPerkArt } from '../perkIcons.js';

const MASTERY_GOLD = MASTERY_BUTTONS.a, MASTERY_B = MASTERY_BUTTONS.b; // (v0.19: Mastery Path A gold, Path B emerald; abilityConfig.js)
const BARS_BOTTOM = 404; // the bars stay above the number rows (drawFacts at 410)
const BAR_STEP = 54, BAR_STEP_MIN = 38; // closer together when there are many (a Fuel Station has 6)
const REDRAW_ON = ['researchPointsChanged', 'goldChanged', 'waveStarted', 'waveCleared', 'gameOver', 'abilityResearched',
  'masteryResearched', 'masteryRespecced', 'abilityRespecced', 'buildingPlaced', 'buildingSold', 'buildingsMerged', 'buildingUpgraded', 'buildingDestroyed'];
/**
 * The type's building the numbers are shown for: its highest level one (a stand-in at Level 1 when none is built);
 * for Mastery its highest merged one first.
 */
function sampleOf(gs, type, merged = false) {
  const own = gs.buildings.filter((b) => b.type === type && !b.destroyed && (!merged || b.merged));
  const top = own.reduce((best, b) => (!best || b.level > best.level ? b : best), null);
  return top || (merged ? sampleOf(gs, type) : null);
}

/**
 * Open the confirm window for a perk: `pick` is { path, tier } or { mastery: true, path, tier } (v0.19: Mastery path 'a' | 'b'). `onDone(pick)` runs after it's
 * researched (the RV Lab moves on to the next tier). Returns the Modal.
 */
export function openPerkConfirm(scene, gs, type, pick, { onDone = null } = {}) {
  const mastery = !!pick.mastery, tier = pick.tier, path = pick.path || (mastery ? 'a' : undefined);
  const info = mastery ? masteryTier(type, tier, path) : tierInfo(type, path, tier);
  const m = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title: `Research ${info.name}?` });

  const check = () => (mastery ? checkMastery(gs, type, tier, path) : checkResearch(gs, type, path, tier));
  const costsOf = (c) => {
    if (mastery) { const p = masteryPrice(gs, type, tier); return [{ currency: 'gold', amount: p.goldCost }, ...(p.cost > 0 ? [{ currency: 'rp', amount: p.cost }] : [])]; }
    return c.cost > 0 ? [{ currency: 'rp', amount: c.cost }] : [];
  };
  // Done already (researched elsewhere, or by this window): nothing left to confirm.
  const owned = () => (mastery ? masteryLevel(gs, type) >= tier && masteryPathOf(gs, type) === path : labPicks(gs, type).length >= tier && labPicks(gs, type)[tier - 1] === path);

  const confirm = () => {
    const ok = check().ok && (mastery ? gs.researchMastery(type, tier, path) : gs.researchAbility(type, path, tier)).ok;
    if (!ok) { playSfxCapped(scene, SFX.invalid, 1); draw(); return; }
    m.close();
    onDone?.(pick);
  };

  const draw = () => {
    if (!m.frame) return;
    if (owned()) { m.close(); return; }
    m.clear();
    const g = m.add(scene.add.graphics());
    const sample = sampleOf(gs, type);
    const level = sample ? sample.level : 1;
    const count = labPicks(gs, type).length, have = mastery ? masteryLevel(gs, type) : count;
    // Left: the building on its tile, and the tag with the tiers researched before and after.
    drawShowcase(scene, m, g, {
      name: buildingName(type),
      picture: { key: sample ? buildingPictureKey(scene, sample) : buildingTextureKey(scene, type, 1), footing: sample?.merged ? null : showcaseFooting(type, level) },
      tag: mastery ? { small: `Mastery ${path.toUpperCase()} · tiers`, big: `${have} → ${tier}` } : { small: `Path ${path.toUpperCase()} · tiers`, big: `${count} → ${count + 1}` }
    });
    // The perk's medallion at the tile's top right: its icon, or until it exists the path's letter (Mastery's icon).
    const mx = m.x + 296, my = m.y + 150, r = 36;
    const color = mastery ? (path === 'b' ? MASTERY_B : MASTERY_GOLD) : PATH_COLORS[path];
    const mg = m.add(scene.add.graphics());
    mg.fillStyle(0x000000, 0.25).fillCircle(mx + 1, my + 3, r + 3);
    mg.fillStyle(COLORS.frame, 1).fillCircle(mx, my, r + 1);
    mg.fillStyle(color, 1).fillCircle(mx, my, r - 1);
    mg.fillStyle(0xfffaf0, 1).fillCircle(mx, my, r - 6);
    const iconKey = `ui_perk_${type}_${mastery ? (path === 'b' ? 'n' : 'm') : path}${tier}`; // (Mastery B: ui_perk_<type>_n<tier>)
    if (iconTexture(scene, iconKey) || hasPerkArt(iconKey)) placeIcon(scene, (o) => m.add(o), mx, my, iconKey, (r - 7.5) * 2, { color }); // (fades in if its sheet is still loading)
    else if (mastery && scene.textures.exists(MASTERY_ICON)) m.add(fitIcon(scene.add.image(mx, my, MASTERY_ICON), (r - 6) * 1.6));
    else m.add(scene.add.text(mx, my, mastery ? '★' : path.toUpperCase(), textStyle(30)).setOrigin(0.5));

    // Right: what it does, then the numbers it changes.
    const desc = m.add(scene.add.text(m.x + 370, m.y + 92, info.desc, bodyStyle(20, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: PREVIEW_W - 370 - 34 }, lineSpacing: 4 })));
    if (desc.height > 120) desc.setFontSize(17);
    // The bars (v0.18, Brady): the building's standard stats for its category with the perk's gain in green, then the
    // perk's own number (perkStats.js). Mastery: measured on the merged building.
    const c = check(), costs = costsOf(c);
    const stand = { type, level: 1, picks: [] };
    const top = 92 + desc.height + 24, avail = BARS_BOTTOM - top;
    // Too many for the room: a stat this perk doesn't change goes first, from the end (never the first).
    const bars = trimBars(mastery ? masteryBars(gs, sampleOf(gs, type, true) || stand, tier, path) : perkBars(gs, sample || stand, path),
      Math.floor(avail / BAR_STEP_MIN)).map((r) => ({ ...r, icon: r.label === 'Damage taken' ? 'hp' : statIconFor(r.label, type) }));
    drawStatBars(scene, m, g, bars, { y: top, step: Math.max(BAR_STEP_MIN, Math.min(BAR_STEP, Math.floor(avail / Math.max(1, bars.length)))) });

    // Under them: the numbers.
    const name = buildingName(type);
    const facts = [];
    if (mastery) {
      const M = mergeConfig(type), n = gs.buildings.filter((b) => b.type === type && b.merged).length;
      facts.push({ label: 'Path', value: `Mastery ${path.toUpperCase()} · ${masteryPathName(type, path)}` });
      facts.push({ label: 'Tier', value: `${tier} of ${masteryTierCount(type)}` });
      facts.push({ label: 'Goes onto', value: n ? `${n} ${M.name}${n > 1 ? 's' : ''} now, and every one you merge` : `Every ${M.name} you merge` });
      if (!masteryPathOf(gs, type)) facts.push({ label: 'Path lock', value: `Your ${M.name} takes Mastery ${path.toUpperCase()}` });
    } else {
      const n = gs.buildings.filter((b) => b.type === type).length;
      facts.push({ label: 'Path', value: `${path.toUpperCase()} · ${pathName(type, path)}` });
      facts.push({ label: 'Tier', value: `${tier} of ${tierCountOf(type, path)}` });
      facts.push({ label: 'Goes onto', value: n ? `${n} ${name}${n > 1 ? 's' : ''} now, and every one you build` : `Every ${name} you build` });
      if (!lockedPath(gs, type)) facts.push({ label: 'Path lock', value: `Every ${name} takes Path ${path.toUpperCase()}` });
    }
    drawFacts(scene, m, g, facts, 410);

    drawPurchaseFooter(scene, m, g, {
      costs: markShort(gs, costs).costs, label: costs.length ? 'Research' : 'Research (free)',
      notes: c.ok ? [] : [`${c.reason}.`], onConfirm: confirm
    });
  };

  draw();
  for (const event of REDRAW_ON) gs.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { gs.offContext(m); destroy(); };
  return m;
}
