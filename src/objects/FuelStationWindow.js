// The Fuel Station's window: brew spells with research points. Drawn exactly like the RV Lab's research window
// (AbilityWindow.js): a Modal with the slate title bar, how brewing works and the RP pill on the info row, a
// glossy column header over the spell nodes (light cards with a colored stripe, gold outline when selected, green
// when you can brew it), the details panel on the right in the Upgrade window's look (v0.18, Brady: title, what it
// does, number rows, the green Brew button, which asks first in BrewConfirmWindow.js, with the red "Note!" band when
// it can't be brewed), and a recessed tray at the bottom with the spell slots for the next raid (click a brewed spell
// there to remove it, v0.24's Remove Item). Its perk tree opens from the Abilities button on the building (v0.18, Brady: the window's
// Perks tab is gone), like every other building's. It redraws on RP, brewing, upgrades and waves. Rules live in
// src/logic/spells.js.
import { pageOf, pageOfIndex, gridSlot } from '../logic/paging.js';
import { Modal, confirmDialog } from './Modal.js';
import { currencyCost } from './CurrencyCost.js';
import { Button } from './Button.js';
import { drawBadge, drawGlossy, fitWidth } from './uiDraw.js';
import { balance, drawInfoPanel } from './AbilityWindow.js';
import { addSpellIcon, spellIconTexture, SPELL_COLORS } from './SpellIcons.js';
import { openBrewConfirm, spellFacts } from './BrewConfirmWindow.js';
import { COLORS, bodyStyle, textStyle } from '../theme.js';
import { isWaveActive } from '../logic/util.js';
import { fuelGuideHint } from '../logic/fuelGuide.js';
import { FUEL_NOTE, pickFontSize } from '../logic/guideFit.js';
import { notifyGuideMessage, playClick, playInvalid } from '../audio.js';
import {
  SPELL_KINDS, spellConfig, spellStats, spellSummary, spellFullName, checkBrew, brewCost, brewedSpells, spellCount, spellSlots, fuelLevel, fuelStation, spellUnlocked
} from '../logic/spells.js';

// Layout (pixels), on the RV Lab window's grid: info row at 84, content from 112.
const W = 920, H = 574;
const INFO_Y = 84, TOP = 112;
const COL_HEAD = 36;                                   // the glossy band over the spell nodes (like a path header)
const CARD_W = 262, CARD_H = 96, CARD_GAP = 10;
const COLS = 2, ROWS = 3; // spell cards per page: more spells than this page behind arrows in the band (v0.19.8)
const GRID_H = COL_HEAD + 8 + CARD_H * ROWS + CARD_GAP * (ROWS - 1);
const PANEL_W = W - 22 - (CARD_W * 2 + CARD_GAP) - 16 - 22;
const TRAY_Y = TOP + GRID_H + 12, TRAY_H = 78;
const SLOT_R = 24;
const BREW_COLOR = 0x8e5bd6;                           // the RV Lab's purple RP buttons
const REFRESH_ON = ['researchPointsChanged', 'spellBrewed', 'spellDiscarded', 'buildingUpgraded', 'buildingPlaced',
  'buildingDestroyed', 'buildingRepaired', 'waveStarted', 'waveCleared', 'abilityResearched', 'abilitiesApplied', 'abilityRespecced', 'townHallUpgraded',
  'fuelGuideChanged'];

