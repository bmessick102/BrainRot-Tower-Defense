// The "Research <perk>?" window (v0.18, Brady: the RV Lab confirms like the Upgrade window). The RV Lab's Research
// button opens it for a path tier or a Mastery tier. Laid out from the Upgrade window's parts (PurchasePreview.js): the
// building on its grass tile with its name, the perk's medallion at the tile's top right (its icon, or the path's letter
// until Brady's icon exists), and the yellow tag (tiers researched, "1 -> 2"). On the right: what the perk does, then
// bars for the numbers it changes on the building (hit points, damage, range, attack speed, production), worked out
// with the game's own stat functions before and after the perk, out of the whole path, then the tiers along the path
// and your Shakes (and Bitcoin) after paying. Under them, number rows (the path, the tier, which buildings get it, the
// path lock), and the Research button with its price. When it
// can't be researched the button is grey and the red "Note!" band says why. The X closes it.
import { Modal } from './Modal.js';
import { buildingPictureKey, buildingTextureKey, showcaseFooting } from './BuildingView.js';
import { drawShowcase, drawStatBars, drawFacts, drawPurchaseFooter, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { statIconFor } from './UpgradeWindow.js';
import { markShort } from './CurrencyCost.js';
import { fitIcon } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { SFX } from '../assetKeys.js';
import { playSfxCapped } from '../audio.js';
import { PATH_COLORS } from '../abilityConfig.js';
import { MAX_TIER, tierInfo, pathName, labPicks, checkResearch, lockedPath, towerRange, towerFireInterval, towerDamageMult, abilityFx } from '../logic/abilities.js';
import { masteryTier, masteryTierCount, masteryLevel, checkMastery, masteryPrice } from '../logic/merge.js';
import { buildingName, isDefense, levelStats, maxHp, mergeConfig, HERO_TYPES } from '../logic/buildings.js';
import { heroStatsFor } from '../logic/heroes.js';
import { mineProduction, getCapacity } from '../logic/economy.js';
import { rpCap } from '../logic/researchPoints.js';
import { collectorProduction } from '../logic/shakes.js';

const MASTERY_GOLD = 0xd9a21b;
const BARS_BOTTOM = 404; // the bars stay above the number rows (drawFacts at 410)
const BAR_STEP = 54;
const REDRAW_ON = ['researchPointsChanged', 'goldChanged', 'waveStarted', 'waveCleared', 'gameOver', 'abilityResearched',
  'masteryResearched', 'abilityRespecced', 'buildingPlaced', 'buildingSold', 'buildingsMerged', 'buildingUpgraded', 'buildingDestroyed'];
const whole = (v) => Math.round(v).toLocaleString('en-US');

/** The type's building the numbers are shown for: its highest level one (a stand-in at Level 1 when none is built). */
function sampleOf(gs, type) {
  const own = gs.buildings.filter((b) => b.type === type && !b.destroyed);
  return own.reduce((top, b) => (!top || b.level > top.level ? b : top), null);
}

/**
 * Bars for the building numbers a path tier changes: each measured on `sample` with the type's picks now, with this
 * tier added, and with the whole path (the bar's full length). Only the rows the tier changes ("Damage taken" for an
 * armor perk shows the drop in green).
 */
export function perkStatRows(gs, sample, path) {
  const type = sample.type, hero = HERO_TYPES.includes(type), defense = isDefense(type);
  const picks = labPicks(gs, type);
  const at = (p) => ({ ...sample, picks: p });
  const before = at([...picks]), after = at([...picks, path]), full = at(Array(MAX_TIER).fill(path));
  const measures = [
    ['Hit points', (t) => (hero ? heroStatsFor(t).maxHp : maxHp(t)), '', whole],
    ['Damage', (t) => (hero ? heroStatsFor(t).damage : defense ? levelStats(type, t.level).damage * towerDamageMult(t) : NaN), '', whole],
    ['Attack range', (t) => (hero ? heroStatsFor(t).attackRange : defense ? towerRange(t) : NaN), ' tiles'],
    ['Attack speed', (t) => 1 / (hero ? heroStatsFor(t).attackInterval : defense ? towerFireInterval(t) : NaN), ' / s'],
    ['Damage taken', (t) => (hero ? 1 - (heroStatsFor(t).armor || 0) : 1 - (abilityFx(t).armor || 0)) * 100, '%', null, true],
    ['Bitcoin production', (t) => (type === 'mine' ? mineProduction(gs, t) : NaN)],
    ['Production', (t) => (type === 'shakeCollector' ? collectorProduction(t, gs) : NaN)]
  ];
  const rows = [];
  for (const [label, measure, unit = '', fmt, lowerIsBetter = false] of measures) {
    let value, next, max;
    try { value = measure(before); next = measure(after); max = measure(full); } catch { continue; }
    if (![value, next].every(Number.isFinite) || Math.abs(next - value) < 1e-6) continue;
    const r2 = (v) => Math.round(v * 100) / 100;
    rows.push({ label, icon: label === 'Damage taken' ? 'hp' : statIconFor(label, type), value: r2(value), next: r2(next),
      max: Number.isFinite(max) ? r2(max) : r2(next), unit, fmt: fmt || undefined, lowerIsBetter });
  }
  return rows;
}

/**
 * Open the confirm window for a perk: `pick` is { path, tier } or { mastery: true, tier }. `onDone(pick)` runs after it's
 * researched (the RV Lab moves on to the next tier). Returns the Modal.
 */
export function openPerkConfirm(scene, gs, type, pick, { onDone = null } = {}) {
  const mastery = !!pick.mastery, tier = pick.tier, path = pick.path;
  const info = mastery ? masteryTier(type, tier) : tierInfo(type, path, tier);
  const m = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title: `Research ${info.name}?` });

  const check = () => (mastery ? checkMastery(gs, type, tier) : checkResearch(gs, type, path, tier));
  const costsOf = (c) => {
    if (mastery) { const p = masteryPrice(gs, type, tier); return [{ currency: 'gold', amount: p.goldCost }, ...(p.cost > 0 ? [{ currency: 'rp', amount: p.cost }] : [])]; }
    return c.cost > 0 ? [{ currency: 'rp', amount: c.cost }] : [];
  };
  // Done already (researched elsewhere, or by this window): nothing left to confirm.
  const owned = () => (mastery ? masteryLevel(gs, type) >= tier : labPicks(gs, type).length >= tier && labPicks(gs, type)[tier - 1] === path);

  const confirm = () => {
    const ok = check().ok && (mastery ? gs.researchMastery(type, tier) : gs.researchAbility(type, path, tier)).ok;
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
      tag: mastery ? { small: 'Mastery', big: `${have} → ${tier}` } : { small: `Path ${path.toUpperCase()} · tiers`, big: `${count} → ${count + 1}` }
    });
    // The perk's medallion at the tile's top right: its icon, or the path's letter (★ for Mastery) until it exists.
    const mx = m.x + 296, my = m.y + 150, r = 36;
    const color = mastery ? MASTERY_GOLD : PATH_COLORS[path];
    const mg = m.add(scene.add.graphics());
    mg.fillStyle(0x000000, 0.25).fillCircle(mx + 1, my + 3, r + 3);
    mg.fillStyle(COLORS.frame, 1).fillCircle(mx, my, r + 1);
    mg.fillStyle(color, 1).fillCircle(mx, my, r - 1);
    mg.fillStyle(0xfffaf0, 1).fillCircle(mx, my, r - 6);
    const iconKey = `ui_perk_${type}_${mastery ? 'm' : path}${tier}`;
    if (scene.textures.exists(iconKey)) m.add(fitIcon(scene.add.image(mx, my, iconKey), (r - 6) * 1.6));
    else m.add(scene.add.text(mx, my, mastery ? '★' : path.toUpperCase(), textStyle(30)).setOrigin(0.5));

    // Right: what it does, then the numbers it changes.
    const desc = m.add(scene.add.text(m.x + 370, m.y + 92, info.desc, bodyStyle(20, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: PREVIEW_W - 370 - 34 }, lineSpacing: 4 })));
    if (desc.height > 120) desc.setFontSize(17);
    // The bars: what it changes on the building (Mastery: what it does says it), the tiers along the path, then what
    // paying leaves you (Bitcoin for Mastery, Shakes).
    const c = check(), costs = costsOf(c);
    const bars = mastery ? [] : perkStatRows(gs, sample || { type, level: 1, picks: [] }, path);
    bars.push(mastery ? { label: 'Mastery tiers', icon: 'star', value: have, next: tier, max: masteryTierCount(type) }
      : { label: `Path ${path.toUpperCase()} tiers`, icon: 'star', value: count, next: count + 1, max: MAX_TIER });
    for (const cost of costs) {
      const rp = cost.currency === 'rp', have$ = Math.floor(rp ? gs.researchPoints || 0 : gs.gold);
      bars.push({ label: rp ? 'Shakes' : 'Bitcoin', icon: rp ? 'shake' : 'coin', value: have$, next: Math.max(0, have$ - cost.amount), max: rp ? rpCap(gs) : getCapacity(gs) });
    }
    const top = 92 + desc.height + 24, room = Math.max(1, Math.floor((BARS_BOTTOM - top) / BAR_STEP));
    // (Too many for the room: the costs stay, the stat rows go first from the end.)
    while (bars.length > room) bars.splice(Math.max(0, bars.length - costs.length - 2), 1);
    drawStatBars(scene, m, g, bars, { y: top });

    // Under them: the numbers.
    const name = buildingName(type);
    const facts = [];
    if (mastery) {
      const M = mergeConfig(type), n = gs.buildings.filter((b) => b.type === type && b.merged).length;
      facts.push({ label: 'Mastery', value: `${M.ability} (${M.name})` });
      facts.push({ label: 'Tier', value: `${tier} of ${masteryTierCount(type)}` });
      facts.push({ label: 'Goes onto', value: n ? `${n} ${M.name}${n > 1 ? 's' : ''} now, and every one you merge` : `Every ${M.name} you merge` });
    } else {
      const n = gs.buildings.filter((b) => b.type === type).length;
      facts.push({ label: 'Path', value: `${path.toUpperCase()} · ${pathName(type, path)}` });
      facts.push({ label: 'Tier', value: `${tier} of ${MAX_TIER}` });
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
