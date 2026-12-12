// A hero's page (v0.12.1; v0.19, Brady: in the look of every building info page, PurchasePreview.js), opened from the
// shop's info card for any hero (the Brisket King, the Hatsune Queen, the Locklair Mage, Captain Case-O), built or not:
// the altar with the hero on its grass tile and a yellow tag with the level shown, stepped with the arrows beside it
// (starting at your hero's level, or 1); on the right what the hero is and the standard hero stat bars at that level
// (perkStats.js, with the village's perks and Overdrive) and the ability's growth; under them the facts (reach,
// targets, your hero, that level's price and Village Hall, the ability's next step) and the abilities in the merged
// ability box's look (the Brisket King has two: Brisket Feast and Ground Pound). The Overdrive button over the top
// left opens the RV Lab's Overdrive tab when the hero can take it.
import { openResearchWindow } from './AbilityWindow.js';
import { overdriveOffer } from '../logic/overdrive.js';
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { drawStatBar, fitIcon, fitWidth, drawGlossy, fillGradientRounded } from './uiDraw.js';
import { buildingTextureKey, showcaseFooting } from './BuildingView.js';
import { drawShowcase, drawStatBars, drawFacts, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { infoBars } from './UpgradeWindow.js';
import { ensureEncoreTextures, ENCORE_COLOR } from './EncoreIcon.js';
import { ensureAegisTexture, AEGIS_COLOR } from './AegisIcon.js';
import { ensurePoundTexture, POUND_COLOR } from './PoundIcon.js';
import { TEX } from '../assetKeys.js';
import { EFFECT_COLORS } from '../effectColors.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { CONFIG } from '../config.js';
import { picksFor } from '../abilityConfig.js';
import { levelStats, maxLevel, typeConfig, buildingName } from '../logic/buildings.js';
import { heroStatsFor, heroAbilityProgress } from '../logic/heroes.js';
import { formatGold } from '../logic/economy.js';

// What each hero is, at the top of the right column.
const HERO_ROLE = {
  altar: 'Melee guardian. He fights ground enemies near his altar.',
  queenAltar: 'Crossbow sniper. She hits ground and air from far back.',
  mageAltar: 'Spellcaster on his pedestal. He zaps ground and air and heals buildings.',
  caseoAltar: 'Minigun astronaut. He hovers and shoots ground and air.'
};
const RIGHT_X = 370, BARS_BOTTOM = 396, BAR_STEP = 50, BAR_STEP_MIN = 40;
const FACTS_Y = 410, FACT_ROW = 30, FACT_SIZE = 17;

/** Open the page of hero building type `type` ('altar' | 'queenAltar' | 'mageAltar' | 'caseoAltar') in `scene`. */
export function openHeroWindow(scene, gs, type) {
  const own = gs.buildings.find((b) => b.type === type);
  const top = maxLevel(type);
  const view = { level: own ? own.level : 1 };
  const md = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title: typeConfig(type).heroName });
  const draw = () => {
    if (!md.frame) return;
    md.clear();
    const level = view.level;
    const altar = { type, level, overdrive: level === top ? own?.overdrive || 0 : 0, picks: picksFor(gs.research, type), hp: levelStats(type, level).hp };
    if (overdriveOffer(gs, own)) md.add(new Button(scene, md.x + 78, md.y + 30, 124, 38, 'Overdrive', () => { md.close(); openResearchWindow(scene, gs, { startType: type, startTab: 'overdrive' }); }, { color: COLORS.buttonBlue, fontSize: 16 }));
    const st = heroStatsFor(altar);
    const L = levelStats(type, level);
    const g = md.add(scene.add.graphics());
    // Left: the altar with the hero on its tile, its name, and the level tag with the arrows beside it.
    drawShowcase(scene, md, g, {
      name: buildingName(type),
      picture: { key: buildingTextureKey(scene, type, level), footing: showcaseFooting(type, level) },
      tag: { small: own && own.level === level ? 'Your hero' : 'Hero level', big: `${level} / ${top}` }
    });
    const step = (d) => { view.level = Math.max(1, Math.min(top, view.level + d)); draw(); };
    const ay = md.y + 365;
    const prev = md.add(new Button(scene, md.x + 252, ay, 46, 46, '◀', () => step(-1), { color: COLORS.buttonBlue, fontSize: 18, radius: 10 }));
    const next = md.add(new Button(scene, md.x + 306, ay, 46, 46, '▶', () => step(1), { color: COLORS.buttonBlue, fontSize: 18, radius: 10 }));
    prev.setEnabled(level > 1);
    next.setEnabled(level < top);

    // Right: what the hero is, then the hero's standard stat bars and the ability's growth.
    const role = md.add(scene.add.text(md.x + RIGHT_X, md.y + 86, HERO_ROLE[type], bodyStyle(19, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: PREVIEW_W - RIGHT_X - 34 }, lineSpacing: 3 })));
    const abilities = abilitiesOf(scene, type, st);
    const grow = heroAbilityProgress(altar);
    const barsTop = 86 + role.height + 16, avail = BARS_BOTTOM - barsTop;
    const bars = [...infoBars(gs, altar, { count: 4 }),
      { label: grow.label, value: grow.value, next: grow.value, max: grow.max, unit: grow.unit, icon: abilities[0].icon }];
    drawStatBars(scene, md, g, bars, { y: barsTop, step: Math.max(BAR_STEP_MIN, Math.min(BAR_STEP, Math.floor(avail / bars.length))) });

    // Under them: the facts in two columns, then the abilities.
    const fmt = (n) => formatGold(Math.round(n * 100) / 100);
    const reach = type === 'mageAltar' ? `${fmt(st.attackRange)} tiles, aura ${fmt(st.auraRadius)}`
      : type === 'altar' ? `Guards ${fmt(st.guardRange)} tiles` : `Shoots ${fmt(st.attackRange)} · guards ${fmt(st.guardRange)}`;
    const needs = L.townHall || (type === 'altar' ? Math.max(typeConfig(type).unlockTownHall, level) : typeConfig(type).unlockTownHall);
    const price = `${formatGold(L.cost)} ${(L.costCurrency || 'gold') === 'rp' ? 'Shakes' : 'Bitcoin'}`;
    const half = (PREVIEW_W - 120 - 40) / 2;
    drawFacts(scene, md, g, [
      { label: 'Reach', value: reach },
      { label: 'Targets', value: type === 'altar' ? 'Ground' : 'Ground and air' },
      { label: 'Your hero', value: own ? `Level ${own.level}` : 'Not built yet' }
    ], FACTS_Y, { x: 60, width: half, size: FACT_SIZE, rowH: FACT_ROW });
    drawFacts(scene, md, g, [
      { label: level === 1 ? 'Build' : 'Upgrade', value: price },
      { label: 'Needs', value: `Village Hall ${needs}`, ink: gs.townHallLevel >= needs ? COLORS.inkGood : COLORS.inkBad },
      { label: grow.label, value: grow.nextLevel ? `${grow.next}${grow.unit} at Level ${grow.nextLevel}` : 'At its best' }
    ], FACTS_Y, { x: 60 + half + 40, width: half, size: FACT_SIZE, rowH: FACT_ROW });
    const boxY = md.y + FACTS_Y + 3 * FACT_ROW + 12, boxH = md.y + PREVIEW_H - 18 - boxY;
    const bw = (PREVIEW_W - 60 - 16 * (abilities.length - 1)) / abilities.length;
    abilities.forEach((ab, i) => abilityBox(scene, md, md.x + 30 + i * (bw + 16), boxY, bw, boxH, ab));
  };
  draw();
  return md;
}