/** Open the Fuel Station window. */
export function openFuelStationWindow(scene, gs, { onClose = null } = {}) {
  let selected = SPELL_KINDS.find((k) => spellUnlocked(gs, k)) || SPELL_KINDS[0];
  let unfollow = () => {};
  let page = pageOfIndex(SPELL_KINDS.indexOf(selected), COLS * ROWS);
  const m = new Modal(scene, { width: W, height: H, title: 'Fuel Station', header: 56, depth: 1000,
    onClose: () => { unfollow(); if (onClose) onClose(); } });

  const refresh = () => {
    if (!m.frame) return;
    m.clear();
    const lvl = fuelLevel(gs);
    m.setTitle(lvl ? `Fuel Station · Brew Spells (level ${lvl})` : 'Fuel Station · Brew Spells');
    infoLine(scene, m, gs, m.x + 22, W - 44 - 190);
    balance(scene, m, gs, true, m.x + W - 22, m.y + INFO_Y);

    // The spell nodes under a glossy column header.
    const gx = m.x + 22, gy = m.y + TOP, gw = CARD_W * 2 + CARD_GAP;
    const hg = m.add(scene.add.graphics());
    hg.fillStyle(COLORS.frame, 1).fillRoundedRect(gx, gy, gw, COL_HEAD - 2, 10);
    hg.fillStyle(BREW_COLOR, 1).fillRoundedRect(gx + 2, gy + 2, gw - 4, COL_HEAD - 6, 9);
    hg.fillStyle(0xffffff, 0.22).fillRoundedRect(gx + 6, gy + 4, gw - 12, 7, 4);
    const bandLabel = m.add(scene.add.text(gx + gw / 2, gy + (COL_HEAD - 2) / 2, lvl ? `Spells · Fuel Station level ${lvl}` : 'Spells', textStyle(16)).setOrigin(0.5));
    const pg = pageOf(SPELL_KINDS, COLS * ROWS, page);
    page = pg.page;
    pg.items.forEach((kind, i) => {
      const { col, row } = gridSlot(i, COLS);
      const cx = gx + col * (CARD_W + CARD_GAP), cy = gy + COL_HEAD + 8 + row * (CARD_H + CARD_GAP);
      drawNode(scene, m, gs, kind, cx, cy, kind === selected, () => { selected = kind; refresh(); });
    });
    if (pg.pages > 1) {
      // Small arrows at the band's ends turn the page; "n / m" goes after the band's name.
      const nav = { radius: 8, color: COLORS.buttonBlue, disabledColor: COLORS.buttonBlueDisabled }, ay = gy + (COL_HEAD - 2) / 2;
      m.add(new Button(scene, gx + 22, ay, 36, COL_HEAD - 10, '', () => { page--; refresh(); }, { icon: 'left', ...nav }).setEnabled(pg.page > 0));
      m.add(new Button(scene, gx + gw - 22, ay, 36, COL_HEAD - 10, '', () => { page++; refresh(); }, { icon: 'right', ...nav }).setEnabled(pg.page < pg.pages - 1));
      bandLabel.setText(`${bandLabel.text} · ${pg.page + 1} / ${pg.pages}`);
      fitWidth(bandLabel, gw - 100);
    }

    drawDetails(scene, m, gs, selected, gx + gw + 16, gy, PANEL_W, GRID_H);
    drawSlotTray(scene, m, gs, m.x + 22, m.y + TRAY_Y, W - 44, TRAY_H);
  };
  const handlers = REFRESH_ON.map((name) => { const fn = () => refresh(); gs.on(name, fn, scene); return [name, fn]; });
  unfollow = () => handlers.forEach(([name, fn]) => gs.off(name, fn));
  refresh();
  return m;
}

/**
 * The info row's text: the Fuel Station guide's hint while it has one for this window (a yellow "Guide:" note, as in
 * the RV Lab window, with the guide's message sound), else how brewing works.
 */
function infoLine(scene, m, gs, x, width) {
  const hint = fuelGuideHint(gs, 'brew');
  if (!hint) {
    m.add(scene.add.text(x, m.y + INFO_Y, 'Brew with Shakes. In a wave, click a spell on the hotbar, then click the map.',
      bodyStyle(16, COLORS.ink, { wordWrap: { width } })).setOrigin(0, 0.5));
    return;
  }
  notifyGuideMessage(scene, gs, `fuel-${gs.fuelGuide}`);
  const g = m.add(scene.add.graphics());
  const t = scene.add.text(x + 12, m.y + INFO_Y, `Guide: ${hint}`, bodyStyle(14, '#5a3a00', { fontStyle: 'bold', wordWrap: { width: width - 24 - SKIP_W } })).setOrigin(0, 0.5);
  // At most three lines: a long hint steps its font down so it stays clear of the title bar and the spells (the
  // guide bubbles' fit, src/logic/guideFit.js).
  t.setFontSize(pickFontSize((size) => t.setFontSize(size).height, FUEL_NOTE.sizes, FUEL_NOTE.maxH));
  const boxW = Math.min(width, t.width + 24 + SKIP_W);
  g.fillStyle(0xffd84a, 0.9).fillRoundedRect(x, m.y + INFO_Y - t.height / 2 - 5, boxW, t.height + 10, 10);
  m.add(t);
  // v0.17: its close button ends the Fuel Station guide (its free brew included).
  m.add(new Button(scene, x + boxW - SKIP_W / 2 - 2, m.y + INFO_Y, 32, 30, '', () => gs.skipFuelGuide(), { color: COLORS.buttonDanger, icon: 'x', radius: 8 }));
}
const SKIP_W = 40; // the in-window guide note's close button, at its right end

/**
 * One spell node, in the research tree's node look: frame, light face (dimmer when locked), the spell's color as
 * a stripe on the left, its icon (the item's picture), name, state line and effect; gold outline when selected,
 * green when it can be brewed.
 */
