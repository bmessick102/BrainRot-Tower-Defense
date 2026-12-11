// The RV Lab's research window, drawn as a Modal over the game (UIScene). v0.18: laid out like a tower upgrade screen
// (Brady): a strip of every type's picture along the top (◀ ▶ step through them), the selected type's card on the
// left (its picture, how many are built, its pips, the locked path and Reset path), and its perks in rows running left
// to right in the middle: Path A, B and C, Tier 1 to Tier 5 (Tier 5 a bigger gold-ringed capstone), plus a gold
// Mastery row for a type that can merge. Each perk is a round node: its icon (ui_perk_<type>_<path><tier>, Mastery
// ui_perk_<type>_m<tier>; until that picture exists the type's own picture stands in), its tier number, a ready badge,
// and its name and price under it. Clicking one shows it in the details panel on the right (what it does, who gets
// it, what it needs, and the Research button). The first pick for a type locks it to that path; a paid Reset path
// clears it. Picks are paid in Shakes and apply at once to every building of that type, whatever its level. It
// redraws whenever research, Shakes or the buildings change, keeping the selected node.
// v0.17: the Overdrive tab lists every Overdrive track (each defense type and hero) with its level, bonus and an
// Upgrade button (src/logic/overdrive.js); Overdrive is bought only here. v0.18: the tab is always there, locked (every
// track greyed, with what opens it) until the Final Siege is beaten.
import { Modal, confirmDialog } from './Modal.js';
import { Button } from './Button.js';
import { currencyCost, markShort } from './CurrencyCost.js';
import { buildingTextureKey } from './BuildingView.js';
import { drawBadge, fitWidth, fitIcon, drawShowcaseCard, drawCardStrip } from './uiDraw.js';
import { COLORS, bodyStyle, textStyle, mix, shade, RP_TEXT_COLOR } from '../theme.js';
import { rpText } from '../logic/researchPoints.js';
import { PATH_COLORS, PATH_TEXT_COLORS } from '../abilityConfig.js';
import {
  ABILITY_TYPES, DEFENSE_ABILITY_TYPES, ECONOMY_ABILITY_TYPES, MAX_TIER, PATH_KEYS, tierInfo, pathName, pathTiers, labLevel, labPicks, labTierCount,
  checkResearch, canResearchFor, researchCost, lockedPath, checkRespec
} from '../logic/abilities.js';
import { buildingName } from '../logic/buildings.js';
import { formatGold } from '../logic/economy.js';
import { isWaveActive } from '../logic/util.js';
import { labGuideHint } from '../logic/labGuide.js';
import { LAB_NOTE, pickFontSize } from '../logic/guideFit.js';
import { notifyGuideMessage } from '../audio.js';
import { TEX } from '../assetKeys.js';
import { isMergeable, hasMergedOf, masteryLevel, masteryTier, masteryTierCount, checkMastery, needsMergeReason } from '../logic/merge.js';
import { mergeConfig } from '../logic/buildings.js';
import { MERGE_GEAR } from './BuildingView.js';
import { IS_TOUCH } from '../device.js';
import { overdriveTracks, overdriveTrack, isTrack } from '../logic/overdrive.js';
import { overdriveName, overdriveBonusText, overdriveCosts } from './LateGameWindow.js';
import { HERO_TYPES } from '../logic/buildings.js';
import { CONFIG } from '../config.js';
import { requestImages } from '../assetLoader.js';
import { imagePath } from '../assetPlan.js';

// Layout (pixels). Under the title: the tabs / info line / Shakes row (INFO_Y), then the type strip (TOP to
// TOP + STRIP_H), then the body: the type's card on the left, the perk rows in the middle, the details panel on the
// right. Phones get bigger tiles and nodes (the 1280 x 720 view is shown at about half size there).
const INFO_Y = 84;                                    // the info line / tabs / balance row: clear of the title bar (ends at 60)
const TOP = 112;
const STRIP_H = IS_TOUCH ? 72 : 66;
const BODY_Y = TOP + STRIP_H + (IS_TOUCH ? 6 : 10);
const NODE_R = IS_TOUCH ? 30 : 28;                    // a perk node's radius
const CAP_R = Math.round(NODE_R * 1.22);              // Tier 5's capstone (and Mastery's last tier)
const ROW_H = IS_TOUCH ? 120 : 114;                   // the room one row's node, name and price need
const ROW_GAP = 6;
const BODY_H = ROW_H * 4 + ROW_GAP * 3;               // three paths and the Mastery row; three rows spread over it
const WIN_H = BODY_Y + BODY_H + (IS_TOUCH ? 14 : 18);
const W = IS_TOUCH ? 1264 : 1244;
const CARD_W = IS_TOUCH ? 204 : 196, PANEL_W = 296, PATH_W = IS_TOUCH ? 96 : 92;
const TILE_W = IS_TOUCH ? 84 : 66, TILE_GAP = 6;
const TABS_W = 354;                                   // the three tabs over the strip's left end
// Merged defenses' Mastery (merge.js): a gold fourth row under the three paths, for every type that can merge
// (v0.9.3); greyed out, with no glow, until the village has a merged one.
const GOLD = 0xffc83a, GOLD_INK = '#8a5a00';
// The Mastery row's text: tier names, their status line, and not-yet tiers (all gold tones).
const MASTERY_INK = { name: '#6b4500', line: '#a06a00', dim: '#c9a862' };
const MASTERY_GREY = 0xb3aa9a; // the row before the type has a merged building
const INK = { a: '#b8640a', b: '#2a6fb0', c: '#2f8a2f' }; // path colors that read on the light body
// Events that can change what the windows show.
const REFRESH_ON = ['abilityResearched', 'abilitiesApplied', 'buildingPlaced', 'buildingUpgraded', 'buildingDestroyed',
  'buildingRepaired', 'waveStarted', 'waveCleared', 'labGuideChanged', 'researchPointsChanged', 'buildingsMerged', 'masteryResearched', 'abilityRespecced',
  'overdriveUpgraded', 'buildingSold'];
// The Overdrive tab's blue (the Overdrive icon's cobalt) and the heroes' pictures (HeroWindow's).
const OD_BLUE = 0x3d8fe0, OD_INK = '#2a6fb0';
const HERO_PIC = { altar: 'hero_brisket', queenAltar: 'hero_queen', caseoAltar: 'hero_caseo' };

/** A perk's icon key: ui_perk_cannon_a3, Mastery ui_perk_cannon_m2 (Brady's art in art-source/ui/, v0.18). */
export const perkIconKey = (type, path, tier) => `ui_perk_${type}_${path}${tier}`;
/** Every perk icon key a type can show (its 15 path perks, then its Mastery tiers). */
export function perkIconKeys(type) {
  const keys = [];
  for (const p of PATH_KEYS) for (let t = 1; t <= MAX_TIER; t++) keys.push(perkIconKey(type, p, t));
  if (isMergeable(type)) for (let t = 1; t <= masteryTierCount(type); t++) keys.push(perkIconKey(type, 'm', t));
  return keys;
}

/** A type's picture for the strip and the card: the hero for a hero's altar, else the building at `level`. */
function typePicture(scene, type, level = 1) {
  const hero = HERO_PIC[type];
  return hero && scene.textures.exists(hero) ? hero : buildingTextureKey(scene, type, level);
}

/** A small padlock centered at (x, y), s px tall (the locked Overdrive tab and cards). */
function drawLock(g, x, y, s, color = 0xffffff) {
  const bw = s * 0.78, bh = s * 0.55;
  g.lineStyle(Math.max(2, s * 0.13), color, 1);
  g.beginPath();
  g.arc(x, y - bh * 0.2, bw * 0.3, Math.PI, 0, false);
  g.strokePath();
  g.fillStyle(color, 1).fillRoundedRect(x - bw / 2, y - bh * 0.2, bw, bh, Math.max(2, s * 0.1));
}