/**
 * An ability in the merged ability box's look (AbilityWindow.js drawMergedAbility): a gold-edged box with the ability's
 * icon in its color, "Ability: name", how often, and what it does, shrunk to fit.
 */
function abilityBox(scene, m, x, y, w, h, ab) {
  const g = m.add(scene.add.graphics());
  g.fillStyle(0xc99a2c, 1).fillRoundedRect(x, y, w, h, 14);
  fillGradientRounded(g, x + 3, y + 3, w - 6, h - 6, 12, 0xfff4d2, 0xf3e1b0);
  const slot = Math.min(72, h - 24);
  drawGlossy(g, x + 14, y + (h - slot) / 2, slot, slot, ab.color, { radius: 12, lip: 4 });
  if (scene.textures.exists(ab.icon)) m.add(fitIcon(scene.add.image(x + 14 + slot / 2, y + h / 2 - 2, ab.icon), slot - 12));
  const tx = x + 14 + slot + 14, tw = x + w - 14 - tx;
  const title = m.add(scene.add.text(tx, y + 10, `Ability: ${ab.name}`, textStyle(20, COLORS.textGold)));
  const when = m.add(scene.add.text(0, y + 15, ab.when, textStyle(14)));
  fitWidth(title, tw - when.width - 10);
  when.setX(tx + title.displayWidth + 10);
  const desc = m.add(scene.add.text(tx, y + 40, ab.text, bodyStyle(15, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 2 })));
  desc.setScale(Math.min(1, (h - 48) / desc.height));
  // The name and text together, centered in the box's height.
  const top = y + Math.max(10, (h - (30 + desc.displayHeight)) / 2);
  title.setY(top); when.setY(top + 5); desc.setY(top + 30);
}

