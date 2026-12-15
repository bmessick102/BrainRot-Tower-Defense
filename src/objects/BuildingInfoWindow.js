// The shop card's "i" (v0.18, Brady: every building info page in the Upgrade and Research windows' look): "Build a
// Cannon?" with the building on its grass tile and a yellow "Level 1" tag, what it does, its standard stat bars
// (perkStats.js, with the village's researched perks and Overdrive), fact rows (what it takes of its capacity, how many
// are built, its damage type and targets) and the Build button, which starts placing it like tapping the card. When it
// can't be built the button is grey and the red "Note!" band says why. A hero's window has a Hero button for the
// hero's own page. Before v0.18 a small popup over the shop.
import { Modal } from './Modal.js';
import { Button } from './Button.js';
import { buildingTextureKey, showcaseFooting } from './BuildingView.js';
import { drawShowcase, drawStatBars, drawFacts, drawPurchaseFooter, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { infoBars, infoFacts } from './UpgradeWindow.js';
import { openHeroWindow } from './HeroWindow.js';
import { playClick } from '../audio.js';
import { COLORS, bodyStyle } from '../theme.js';
import {
  buildingName, buildCost, limitFor, countOwned, capacityGroupOf, capacityWeight, capacityUsed, capacityFor,
  wallLevel, CAPACITY_NAMES, HERO_TYPES
} from '../logic/buildings.js';
import { labPicks } from '../logic/abilities.js';
import { BUILDING_DESCRIPTIONS, withArticle } from '../buildingText.js';
import { markShort } from './CurrencyCost.js';

const BARS_BOTTOM = 396, BAR_STEP = 54, BAR_STEP_MIN = 38, MAX_BARS = 5;
const REDRAW_ON = ['goldChanged', 'waveStarted', 'waveCleared', 'gameOver', 'abilityResearched', 'overdriveUpgraded',
  'buildingPlaced', 'buildingSold', 'buildingsMerged', 'buildingUpgraded', 'buildingDestroyed'];

/**
 * Open the info window for building `type` from the shop. `state` is the shop's card state ({ ok, reason }, from
 * UIScene.cardState), read again on every redraw; `onBuild` starts placing one (the card's tap); `reasonText` turns a
 * reason into the card's words. Returns the Modal.
 */
export function openBuildingInfo(scene, gs, type, { state, onBuild, reasonText = (r) => r }) {
  const name = buildingName(type);
  const m = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title: `Build ${withArticle(name)}?` });

  const draw = () => {
    if (!m.frame) return;
    m.clear();
    const g = m.add(scene.add.graphics());
    const th = gs.townHallLevel;
    // A new one: built at Level 1 (a wall at the village's wall level), with the perks every one of its type has.
    const level = type === 'wall' ? wallLevel(gs) : 1;
    const stand = { type, level, picks: [...labPicks(gs, type)], overdrive: (gs.overdrive && gs.overdrive[type]) || 0, hp: 0 };
    drawShowcase(scene, m, g, {
      name,
      picture: { key: buildingTextureKey(scene, type, level), level, footing: showcaseFooting(type, level) },
      tag: type === 'wall' ? { small: 'Wall level', big: String(level) } : { small: 'Built at', big: `Level ${level}` }
    });
    if (HERO_TYPES.includes(type)) {
      m.add(new Button(scene, m.x + 78, m.y + 30, 124, 38, 'Hero', () => { playClick(scene); openHeroWindow(scene, gs, type); },
        { color: COLORS.buttonBlue, fontSize: 16 }));
    }

    // Right: what it does, then its stat bars as it would be built.
    const desc = m.add(scene.add.text(m.x + 370, m.y + 86, BUILDING_DESCRIPTIONS[type] || '',
      bodyStyle(19, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: PREVIEW_W - 370 - 34 }, lineSpacing: 3 })));
    if (desc.height > 110) desc.setFontSize(16);
    const top = 86 + desc.height + 20, avail = BARS_BOTTOM - top;
    const bars = infoBars(gs, stand, { count: Math.min(MAX_BARS, Math.max(1, Math.floor(avail / BAR_STEP_MIN))) });
    drawStatBars(scene, m, g, bars, { y: top, step: Math.max(BAR_STEP_MIN, Math.min(BAR_STEP, Math.floor(avail / Math.max(1, bars.length)))) });

    // Under them: what it takes, how many there are, and the type's own facts.
    const facts = [];
    const group = capacityGroupOf(type), owned = countOwned(gs.buildings, type);
    if (group) {
      const used = capacityUsed(gs, group), cap = capacityFor(group, th);
      facts.push({ label: CAPACITY_NAMES[group], value: `Takes ${capacityWeight(type)} · ${used} / ${cap} used`, ink: used + capacityWeight(type) > cap ? COLORS.inkBad : undefined });
      facts.push({ label: 'Built', value: String(owned) });
    } else if (type === 'wall') {
      facts.push({ label: 'Walls', value: `${owned} / ${limitFor(type, th)}` });
    } else {
      facts.push({ label: 'Built', value: `${owned} / ${limitFor(type, th)}` });
    }
    for (const f of infoFacts(scene, stand)) if (facts.length < 4) facts.push(f);
    drawFacts(scene, m, g, facts, 410);

    const st = state();
    const price = buildCost(type, gs);
    drawPurchaseFooter(scene, m, g, {
      costs: markShort(gs, [{ currency: 'gold', amount: price }]).costs, label: 'Build',
      notes: st.ok ? [] : [`${reasonText(st.reason).replace(/\n/g, ' ').replace(/\.?$/, '.')}`],
      onConfirm: () => { if (!state().ok) return; m.close(); onBuild(); }
    });
  };

  draw();
  for (const event of REDRAW_ON) gs.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { gs.offContext(m); destroy(); };
  return m;
}