/** Keep a window in sync with the game until it closes. Returns the unsubscribe function. */
function follow(scene, gs, refresh) {
  const handlers = REFRESH_ON.map((name) => {
    const fn = () => refresh();
    gs.on(name, fn, scene);
    return [name, fn];
  });
  return () => handlers.forEach(([name, fn]) => gs.off(name, fn));
}

/** "123 Shakes" / "4,500 Bitcoin" with its icon in a dark pill, right-aligned at (x, y). */
export function balance(scene, m, gs, rp, x, y) { // (also the Fuel Station window's Shakes pill)
  const pill = m.add(scene.add.graphics());
  const text = rp ? rpText(gs.researchPoints || 0) : `${formatGold(Math.floor(gs.gold))} Bitcoin`;
  const t = m.add(scene.add.text(x - 14, y, text, textStyle(18, rp ? RP_TEXT_COLOR : COLORS.textGold)).setOrigin(1, 0.5));
  const key = rp ? TEX.researchPoint : TEX.coin;
  let left = t.x - t.width - 12;
  if (scene.textures.exists(key)) {
    const icon = m.add(scene.add.image(t.x - t.width - 20, y, key));
    icon.setScale(26 / icon.frame.height);
    left = icon.x - 20;
  }
  pill.fillStyle(0x000000, 0.45).fillRoundedRect(left, y - 17, x - left, 34, 17);
  return left;
}

/** The info line under the title: the RV Lab guide's hint while it has one for this window, else `text`. */
function infoLine(scene, m, gs, kind, text, width, x = m.x + 24) {
  const hint = labGuideHint(gs, kind);
  if (hint) {
    notifyGuideMessage(scene, gs, `lab-${gs.labGuideStep}`);
    const g = m.add(scene.add.graphics());
    const SKIP_W = 40; // (v0.17: the note's close button, at its right end: ends the RV Lab guide, its free research included)
    const t = scene.add.text(x + 12, m.y + INFO_Y, `Guide: ${hint}`, bodyStyle(15, '#5a3a00', { fontStyle: 'bold', wordWrap: { width: width - 24 - SKIP_W } })).setOrigin(0, 0.5);
    // At most three lines: a long hint steps its font down so the note stays clear of the title bar and the grid
    // (the guide bubbles' fit, src/logic/guideFit.js).
    t.setFontSize(pickFontSize((size) => t.setFontSize(size).height, LAB_NOTE.sizes, LAB_NOTE.maxH));
    const boxW = Math.min(width, t.width + 24 + SKIP_W);
    g.fillStyle(0xffd84a, 0.9).fillRoundedRect(x, m.y + INFO_Y - t.height / 2 - 6, boxW, t.height + 12, 10);
    m.add(t);
    m.add(new Button(scene, x + boxW - SKIP_W / 2 - 2, m.y + INFO_Y, 32, 30, '', () => gs.skipLabGuide(), { color: COLORS.buttonDanger, icon: 'x', radius: 8 }));
  } else {
    m.add(scene.add.text(x + 2, m.y + INFO_Y, text, bodyStyle(15, COLORS.inkDim, { wordWrap: { width } })).setOrigin(0, 0.5));
  }
}

/**
 * The perk rows, top to bottom in the box (x, y, w, h): each row is a path (or the gold Mastery row) with its label
 * block on the left and its tiers as round nodes running left to right, joined by a line that fills in the row's color
 * as tiers are researched. A row: { color, ink, letter, name, n (tiers), state(t), title(t, st), icon(t), isSel(t),
 * pick(t), taken (another path is locked in), gold (Mastery, open), grey (Mastery, not yet open), placeholder (the
 * picture standing in for a missing icon) }. `state(t)` returns { state: 'owned' | 'available' | 'locked' | 'taken' |
 * 'future', line, costs, short, hidden }.
 */
function drawPerkRows(scene, m, x, y, w, h, rows, onSelect) {
  const rh = (h - ROW_GAP * (rows.length - 1)) / rows.length;
  rows.forEach((row, i) => drawPerkRow(scene, m, x, y + i * (rh + ROW_GAP), w, rh, row, onSelect));
}

function drawPerkRow(scene, m, x, ry, w, rh, row, onSelect) {
  const g = m.add(scene.add.graphics());
  const color = row.color;
  // The open Mastery row glows gold (steady, no flashing: user, v0.8.2).
  if (row.gold) for (let k = 3; k >= 1; k--) g.fillStyle(GOLD, 0.07 * (4 - k)).fillRoundedRect(x - 3 * k, ry - 3 * k, w + 6 * k, rh + 6 * k, 14 + 3 * k);
  g.fillStyle(COLORS.frame, row.taken ? 0.1 : 0.18).fillRoundedRect(x, ry, w, rh, 14);
  g.fillStyle(mix(0xf6f1e6, color, row.taken ? 0.04 : row.gold ? 0.2 : 0.12), 1).fillRoundedRect(x + 2, ry + 2, w - 4, rh - 5, 13);
  if (row.gold) g.lineStyle(3, GOLD, 0.95).strokeRoundedRect(x, ry, w, rh, 14);
  // The label block: the path's letter (★ for Mastery) over its name.
  const lx = x + 6, ly = ry + 6, lw = PATH_W - 8, lh = rh - 12;
  const face = row.taken ? mix(color, 0x9a958c, 0.7) : color;
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(lx, ly, lw, lh, 11);
  g.fillStyle(shade(face, 0.72), 1).fillRoundedRect(lx + 2, ly + 2, lw - 4, lh - 4, 10);
  g.fillStyle(face, 1).fillRoundedRect(lx + 2, ly + 2, lw - 4, lh - 8, 10);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(lx + 6, ly + 5, lw - 12, 8, 4);
  m.add(scene.add.text(lx + lw / 2, ly + lh * 0.34, row.letter, textStyle(IS_TOUCH ? 32 : 30)).setOrigin(0.5));
  const label = m.add(scene.add.text(lx + lw / 2, ly + lh * 0.72, row.name,
    textStyle(IS_TOUCH ? 14 : 13, COLORS.text, { align: 'center', wordWrap: { width: lw - 10 } })).setOrigin(0.5));
  label.setScale(Math.min(1, (lw - 8) / label.width, (lh * 0.5) / label.height));
  // The nodes: evenly spaced over the rest of the row, their block centered in it.
  const nx = x + PATH_W + 6, nw = w - PATH_W - 14, slot = nw / row.n;
  const cy = ry + (rh - ROW_H) / 2 + 6 + CAP_R;
  const cxOf = (t) => nx + slot * (t - 0.5);
  const radius = (t) => (t === row.n && row.n > 1 ? CAP_R : NODE_R);
  for (let t = 1; t < row.n; t++) {
    const done = row.state(t).state === 'owned' && row.state(t + 1).state === 'owned';
    const half = row.state(t).state === 'owned';
    g.lineStyle(IS_TOUCH ? 8 : 7, COLORS.frame, row.taken ? 0.15 : 0.3).lineBetween(cxOf(t), cy, cxOf(t + 1), cy);
    g.lineStyle(IS_TOUCH ? 5 : 4, done ? color : half ? mix(color, 0xffffff, 0.45) : 0xc9c0ae, 1).lineBetween(cxOf(t), cy, cxOf(t + 1), cy);
  }
  for (let t = 1; t <= row.n; t++) drawPerkNode(scene, m, row, t, cxOf(t), cy, radius(t), slot, onSelect);
}