function drawNode(scene, m, gs, kind, x, y, isSel, onSelect) {
  const cfg = spellConfig(kind);
  const open = spellUnlocked(gs, kind);
  const c = checkBrew(gs, kind);
  const g = m.add(scene.add.graphics());
  g.fillStyle(COLORS.frame, isSel ? 1 : open ? 0.32 : 0.18).fillRoundedRect(x, y, CARD_W, CARD_H, 11);
  g.fillStyle(open ? 0xfffaf0 : 0xe3dccd, 1).fillRoundedRect(x + 2, y + 2, CARD_W - 4, CARD_H - 5, 10);
  g.fillStyle(SPELL_COLORS[kind], open ? 1 : 0.35).fillRoundedRect(x + 2, y + 2, 6, CARD_H - 5, 3);
  const icon = m.add(addSpellIcon(scene, x + 46, y + CARD_H / 2 - 1, kind, 70));
  if (!open) { icon.setTint(0x9a9a9a); icon.setAlpha(0.6); }
  // (v0.18, Brady: the text stands out more: a size up, darker ink, the name in the game's outlined title type.)
  fitWidth(m.add(scene.add.text(x + 86, y + 7, cfg.name, textStyle(18, open ? COLORS.text : '#d9d2c4'))), CARD_W - 96 - 26);
  const cost = brewCost(gs, kind);
  const line = !open ? `Locked · Fuel Station lv ${cfg.level}` : 'Brew · First one free';
  const short = open && /more Shakes?$/.test(c.reason || '');
  const ink = !open ? '#8a7f6e' : c.ok ? COLORS.inkGood : short ? COLORS.inkBad : COLORS.inkDim;
  const priceStyle = bodyStyle(14, ink, { fontStyle: 'bold' });
  if (open && cost > 0) m.add(currencyCost(scene, [{ currency: 'rp', amount: cost }], priceStyle, 'Brew', 17).setPosition(x + 86, y + 42));
  else fitWidth(m.add(scene.add.text(x + 86, y + 33, line, priceStyle)), CARD_W - 96);
  const s = spellStats(gs, kind);
  const ink2 = open ? COLORS.ink : '#8a7f6e';
  // Two short lines (what it does, then its size and length) so nothing has to shrink to fit the card.
  m.add(scene.add.text(x + 86, y + 53, cfg.effect, bodyStyle(14, open ? COLORS.inkAccent : ink2, { fontStyle: 'bold' })));
  m.add(scene.add.text(x + 86, y + 72, `${s.radius} tiles${s.duration ? ` · ${s.duration} s` : ' · instant'}`, bodyStyle(14, ink2, { fontStyle: 'bold' })));
  const n = spellCount(gs, kind);
  if (n) {
    drawBadge(g, x + CARD_W - 16, y + 16, 11);
    m.add(scene.add.text(x + CARD_W - 16, y + 15, `${n}`, textStyle(14)).setOrigin(0.5));
  }
  if (isSel) {
    const sel = m.add(scene.add.graphics());
    sel.lineStyle(3, 0xffc83a, 1).strokeRoundedRect(x - 2, y - 2, CARD_W + 4, CARD_H + 4, 13);
  } else if (c.ok) {
    const glow = m.add(scene.add.graphics());
    glow.lineStyle(3, 0x6cbf2c, 1).strokeRoundedRect(x - 2, y - 2, CARD_W + 4, CARD_H + 4, 13);
  }
  const hover = m.add(scene.add.graphics().setVisible(false));
  hover.fillStyle(0xffffff, 0.25).fillRoundedRect(x + 2, y + 2, CARD_W - 4, CARD_H - 5, 10);
  const zone = m.add(scene.add.zone(x, y, CARD_W, CARD_H).setOrigin(0).setInteractive({ useHandCursor: true }));
  zone.on('pointerover', () => hover.setVisible(true));
  zone.on('pointerout', () => hover.setVisible(false));
  zone.on('pointerdown', () => { playClick(scene); onSelect(); });
}

/**
 * The details panel, in the Upgrade window's look like the RV Lab's (drawInfoPanel, v0.18): the spell's name, its
 * effect and how many are brewed, what it does, number rows (radius, how long it lasts, its numbers, the slots, what
 * it still needs in red), and the Brew button, which asks first (BrewConfirmWindow.js).
 */