export function drawHeroAbilityProgress(scene, parent, g, altar, x, y, w, color) {
  const { label, value, max, next, nextLevel, unit } = heroAbilityProgress(altar);
  const gain = nextLevel ? ` → ${next}${unit} at Lv ${nextLevel}` : '';
  parent.add(scene.add.text(x, y, label, bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold' })));
  parent.add(scene.add.text(x + w, y, `${value}${unit}${gain}`, bodyStyle(14, COLORS.inkGood, { fontStyle: 'bold' })).setOrigin(1, 0));
  drawStatBar(g, x, y + 19, w, value / max, color, 9);
}

/** A hero's abilities for the page: [{ name, icon, color, when, text }] from his or her stats at the shown level. */
function abilitiesOf(scene, type, st) {
  if (type === 'queenAltar') {
    const E = CONFIG.queenAltar.hero.encore;
    return [{ name: 'Encore Cloak', icon: ensureEncoreTextures(scene), color: ENCORE_COLOR, when: `${st.encoreCharges}x per wave`,
      text: `She vanishes for ${st.encoreSeconds} s: enemies lose track of her, her bolts deal +${E.damagePct}% damage and pierce ${E.pierce} enemies, and she heals ${E.healPct}%.` }];
  }
  if (type === 'mageAltar') {
    return [{ name: 'Arcane Aegis', icon: ensureAegisTexture(scene), color: AEGIS_COLOR, when: `${st.aegisCharges}x per wave`,
      text: `Every building within ${st.auraRadius} tiles of him, his own too, can't be damaged for ${st.aegisSeconds} s.` }];
  }
  if (type === 'caseoAltar') {
    const Z = CONFIG.caseoAltar.hero.zeroG;
    return [{ name: 'Zero-G', icon: TEX.zeroGReady, color: EFFECT_COLORS.zeroG, when: `${st.zeroGCharges}x per wave`,
      text: `Enemies within ${st.zeroGRadius} tiles float for ${Math.round(st.zeroGSeconds * 100) / 100} s, held and taking +${Z.vulnPct}% damage. Bosses are slowed ${Z.bossSlowPct}% instead.` }];
  }
  const F = CONFIG.altar.hero.feast, P = CONFIG.altar.hero.pound;
  return [
    { name: 'Brisket Feast', icon: TEX.feastReady, color: COLORS.button, when: `${st.feastCharges}x per wave`,
      text: `Heals him ${st.feastHealPct}%, then he rages for ${F.boostSeconds} s with +${F.damagePct}% damage and +${F.speedPct}% speed, and stuns enemies around him.` },
    { name: 'Ground Pound', icon: ensurePoundTexture(scene), color: POUND_COLOR, when: 'Charged',
      text: `His hits fill it. Full, he stomps every ground enemy within ${P.radius} tiles for ${P.damageMult}x his damage, stuns them ${P.stunSeconds} s and throws them back.` }
  ];
}