function drawPerkNode(scene, m, row, t, cx, cy, r, slot, onSelect) {
  const st = row.state(t);
  const owned = st.state === 'owned', avail = st.state === 'available';
  const dim = st.state === 'taken' || st.state === 'future' || row.grey;
  const cap = r > NODE_R;
  const color = row.color, gold = row.gold || row.grey;
  const g = m.add(scene.add.graphics());
  g.fillStyle(0x000000, dim ? 0.12 : 0.28).fillCircle(cx + 1, cy + 3, r + 3);
  // The ring: the capstone's gold, else the path's color once owned, green when ready to research.
  if (cap && !row.grey) {
    g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, r + 5);
    g.fillStyle(dim ? 0xd8c48a : GOLD, 1).fillCircle(cx, cy, r + 3);
  }
  g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, r + 1);
  const ring = owned ? color : avail ? (gold ? 0xd99a00 : 0x6cbf2c) : dim ? 0xcfc6b3 : 0xb9b1a2;
  g.fillStyle(ring, 1).fillCircle(cx, cy, r - 1);
  const faceColor = owned ? mix(0xfff6dc, color, gold ? 0.45 : 0.3) : avail ? 0xfffaf0 : dim ? 0xe3dccd : 0xebe4d5;
  g.fillStyle(faceColor, 1).fillCircle(cx, cy, r - 5);
  g.fillStyle(0xffffff, 0.35).fillEllipse(cx, cy - r * 0.45, r * 1.1, r * 0.5);
  // The icon, or the type's picture standing in (dimmed when it can't be taken yet).
  const key = row.icon(t);
  if (st.hidden) {
    m.add(scene.add.text(cx, cy, '?', textStyle(Math.round(r * 0.95), '#ffffff')).setOrigin(0.5));
  } else {
    const has = scene.textures.exists(key);
    const img = m.add(scene.add.image(cx, cy + (has ? 0 : r * 0.08), has ? key : row.placeholder));
    fitIcon(img, (r - 5) * (has ? 1.6 : 1.45));
    if (dim) img.setAlpha(0.45);
    else if (!owned && !avail) img.setAlpha(0.7);
    if (!has && (dim || !owned)) img.setTint(dim ? 0x9a958c : 0xd8d2c4);
  }
  // Selected: a gold ring; hover: a light wash. Both go under the badges (v0.18, Brady: the ring sat over them).
  if (row.isSel(t)) {
    const sel = m.add(scene.add.graphics());
    sel.lineStyle(4, 0xffc83a, 1).strokeCircle(cx, cy, r + (cap ? 9 : 6));
    sel.lineStyle(1.5, COLORS.frame, 0.9).strokeCircle(cx, cy, r + (cap ? 11.5 : 8.5));
  }
  const hover = m.add(scene.add.graphics().setVisible(false));
  hover.fillStyle(0xffffff, 0.25).fillCircle(cx, cy, r - 1);
  // The tier number (top left) and the ready / researched badge (top right), on top of everything.
  const bg = m.add(scene.add.graphics());
  const bx = cx - r * 0.74, by = cy - r * 0.74, br = IS_TOUCH ? 11 : 10;
  bg.fillStyle(COLORS.frame, 1).fillCircle(bx, by, br + 2);
  bg.fillStyle(dim ? 0x8f887a : cap && !row.grey ? 0xd99a00 : shade(color, 0.85), 1).fillCircle(bx, by, br);
  m.add(scene.add.text(bx, by, String(t), textStyle(IS_TOUCH ? 14 : 13)).setOrigin(0.5));
  const rx = cx + r * 0.74;
  if (owned) {
    bg.fillStyle(COLORS.frame, 1).fillCircle(rx, by, br + 2);
    bg.fillStyle(0x4caf50, 1).fillCircle(rx, by, br);
    m.add(scene.add.text(rx, by, '✔', textStyle(IS_TOUCH ? 13 : 12)).setOrigin(0.5));
  } else if (avail && !st.short) {
    drawBadge(bg, rx, by, br - 1);
    m.add(scene.add.text(rx, by - 1, '!', textStyle(IS_TOUCH ? 15 : 14)).setOrigin(0.5));
  }
  // The name, then the price (or the state) under the node.
  const nameInk = gold ? (dim ? MASTERY_INK.dim : MASTERY_INK.name) : dim || st.hidden ? '#a89c88' : owned ? row.ink : COLORS.ink;
  const nameY = cy + CAP_R + 3;
  const name = m.add(scene.add.text(cx, nameY, row.title(t, st), bodyStyle(IS_TOUCH ? 15 : 14, nameInk, { fontStyle: 'bold' })).setOrigin(0.5, 0));
  fitWidth(name, slot - 6);
  const lineY = nameY + (IS_TOUCH ? 19 : 18) + 9;
  const lineInk = gold ? (owned ? row.ink : dim ? MASTERY_INK.dim : MASTERY_INK.line)
    : owned ? row.ink : avail ? (st.short ? COLORS.inkBad : COLORS.inkGood) : COLORS.inkDim;
  const style = bodyStyle(IS_TOUCH ? 14 : 13, lineInk, { fontStyle: 'bold' });
  if (st.costs && !dim) {
    const price = m.add(currencyCost(scene, st.costs, style, '', IS_TOUCH ? 17 : 16));
    const s = Math.min(1, (slot - 6) / price.width);
    price.setScale(s).setPosition(cx - (price.width * s) / 2, lineY);
  } else if (st.nodeLine) {
    fitWidth(m.add(scene.add.text(cx, lineY, st.nodeLine, style).setOrigin(0.5)), slot - 6);
  }
  const zone = m.add(scene.add.zone(cx - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8).setOrigin(0).setInteractive({ useHandCursor: true }));
  zone.on('pointerover', () => hover.setVisible(true));
  zone.on('pointerout', () => hover.setVisible(false));
  zone.on('pointerdown', () => onSelect(row.pick(t)));
}

/**
 * The details panel at (x, y), w x h: the selected tier's name, path and tier, what it does, a checklist of what
 * it needs, its cost, and one big action button (or a note on why there's none).
 * d = { type, path, tier, applies, checks: [[ok, text]], rp, button: { label, sub, ok, onClick } | null, note, noteGood }
 */