function drawDetails(scene, m, gs, kind, x, y, w, h) {
  const cfg = spellConfig(kind);
  const open = spellUnlocked(gs, kind);
  const st = fuelStation(gs);
  const slots = spellSlots(gs), used = brewedSpells(gs).length;
  const facts = spellFacts(gs, kind);
  const c = checkBrew(gs, kind);
  // A row the red "Note!" band already says is left out (v0.18: full slots pushed the last row onto the band).
  const full = used >= slots, waveNote = c.reason === 'Not during a wave';
  if (!(full && /^Spell slots full/.test(c.reason))) facts.push({ label: 'Spell slots', value: `${used} / ${slots} used`, ink: full ? COLORS.inkBad : undefined });
  if (!open) facts.unshift({ label: 'Needs Fuel Station', value: `Level ${cfg.level}${st ? ` (yours ${st.level})` : ''}`, ink: COLORS.inkBad });
  if (isWaveActive(gs) && !waveNote) facts.push({ label: 'When', value: 'Not during a wave', ink: COLORS.inkBad });
  const price = c.cost ?? brewCost(gs, kind);
  drawInfoPanel(scene, m, x, y, w, h, {
    color: SPELL_COLORS[kind], icon: spellIconTexture(scene, kind), iconPlain: true, iconAlpha: open ? 1 : 0.6,
    title: cfg.name, subtitle: open ? `${cfg.effect} · ${spellCount(gs, kind)} brewed` : `${cfg.effect} · opens at Fuel Station level ${cfg.level}`,
    subInk: open ? COLORS.inkAccent : COLORS.inkBad, desc: spellSummary(gs, kind), facts,
    button: { label: price > 0 ? 'Brew' : 'Brew · Free', costs: price > 0 ? [{ currency: 'rp', amount: price }] : [], ok: c.ok, sub: c.reason,
      onClick: () => openBrewConfirm(scene, gs, kind) }
  });
}

/** The recessed tray (shop style) with the spell slots for the next raid; a brewed spell there can be removed. */
function drawSlotTray(scene, m, gs, x, y, w, h) {
  const g = m.add(scene.add.graphics());
  g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, h, 12);
  g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, h - 5, 11);
  const slots = spellSlots(gs), list = brewedSpells(gs);
  // The spell count for the next raid in the game's outlined title type (v0.18, Brady: bigger).
  const label = m.add(scene.add.text(x + 18, y + h / 2 - 12, `Next raid: ${list.length} / ${slots} spells`, textStyle(23)).setOrigin(0, 0.5));
  const note = m.add(scene.add.text(x + 18, y + h / 2 + 16, slots ? 'More slots with Village Hall levels' : 'Build a Fuel Station for slots',
    bodyStyle(15, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0, 0.5));
  let sx = x + 18 + Math.max(label.width, note.width) + 24 + SLOT_R;
  const sy = y + h / 2;
  for (let k = 0; k < Math.max(slots, list.length); k++) {
    const kind = list[k];
    if (kind) {
      drawGlossy(g, sx - SLOT_R - 3, sy - SLOT_R - 3, (SLOT_R + 3) * 2, (SLOT_R + 3) * 2, 0xefe9dc, { circle: true, lip: 2, shadow: true });
      m.add(addSpellIcon(scene, sx, sy - 1, kind, SLOT_R * 2 - 4));
      const zone = m.add(scene.add.zone(sx - SLOT_R, sy - SLOT_R, SLOT_R * 2, SLOT_R * 2).setOrigin(0).setInteractive({ useHandCursor: !isWaveActive(gs) }));
      zone.on('pointerdown', () => {
        if (isWaveActive(gs)) { playInvalid(scene); return; }
        playClick(scene);
        confirmDialog(scene, {
          title: 'Remove this spell?', lines: [`Remove a ${spellFullName(kind)}?`, 'Its slot frees up. The Shakes it cost are not refunded.'],
          confirmLabel: 'Remove Item', onConfirm: () => gs.discardSpell(kind) // (v0.24, Brady: was "Pour out"; plays the sell sound)
        });
      });
    } else {
      g.fillStyle(COLORS.frame, 0.2).fillCircle(sx, sy, SLOT_R + 2);
      g.fillStyle(0xe3dccd, 1).fillCircle(sx, sy, SLOT_R);
      g.lineStyle(2, 0xb9b1a2, 1).strokeCircle(sx, sy, SLOT_R - 7);
    }
    sx += SLOT_R * 2 + 12;
  }
  if (list.length && sx < x + w - 200) m.add(scene.add.text(x + w - 18, sy, 'Click a spell to remove it', bodyStyle(13, COLORS.inkDim, { fontStyle: 'italic' })).setOrigin(1, 0.5));
}
