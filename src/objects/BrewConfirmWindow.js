// The "Brew <spell>?" window (v0.18, Brady: the Fuel Station confirms like the Upgrade window). The Fuel Station's Brew
// button opens it. Laid out from the Upgrade window's parts (PurchasePreview.js): the spell's name over its icon (with
// the soft light behind it) and the yellow tag (how many are brewed, "1 -> 2"); on the right what it does, then bars
// for what brewing changes (the spell slots used for the next raid, your Shakes after paying), number rows under them
// (its radius, how long it lasts, what it does in numbers) and the Brew button with its price. When it can't be brewed
// the button is grey and the red "Note!" band says why. The X closes it.
import { Modal } from './Modal.js';
import { drawStatBars, drawFacts, drawPurchaseFooter, drawYellowTag, PREVIEW_W, PREVIEW_H } from './PurchasePreview.js';
import { markShort } from './CurrencyCost.js';
import { fitWidth } from './uiDraw.js';
import { addSpellIcon, spellIconTexture } from './SpellIcons.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { SFX } from '../assetKeys.js';
import { playSfxCapped } from '../audio.js';
import { rpCap } from '../logic/researchPoints.js';
import { spellConfig, spellStats, spellSummary, checkBrew, brewCost, brewedSpells, spellCount, spellSlots } from '../logic/spells.js';

const REDRAW_ON = ['researchPointsChanged', 'spellBrewed', 'spellDiscarded', 'buildingUpgraded', 'buildingPlaced', 'buildingDestroyed',
  'buildingRepaired', 'waveStarted', 'waveCleared', 'gameOver', 'townHallUpgraded', 'abilityResearched', 'abilitiesApplied'];

/** The spell's own numbers as rows ("Fire rate: +70%", "Damage: +42%"), after its radius and how long it lasts. */
export function spellFacts(gs, kind) {
  const s = spellStats(gs, kind);
  const facts = [
    { label: 'Radius', value: `${s.radius} tiles` },
    { label: 'Lasts', value: s.duration ? `${s.duration} s` : 'Instant' }
  ];
  const n = (v) => v.toLocaleString('en-US');
  if (kind === 'rage') facts.push({ label: 'Fire rate', value: `+${s.fireRatePct}%` }, { label: 'Damage', value: `+${s.damagePct}%` });
  if (kind === 'heal') facts.push({ label: 'Heals', value: `${s.healPctPerSec}% a second` });
  if (kind === 'freeze') facts.push(s.vuln ? { label: 'Extra damage', value: `+${Math.round(s.vuln * 100)}%` } : { label: 'Bosses', value: 'Slowed' });
  if (kind === 'invisibility') facts.push({ label: 'Hides', value: 'Buildings' });
  if (kind === 'heat') facts.push({ label: 'Damage', value: `${n(s.dps)} a second` }, ...(s.slow ? [{ label: 'Slow', value: `${Math.round(s.slow * 100)}%` }] : []));
  if (kind === 'lightning') facts.push({ label: 'Damage', value: `${n(s.damage)} each` }, { label: 'Targets', value: `${s.targets} enemies` });
  return facts;
}

/** Open the confirm window for brewing one `kind`. `onDone` runs after it's brewed. Returns the Modal. */
export function openBrewConfirm(scene, gs, kind, { onDone = null } = {}) {
  const cfg = spellConfig(kind);
  const m = new Modal(scene, { width: PREVIEW_W, height: PREVIEW_H, title: `Brew ${cfg.name}?` });

  const confirm = () => {
    const r = gs.brewSpell(kind);
    if (!r.ok) { playSfxCapped(scene, SFX.invalid, 1); draw(); return; }
    m.close();
    onDone?.(kind);
  };

  const draw = () => {
    if (!m.frame) return;
    m.clear();
    const g = m.add(scene.add.graphics());
    // Left: the name over the spell's icon with a soft light behind it, and the tag with how many are brewed.
    const cx = m.x + 180, iy = m.y + 236;
    g.fillStyle(0xffffff, 0.22).fillEllipse(cx, iy - 6, 290, 200);
    g.fillStyle(0xffffff, 0.22).fillEllipse(cx, iy, 200, 140);
    m.add(addSpellIcon(scene, cx, iy, kind, 190));
    fitWidth(m.add(scene.add.text(cx, m.y + 92, cfg.name, textStyle(28)).setOrigin(0.5)), 300);
    const n = spellCount(gs, kind);
    drawYellowTag(scene, m, m.x + 28, m.y + 330, { small: 'Brewed', big: `${n} → ${n + 1}` });

    // Right: what it does, then what brewing changes.
    const desc = m.add(scene.add.text(m.x + 370, m.y + 92, spellSummary(gs, kind), bodyStyle(20, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: PREVIEW_W - 370 - 34 }, lineSpacing: 4 })));
    if (desc.height > 120) desc.setFontSize(17);
    const c = checkBrew(gs, kind), cost = c.cost ?? brewCost(gs, kind);
    const used = brewedSpells(gs).length, slots = spellSlots(gs);
    const bars = [{ label: `Spell slots used (of ${slots})`, icon: spellIconTexture(scene, kind), value: used, next: Math.min(slots, used + 1), max: slots }];
    if (cost > 0) {
      const rp = Math.floor(gs.researchPoints || 0);
      bars.push({ label: 'Shakes', icon: 'shake', value: rp, next: Math.max(0, rp - cost), max: rpCap(gs) });
    }
    drawStatBars(scene, m, g, bars, { y: 92 + desc.height + 24 });

    // Under them: its numbers.
    const facts = [{ label: 'Spell', value: cfg.effect }, ...spellFacts(gs, kind)];
    drawFacts(scene, m, g, facts, 410, facts.length > 4 ? { rowH: 28, size: 17 } : {});

    const costs = cost > 0 ? markShort(gs, [{ currency: 'rp', amount: cost }]).costs : [];
    drawPurchaseFooter(scene, m, g, {
      costs, label: cost > 0 ? 'Brew' : 'Brew · Free', notes: c.ok ? [] : [`${c.reason}.`], onConfirm: confirm
    });
  };

  draw();
  for (const event of REDRAW_ON) gs.on(event, draw, m);
  const destroy = m.destroy.bind(m);
  m.destroy = () => { gs.offContext(m); destroy(); };
  return m;
}