function drawDetails(scene, m, x, y, w, h, d) {
  const g = m.add(scene.add.graphics());
  g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, h, 14);
  g.fillStyle(0xf6f1e6, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 5, 13);
  g.fillStyle(d.color ?? PATH_COLORS[d.path], 1).fillRoundedRect(x + 2, y + 2, w - 4, 10, { tl: 13, tr: 13, bl: 0, br: 0 });
  const info = d.info || (d.hidden
    ? { name: 'Locked tier', desc: `Level up your RV Lab to ${d.tier} to reveal this tier and research it.` }
    : tierInfo(d.type, d.path, d.tier));
  let cy = y + 24;
  // (v0.18) The perk's icon at the top right, once Brady's picture for it exists.
  const iconKey = d.icon && scene.textures.exists(d.icon) ? d.icon : null;
  if (iconKey) {
    const ig = m.add(scene.add.graphics());
    ig.fillStyle(COLORS.frame, 1).fillCircle(x + w - 46, y + 50, 30);
    ig.fillStyle(d.color ?? PATH_COLORS[d.path], 1).fillCircle(x + w - 46, y + 50, 28);
    ig.fillStyle(0xfffaf0, 1).fillCircle(x + w - 46, y + 50, 24);
    fitIcon(m.add(scene.add.image(x + w - 46, y + 50, iconKey)), 40);
  }
  const title = m.add(scene.add.text(x + 20, cy, info.name, textStyle(26)));
  fitWidth(title, w - (iconKey ? 96 : 40));
  cy += 38;
  fitWidth(m.add(scene.add.text(x + 20, cy, d.subtitle || `Path ${d.path.toUpperCase()} · ${pathName(d.type, d.path)} · Tier ${d.tier}`, bodyStyle(14, d.ink || INK[d.path], { fontStyle: 'bold' }))), w - (iconKey ? 96 : 40));
  cy += 30;
  // What it does, who it applies to and the checklist, fitted above the button or note: when they'd run into it
  // (three checks under a long text), every line steps down a size until they fit (v0.15.4: the last check hid
  // under the Research button).
  const top = cy;
  const desc = m.add(scene.add.text(x + 20, cy, info.desc, bodyStyle(18, COLORS.ink, { wordWrap: { width: w - 40 }, lineSpacing: 4 })));
  const ap = d.applies ? m.add(scene.add.text(x + 20, cy, d.applies, bodyStyle(14, COLORS.inkDim, { fontStyle: 'italic', wordWrap: { width: w - 40 } }))) : null;
  const checks = (d.checks || []).map(([ok, text]) => [
    m.add(scene.add.text(x + 22, cy, ok ? '✔' : '✘', bodyStyle(15, ok ? COLORS.inkGood : COLORS.inkBad, { fontStyle: 'bold' }))),
    m.add(scene.add.text(x + 44, cy, text, bodyStyle(16, ok ? COLORS.ink : COLORS.inkBad, { wordWrap: { width: w - 64 } })))
  ]);
  let divider = null;
  const place = (k) => {
    let at = top;
    desc.setY(at); at += desc.height + 14 * k;
    if (ap) { ap.setY(at); at += ap.height + 12 * k; }
    at += 6 * k;
    if (checks.length) {
      divider = at - 10 * k;
      for (const [mark, check] of checks) { mark.setY(at); check.setY(at); at += Math.max(25 * k, check.height + 6 * k); }
    }
    return at;
  };
  // Type sizes, largest first: [description, applies, check, check mark, spacing].
  const SIZES = [[18, 14, 16, 15, 1], [17, 13, 15, 14, 0.85], [16, 13, 14, 13, 0.75], [15, 12, 13, 12, 0.65]];
  const by = y + h - 42;
  const fit = (limit) => {
    for (const [ds, as, cs, ms, k] of SIZES) {
      desc.setFontSize(ds).setLineSpacing(Math.round(4 * k));
      if (ap) ap.setFontSize(as);
      for (const [mark, check] of checks) { mark.setFontSize(ms); check.setFontSize(cs); }
      cy = place(k);
      if (cy <= limit) return;
    }
  };
  if (d.button) {
    fit(by - 33 - 6); // the button's top, less a gap
    // The price is on the button ("Research · 240 RP"); the RP balance is at the top right.
    const b = new Button(scene, x + w / 2, by, w - 40, 66, d.button.label, d.button.onClick, { color: d.buttonColor ?? (d.rp ? 0x8e5bd6 : COLORS.buttonGood), fontSize: 20, radius: 12, invalidFeedback: true });
    const reason = d.button.ok ? '' : d.button.sub || '';
    if (d.button.costs?.length) b.setCosts(markShort(scene.registry.get('gameState'), d.button.costs).costs, d.button.label, reason); // (short amounts red, v0.15.4)
    else b.setLabel(d.button.label, reason);
    b.sub.setScale(Math.min(1, (w - 56) / Math.max(1, b.sub.width))); // a long reason stays on the button (v0.15.4)
    b.setEnabled(!!d.button.ok);
    m.add(b);
  } else if (d.note) {
    // The note's box stands on the card's bottom (inside its border), between the card text's side margins, and grows
    // upward with its lines (v0.15.4: a three-line note ran over the card's border onto the Reset path button). The
    // text above makes room for it first; then a note still too tall gets smaller type.
    const bg = m.add(scene.add.graphics());
    const bottom = y + h - 14, padY = 10;
    const nt = m.add(scene.add.text(x + w / 2, 0, d.note, textStyle(17, d.noteGood ? '#b6f59a' : COLORS.textDim, { align: 'center', wordWrap: { width: w - 64 } })).setOrigin(0.5));
    fit(bottom - nt.height - padY * 2 - 8);
    for (let size = 16; nt.height + padY * 2 > bottom - cy - 8 && size >= 13; size--) nt.setFontSize(size);
    const boxH = nt.height + padY * 2;
    nt.setY(bottom - boxH / 2);
    bg.fillStyle(0x000000, 0.4).fillRoundedRect(x + 20, bottom - boxH, w - 40, boxH, 12);
  } else fit(y + h - 14);
  if (divider !== null) g.fillStyle(COLORS.frame, 0.15).fillRect(x + 20, divider, w - 40, 1);
}

/** Five pips, one per tier colored by its pick (same look as over buildings on the map), centered at (x, y). */
function drawPips(g, x, y, picks) {
  const R = 7, GAP = 18;
  g.fillStyle(0x000000, 0.45).fillRoundedRect(x - (GAP * MAX_TIER) / 2 - 4, y - R - 5, GAP * MAX_TIER + 8, R * 2 + 10, R + 5);
  for (let k = 0; k < MAX_TIER; k++) {
    const cx = x - (GAP * (MAX_TIER - 1)) / 2 + k * GAP;
    const pts = [{ x: cx, y: y - R }, { x: cx + R, y }, { x: cx, y: y + R }, { x: cx - R, y }];
    if (picks[k]) g.fillStyle(PATH_COLORS[picks[k]], 1).fillPoints(pts, true);
    g.lineStyle(1.5, picks[k] ? 0xffffff : 0x8a8a8a, 1).strokePoints(pts, true);
  }
}

// ======================= the RV Lab's Research =======================
/** The RV Lab window: pick a type in the strip along the top, research its perks (in Shakes). `startType` opens on a type. */
export function openResearchWindow(scene, gs, { onClose = null, startType = null, focusMastery = false, startTab = null } = {}) {
  let type = startType && ABILITY_TYPES.includes(startType) ? startType : null;
  let unfollow = () => {};
  let selected = null;
  let goldThresholds = [];
  const asked = new Set(); // perk icons already asked for (streamed in when the window shows their type)
  const m = new Modal(scene, { width: W, height: WIN_H, title: 'RV Lab · Research', header: 56, depth: 1000,
    onClose: () => { unfollow(); if (onClose) onClose(); } });

  const stateOf = (lab) => (p, t) => {
    const picks = labPicks(gs, type), count = picks.length;
    const locked = picks[0] || null;
    if (t <= count && picks[t - 1] === p) return { state: 'owned', line: '✔ Researched', nodeLine: 'Researched' };
    if (locked && locked !== p) return { state: 'taken', line: `Locked to Path ${locked.toUpperCase()}` };
    // Tiers past what the RV Lab can reach stay hidden (name and text) until it levels up, so a new player
    // sees a few options at a time instead of the whole tree.
    if (t > Math.max(1, lab)) return { state: t > count + 1 ? 'future' : 'locked', line: `Locked · RV Lab lv ${t}`, nodeLine: `RV Lab lv ${t}`, hidden: true };
    if (t > count + 1) return { state: 'future', line: `After tier ${t - 1}` };
    if (!lab) {
      const line = gs.buildings.some((b) => b.type === 'rvlab') ? 'RV Lab destroyed' : 'Build an RV Lab';
      return { state: 'locked', line, nodeLine: line };
    }
    if (t > lab) return { state: 'locked', line: `RV Lab level ${t}`, nodeLine: `RV Lab lv ${t}` };
    const cost = checkResearch(gs, type, p, t).cost;
    return { state: 'available', line: cost === 0 ? 'Research · Free' : '', nodeLine: cost === 0 ? 'Free' : '',
      costs: cost > 0 ? [{ currency: 'rp', amount: cost }] : null, short: (gs.researchPoints || 0) < cost };
  };
  /** The node to show: the next tier, on the path picked last (so climbing a path keeps going along it). */
  const firstPick = (st) => {
    const picks = labPicks(gs, type), next = Math.min(MAX_TIER, picks.length + 1);
    const last = picks[picks.length - 1];
    if (last) return { path: last, tier: next };
    return { path: PATH_KEYS.find((p) => st(p, next).state === 'available') || 'a', tier: next };
  };
  // Three tabs: Defenses, Economy (the economy buildings' trees) and Overdrive (locked until the Final Siege is
  // beaten). Open on the given type's tab, else on the first building with research ready, else the first defense.
  const TABS = [{ key: 'defenses', label: 'Defenses', types: DEFENSE_ABILITY_TYPES }, { key: 'economy', label: 'Economy', types: ECONOMY_ABILITY_TYPES }];
  const OD_TAB = { key: 'overdrive', label: 'Overdrive', types: overdriveTracks() };
  if (!type) type = ABILITY_TYPES.find((t) => canResearchFor(gs, t)) || DEFENSE_ABILITY_TYPES[0];
  let tab = ECONOMY_ABILITY_TYPES.includes(type) ? 'economy' : 'defenses';
  // The Overdrive tab: `odFocus` is the track whose card is outlined (the building it was opened from).
  let odFocus = isTrack(startType) ? startType : null;
  if (startTab === 'overdrive') tab = 'overdrive';
  const odReady = () => gs.finaleBeaten && overdriveTracks().some((t) => { const o = overdriveTrack(gs, t); return o && !o.reason; });

  const shakeCost = (amount) => amount > 0 ? [{ currency: 'rp', amount }] : [];
  const confirmResearch = (name, costs, onConfirm) => confirmDialog(scene, {
    title: 'Research perk?', lines: costs.length ? [name] : [name, 'Free research'], costs,
    confirmLabel: 'Research', confirmColor: COLORS.buttonGood, onConfirm
  });

  /** "Applies to every Cannon (3 now), whatever its level." */
  const appliesText = (owned) => {
    const n = gs.buildings.filter((b) => b.type === type).length;
    return `${owned ? 'On' : 'Applies to'} every ${buildingName(type)}${n ? ` (${n} now)` : ''}, whatever its level.`;
  };

  /** Does this type show its Mastery row? (Every mergeable type; greyed out until it has a merged building.) */
  const masteryShown = (t) => isMergeable(t);
  const masteryOpen = (t) => isMergeable(t) && hasMergedOf(gs, t);
  // A merged building's Mastery button opens on the Mastery row (its next tier), when the type has one.
  if (focusMastery && type && masteryOpen(type)) selected = { mastery: true, tier: Math.min(masteryTierCount(type), masteryLevel(gs, type) + 1) };

  /** Stream in the type's perk icons that exist and aren't loaded yet, then redraw with them. */
  const wantIcons = (t) => {
    const keys = perkIconKeys(t).filter((k) => !asked.has(k) && imagePath(k) && !scene.textures.exists(k));
    if (!keys.length) return;
    keys.forEach((k) => asked.add(k));
    requestImages(keys, { front: true }).then(() => { if (m.frame && type === t && tab !== 'overdrive') refresh(); });
  };

  const selectType = (t) => {
    if (t === type) return;
    type = t;
    selected = null;
    refresh();
  };

  /** The tabs over the strip's left end: the selected one green (Overdrive blue), a red "!" on one with research ready. */
  const drawTabs = () => {
    const tabs = [...TABS, OD_TAB];
    tabs.forEach((tb, i) => {
      const tw = (TABS_W - 6 * (tabs.length - 1)) / tabs.length, tx = m.x + 22 + i * (tw + 6), th = IS_TOUCH ? 48 : 36;
      const ty = m.y + INFO_Y - th / 2, on = tb.key === tab;
      const odLocked = tb.key === 'overdrive' && !gs.finaleBeaten;
      const g = m.add(scene.add.graphics());
      g.fillStyle(COLORS.frame, 1).fillRoundedRect(tx, ty, tw, th, 9);
      g.fillStyle(on ? (tb.key === 'overdrive' ? (odLocked ? 0x6c7a89 : OD_BLUE) : 0x6cbf2c) : 0x4a4f5a, 1).fillRoundedRect(tx + 2, ty + 2, tw - 4, th - 5, 8);
      g.fillStyle(0xffffff, 0.18).fillRoundedRect(tx + 5, ty + 4, tw - 10, 7, 4);
      // A red "!" inside the tab's right end (not over its corner, where it ran into the next tab), or the padlock
      // of the locked Overdrive tab; the label moves left to make room.
      const ready = tb.key === 'overdrive' ? odReady() : tb.types.some((t) => canResearchFor(gs, t));
      const mark = ready || odLocked;
      const cy = ty + th / 2 - 2;
      const label = m.add(scene.add.text(tx + (mark ? (tw - 18) / 2 + 2 : tw / 2), cy, tb.label, textStyle(16, odLocked && !on ? '#c9cdd4' : COLORS.text)).setOrigin(0.5));
      fitWidth(label, tw - (mark ? 30 : 12));
      if (ready) {
        drawBadge(g, tx + tw - 13, cy, 7);
        m.add(scene.add.text(tx + tw - 13, cy, '!', textStyle(11)).setOrigin(0.5));
      } else if (odLocked) drawLock(g, tx + tw - 14, cy, 16, 0xe9e1cf);
      const zone = m.add(scene.add.zone(tx, ty, tw, th).setOrigin(0).setInteractive({ useHandCursor: true }));
      zone.on('pointerdown', () => {
        if (tab === tb.key) return;
        tab = tb.key;
        if (tab === 'overdrive') { refresh(); return; } // (keeps `type` for coming back to research)
        type = tb.types.find((t) => canResearchFor(gs, t)) || tb.types[0];
        selected = null;
        refresh();
      });
    });
  };

  /**
   * The strip of the tab's types along the top: ◀ and ▶ step to the previous / next type (wrapping), and the strip
   * shows the page the selected type is on (dots under it when there's more than one). Each tile: the picture, five
   * bars for its picks, a red "!" when it has research ready, the merge gear when the village has a merged one.
   */
  const drawStrip = () => {
    const types = TABS.find((tb) => tb.key === tab).types;
    const x0 = m.x + 22, x1 = m.x + W - 22, y = m.y + TOP;
    const AW = IS_TOUCH ? 60 : 48, idx = Math.max(0, types.indexOf(type));
    const step = (dir) => selectType(types[(idx + dir + types.length) % types.length]);
    const nav = { color: COLORS.buttonBlue, radius: 10 };
    m.add(new Button(scene, x0 + AW / 2, y + STRIP_H / 2 - 2, AW, STRIP_H - 8, '', () => step(-1), { ...nav, icon: 'left' }));
    m.add(new Button(scene, x1 - AW / 2, y + STRIP_H / 2 - 2, AW, STRIP_H - 8, '', () => step(1), { ...nav, icon: 'right' }));
    const in0 = x0 + AW + 10, inW = x1 - AW - 10 - in0;
    const per = Math.max(1, Math.floor((inW + TILE_GAP) / (TILE_W + TILE_GAP)));
    const page = Math.floor(idx / per), pages = Math.ceil(types.length / per);
    const shown = types.slice(page * per, page * per + per);
    const g = m.add(scene.add.graphics());
    g.fillStyle(COLORS.frame, 0.12).fillRoundedRect(in0 - 4, y, inW + 8, STRIP_H, 12);
    // A page's tiles keep the slots of a full page, from the left (v0.18, Brady): a last page with fewer types
    // doesn't center them.
    const total = per * TILE_W + (per - 1) * TILE_GAP;
    const th = STRIP_H - 8, ty = y + 4;
    shown.forEach((t, i) => {
      const tx = in0 + (inW - total) / 2 + i * (TILE_W + TILE_GAP), sel = t === type;
      g.fillStyle(COLORS.frame, sel ? 1 : 0.25).fillRoundedRect(tx, ty, TILE_W, th, 10);
      g.fillStyle(sel ? 0x6cbf2c : 0xf3ecdd, 1).fillRoundedRect(tx + 2, ty + 2, TILE_W - 4, th - 5, 9);
      g.fillStyle(0xffffff, sel ? 0.22 : 0.4).fillRoundedRect(tx + 5, ty + 4, TILE_W - 10, 8, 4);
      const pic = m.add(scene.add.image(tx + TILE_W / 2, ty + th - 13, typePicture(scene, t)).setOrigin(0.5, 1));
      fitIcon(pic, TILE_W - 12, th - 20);
      // Five bars for its picks, along the tile's bottom.
      const picks = labPicks(gs, t), bw = (TILE_W - 16 - 4 * 2) / MAX_TIER;
      for (let d = 0; d < MAX_TIER; d++) {
        g.fillStyle(picks[d] ? PATH_COLORS[picks[d]] : sel ? 0x3f7a1c : 0xcfc6b3, 1).fillRoundedRect(tx + 8 + d * (bw + 2), ty + th - 10, bw, 4, 2);
      }
      if (masteryOpen(t) && scene.textures.exists(MERGE_GEAR)) m.add(fitIcon(scene.add.image(tx + 11, ty + 11, MERGE_GEAR), 18));
      if (canResearchFor(gs, t)) {
        drawBadge(g, tx + TILE_W - 9, ty + 9, 7);
        m.add(scene.add.text(tx + TILE_W - 9, ty + 9, '!', textStyle(11)).setOrigin(0.5));
      }
      const hover = m.add(scene.add.graphics().setVisible(false));
      hover.fillStyle(0xffffff, 0.22).fillRoundedRect(tx + 2, ty + 2, TILE_W - 4, th - 5, 9);
      const zone = m.add(scene.add.zone(tx, ty, TILE_W, th).setOrigin(0).setInteractive({ useHandCursor: true }));
      zone.on('pointerover', () => hover.setVisible(!sel));
      zone.on('pointerout', () => hover.setVisible(false));
      zone.on('pointerdown', () => selectType(t));
      zone.on('wheel', (p, dx, dy) => step(Math.sign(dy)));
    });
    if (pages > 1) {
      for (let k = 0; k < pages; k++) {
        const dx = in0 + inW / 2 + (k - (pages - 1) / 2) * 12;
        g.fillStyle(k === page ? COLORS.frame : 0x9a958c, k === page ? 0.9 : 0.5).fillCircle(dx, y + STRIP_H + (IS_TOUCH ? 1 : 3), 3);
      }
    }
  };

  /** The type's card on the left: name, picture, how many are built, its picks, its path, and Reset path. */
  const drawCard = (x, y, w, h) => {
    const g = m.add(scene.add.graphics());
    const own = gs.buildings.filter((b) => b.type === type);
    const level = own.reduce((top, b) => Math.max(top, b.level || 1), 1);
    const picTop = y + 58, picBottom = y + (IS_TOUCH ? 210 : 206);
    drawShowcaseCard(g, x, y, w, h, { tileY: picBottom - 10, tileW: 58 });
    const name = m.add(scene.add.text(x + w / 2, y + 32, buildingName(type), textStyle(19, COLORS.text, { align: 'center', wordWrap: { width: w - 20 } })).setOrigin(0.5));
    name.setScale(Math.min(1, (w - 16) / name.width, 46 / name.height));
    const pic = m.add(scene.add.image(x + w / 2, picBottom, typePicture(scene, type, level)).setOrigin(0.5, 1));
    fitIcon(pic, w - 34, picBottom - picTop);
    let cy = picBottom + 10;
    drawCardStrip(g, x + 10, cy, w - 20, 30);
    const merged = own.filter((b) => b.merged).length;
    const built = own.length ? `${own.length} built${merged ? ` · ${merged} merged` : ''}` : 'None built yet';
    fitWidth(m.add(scene.add.text(x + w / 2, cy + 15, built, textStyle(15)).setOrigin(0.5)), w - 30);
    cy += 52;
    drawPips(g, x + w / 2, cy, labPicks(gs, type));
    cy += 26;
    const locked = lockedPath(gs, type), count = labTierCount(gs, type);
    if (locked) {
      const pill = m.add(scene.add.graphics());
      pill.fillStyle(COLORS.frame, 1).fillRoundedRect(x + 12, cy, w - 24, 30, 15);
      pill.fillStyle(PATH_COLORS[locked], 1).fillRoundedRect(x + 14, cy + 2, w - 28, 25, 13);
      fitWidth(m.add(scene.add.text(x + w / 2, cy + 14, `Path ${locked.toUpperCase()} · ${pathName(type, locked)}`, textStyle(14)).setOrigin(0.5)), w - 40);
    } else {
      m.add(scene.add.text(x + w / 2, cy + 15, 'Your first perk picks its path.', textStyle(14, COLORS.textDim, { align: 'center', wordWrap: { width: w - 28 } })).setOrigin(0.5, 0.5));
    }
    // Paid respec: clears this type's path (its picks are not refunded) so it can take another. Always its normal
    // price (v0.8.3: merging no longer gives a free reset).
    const by = y + h - 36;
    if (count > 0) {
      const rc = checkRespec(gs, type);
      const rb = new Button(scene, x + w / 2, by, w - 20, 56, 'Reset path', () => {
        confirmDialog(scene, {
          title: 'Reset path?',
          lines: [`Reset the ${buildingName(type)} path?`,
            `Its ${count} researched tier${count > 1 ? 's' : ''} are lost (no refund) and you pick a path again.`],
          confirmLabel: 'Reset', costs: shakeCost(rc.cost), onConfirm: () => { if (gs.respecPath(type).ok) { selected = null; refresh(); } }
        });
      }, { color: 0x8e5bd6, fontSize: 18, radius: 12, invalidFeedback: true });
      rb.setCosts(markShort(gs, shakeCost(rc.cost)).costs, 'Reset path', rc.ok ? '' : rc.reason || '').setEnabled(rc.ok); // (short amounts red, v0.15.4)
      if (rb.sub) rb.sub.setScale(Math.min(1, (w - 34) / Math.max(1, rb.sub.width)));
      m.add(rb);
    } else {
      const note = m.add(scene.add.text(x + w / 2, by, `Perks go onto every ${buildingName(type)} at once.`,
        bodyStyle(IS_TOUCH ? 15 : 14, '#e8f1ff', { align: 'center', fontStyle: 'bold', wordWrap: { width: w - 28 } })).setOrigin(0.5));
      note.setScale(Math.min(1, 60 / note.height));
    }
  };

  const refresh = () => {
    if (!m.frame) return;
    m.clear();
    const lab = labLevel(gs);
    const od = tab === 'overdrive';
    m.setTitle(od ? 'RV Lab · Overdrive' : lab ? `RV Lab · Research (level ${lab}: tiers 1-${lab})` : 'RV Lab · Research');
    infoLine(scene, m, gs, 'research', od
      ? (gs.finaleBeaten ? 'Power past the top level: each level boosts every building of a type at once.' : 'Overdrive opens once you beat the Final Siege.')
      : lab
      ? 'Your first pick locks the path (A, B or C). Perks go onto every building of that type.'
      : 'Build or rebuild an RV Lab to research.', W - (od ? 560 : 300) - TABS_W, m.x + 22 + TABS_W + 14);
    drawTabs();
    if (od) { drawOverdriveTab(); return; }
    balance(scene, m, gs, true, m.x + W - 22, m.y + INFO_Y);
    drawStrip();

    const mastery = masteryShown(type);
    goldThresholds = mastery ? mergeConfig(type).mastery.goldCosts.map((cost) => gs.gold >= cost) : [];
    if (selected && selected.mastery && !mastery) selected = null;
    const st = stateOf(lab);
    if (!selected) selected = firstPick(st);
    const cardX = m.x + 22, by = m.y + BODY_Y;
    const panelX = m.x + W - 22 - PANEL_W;
    const rowsX = cardX + CARD_W + 12, rowsW = panelX - 12 - rowsX;
    drawCard(cardX, by, CARD_W, BODY_H);

    // The rows: the three paths, then the gold Mastery row for a type that can merge.
    const locked = lockedPath(gs, type);
    const placeholder = typePicture(scene, type, 1);
    const rows = PATH_KEYS.map((p) => ({
      color: PATH_COLORS[p], ink: INK[p], letter: p.toUpperCase(), name: pathName(type, p), n: MAX_TIER, placeholder,
      state: (t) => st(p, t), title: (t, s) => (s.hidden ? '? ? ?' : tierInfo(type, p, t).name), icon: (t) => perkIconKey(type, p, t),
      isSel: (t) => !selected.mastery && selected.path === p && selected.tier === t, pick: (t) => ({ path: p, tier: t }),
      taken: !!locked && locked !== p
    }));
    const masteryLocked = mastery && !masteryOpen(type);
    if (mastery) {
      const have = masteryLevel(gs, type);
      const masteryCosts = (info) => [{ currency: 'gold', amount: info.goldCost }, ...shakeCost(info.cost)];
      const mState = (t) => {
        if (masteryLocked) return { state: 'future', line: t === 1 ? 'Merge to unlock' : `After Mastery ${t - 1}`, nodeLine: t === 1 ? 'Merge to unlock' : '' };
        if (t <= have) return { state: 'owned', line: '✔ Mastered', nodeLine: 'Mastered' };
        if (t > have + 1) return { state: 'future', line: `After Mastery ${t - 1}` };
        const info = masteryTier(type, t);
        if (lab < info.labLevel) return { state: 'locked', line: `Locked · RV Lab lv ${info.labLevel}`, nodeLine: `RV Lab lv ${info.labLevel}` };
        return { state: 'available', costs: masteryCosts(info), short: (gs.researchPoints || 0) < info.cost || gs.gold < info.goldCost };
      };
      rows.push({
        color: masteryLocked ? MASTERY_GREY : GOLD, ink: masteryLocked ? '#8c8170' : GOLD_INK, letter: '★', name: 'Mastery',
        n: masteryTierCount(type), placeholder, gold: !masteryLocked, grey: masteryLocked,
        state: mState, title: (t) => masteryTier(type, t).name, icon: (t) => perkIconKey(type, 'm', t),
        isSel: (t) => !!selected.mastery && selected.tier === t, pick: (t) => ({ mastery: true, tier: t })
      });
      if (selected.mastery) {
        // The Mastery tier's details: what it does, what it needs, and its Research button (gold).
        const t = selected.tier, info = masteryTier(type, t), mc = checkMastery(gs, type, t), s = mState(t), M = mergeConfig(type);
        const n = gs.buildings.filter((b) => b.type === type && b.merged).length;
        const detail = {
          type, path: 'a', tier: t, rp: true, color: GOLD, ink: GOLD_INK, buttonColor: 0xd9a21b, icon: perkIconKey(type, 'm', t),
          info: { name: info.name, desc: info.desc }, subtitle: `Mastery ${t} · ${M.ability} (${M.name})`,
          applies: `${s.state === 'owned' ? 'On' : 'Applies to'} every ${M.name} (${n} now). Not part of the path lock.`,
          checks: s.state === 'owned' ? [] : [
            [lab >= info.labLevel, `RV Lab level ${info.labLevel}${lab ? ` (yours: ${lab})` : ''}`],
            ...(t > 1 ? [[have >= t - 1, `Mastery ${t - 1} first`]] : []),
            [!isWaveActive(gs), 'Not during a wave']
          ],
          button: null
        };
        if (masteryLocked) {
          detail.color = MASTERY_GREY; detail.ink = '#8c8170';
          detail.applies = `Opens once you have a ${M.name}. Not part of the path lock.`;
          detail.checks = [[false, `A ${M.name} (merge two)`], ...detail.checks.filter(([, label]) => !/^Mastery \d first$/.test(label))];
          detail.button = { label: 'Research', costs: masteryCosts(info), ok: false, sub: needsMergeReason(type) };
        } else if (s.state === 'owned') {
          detail.note = have === masteryTierCount(type) ? '✔ Fully mastered' : '✔ Mastered';
          detail.noteGood = true;
        } else {
          const target = type;
          const costs = masteryCosts(info);
          detail.button = { label: 'Research', costs, ok: mc.ok, sub: mc.reason, onClick: () => confirmResearch(info.name, costs, () => {
            if (checkMastery(gs, target, t).ok && gs.researchMastery(target, t).ok) {
              selected = { mastery: true, tier: Math.min(masteryTierCount(target), t + 1) };
              refresh();
            }
          }) };
        }
        drawDetails(scene, m, panelX, by, PANEL_W, BODY_H, detail);
      }
    }
    drawPerkRows(scene, m, rowsX, by, rowsW, BODY_H, rows, (sel) => { selected = sel; refresh(); });

    if (!selected.mastery) {
      const { path, tier } = selected;
      const s = st(path, tier);
      const c = checkResearch(gs, type, path, tier);
      const count = labTierCount(gs, type);
      const checks = s.state === 'owned' || s.state === 'taken' || s.hidden ? [] : [
        [lab >= tier, `RV Lab level ${tier}${lab ? ` (yours: ${lab})` : ''}`],
        ...(tier > 1 ? [[count >= tier - 1, `Tier ${tier - 1} first`]] : []),
        [!isWaveActive(gs), 'Not during a wave']
      ];
      const detail = { type, path, tier, checks, hidden: !!s.hidden, applies: s.state === 'taken' || s.hidden ? '' : appliesText(s.state === 'owned'), rp: true, button: null,
        icon: s.hidden ? null : perkIconKey(type, path, tier) };
      if (!locked && !s.hidden && s.state === 'available') detail.applies += ' Picking it locks every ' + buildingName(type) + ' to Path ' + path.toUpperCase() + '.';
      if (s.hidden) detail.button = { label: 'Research', costs: shakeCost(researchCost(tier)), ok: false, sub: c.reason };
      else if (s.state === 'owned') { detail.note = count === MAX_TIER ? '✔ Fully researched' : '✔ Researched'; detail.noteGood = true; }
      else if (s.state === 'taken') detail.note = `Your ${buildingName(type)}s are locked to Path ${locked.toUpperCase()}. Reset the path to switch.`;
      else {
        const target = type;
        detail.button = { label: c.cost === 0 ? 'Research (free)' : 'Research', costs: shakeCost(c.cost ?? researchCost(tier)), ok: c.ok, sub: c.reason,
          onClick: () => confirmResearch(tierInfo(target, path, tier).name, shakeCost(c.cost), () => {
            if (gs.researchAbility(target, path, tier).ok) { selected = { path, tier: Math.min(MAX_TIER, tier + 1) }; refresh(); }
          }) };
      }
      drawDetails(scene, m, panelX, by, PANEL_W, BODY_H, detail);
    }
    wantIcons(type);
  };
  /**
   * The Overdrive tab: a summary card on the left (icon, Overdrive Power, what it does) and one card per track in two
   * columns (picture, name, level and bonus, the next level's price on its Upgrade button, or why it can't be bought).
   * Before the Final Siege is beaten every card is greyed with a padlock and the summary says what opens it.
   */
  const drawOverdriveTab = () => {
    const SUM_W = 234;
    const lx = m.x + 22, ly = m.y + TOP, areaH = BODY_Y + BODY_H - TOP;
    const right = m.x + W - 22;
    const open = !!gs.finaleBeaten;
    balance(scene, m, gs, false, balance(scene, m, gs, true, right, m.y + INFO_Y) - 10, m.y + INFO_Y);
    // Summary card.
    const g = m.add(scene.add.graphics());
    g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(lx, ly, SUM_W, areaH, 14);
    g.fillStyle(0xf6f1e6, 1).fillRoundedRect(lx + 2, ly + 2, SUM_W - 4, areaH - 5, 13);
    g.fillStyle(open ? OD_BLUE : 0x6c7a89, 1).fillRoundedRect(lx + 2, ly + 2, SUM_W - 4, 10, { tl: 13, tr: 13, bl: 0, br: 0 });
    const icon = Math.min(110, areaH * 0.24);
    const odIcon = fitIcon(m.add(scene.add.image(lx + SUM_W / 2, ly + 22 + icon / 2, TEX.overdrive)), icon);
    if (!open) {
      odIcon.setAlpha(0.55);
      const lk = m.add(scene.add.graphics());
      lk.fillStyle(COLORS.frame, 0.85).fillCircle(lx + SUM_W / 2 + icon * 0.34, ly + 22 + icon * 0.8, 20);
      drawLock(lk, lx + SUM_W / 2 + icon * 0.34, ly + 22 + icon * 0.8 + 1, 22);
    }
    let sy = ly + 34 + icon;
    m.add(scene.add.text(lx + SUM_W / 2, sy, open ? 'Overdrive Power' : 'Locked', bodyStyle(15, COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0.5, 0));
    const power = overdriveTracks().reduce((sum, t) => sum + (gs.overdrive?.[t] || 0), 0);
    sy += 22;
    const head = m.add(scene.add.text(lx + SUM_W / 2, sy, open ? power.toLocaleString('en-US') : `Final Siege · Wave ${CONFIG.rules.finale.wave}`, textStyle(open ? 32 : 20)).setOrigin(0.5, 0));
    fitWidth(head, SUM_W - 24);
    sy += open ? 50 : 38;
    const text = open
      ? 'Every level adds damage and health to every building of a type, merged ones too, or to a Level 20 hero. Each level adds a little less, up to almost +50%.'
      : `Beat the Final Siege at wave ${CONFIG.rules.finale.wave} to open Overdrive: levels past the top for every defense type and Level 20 hero, adding damage and health.`;
    const desc = m.add(scene.add.text(lx + 16, sy, text, bodyStyle(15, COLORS.ink, { wordWrap: { width: SUM_W - 32 }, lineSpacing: 3 })));
    const note = m.add(scene.add.text(lx + 16, ly + areaH - 16, 'Between waves only. Your Power shows on your profile and the leaderboard.',
      bodyStyle(13, COLORS.inkDim, { fontStyle: 'italic', wordWrap: { width: SUM_W - 32 } })).setOrigin(0, 1));
    if (desc.y + desc.height > note.y - note.height - 8) desc.setFontSize(13);
    // The track cards, column by column.
    const gx = lx + SUM_W + 14, gap = 8, cols = 2;
    const rows = Math.ceil(overdriveTracks().length / cols);
    const cw = (right - gx - gap) / cols, ch = (areaH - gap * (rows - 1)) / rows;
    overdriveTracks().forEach((t, i) => drawOverdriveCard(t, gx + Math.floor(i / rows) * (cw + gap), ly + (i % rows) * (ch + gap), cw, ch));
  };

  const drawOverdriveCard = (t, x, y, w, h) => {
    const o = overdriveTrack(gs, t);
    const focus = !!o && t === odFocus;
    const g = m.add(scene.add.graphics());
    g.fillStyle(focus ? OD_BLUE : COLORS.frame, focus ? 1 : 0.2).fillRoundedRect(x, y, w, h, 9);
    g.fillStyle(focus ? 0xe4efff : o ? 0xf3ecdd : 0xe6e0d3, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 5, 8);
    // Picture tile: the hero, or the building at the village's level.
    const tile = h - 10;
    g.fillStyle(focus ? 0xc7dcf7 : 0xe3dac6, 1).fillRoundedRect(x + 6, y + 4, tile, tile, 6);
    const own = o ? o.building : null;
    const heroPic = HERO_PIC[t] && scene.textures.exists(HERO_PIC[t]) ? HERO_PIC[t] : null;
    const pic = m.add(scene.add.image(x + 6 + tile / 2, y + 4 + tile / 2, heroPic || buildingTextureKey(scene, t, own ? own.level : 1)));
    fitIcon(pic, tile - 4, tile - 4);
    if (!own) pic.setAlpha(0.45);
    // Name, then the level line (or why it can't be bought).
    const bw = Math.min(200, w * 0.42), nx = x + tile + 14, textW = w - tile - 14 - (o ? bw + 14 : 40);
    const name = m.add(scene.add.text(nx, y + h / 2 - 1, overdriveName(t), bodyStyle(IS_TOUCH ? 18 : 16, o ? COLORS.ink : '#8c8170', { fontStyle: 'bold' })).setOrigin(0, 1));
    fitWidth(name, textW);
    if (!o) {
      // Locked until the Final Siege is beaten: the padlock instead of the Upgrade button.
      fitWidth(m.add(scene.add.text(nx, y + h / 2 + 1, 'Opens after the Final Siege', bodyStyle(IS_TOUCH ? 15 : 14, COLORS.inkDim, { fontStyle: 'bold' }))), textW);
      const lk = m.add(scene.add.graphics());
      drawLock(lk, x + w - 24, y + h / 2, Math.min(24, h * 0.45), 0x8c8170);
      return;
    }
    const blocked = o.reason && o.reason !== 'More resources needed';
    const line = blocked ? `Level ${o.level} · ${o.reason}`
      : `Level ${o.level}${o.level ? ` (${overdriveBonusText(o.level)})` : ''} → ${overdriveBonusText(o.level + 1)}`;
    const sub = m.add(scene.add.text(nx, y + h / 2 + 1, line, bodyStyle(IS_TOUCH ? 15 : 14, blocked ? COLORS.inkBad : OD_INK, { fontStyle: 'bold' })));
    fitWidth(sub, textW);
    // Select the card (outlined), then the Upgrade button with the next level's price.
    const zone = m.add(scene.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }));
    zone.on('pointerdown', () => { if (odFocus !== t) { odFocus = t; refresh(); } });
    const costs = overdriveCosts(o.cost);
    const btn = new Button(scene, x + w - bw / 2 - 7, y + h / 2 - 1, bw, h - 14, '', () => {
      if (!own || o.reason) return;
      odFocus = t;
      confirmDialog(scene, {
        title: 'Upgrade Overdrive?', lines: [overdriveName(t), `Level ${o.level + 1} · ${overdriveBonusText(o.level + 1)} damage and HP`],
        costs, confirmLabel: 'Upgrade', confirmColor: COLORS.buttonGood,
        onConfirm: () => { gs.upgradeOverdrive(own.id, o.level); refresh(); }
      });
    }, { color: COLORS.buttonGood, fontSize: 15, radius: 9, invalidFeedback: true });
    const priced = markShort(gs, costs);
    btn.setCosts(priced.costs, '', '').setEnabled(!o.reason).setAffordable(priced.ok); // (short amounts red)
    m.add(btn);
  };

  const stopFollowing = follow(scene, gs, refresh);
  const onGoldChanged = () => {
    if (tab === 'overdrive') { refresh(); return; }
    if (goldThresholds.some((met, index) => met !== (gs.gold >= mergeConfig(type).mastery.goldCosts[index]))) refresh();
  };
  gs.on('goldChanged', onGoldChanged, m);
  unfollow = () => {
    stopFollowing();
    gs.off('goldChanged', onGoldChanged, m);
    scene.events.off('shutdown', unfollow);
  };
  scene.events.once('shutdown', unfollow);
  refresh();
  return m;
}

/** Short summary of a defense's picks for its info panel: "Heavy Shot: tiers 1, 3" per path. */
export function abilitySummary(b) {
  return PATH_KEYS.map((p) => {
    const tiers = pathTiers(b, p);
    const text = tiers.length ? `${pathName(b.type, p)}: tier${tiers.length > 1 ? 's' : ''} ${tiers.join(', ')}` : `${pathName(b.type, p)}: none`;
    return { path: p, text, color: PATH_TEXT_COLORS[p] };
  });
}
