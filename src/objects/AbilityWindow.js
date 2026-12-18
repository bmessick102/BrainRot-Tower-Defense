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
import Phaser from 'phaser';
import { Modal, confirmDialog } from './Modal.js';
import { Button } from './Button.js';
import { currencyCost, markShort } from './CurrencyCost.js';
import { addStatusChip } from './StatusChip.js';
import { buildingTextureKey, buildingPictureKey, isMergedStandIn, showcaseFooting } from './BuildingView.js';
import { drawBadge, fitWidth, fitIcon, fillGradientRounded, drawWindow, drawRibbon, drawLabelPill } from './uiDraw.js';
import { abilityIcon } from './MergeIcons.js';
import { drawShowcaseTile, drawFacts, drawYellowTag, standAltar, drawStatBars } from './PurchasePreview.js';
import { openOverdriveConfirm, overdriveWhat } from './OverdriveConfirmWindow.js';
import { statIconFor } from './UpgradeWindow.js';
import { overdriveBars, trimBars } from '../logic/perkStats.js';
import { odGuideHint, odGuideStep, OD_GUIDE } from '../logic/overdriveGuide.js';
import { openPerkConfirm } from './PerkConfirmWindow.js';
import { COLORS, bodyStyle, textStyle, mix, shade, RP_TEXT_COLOR, BODY_OUTLINE } from '../theme.js';
import { rpText } from '../logic/researchPoints.js';
import { PATH_COLORS, MASTERY_COLORS, MASTERY_BUTTONS, MASTERY_INK as MASTERY_PATH_INKS, perkLevelFor } from '../abilityConfig.js';
import {
  ABILITY_TYPES, DEFENSE_ABILITY_TYPES, ECONOMY_ABILITY_TYPES, MAX_TIER, tierInfo, pathName, labLevel, labPicks, labTierCount,
  checkResearch, canResearchFor, researchCost, lockedPath, checkRespec, labMaxTier, labLevelForTier, pathKeysOf, tierCountOf, maxTierOf
} from '../logic/abilities.js';
import { buildingName } from '../logic/buildings.js';
import { formatGold } from '../logic/economy.js';
import { isWaveActive } from '../logic/util.js';
import { labGuideHint } from '../logic/labGuide.js';
import { LAB_NOTE, pickFontSize } from '../logic/guideFit.js';
import { notifyGuideMessage, playClick } from '../audio.js';
import { TEX, MASTERY_ICON, PERK_PATH_ICON } from '../assetKeys.js';
import { isMergeable, hasMergedOf, masteryLevel, masteryTier, masteryTierCount, checkMastery, needsMergeReason, masteryTiersAtLab, masteryPathFromTier, masteryPrice, basePathDone,
  masteryPathOf, masteryPathName, checkMasteryRespec, MASTERY_PATHS } from '../logic/merge.js';
import { mergeConfig, maxLevel, townHallLevel } from '../logic/buildings.js';
import { MERGE_GEAR } from './BuildingView.js';
import { IS_TOUCH } from '../device.js';
import { overdriveTracks, overdriveTrack, isTrack, overdriveCost, overdriveBonus, overdriveShowcase, overdrivePreview } from '../logic/overdrive.js';
import { overdriveName, overdriveBonusText, overdriveCosts } from './LateGameWindow.js';
import { HERO_TYPES } from '../logic/buildings.js';
import { CONFIG } from '../config.js';
import { requestImages } from '../assetLoader.js';
import { imagePath, levelArtKey } from '../assetPlan.js';
import { placeIcon, iconTexture, hasPerkArt, loadPerkIcons, prefetchPerkIcons } from '../perkIcons.js';
import { PerkRowFx } from './PerkRowFx.js';
import { HERO_PICS } from '../heroList.js';

// Layout (pixels). Under the title one row (ROW1_Y, STRIP_H tall): the Defenses / Economy / Overdrive tabs on the
// left, the type strip in the middle and the Shakes balance on the right (v0.18: the info line under the title is gone,
// for bigger perk circles). Then, only while the RV Lab guide has something to say, its yellow note; then the body:
// the type's card on the left, the perk rows in the middle, the details panel on the right.
const ROW1_Y = 64;                                    // under the title bar (it ends at 60)
const STRIP_H = IS_TOUCH ? 68 : 62;
const BODY_Y = ROW1_Y + STRIP_H + 8;                  // (the strip's page dots sit in the gap)
const WIN_H = 708;
const PILL_W = 200;                                   // the room kept for the Shakes balance at the row's right end
// The perk rows (v0.18, Brady: big circles for the perk icons, and no text ever running past its row, on any screen).
// Each row's room, top to bottom: ROW_PAD_T, the capstone's gold frame and the selection ring over it (SEL_OUT past
// its radius), the capstone, its frame again, NAME_GAP, the name, the price or state line, ROW_PAD_B. The name's and line's heights are measured,
// and the capstone takes what's left (drawPerkRows), so the text always fits whatever the window's height.
const ROW_GAP = 4, ROW_PAD_T = 2, ROW_PAD_B = 3, NAME_GAP = 2, SEL_OUT = 6;
const NODE_INSET = 3;                                 // the other tiers' radius under the capstone's (it has a gold frame too)
const NAME_SIZE = 15, LINE_SIZE = 14;
const MIN_CAP_R = 20, MAX_CAP_R = 64;                 // (v0.18.1: 46 before; the circles now fill their slot across)
const W = IS_TOUCH ? 1264 : 1244;
const CARD_W = IS_TOUCH ? 204 : 196, PANEL_W = 296, PATH_W = IS_TOUCH ? 96 : 92;
const TILE_W = IS_TOUCH ? 84 : 66, TILE_GAP = 6;
const TABS_W = IS_TOUCH ? 470 : 456;                  // the four tabs over the strip's left end (v0.18: + Heroes)
// Merged defenses' Mastery (merge.js): a gold fourth row under the three paths, for every type that can merge
// (v0.9.3); greyed out, with no glow, until the village has a merged one.
const GOLD = 0xffc83a;
// v0.19: Mastery has two paths like the perks: Path A gold, Path B emerald (each row's color, its button's and its ink).
const MASTERY_COLOR = MASTERY_COLORS, MASTERY_BTN = MASTERY_BUTTONS, MASTERY_PATH_INK = MASTERY_PATH_INKS;
/** A Mastery tier's icon key: Path A ui_perk_<type>_m<tier>, Path B ui_perk_<type>_n<tier>. */
const masteryIconKey = (type, path, tier) => perkIconKey(type, path === 'b' ? 'n' : 'm', tier);
// The RV Lab's limit (v0.18): the padlocks and dashed line on tiers past what the lab researches, and their line's ink.
const LAB_LIMIT = 0xb5452f, LAB_LIMIT_INK = '#a8402a';
// The Mastery rows' text: tier names, their status line, and not-yet tiers, in each path's tones (v0.19: Path A gold,
// Path B emerald).
const MASTERY_INK = {
  a: { name: '#6b4500', line: '#a06a00', dim: '#a8874a' },
  b: { name: '#0a5a3c', line: '#0f8058', dim: '#5f9c84' }
};
const NAME_DIM = '#857a68'; // a perk's name before it can be taken (v0.18: darker, it was too faint to read)
const MASTERY_GREY = 0xb3aa9a; // the row before the type has a merged building
const INK = { a: '#b8640a', b: '#2a6fb0', c: '#2f8a2f' }; // path colors that read on the light body
// Events that can change what the windows show.
const REFRESH_ON = ['abilityResearched', 'abilitiesApplied', 'buildingPlaced', 'buildingUpgraded', 'buildingDestroyed',
  'buildingRepaired', 'waveStarted', 'waveCleared', 'labGuideChanged', 'researchPointsChanged', 'buildingsMerged', 'masteryResearched', 'masteryRespecced', 'abilityRespecced',
  'overdriveUpgraded', 'buildingSold', 'odGuideChanged'];
// The Overdrive tab's blue (the Overdrive icon's cobalt) and the heroes' pictures (HeroWindow's).
const OD_BLUE = 0x3d8fe0, OD_INK = '#2a6fb0';
const HERO_PIC = HERO_PICS; // (v0.19.10: src/heroList.js)

/** A perk's icon key: ui_perk_cannon_a3, Mastery ui_perk_cannon_m2 (Brady's art in art-source/ui/, v0.18). */
export const perkIconKey = (type, path, tier) => `ui_perk_${type}_${path}${tier}`;
/** Every perk icon key a type can show (its 15 path perks, then its Mastery tiers). */
export function perkIconKeys(type) {
  const keys = [];
  for (const p of pathKeysOf(type)) for (let t = 1; t <= tierCountOf(type, p); t++) keys.push(perkIconKey(type, p, t));
  if (isMergeable(type)) for (const p of ['m', 'n']) for (let t = 1; t <= masteryTierCount(type); t++) keys.push(perkIconKey(type, p, t)); // (n: Mastery Path B, v0.19)
  return keys;
}

/** The types on either side of `type` in the RV Lab's strip (its tab's list, wrapping). */
export function stripNeighbours(type) {
  const heroes = HERO_TYPES.filter((t) => DEFENSE_ABILITY_TYPES.includes(t));
  const list = [DEFENSE_ABILITY_TYPES.filter((t) => !heroes.includes(t)), ECONOMY_ABILITY_TYPES, heroes].find((l) => l.includes(type));
  if (!list || list.length < 2) return [];
  const i = list.indexOf(type);
  return [...new Set([list[(i + 1) % list.length], list[(i - 1 + list.length) % list.length]])];
}

/** A building was tapped: fetch its type's perk icons (its Research is a tap away), and its strip neighbours' later. */
export function prefetchResearchIcons(type) {
  if (ABILITY_TYPES.includes(type)) prefetchPerkIcons(type, stripNeighbours(type));
}

/** A type's picture for the perk placeholders: the hero for a hero's altar, else the building at `level`. */
function typePicture(scene, type, level = 1) {
  const hero = HERO_PIC[type];
  return hero && scene.textures.exists(hero) ? hero : buildingTextureKey(scene, type, level);
}

/**
 * A type's picture fitted in a w x h box whose top-left is (x, y): a hero's altar with the hero standing on it (v0.18,
 * Brady), else the building at `level`. Returns the images (to dim them).
 */
function boxPicture(scene, m, type, level, x, y, w, h) {
  const footing = showcaseFooting(type, level), key = buildingTextureKey(scene, type, level);
  if (footing) {
    const below = h * 0.16;
    const altar = standAltar(scene, m, { key, footing, cx: x + w / 2, groundY: y + h - below, maxW: w, maxAbove: h - below, maxBelow: below });
    return [altar, altar.heroImage].filter(Boolean);
  }
  return [fitIcon(m.add(scene.add.image(x + w / 2, y + h, key).setOrigin(0.5, 1)), w, h)];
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
export function balance(scene, m, gs, rp, x, y, maxW = Infinity, h = 34) { // (also the Fuel Station window's Shakes pill)
  const pill = m.add(scene.add.graphics());
  const text = rp ? rpText(gs.researchPoints || 0) : `${formatGold(Math.floor(gs.gold))} Bitcoin`;
  const t = m.add(scene.add.text(x - 14, y, text, textStyle(h < 34 ? 15 : 18, rp ? RP_TEXT_COLOR : COLORS.textGold)).setOrigin(1, 0.5));
  fitWidth(t, maxW - 54); // (a pill kept to maxW: its text shrinks)
  const key = rp ? TEX.researchPoint : TEX.coin;
  let left = t.x - t.displayWidth - 12;
  if (scene.textures.exists(key)) {
    const icon = m.add(scene.add.image(t.x - t.displayWidth - 20, y, key));
    icon.setScale((h - 8) / icon.frame.height);
    left = icon.x - 20;
  }
  pill.fillStyle(0x000000, 0.45).fillRoundedRect(left, y - h / 2, x - left, h, h / 2);
  return left;
}

/**
 * The RV Lab guide's note: its hint for this window in a yellow box across (x, y, width), with the close button that
 * ends the guide (v0.17). Returns its height; 0 (nothing drawn) when the guide has nothing to say here.
 */
function guideNote(scene, m, gs, kind, x, y, width) {
  const od = kind === 'overdrive'; // v0.19: the Overdrive guide's step in the Overdrive tab
  const hint = od ? odGuideHint(gs, kind) : labGuideHint(gs, kind);
  if (!hint) return 0;
  notifyGuideMessage(scene, gs, od ? `od-${gs.odGuide}` : `lab-${gs.labGuideStep}`);
  const g = m.add(scene.add.graphics());
  const SKIP_W = 40;
  const t = scene.add.text(x + 12, 0, `Guide: ${hint}`, bodyStyle(15, '#5a3a00', { fontStyle: 'bold', wordWrap: { width: width - 24 - SKIP_W } }));
  // At most three lines: a long hint steps its font down (the guide bubbles' fit, src/logic/guideFit.js).
  t.setFontSize(pickFontSize((size) => t.setFontSize(size).height, LAB_NOTE.sizes, LAB_NOTE.maxH));
  const h = Math.max(38, t.height + 12);
  t.setY(y + (h - t.height) / 2);
  g.fillStyle(0xffd84a, 0.9).fillRoundedRect(x, y, width, h, 10);
  m.add(t);
  m.add(new Button(scene, x + width - SKIP_W / 2 - 4, y + h / 2, 32, 30, '', () => (od ? gs.skipOdGuide() : gs.skipLabGuide()), { color: COLORS.buttonDanger, icon: 'x', radius: 8 }));
  return h;
}

/** A perk node's name and its price / state line: their styles (the same ones measure the room they need). */
const nameStyle = (ink) => bodyStyle(NAME_SIZE, ink, { fontStyle: 'bold', stroke: BODY_OUTLINE, strokeThickness: 3 });
const lineStyle = (ink) => bodyStyle(LINE_SIZE, ink, { fontStyle: 'bold', stroke: BODY_OUTLINE, strokeThickness: 3 });
/** How tall a text in `style` is drawn (measured once per style). */
const measured = new Map();
function textHeight(scene, key, style) {
  if (!measured.has(key)) { const t = scene.add.text(0, 0, 'Hg ✔ 1,234', style); measured.set(key, Math.ceil(t.height)); t.destroy(); }
  return measured.get(key);
}

/**
 * The perk rows, top to bottom in the box (x, y, w, h): each row is a path (or the gold Mastery row) with its label
 * block on the left and its tiers as round nodes running left to right, joined by a line that fills in the row's color
 * as tiers are researched. A row: { color, ink, letter, name, n (tiers), state(t), title(t, st), icon(t), isSel(t),
 * pick(t), taken (another path is locked in), gold (Mastery, open), grey (Mastery, not yet open), placeholder (the
 * picture standing in for a missing icon) }. `state(t)` returns { state: 'owned' | 'available' | 'locked' | 'taken' |
 * 'future', line, costs, short, hidden }.
 */
/** Each perk row's height: a third of the body (v0.18.1, Brady: the three paths fill the space; Mastery's row is the top third). */
const perkRowH = (h) => (h - ROW_GAP * 2) / 3;

function drawPerkRows(scene, m, x, y, w, h, rows, onSelect) {
  // Always three rows' room (v0.18.1, Brady: each path a third of the space; it was a quarter, with a blank fourth for
  // types without Mastery). The Mastery view has its one row in the top third, then the ability box and the note.
  const rh = perkRowH(h);
  // The circles take the room the name and the price line leave (and fit their slot across), so nothing overlaps.
  const nameH = textHeight(scene, 'name', nameStyle('#000000'));
  const lineH = Math.max(textHeight(scene, 'line', lineStyle('#000000')), LINE_SIZE + 4); // (the price's Shake icon)
  const slot = (w - PATH_W - 14) / MAX_TIER;
  const room = (rh - ROW_PAD_T - ROW_PAD_B - 2 * SEL_OUT - NAME_GAP - nameH - lineH) / 2;
  const capR = Math.floor(Math.max(MIN_CAP_R, Math.min(MAX_CAP_R, (slot - 2 * SEL_OUT - 4) / 2, room)));
  // What the row's content needs; the rest is split above and below so it sits in the middle of its row.
  const used = ROW_PAD_T + ROW_PAD_B + 2 * SEL_OUT + NAME_GAP + nameH + lineH + 2 * capR;
  const L = { capR, nodeR: capR - NODE_INSET, nameH, lineH, padTop: ROW_PAD_T + Math.max(0, Math.floor((rh - used) / 2)) };
  rows.forEach((row, i) => drawPerkRow(scene, m, x, y + i * (rh + ROW_GAP), w, rh, row, onSelect, L));
}

function drawPerkRow(scene, m, x, ry, w, rh, row, onSelect, L) {
  const g = m.add(scene.add.graphics());
  const color = row.color;
  // The open Mastery row glows gold (steady, no flashing: user, v0.8.2).
  if (row.gold) for (let k = 3; k >= 1; k--) g.fillStyle(row.color, 0.07 * (4 - k)).fillRoundedRect(x - 3 * k, ry - 3 * k, w + 6 * k, rh + 6 * k, 14 + 3 * k);
  g.fillStyle(COLORS.frame, row.taken ? 0.1 : 0.18).fillRoundedRect(x, ry, w, rh, 14);
  g.fillStyle(mix(0xf6f1e6, color, row.taken ? 0.04 : row.gold ? 0.2 : 0.12), 1).fillRoundedRect(x + 2, ry + 2, w - 4, rh - 5, 13);
  if (row.gold) g.lineStyle(3, row.color, 0.95).strokeRoundedRect(x, ry, w, rh, 14);
  // The label block: the path's icon (PERK_PATH_ICON for a perk path, MASTERY_ICON for Mastery) over its letter and name.
  const lx = x + 6, ly = ry + 6, lw = PATH_W - 8, lh = rh - 12;
  const face = row.taken ? mix(color, 0x9a958c, 0.7) : color;
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(lx, ly, lw, lh, 11);
  g.fillStyle(shade(face, 0.72), 1).fillRoundedRect(lx + 2, ly + 2, lw - 4, lh - 4, 10);
  g.fillStyle(face, 1).fillRoundedRect(lx + 2, ly + 2, lw - 4, lh - 8, 10);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(lx + 6, ly + 5, lw - 12, 8, 4);
  // v0.19: a Mastery row carries Mastery's icon (row.mark) over its letter, so "Mastery A / B" reads apart from the perks.
  // v0.23 (Brady): perk paths A/B/C carry their own icon there the same way (PERK_PATH_ICON).
  const mark = row.mark && scene.textures.exists(row.mark);
  if (mark) {
    const k = m.add(fitIcon(scene.add.image(lx + lw / 2, ly + lh * 0.23, row.mark), Math.min(lw - 26, lh * 0.3)));
    if (row.taken) k.setAlpha(0.6);
  }
  if (row.badge && scene.textures.exists(row.badge)) {
    const b = m.add(fitIcon(scene.add.image(lx + lw / 2, ly + lh * 0.34, row.badge), Math.min(lw - 16, lh * 0.5)));
    if (row.taken) b.setAlpha(0.6);
  } else m.add(scene.add.text(lx + lw / 2, ly + lh * (mark ? 0.52 : 0.34), row.letter, textStyle(mark ? (IS_TOUCH ? 28 : 26) : IS_TOUCH ? 32 : 30)).setOrigin(0.5));
  const label = m.add(scene.add.text(lx + lw / 2, ly + lh * (mark ? 0.8 : 0.72), row.name,
    textStyle(IS_TOUCH ? 14 : 13, COLORS.text, { align: 'center', wordWrap: { width: lw - 10 } })).setOrigin(0.5));
  label.setScale(Math.min(1, (lw - 8) / label.width, (lh * (mark ? 0.32 : 0.5)) / label.height));
  // v0.19 (Brady): a path closed by the one-path lock (perks or Mastery) gets one padlock on its label block's corner,
  // a dark disc with a white lock, not one per tier (the red padlocks mean "past the RV Lab's level").
  // v0.19: right after a building's first pick it drops in instead (PerkRowFx), handed over below.
  const lockR = IS_TOUCH ? 16 : 15, lockAt = { x: lx + lw - lockR + 5, y: ly + lockR - 5 };
  const drawRowLock = (pg, px, py, alpha = 1) => {
    pg.fillStyle(0x000000, 0.25 * alpha).fillCircle(px + 1, py + 2, lockR + 1);
    pg.fillStyle(COLORS.frame, alpha).fillCircle(px, py, lockR + 1);
    pg.fillStyle(0x5d564c, alpha).fillCircle(px, py, lockR - 1);
    drawLock(pg, px, py + 1, lockR * 1.05, 0xffffff);
  };
  const dropping = row.taken && row.fx && row.fx.lockDropping(row.fxKey);
  if (row.taken && !dropping) lockButton(scene, m, lockAt.x, lockAt.y, lockR, drawRowLock, row.lockTip);
  // The nodes: evenly spaced over the rest of the row, their block centered in it.
  const nx = x + PATH_W + 6, nw = w - PATH_W - 14, slot = nw / row.n;
  const cy = ry + L.padTop + SEL_OUT + L.capR;
  const cxOf = (t) => nx + slot * (t - 0.5);
  const radius = (t) => (t === row.n && row.n > 1 && !row.noCap ? L.capR : L.nodeR); // (noCap: the Overdrive row, all one size)
  for (let t = 1; t < row.n; t++) {
    const done = row.state(t).state === 'owned' && row.state(t + 1).state === 'owned';
    const half = row.state(t).state === 'owned';
    g.lineStyle(IS_TOUCH ? 8 : 7, COLORS.frame, row.taken ? 0.15 : 0.3).lineBetween(cxOf(t), cy, cxOf(t + 1), cy);
    g.lineStyle(IS_TOUCH ? 5 : 4, done ? color : half ? mix(color, 0xffffff, 0.45) : 0xc9c0ae, 1).lineBetween(cxOf(t), cy, cxOf(t + 1), cy);
  }
  // The RV Lab's limit (v0.18, Brady: show where the lab stops): a dashed red line with a padlock between the last tier
  // the lab can research and the first it can't, over the circles only (never through the names).
  if (row.limit >= 1 && row.limit < row.n && !row.taken) {
    const lx2 = nx + slot * row.limit, top = cy - L.capR - SEL_OUT + 4, bottom = cy + L.capR;
    for (let yy = top; yy < bottom; yy += 9) g.lineStyle(2.5, LAB_LIMIT, 0.7).lineBetween(lx2, yy, lx2, Math.min(bottom, yy + 5));
    const chip = m.add(scene.add.graphics());
    const cr = IS_TOUCH ? 12 : 11;
    chip.fillStyle(COLORS.frame, 1).fillCircle(lx2, cy, cr + 2);
    chip.fillStyle(LAB_LIMIT, 1).fillCircle(lx2, cy, cr);
    drawLock(chip, lx2, cy + 1, cr * 1.15);
  }
  // v0.19: the motion (PerkRowFx): a layer under the circles and one over them, redrawn every frame.
  const under = row.fx ? m.add(scene.add.graphics()) : null;
  for (let t = 1; t <= row.n; t++) drawPerkNode(scene, m, row, t, cxOf(t), cy, radius(t), slot, onSelect, L);
  if (row.fx) {
    const tiers = Array.from({ length: row.n }, (_, i) => i + 1);
    row.fx.addRow({
      key: row.fxKey, under, over: m.add(scene.add.graphics()), cy, cxs: tiers.map(cxOf), radii: tiers.map(radius), nodeR: L.nodeR,
      color, states: tiers.map((t) => row.state(t)), taken: !!row.taken, grey: !!row.grey, still: !!row.still, flowAll: !!row.flowAll, gold: !!row.gold,
      cap: row.n > 1 && !row.noCap, line: { w: IS_TOUCH ? 8 : 7, inner: IS_TOUCH ? 5 : 4 },
      lock: dropping ? { ...lockAt, draw: (g, x, y, alpha) => { g.setAlpha(1); drawRowLock(g, x, y, alpha); } } : null
    });
  }
}

/**
 * The padlock on a path closed by the one-path lock (v0.22.5, Brady): a round button. Hover (or tap) grows it and shows a
 * tooltip in the hotbar's look (a window with a dark title strip) saying why the path is locked and how to open it; a
 * press pushes it in and plays the click. `tip`: { title, text }.
 */
function lockButton(scene, m, x, y, r, draw, tip) {
  // (v0.22.7: the window redraws whenever the Shakes or Bitcoin change, which rebuilds this button; m.lockHover remembers
  // which padlock the pointer is on, so a redraw puts its tooltip straight back instead of dropping it.)
  const c = m.add(scene.add.container(x, y));
  const g = scene.add.graphics();
  draw(g, 0, 0);
  c.add(g);
  if (!tip) return;
  c.setSize(r * 2 + 4, r * 2 + 4).setInteractive(new Phaser.Geom.Circle(r + 2, r + 2, r + 3), Phaser.Geom.Circle.Contains);
  if (c.input) c.input.cursor = 'pointer';
  let tipBox = null;
  const W = 250;
  const show = () => {
    if (tipBox) return;
    const box = scene.add.container(0, 0);
    const bg = scene.add.graphics();
    const title = scene.add.text(12, 9, tip.title, textStyle(16));
    const body = scene.add.text(12, 38, tip.text, bodyStyle(13, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: W - 24 }, lineSpacing: 2 }));
    const h = body.y + body.height + 12;
    drawWindow(bg, 0, 0, W, h, { radius: 12, flat: true });
    bg.fillStyle(COLORS.header, 1).fillRoundedRect(4, 4, W - 8, 28, { tl: 9, tr: 9, bl: 0, br: 0 });
    box.add([bg, title, body]);
    // Above the lock, kept inside the window.
    const bx = Math.max(m.x + 8, Math.min(m.x + m.w - W - 8, x - W / 2)), by = y - r - h - 8 < m.y + 8 ? y + r + 8 : y - r - h - 8;
    box.setPosition(bx, by);
    tipBox = m.add(box);
  };
  const hide = () => { if (tipBox) { tipBox.destroy(); tipBox = null; } };
  const to = (k) => scene.tweens.add({ targets: c, scale: k, duration: 90, ease: 'Quad.easeOut' });
  c.on('pointerover', () => { m.lockHover = tip.title; to(1.12); show(); });
  c.on('pointerout', () => { if (m.lockHover === tip.title) m.lockHover = null; to(1); hide(); });
  const p = scene.input.activePointer;
  if (m.lockHover === tip.title && p && Math.hypot(p.worldX - x, p.worldY - y) <= r + 3) { c.setScale(1.12); show(); }
  c.on('pointerdown', () => to(0.92));
  c.on('pointerup', (p) => { to(1.12); playClick(scene); if (p && p.wasTouch) { if (tipBox) hide(); else show(); } });
  c.once('destroy', hide);
}

const CHIP_H = 22;
/** The chip under a node: its price (red when short), what it waits for, or that it's owned (null: nothing). */
function nodeChip(st, row, owned, dim) {
  if (owned) return { tone: 'owned', text: st.nodeLine || 'Researched', color: row.color };
  if (st.costs && !dim) return { tone: st.short ? 'short' : 'price', costs: st.costs };
  const line = st.nodeLine;
  if (!line) return null;
  if (/merge/i.test(line)) return { tone: 'merge', text: 'Merge first' };
  const short = line.replace(/^RV Lab lv /, 'RV Lab ').replace(/^Village Hall /, 'VH ');
  return { tone: st.labLock ? 'locked' : 'note', text: short };
}

function drawPerkNode(scene, m, row, t, cx, cy, r, slot, onSelect, L) {
  const st = row.state(t);
  const owned = st.state === 'owned', avail = st.state === 'available';
  const dim = st.state === 'taken' || st.state === 'future' || row.grey;
  const cap = t === row.n && row.n > 1 && !row.noCap;
  const color = row.color, gold = row.gold || row.grey, mInk = MASTERY_INK[row.path] || MASTERY_INK.a;
  const g = m.add(scene.add.graphics());
  g.fillStyle(0x000000, dim ? 0.12 : 0.28).fillCircle(cx + 1, cy + 3, r + 3);
  // The ring: the capstone's gold, else the path's color once owned, green when ready to research.
  if (cap && !row.grey) {
    g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, r + 5);
    g.fillStyle(dim ? 0xd8c48a : GOLD, 1).fillCircle(cx, cy, r + 3);
  }
  g.fillStyle(COLORS.frame, 1).fillCircle(cx, cy, r + 1);
  // v0.19 (Brady): every rim in its path's color: full once researched or ready (the red "!" marks ready), muted
  // before it can be taken, faded on a path closed by the one-path lock (it was green when ready, grey otherwise).
  const ring = owned || avail ? color : st.state === 'taken' || row.grey ? mix(color, 0xcfc6b3, 0.72) : mix(color, 0xb9b1a2, 0.5);
  g.fillStyle(ring, 1).fillCircle(cx, cy, r - 1);
  const faceColor = owned ? mix(0xfff6dc, color, gold ? 0.45 : 0.3) : avail ? 0xfffaf0 : dim ? 0xe3dccd : 0xebe4d5;
  g.fillStyle(faceColor, 1).fillCircle(cx, cy, r - 5);
  g.fillStyle(0xffffff, 0.35).fillEllipse(cx, cy - r * 0.45, r * 1.1, r * 0.5);
  // The icon, or the type's picture standing in (dimmed when it can't be taken yet).
  const key = row.icon(t);
  if (st.hidden) {
    m.add(scene.add.text(cx, cy, '?', textStyle(Math.round(r * 0.95), '#ffffff')).setOrigin(0.5));
  } else {
    // v0.19: from its type's sheet (perkIcons.js): a pulsing glow in the path's color while the sheet loads, then
    // the icon fades in here.
    // Each icon is baked into a circle (prepare-art.mjs circleFit), drawn here just inside the face (r - 5).
    placeIcon(scene, (o) => m.add(o), cx, cy, key, (r - 6.5) * 2, {
      alpha: dim ? 0.45 : !owned && !avail ? 0.7 : 1, color,
      fallback: row.placeholder, fallbackSize: (r - 5) * 1.5, fallbackY: r * 0.08,
      fallbackTint: dim || !owned ? (dim ? 0x9a958c : 0xd8d2c4) : null });
  }
  // Selected: a gold ring; hover: a light wash. Both go under the badges (v0.18, Brady: the ring sat over them).
  if (row.isSel(t)) {
    // Just outside the node's frame; on the capstone it lies over its gold frame (r + 1 to r + 6) instead of going
    // round it, so it ends SEL_OUT past the capstone's radius, inside the room the row keeps for it.
    const sel = m.add(scene.add.graphics());
    if (cap) sel.lineStyle(4, 0xffe27a, 1).strokeCircle(cx, cy, r + 3).lineStyle(1.5, COLORS.frame, 0.9).strokeCircle(cx, cy, r + 5.25);
    else sel.lineStyle(3.5, 0xffc83a, 1).strokeCircle(cx, cy, r + 2.75).lineStyle(1.5, COLORS.frame, 0.9).strokeCircle(cx, cy, r + 5.5);
  }
  const hover = m.add(scene.add.graphics().setVisible(false));
  hover.fillStyle(0xffffff, 0.25).fillCircle(cx, cy, r - 1);
  // The tier number (top left) and the ready / researched badge (top right), on top of everything.
  const bg = m.add(scene.add.graphics());
  const br = Math.max(IS_TOUCH ? 11 : 10, Math.round(L.nodeR * 0.36)), fs = Math.round(br * 1.3);
  const bx = cx - r * 0.74, by = cy - r * 0.74;
  bg.fillStyle(COLORS.frame, 1).fillCircle(bx, by, br + 2);
  bg.fillStyle(dim ? 0x8f887a : cap && !row.grey ? 0xd99a00 : shade(color, 0.85), 1).fillCircle(bx, by, br);
  m.add(scene.add.text(bx, by, String(t), textStyle(fs)).setOrigin(0.5));
  const rx = cx + r * 0.74;
  if (st.labLock && !owned) {
    // Past what the RV Lab can research yet: a padlock where the ready badge would be (v0.18).
    bg.fillStyle(COLORS.frame, 1).fillCircle(rx, by, br + 2);
    bg.fillStyle(LAB_LIMIT, 1).fillCircle(rx, by, br);
    drawLock(bg, rx, by + 1, br * 1.2);
  } else if (owned) {
    bg.fillStyle(COLORS.frame, 1).fillCircle(rx, by, br + 2);
    bg.fillStyle(0x4caf50, 1).fillCircle(rx, by, br);
    m.add(scene.add.text(rx, by, '✔', textStyle(fs - 1)).setOrigin(0.5));
  } else if (avail && !st.short) {
    drawBadge(bg, rx, by, br - 1);
    m.add(scene.add.text(rx, by - 1, '!', textStyle(fs + 1)).setOrigin(0.5));
  }
  // The name, then the price (or the state) under the node.
  // The name (v0.18, Brady: stand out more): darker ink, a size up and a light outline over the row's color.
  const nameInk = gold ? (dim ? mInk.dim : mInk.name) : dim || st.hidden ? NAME_DIM : owned ? row.ink : COLORS.ink;
  const nameY = cy + L.capR + SEL_OUT + NAME_GAP;
  const name = m.add(scene.add.text(cx, nameY, row.title(t, st), nameStyle(nameInk)).setOrigin(0.5, 0));
  fitWidth(name, slot - 4);
  // v0.24 (Brady, Images 1-2): the price or the state as a status chip (StatusChip.js), not loose text.
  const lineY = nameY + L.nameH + L.lineH / 2;
  const chip = nodeChip(st, row, owned, dim);
  if (chip) addStatusChip(scene, (o) => m.add(o), cx, lineY, slot - 4, { ...chip, h: CHIP_H, size: LINE_SIZE - 1 });
  const zone = m.add(scene.add.zone(cx - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8).setOrigin(0).setInteractive({ useHandCursor: true }));
  zone.on('pointerover', () => hover.setVisible(true));
  zone.on('pointerout', () => hover.setVisible(false));
  zone.on('pointerdown', () => { playClick(scene); onSelect(row.pick(t)); });
}

/**
 * The details panel at (x, y), w x h: the selected tier's name, path and tier, what it does, its number rows and the
 * Research button (drawInfoPanel).
 * d = { type, path, tier, facts, button: { label, costs, ok, sub, onClick } | null, note, noteGood, icon, color, ink,
 *       info, subtitle, buttonColor, hidden }
 */
function drawDetails(scene, m, x, y, w, h, d) {
  const info = d.info || (d.hidden
    ? { name: 'Locked tier', desc: `Level up your RV Lab to ${labLevelForTier(d.tier, d.type)} to reveal this tier and research it.` }
    : tierInfo(d.type, d.path, d.tier));
  drawInfoPanel(scene, m, x, y, w, h, {
    color: d.color ?? PATH_COLORS[d.path], icon: d.icon, title: info.name, desc: info.desc, facts: d.facts,
    subtitle: d.subtitle || `Path ${d.path.toUpperCase()} · ${pathName(d.type, d.path)} · Tier ${d.tier}`, subInk: d.ink || INK[d.path],
    button: d.button && { ...d.button, color: d.buttonColor }, note: d.note, noteGood: d.noteGood, noteRibbon: d.noteRibbon
  });
}

/**
 * A details panel in the Upgrade window's look (v0.18, Brady; the RV Lab's and the Fuel Station's): a light panel with
 * a thin stripe of `color`, the title, a colored subtitle, what it does, number rows ([{ label, value, ink }], e.g.
 * "Tier: 2 of 5", "Needs RV Lab: Level 2 (yours 5)" red when not met), and one big action button with the price.
 * When the button can't be pressed, the red "Note!" band over it says why (`button.sub`); with no button, a band with
 * `note` (green when `noteGood`). `icon`: a texture key shown at the top right (in a ring of `color`, or `iconPlain`).
 * p = { color, icon, iconPlain, iconAlpha, title, subtitle, subInk, desc, facts, button: { label, costs, ok, sub,
 *       onClick, color }, note, noteGood }
 */
export function drawInfoPanel(scene, m, x, y, w, h, p) {
  const g = m.add(scene.add.graphics());
  const color = p.color;
  g.fillStyle(COLORS.frame, 0.12).fillRoundedRect(x, y, w, h, 14);
  g.fillStyle(0xf6f1e6, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 13);
  g.fillStyle(color, 1).fillRoundedRect(x + 2, y + 2, w - 4, 8, { tl: 13, tr: 13, bl: 0, br: 0 });
  let cy = y + 24;
  const iconKey = p.icon && (iconTexture(scene, p.icon) || hasPerkArt(p.icon)) ? p.icon : null; // (a perk icon may still be loading)
  if (iconKey) {
    if (!p.iconPlain) {
      const ig = m.add(scene.add.graphics());
      ig.fillStyle(COLORS.frame, 1).fillCircle(x + w - 46, y + 50, 30);
      ig.fillStyle(color, 1).fillCircle(x + w - 46, y + 50, 28);
      ig.fillStyle(0xfffaf0, 1).fillCircle(x + w - 46, y + 50, 24);
    }
    placeIcon(scene, (o) => m.add(o), x + w - 46, y + 50, iconKey, p.iconPlain ? 64 : 46, { alpha: p.iconAlpha ?? 1, color });
  }
  const title = m.add(scene.add.text(x + 18, cy, p.title, textStyle(26)));
  fitWidth(title, w - (iconKey ? 96 : 36));
  cy += 38;
  fitWidth(m.add(scene.add.text(x + 18, cy, p.subtitle, bodyStyle(14, p.subInk || COLORS.inkAccent, { fontStyle: 'bold' }))), w - (iconKey ? 96 : 36));
  cy += 28;

  // The bottom: the button (with the red "Note!" band over it when it can't be pressed), or a band with the state.
  const bandX = x + 8, bandW = w - 16, bottom = y + h - 8;
  const BTN_H = IS_TOUCH ? 62 : 58;
  let footTop = bottom;
  if (p.button) {
    const by = bottom - BTN_H / 2 - 4;
    footTop = by - BTN_H / 2 - 8;
    const reason = p.button.ok ? '' : p.button.sub || '';
    if (reason) {
      const nt = m.add(scene.add.text(bandX + 12, 0, `Note! ${reason.replace(/\.$/, '')}.`, textStyle(15, COLORS.text, { wordWrap: { width: bandW - 24 }, lineSpacing: 1 })));
      const bandH = BTN_H + nt.height + 26;
      footTop = bottom - bandH;
      g.fillStyle(0xd9412f, 1).fillRoundedRect(bandX, footTop, bandW, bandH, 12);
      g.fillStyle(0xffffff, 0.12).fillRoundedRect(bandX, footTop, bandW, 10, { tl: 12, tr: 12, bl: 0, br: 0 });
      nt.setY(footTop + 8);
      footTop -= 8;
    }
    const b = new Button(scene, x + w / 2, by, w - 40, BTN_H, p.button.label, p.button.onClick, { color: p.button.color ?? COLORS.buttonGood, fontSize: 20, radius: 12, invalidFeedback: true });
    if (p.button.costs?.length) b.setCosts(markShort(scene.registry.get('gameState'), p.button.costs).costs, p.button.label, ''); // (short amounts red, v0.15.4)
    else b.setLabel(p.button.label, '');
    b.setEnabled(!!p.button.ok);
    m.add(b);
  } else if (p.note && p.noteRibbon) {
    // v0.24 (Brady): "Fully researched" / "Fully mastered" on the game's gold ribbon, like its other banners.
    const nt = m.add(scene.add.text(x + w / 2, 0, p.note, textStyle(19)).setOrigin(0.5));
    const ribbonW = Math.min(bandW - 64, Math.max(nt.width + 56, bandW * 0.55)), ribbonH = 38;
    fitWidth(nt, ribbonW - 30);
    footTop = bottom - ribbonH - 12;
    drawRibbon(g, x + w / 2, footTop, ribbonW, ribbonH, GOLD);
    nt.setY(footTop + ribbonH / 2 - 2).setDepth(m.depth + 1);
    footTop -= 8;
  } else if (p.note) {
    // v0.24: a label pill (rim and shine like the game's tags) instead of a flat band.
    const nt = m.add(scene.add.text(x + w / 2, 0, p.note, textStyle(17, COLORS.text, { align: 'center', wordWrap: { width: bandW - 28 } })).setOrigin(0.5));
    const bandH = nt.height + 22;
    footTop = bottom - bandH;
    drawLabelPill(g, bandX, footTop, bandW, bandH, p.noteGood ? 0x4caf50 : 0x8f887a, { radius: 12 });
    nt.setY(footTop + bandH / 2);
    footTop -= 8;
  }

  // What it does, then the stat bars (`bars`, v0.19: the Overdrive tab), then the number rows: the largest type that
  // fits above the bottom.
  let facts = p.facts || [];
  const desc = m.add(scene.add.text(x + 18, cy, p.desc, bodyStyle(17, COLORS.ink, { wordWrap: { width: w - 36 }, lineSpacing: 3 })));
  const bars = p.bars || [], BAR_STEP_P = 40, barsH = bars.length ? bars.length * BAR_STEP_P + 4 : 0;
  let rowH = 27, size = 15;
  const fit = (n) => {
    for (const [ds, rh, fs] of [[17, 27, 15], [16, 25, 14], [15, 23, 14], [14, 21, 13], [13, 20, 12]]) {
      desc.setFontSize(ds);
      rowH = rh; size = fs;
      if (cy + desc.height + 12 + barsH + n * rowH <= footTop) return true;
    }
    return false;
  };
  // Still too many at the smallest size: the last rows go rather than land on the bottom band (v0.18), and the
  // rest take the largest type that fits.
  if (!fit(facts.length)) {
    facts = facts.slice(0, Math.max(0, Math.floor((footTop - cy - desc.height - 12 - barsH) / rowH)));
    fit(facts.length);
  }
  if (bars.length) drawStatBars(scene, m, g, bars, { x: x + 12 - m.x, y: cy + desc.height + 12 - m.y, width: w - 24, step: BAR_STEP_P, font: 15 });
  if (facts.length) drawFacts(scene, m, g, facts, cy + desc.height + 12 + barsH - m.y, { x: x + 18 - m.x, width: w - 36, size, rowH });
}

/** A pip per tier (n: the type's tiers, five on today's trees), colored by its pick (same look as over buildings on
 *  the map), centered at (x, y). */
function drawPips(g, x, y, picks, n = MAX_TIER) {
  const R = 7, GAP = 18;
  g.fillStyle(0x000000, 0.45).fillRoundedRect(x - (GAP * n) / 2 - 4, y - R - 5, GAP * n + 8, R * 2 + 10, R + 5);
  for (let k = 0; k < n; k++) {
    const cx = x - (GAP * (n - 1)) / 2 + k * GAP;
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
  // A mergeable type's card switches between its towers (Paths A-C) and its merged building (the Mastery row), so
  // Mastery reads as the merged building's research (v0.18, Brady: it showed under the unmerged building).
  let view = 'tower';
  let goldThresholds = [];
  const asked = new Set(); // perk icons already asked for (streamed in when the window shows their type)
  const m = new Modal(scene, { width: W, height: WIN_H, title: 'RV Lab · Research', header: 56, depth: 1000,
    onClose: () => { unfollow(); fx.destroy(); if (onClose) onClose(); } });
  // v0.19 (Brady): the rows' motion, and the unlock that plays when a tier is researched (PerkRowFx.js).
  const fx = new PerkRowFx(scene, m.depth + 1, m);

  const stateOf = (lab) => (p, t) => {
    const picks = labPicks(gs, type), count = picks.length;
    const locked = picks[0] || null;
    if (t <= count && picks[t - 1] === p) return { state: 'owned', line: '✔ Researched', nodeLine: 'Researched' };
    if (locked && locked !== p) return { state: 'taken', line: `Locked to Path ${locked.toUpperCase()}` };
    // Tiers past what the RV Lab can reach stay hidden (name and text) until it levels up, so a new player
    // sees a few options at a time instead of the whole tree.
    // (v0.18: tier T needs lab level 2T - 1; labLock draws the padlock.)
    const need = labLevelForTier(t, type), reach = labMaxTier(lab, type); // (v0.24: the lab's own tree on its even levels)
    if (t > Math.max(1, reach)) return { state: t > count + 1 ? 'future' : 'locked', line: `Locked · RV Lab lv ${need}`, nodeLine: `RV Lab lv ${need}`, hidden: true, labLock: lab > 0 };
    if (t > count + 1) return { state: 'future', line: `After tier ${t - 1}` };
    if (!lab) {
      const line = gs.buildings.some((b) => b.type === 'rvlab') ? 'RV Lab destroyed' : 'Build an RV Lab';
      return { state: 'locked', line, nodeLine: line };
    }
    if (t > reach) return { state: 'locked', line: `RV Lab level ${need}`, nodeLine: `RV Lab lv ${need}`, labLock: true };
    const cost = checkResearch(gs, type, p, t).cost;
    return { state: 'available', line: cost === 0 ? 'Research · Free' : '', nodeLine: cost === 0 ? 'Free' : '',
      costs: cost > 0 ? [{ currency: 'rp', amount: cost }] : null, short: (gs.researchPoints || 0) < cost };
  };
  /** The node to show: the next tier, on the path picked last (so climbing a path keeps going along it). */
  const firstPick = (st) => {
    const picks = labPicks(gs, type), last = picks[picks.length - 1];
    const next = Math.min(last ? tierCountOf(type, last) : maxTierOf(type), picks.length + 1);
    if (last) return { path: last, tier: next };
    const paths = pathKeysOf(type);
    return { path: paths.find((p) => st(p, next).state === 'available') || paths[0] || 'a', tier: next };
  };
  // Four tabs: Defenses, Economy (the economy buildings' trees), Heroes (the heroes' altars, v0.18: Brady moved them
  // out of Defenses) and Overdrive (locked until the Final Siege is beaten). Open on the given type's tab, else on the
  // first building with research ready, else the first defense.
  const heroTypes = HERO_TYPES.filter((t) => DEFENSE_ABILITY_TYPES.includes(t));
  const TABS = [{ key: 'defenses', label: 'Defenses', types: DEFENSE_ABILITY_TYPES.filter((t) => !heroTypes.includes(t)) },
    { key: 'economy', label: 'Economy', types: ECONOMY_ABILITY_TYPES }, { key: 'heroes', label: 'Heroes', types: heroTypes }];
  const OD_TAB = { key: 'overdrive', label: 'Overdrive', types: overdriveTracks() };
  if (!type) type = ABILITY_TYPES.find((t) => canResearchFor(gs, t)) || DEFENSE_ABILITY_TYPES[0];
  let tab = (TABS.find((tb) => tb.types.includes(type)) || TABS[0]).key;
  // The Overdrive tab (v0.19): `odType` is the track on show (the building it was opened from, else the first one the
  // village has built) and `odSel` which of its next five levels is picked (1: the next one).
  let odType = isTrack(startType) ? startType : overdriveTracks().find((t) => gs.buildings.some((b) => b.type === t)) || overdriveTracks()[0];
  let odSel = 1;
  if (startTab === 'overdrive') tab = 'overdrive';
  const odReady = () => gs.finaleBeaten && overdriveTracks().some((t) => { const o = overdriveTrack(gs, t); return o && !o.reason; });

  const shakeCost = (amount) => amount > 0 ? [{ currency: 'rp', amount }] : [];
  // Research asks first in the Upgrade window's look (PerkConfirmWindow.js, v0.18), then moves on to the next tier.
  const confirmResearch = (target, pick, next) => openPerkConfirm(scene, gs, target, pick, { onDone: () => {
    const n = pick.mastery ? masteryTierCount(target) : tierCountOf(target, pick.path);
    if (target === type) fx.startUnlock({ key: `${pick.mastery ? 'm' : 'p'}:${pick.path || 'a'}`, tier: pick.tier, cap: pick.tier === n, first: pick.tier === 1 });
    selected = next;
    refresh();
  } });
  const good = (ok) => (ok ? COLORS.inkGood : COLORS.inkBad);
  /**
   * "Goes onto: 3 built" (every one of the type). v0.24: on a defense or trap, a tier works from its building level
   * ("Level 5+ · 2 of 3 built").
   */
  const goesOnto = (n, tier = 1) => {
    const lv = perkLevelFor(type, tier);
    if (lv <= 1) return { label: 'Goes onto', value: n ? `${n} built, any level` : 'Every one you build' };
    const ready = gs.buildings.filter((b) => b.type === type && b.level >= lv).length;
    return { label: 'Goes onto', value: n ? `Level ${lv}+ · ${ready} of ${n} built` : `Each one from Level ${lv}`, ink: n && ready < n ? COLORS.inkAccent : undefined };
  };

  /** Does this type show its Mastery row? (Every mergeable type; greyed out until it has a merged building.) */
  const masteryShown = (t) => isMergeable(t);
  const masteryOpen = (t) => isMergeable(t) && hasMergedOf(gs, t);
  const masteryGoldCosts = (t) => mergeConfig(t).mastery.goldCosts.map((_, i) => masteryPrice(gs, t, i + 1).goldCost);
  // A merged building's Mastery button opens on the Mastery row (its next tier), when the type has one.
  const nextMastery = (t) => ({ mastery: true, path: masteryPathOf(gs, t) || 'a', tier: masteryOpen(t) ? Math.min(masteryTierCount(t), masteryLevel(gs, t) + 1) : 1 });
  if (focusMastery && type && masteryShown(type)) { view = 'merged'; selected = nextMastery(type); }
  /** The merged building's picture (the max-level one, bigger in the village, until its own art streams in). */
  const mergedPicture = (t) => {
    const b = { type: t, level: maxLevel(t), merged: true }, art = mergeConfig(t).art;
    if (isMergedStandIn(scene, b) && art && !asked.has(art.key) && imagePath(art.key)) {
      asked.add(art.key);
      requestImages([art.key], { front: true }).then(() => { if (m.frame && type === t && view === 'merged') refresh(); });
    }
    return buildingPictureKey(scene, b);
  };

  /**
   * The type's icon sheet (v0.19: each icon asks for it as it's drawn and fades in on its own, perkIcons.js); once it's
   * here, its neighbours in the strip load behind everything else, so ◀ ▶ usually find theirs ready.
   */
  const wantIcons = (t) => {
    if (asked.has(t)) return;
    asked.add(t);
    loadPerkIcons([t], { front: true }).then(() => { if (m.frame) loadPerkIcons(stripNeighbours(t)); });
  };

  const selectType = (t) => {
    if (t === type) return;
    type = t;
    selected = null;
    view = 'tower';
    refresh();
  };

  /** The tabs over the strip's left end: the selected one green (Overdrive blue), a red "!" on one with research ready. */
  const drawTabs = () => {
    const tabs = [...TABS, OD_TAB];
    tabs.forEach((tb, i) => {
      const tw = (TABS_W - 6 * (tabs.length - 1)) / tabs.length, tx = m.x + 22 + i * (tw + 6), th = IS_TOUCH ? 48 : 38;
      const ty = m.y + ROW1_Y + (STRIP_H - th) / 2, on = tb.key === tab;
      const odLocked = tb.key === 'overdrive' && !gs.finaleBeaten;
      const g = m.add(scene.add.graphics());
      g.fillStyle(COLORS.frame, 1).fillRoundedRect(tx, ty, tw, th, 9);
      g.fillStyle(on ? (tb.key === 'overdrive' ? (odLocked && !overdrivePreview(gs) ? 0x6c7a89 : OD_BLUE) : 0x6cbf2c) : 0x4a4f5a, 1).fillRoundedRect(tx + 2, ty + 2, tw - 4, th - 5, 8);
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
        playClick(scene);
        if (tab === tb.key) return;
        tab = tb.key;
        if (tab === 'overdrive') { refresh(); return; } // (keeps `type` for coming back to research)
        type = tb.types.find((t) => canResearchFor(gs, t)) || tb.types[0];
        selected = null;
        view = 'tower';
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
    // v0.19: the Overdrive tab's strip holds the Overdrive tracks, picked in blue, each with its level.
    const od = tab === 'overdrive';
    const types = od ? overdriveTracks() : TABS.find((tb) => tb.key === tab).types;
    const cur = od ? odType : type;
    const pick = od ? (t) => { if (t !== odType) { odType = t; odSel = 1; refresh(); } } : selectType;
    const x0 = m.x + 22 + TABS_W + 12, x1 = m.x + W - 22 - PILL_W - 10, y = m.y + ROW1_Y;
    const AW = IS_TOUCH ? 60 : 48, idx = Math.max(0, types.indexOf(cur));
    const step = (dir) => pick(types[(idx + dir + types.length) % types.length]);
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
      const tx = in0 + (inW - total) / 2 + i * (TILE_W + TILE_GAP), sel = t === cur;
      g.fillStyle(COLORS.frame, sel ? 1 : 0.25).fillRoundedRect(tx, ty, TILE_W, th, 10);
      g.fillStyle(sel ? (od ? (gs.finaleBeaten || overdrivePreview(gs) ? OD_BLUE : 0x6c7a89) : 0x6cbf2c) : 0xf3ecdd, 1).fillRoundedRect(tx + 2, ty + 2, TILE_W - 4, th - 5, 9);
      g.fillStyle(0xffffff, sel ? 0.22 : 0.4).fillRoundedRect(tx + 5, ty + 4, TILE_W - 10, 8, 4);
      const pics = boxPicture(scene, m, t, 1, tx + 6, ty + 7, TILE_W - 12, th - 20);
      if (od) {
        // Its Overdrive level in a pill along the bottom; dimmed while it can't be bought (none built, or locked).
        const o = overdriveTrack(gs, t);
        if (!o || !o.building) pics.forEach((p) => p && p.setAlpha(0.5));
        g.fillStyle(0x000000, 0.5).fillRoundedRect(tx + 8, ty + th - 17, TILE_W - 16, 14, 7);
        m.add(scene.add.text(tx + TILE_W / 2, ty + th - 10, o ? `Lv ${o.level}` : 'Locked', textStyle(11)).setOrigin(0.5));
        if (o && !o.reason) {
          drawBadge(g, tx + TILE_W - 9, ty + 9, 7);
          m.add(scene.add.text(tx + TILE_W - 9, ty + 9, '!', textStyle(11)).setOrigin(0.5));
        }
        const zone = m.add(scene.add.zone(tx, ty, TILE_W, th).setOrigin(0).setInteractive({ useHandCursor: true }));
        zone.on('pointerdown', () => { playClick(scene); pick(t); });
        zone.on('wheel', (p, dx, dy) => step(Math.sign(dy)));
        return;
      }
      // Five bars for its picks, along the tile's bottom.
      const picks = labPicks(gs, t), tiers = maxTierOf(t) || MAX_TIER, bw = (TILE_W - 16 - (tiers - 1) * 2) / tiers;
      for (let d = 0; d < tiers; d++) {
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
      zone.on('pointerdown', () => { playClick(scene); selectType(t); });
      zone.on('wheel', (p, dx, dy) => step(Math.sign(dy)));
    });
    if (pages > 1) {
      for (let k = 0; k < pages; k++) {
        const dx = in0 + inW / 2 + (k - (pages - 1) / 2) * 12;
        g.fillStyle(k === page ? COLORS.frame : 0x9a958c, k === page ? 0.9 : 0.5).fillCircle(dx, y + STRIP_H + (IS_TOUCH ? 1 : 3), 3);
      }
    }
  };

  /**
   * The type's card on the left, in the Upgrade window's look (v0.18, Brady): its name over its picture on the grass
   * tile, the yellow tag with the tiers researched, how many are built, its picks, its path, and Reset path.
   */
  const drawCard = (x, y, w, h) => {
    const g = m.add(scene.add.graphics());
    g.fillStyle(COLORS.frame, 0.12).fillRoundedRect(x, y, w, h, 14);
    g.fillStyle(0xf6f1e6, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 13);
    const own = gs.buildings.filter((b) => b.type === type);
    const level = own.reduce((top, b) => Math.max(top, b.level || 1), 1);
    // v0.23.3: the card's level picture streams in like the merged one (a lower level's stood in until a redraw).
    const want = levelArtKey(type, level);
    if (want && !scene.textures.exists(want) && !asked.has(want)) {
      asked.add(want);
      requestImages([want], { front: true }).then(() => { if (m.frame) refresh(); });
    }
    const tileY = y + (IS_TOUCH ? 210 : 206);
    const mergeable = masteryShown(type), mergedView = mergeable && view === 'merged';
    const M = mergeable ? mergeConfig(type) : null;
    if (mergeable) drawViewSwitch(x + 12, y + 52, w - 24);
    drawShowcaseTile(scene, m, g, { cx: x + w / 2, tileY, hw: 84, topY: y + (mergeable ? 96 : 54), box: [w - 40, mergeable ? 118 : 150],
      picture: mergedView ? { key: mergedPicture(type), footing: null }
        : { key: buildingTextureKey(scene, type, level), level, footing: showcaseFooting(type, level) } });
    const name = m.add(scene.add.text(x + w / 2, y + 28, mergedView ? M.name : buildingName(type), textStyle(21, COLORS.text, { align: 'center', wordWrap: { width: w - 20 } })).setOrigin(0.5));
    name.setScale(Math.min(1, (w - 16) / name.width, 46 / name.height));
    const merged = own.filter((b) => b.merged).length;
    // The yellow tag starts under the grass tile's front corner and soil edge (v0.18: it covered the tile's front).
    const tagY = tileY + 58;
    let cy = tagY + 70;
    if (mergedView) {
      // The merged building: its Mastery count, how many the village has, and its ability.
      const have = masteryLevel(gs, type), mPath = masteryPathOf(gs, type);
      drawYellowTag(scene, m, x + 16, tagY, { small: 'Mastered', big: `${have} / ${masteryTierCount(type)}` }, { w: w - 32, h: 52 });
      fitWidth(m.add(scene.add.text(x + w / 2, cy, merged ? `${merged} merged` : 'None merged yet', bodyStyle(16, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0.5)), w - 30);
      // (v0.18.1: the ability's pill moved to its own box beside the card, drawMergedAbility.)
      // v0.19: its Mastery path, like the perks' (the first tier picks it), and Reset path when it has tiers.
      cy += 30;
      if (mPath) {
        const pill = m.add(scene.add.graphics());
        pill.fillStyle(COLORS.frame, 1).fillRoundedRect(x + 12, cy, w - 24, 30, 15);
        pill.fillStyle(MASTERY_BTN[mPath], 1).fillRoundedRect(x + 14, cy + 2, w - 28, 25, 13);
        fitWidth(m.add(scene.add.text(x + w / 2, cy + 14, `Mastery ${mPath.toUpperCase()} · ${masteryPathName(type, mPath)}`, textStyle(14)).setOrigin(0.5)), w - 40);
      } else if (merged) {
        m.add(scene.add.text(x + w / 2, cy + 15, 'Your first Mastery picks its path.', bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold', align: 'center', wordWrap: { width: w - 28 } })).setOrigin(0.5, 0.5));
      }
      const by = y + h - 36;
      if (have > 0) {
        const rc = checkMasteryRespec(gs, type);
        const rb = new Button(scene, x + w / 2, by, w - 20, 56, 'Reset path', () => {
          confirmDialog(scene, {
            title: 'Reset Mastery?',
            lines: [`Reset the ${M.name} Mastery?`,
              `Its ${have} Mastery tier${have > 1 ? 's are' : ' is'} lost with no refund, and you pick a path again.`],
            confirmLabel: 'Reset', costs: shakeCost(rc.cost), onConfirm: () => { if (gs.respecMastery(type).ok) { selected = nextMastery(type); refresh(); } }
          });
        }, { color: 0x8e5bd6, fontSize: 18, radius: 12, invalidFeedback: true });
        rb.setCosts(markShort(gs, shakeCost(rc.cost)).costs, 'Reset path', rc.ok ? '' : rc.reason || '').setEnabled(rc.ok);
        if (rb.sub) rb.sub.setScale(Math.min(1, (w - 34) / Math.max(1, rb.sub.width)));
        m.add(rb);
      } else {
        const note = m.add(scene.add.text(x + w / 2, by, merged ? `Mastery goes onto every ${M.name} at once.`
          : `Merge two Level ${maxLevel(type)} ${buildingName(type)}s to make one.`,
        bodyStyle(IS_TOUCH ? 15 : 14, COLORS.inkDim, { align: 'center', fontStyle: 'bold', wordWrap: { width: w - 28 } })).setOrigin(0.5));
        note.setScale(Math.min(1, 60 / note.height));
      }
      return;
    }
    const count0 = labTierCount(gs, type);
    const of0 = lockedPath(gs, type) ? tierCountOf(type, lockedPath(gs, type)) : maxTierOf(type);
    drawYellowTag(scene, m, x + 16, tagY, { small: 'Researched', big: `${count0} / ${of0}` }, { w: w - 32, h: 52 });
    const built = own.length ? `${own.length} built${merged ? ` · ${merged} merged` : ''}` : 'None built yet';
    fitWidth(m.add(scene.add.text(x + w / 2, cy, built, bodyStyle(16, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0.5)), w - 30);
    cy += 28;
    drawPips(g, x + w / 2, cy, labPicks(gs, type), lockedPath(gs, type) ? tierCountOf(type, lockedPath(gs, type)) : maxTierOf(type));
    cy += 20;
    const locked = lockedPath(gs, type), count = labTierCount(gs, type);
    if (locked) {
      const pill = m.add(scene.add.graphics());
      pill.fillStyle(COLORS.frame, 1).fillRoundedRect(x + 12, cy, w - 24, 30, 15);
      pill.fillStyle(PATH_COLORS[locked], 1).fillRoundedRect(x + 14, cy + 2, w - 28, 25, 13);
      fitWidth(m.add(scene.add.text(x + w / 2, cy + 14, `Path ${locked.toUpperCase()} · ${pathName(type, locked)}`, textStyle(14)).setOrigin(0.5)), w - 40);
    } else {
      m.add(scene.add.text(x + w / 2, cy + 15, 'Your first perk picks its path.', bodyStyle(14, COLORS.inkDim, { fontStyle: 'bold', align: 'center', wordWrap: { width: w - 28 } })).setOrigin(0.5, 0.5));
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
            `Its ${count} researched tier${count > 1 ? 's are' : ' is'} lost with no refund, and you pick a path again.`,
            // v0.22.3: Mastery waits for a finished perk path; tiers already owned keep working.
            ...(masteryTierCount(type) ? [masteryLevel(gs, type) ? 'Your Mastery keeps working, but new Mastery tiers wait until a path is finished again.' : 'Mastery opens again once a path is finished.'] : [])],
          confirmLabel: 'Reset', costs: shakeCost(rc.cost), onConfirm: () => { if (gs.respecPath(type).ok) { selected = null; refresh(); } }
        });
      }, { color: 0x8e5bd6, fontSize: 18, radius: 12, invalidFeedback: true });
      rb.setCosts(markShort(gs, shakeCost(rc.cost)).costs, 'Reset path', rc.ok ? '' : rc.reason || '').setEnabled(rc.ok); // (short amounts red, v0.15.4)
      if (rb.sub) rb.sub.setScale(Math.min(1, (w - 34) / Math.max(1, rb.sub.width)));
      m.add(rb);
    } else {
      const note = m.add(scene.add.text(x + w / 2, by, `Perks go onto every ${buildingName(type)} at once.`,
        bodyStyle(IS_TOUCH ? 15 : 14, COLORS.inkDim, { align: 'center', fontStyle: 'bold', wordWrap: { width: w - 28 } })).setOrigin(0.5));
      note.setScale(Math.min(1, 60 / note.height));
    }
  };

  /**
   * Under the Mastery row (v0.18.1, Brady: like the merge window's ability box): the merged ability in a gold-edged box,
   * its icon, name and what it does (the Mastery tiers are the row above it). Returns its height.
   */
  const drawMergedAbility = (x, y, w, h) => {
    const M = mergeConfig(type), g = m.add(scene.add.graphics());
    // The icon as big as the box allows, the name and the text beside it, all centered in the box's height.
    const icon = Math.min(IS_TOUCH ? 112 : 104, h - 30);
    const tx = x + icon + 44, tw = w - (tx - x) - 22;
    const title = m.add(scene.add.text(tx, 0, `Ability: ${M.ability}`, textStyle(IS_TOUCH ? 25 : 24, COLORS.textGold)));
    fitWidth(title, tw);
    const desc = m.add(scene.add.text(tx, 0, M.abilityText || M.abilityShort, bodyStyle(IS_TOUCH ? 19 : 18, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 3 })));
    const block = title.displayHeight + 6 + desc.height;
    desc.setScale(Math.min(1, (h - 24 - title.displayHeight - 6) / desc.height));
    const top = y + Math.max(12, (h - (title.displayHeight + 6 + desc.displayHeight)) / 2);
    title.setY(top);
    desc.setY(top + title.displayHeight + 6);
    m.add(abilityIcon(scene, M.abilityIcon, x + 22 + icon / 2, y + h / 2, icon));
    g.fillStyle(0xc99a2c, 1).fillRoundedRect(x, y, w, h, 14);
    fillGradientRounded(g, x + 3, y + 3, w - 6, h - 6, 12, 0xfff4d2, 0xf3e1b0);
    return block;
  };


  /** A box of short lines, each after `iconKey` (★ without it), all shrunk together to fit (Mastery's and Overdrive's). */
  const noteBox = (x, y, w, h, lines, iconKey) => {
    const g = m.add(scene.add.graphics());
    const size = IS_TOUCH ? 18 : 17, icon = scene.textures.exists(iconKey), bw = 30;
    const texts = lines.map((l) => m.add(scene.add.text(0, 0, icon ? l : `★  ${l}`,
      bodyStyle(size, COLORS.ink, { wordWrap: { width: w - 48 - (icon ? bw : 0) }, lineSpacing: 2 }))));
    // (v0.18.1: the box fills its third of the body, the lines centered in it.)
    const gap = Math.round(size * 0.6), total = texts.reduce((s, t) => s + t.height, 0) + gap * (texts.length - 1);
    const k = Math.min(1, (h - 28) / total);
    let ty = y + (h - total * k) / 2;
    for (const t of texts) {
      t.setScale(k).setPosition(x + 24 + (icon ? bw * k : 0), ty);
      if (icon) m.add(fitIcon(scene.add.image(x + 24 + (bw * k) / 2 - 2, ty + (size * 0.7) * k, iconKey), 24 * k));
      ty += (t.height + gap) * k;
    }
    g.fillStyle(COLORS.frame, 0.1).fillRoundedRect(x, y, w, h, 14);
  };

  /**
   * The card's "Tower | Merged" switch (a mergeable type only): Tower shows Paths A-C, Merged the merged building and
   * its Mastery row. The side not shown gets a red "!" when it has research ready.
   */
  const drawViewSwitch = (x, y, w) => {
    const h = IS_TOUCH ? 40 : 34, half = (w - 4) / 2;
    const g = m.add(scene.add.graphics());
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(x, y, w, h, h / 2);
    const have = masteryLevel(gs, type);
    const masteryReady = masteryOpen(type) && have < masteryTierCount(type) && checkMastery(gs, type, have + 1).ok;
    const pathsReady = labPicks(gs, type).length < maxTierOf(type) && pathKeysOf(type).some((p) => checkResearch(gs, type, p, labPicks(gs, type).length + 1).ok);
    [['tower', 'Tower', 0x6cbf2c, pathsReady], ['merged', 'Merged', 0xd9a21b, masteryReady]].forEach(([key, label, color, ready], i) => {
      const sx = x + 2 + i * half, on = view === key;
      g.fillStyle(on ? color : 0x4a4f5a, 1).fillRoundedRect(sx, y + 2, half, h - 4, (h - 4) / 2);
      if (on) g.fillStyle(0xffffff, 0.2).fillRoundedRect(sx + 6, y + 4, half - 12, 6, 3);
      const t = m.add(scene.add.text(sx + half / 2 - (ready && !on ? 6 : 0), y + h / 2 - 1, label, textStyle(IS_TOUCH ? 15 : 14, on ? COLORS.text : '#c9cdd4')).setOrigin(0.5));
      fitWidth(t, half - (ready && !on ? 24 : 10));
      if (key === 'merged') {
        // The merge gear before "Merged" (the mark merged buildings wear on the map; just the word without the picture).
        if (scene.textures.exists(MERGE_GEAR)) {
          const s = h - 12, ic = m.add(fitIcon(scene.add.image(0, y + h / 2, MERGE_GEAR), s));
          fitWidth(t, half - (ready && !on ? 24 : 10) - s - 4);
          const left = t.x - (s + 4 + t.displayWidth) / 2;
          ic.setX(left + s / 2);
          t.setX(left + s + 4 + t.displayWidth / 2);
          if (!on) ic.setAlpha(0.75);
        }
      }
      if (ready && !on) {
        drawBadge(g, sx + half - 10, y + h / 2, 6);
        m.add(scene.add.text(sx + half - 10, y + h / 2, '!', textStyle(10)).setOrigin(0.5));
      }
      const zone = m.add(scene.add.zone(sx, y, half, h).setOrigin(0).setInteractive({ useHandCursor: true }));
      zone.on('pointerdown', () => {
        playClick(scene);
        if (view === key) return;
        view = key;
        selected = key === 'merged' ? nextMastery(type) : null;
        refresh();
      });
    });
  };

  const refresh = () => {
    if (!m.frame) return;
    m.clear();
    fx.reset();
    const lab = labLevel(gs);
    const od = tab === 'overdrive';
    const maxT = labMaxTier(lab), maxM = masteryTiersAtLab(lab); // (v0.24.1: perks on Levels 1-5, Mastery on 6-10)
    const reach = `${maxT > 1 ? `tiers 1-${maxT}` : 'tier 1'}${maxM > 1 ? `, Mastery 1-${maxM}` : maxM ? ', Mastery 1' : ''}`;
    // v0.19: opening the Overdrive tab moves the Overdrive guide on (which redraws the window: odGuideChanged).
    if (od && gs.finaleBeaten && odGuideStep(gs) === OD_GUIDE.open) { gs.emit('overdriveOpened'); if (odGuideStep(gs) !== OD_GUIDE.open) return; }
    const power = overdriveTracks().reduce((sum, t) => sum + (gs.overdrive?.[t] || 0), 0);
    m.setTitle(od ? (gs.finaleBeaten ? `RV Lab · Overdrive · Power ${power.toLocaleString('en-US')}` : overdrivePreview(gs) ? 'RV Lab · Overdrive · Preview' : 'RV Lab · Overdrive · Locked')
      : lab ? `RV Lab · Research (level ${lab}: ${reach})` : 'RV Lab · Research');
    drawTabs();
    // The guide's note, while it has something to say, takes a row of its own over the body.
    const noteH = guideNote(scene, m, gs, od ? 'overdrive' : 'research', m.x + 22, m.y + BODY_Y, W - 44);
    const bodyY = BODY_Y + (noteH ? noteH + 6 : 0), bodyH = WIN_H - 14 - bodyY;
    const rowMid = m.y + ROW1_Y + STRIP_H / 2;
    if (od) {
      // Overdrive: both balances, one over the other, at the row's right end; the strip of tracks beside them.
      balance(scene, m, gs, true, m.x + W - 22, rowMid - 15, PILL_W, 28);
      balance(scene, m, gs, false, m.x + W - 22, rowMid + 15, PILL_W, 28);
      drawStrip();
      drawOverdriveTab(bodyY, bodyH);
      return;
    }
    balance(scene, m, gs, true, m.x + W - 22, rowMid, PILL_W);
    drawStrip();

    if (!masteryShown(type)) view = 'tower';
    const mastery = view === 'merged';
    goldThresholds = mastery ? masteryGoldCosts(type).map((cost) => gs.gold >= cost) : [];
    if (selected && !!selected.mastery !== mastery) selected = mastery ? nextMastery(type) : null;
    const st = stateOf(lab);
    if (!selected) selected = firstPick(st);
    const cardX = m.x + 22, by = m.y + bodyY;
    const panelX = m.x + W - 22 - PANEL_W;
    const rowsX = cardX + CARD_W + 12, rowsW = panelX - 12 - rowsX;
    drawCard(cardX, by, CARD_W, bodyH);

    // The rows: the three paths, then the gold Mastery row for a type that can merge.
    const locked = lockedPath(gs, type);
    const placeholder = typePicture(scene, type, 1);
    const rows = mastery ? [] : pathKeysOf(type).map((p) => ({
      color: PATH_COLORS[p], ink: INK[p], letter: p.toUpperCase(), name: pathName(type, p), mark: PERK_PATH_ICON, n: tierCountOf(type, p), placeholder,
      state: (t) => st(p, t), title: (t, s) => (s.hidden ? '? ? ?' : tierInfo(type, p, t).name), icon: (t) => perkIconKey(type, p, t),
      isSel: (t) => !selected.mastery && selected.path === p && selected.tier === t, pick: (t) => ({ path: p, tier: t }),
      taken: !!locked && locked !== p, limit: lab ? labMaxTier(lab, type) : 0, fx, fxKey: `p:${p}`,
      lockTip: locked && locked !== p ? { title: `Path ${p.toUpperCase()} is locked`,
        text: `You picked Path ${locked.toUpperCase()} for your ${buildingName(type)}s. Reset the path on the left to pick another one.` } : null
    }));
    const masteryLocked = mastery && !masteryOpen(type);
    if (mastery) {
      // v0.19 (Brady: pick a Mastery path like the perk paths): Path A and Path B, a row each; the first tier researched
      // locks the type to its path until Reset path.
      const have = masteryLevel(gs, type), mPath = masteryPathOf(gs, type);
      // v0.22.3 (Brady): new Mastery tiers wait for the type's perk path to be finished (tiers owned stay).
      const pathDone = basePathDone(gs, type), basePath = (labPicks(gs, type)[0] || '').toUpperCase();
      const pathLine = basePath ? `Finish Path ${basePath}` : 'Finish a path';
      const pathFrom = masteryPathFromTier(type);
      const masteryCosts = (info) => [{ currency: 'gold', amount: info.goldCost }, ...shakeCost(info.cost)]; // (info: after Master Class)
      const mState = (path) => (t) => {
        if (masteryLocked) return { state: 'future', line: t === 1 ? 'Merge to unlock' : `After Mastery ${t - 1}`, nodeLine: t === 1 ? 'Merge to unlock' : '' };
        if (mPath && mPath !== path) return { state: 'taken', line: `Locked to Mastery ${mPath.toUpperCase()}` };
        if (t <= have) return { state: 'owned', line: '✔ Mastered', nodeLine: 'Mastered' };
        // v0.24.1: each Mastery tier needs its RV Lab level, 6-10 (and a merged building).
        if (!pathDone && t >= pathFrom) return { state: t > have + 1 ? 'future' : 'locked', line: `Locked · ${pathLine} first`, nodeLine: pathLine, labLock: true };
        const info = { ...masteryTier(type, t, path), ...masteryPrice(gs, type, t) }, needLab = lab < info.labLevel;
        if (t > have + 1) return { state: 'future', line: `After Mastery ${t - 1}`, nodeLine: needLab ? `RV Lab lv ${info.labLevel}` : undefined, labLock: needLab };
        if (needLab) return { state: 'locked', line: `Locked · RV Lab lv ${info.labLevel}`, nodeLine: `RV Lab lv ${info.labLevel}`, labLock: true };
        return { state: 'available', costs: masteryCosts(info), short: (gs.researchPoints || 0) < info.cost || gs.gold < info.goldCost };
      };
      for (const path of MASTERY_PATHS) {
        const taken = !!mPath && mPath !== path;
        rows.push({
          color: masteryLocked ? MASTERY_GREY : MASTERY_COLOR[path], ink: masteryLocked ? '#8c8170' : MASTERY_PATH_INK[path], letter: path.toUpperCase(),
          name: masteryPathName(type, path), mark: MASTERY_ICON, n: masteryTierCount(type), placeholder, gold: !masteryLocked && !taken, grey: masteryLocked, taken,
          state: mState(path), title: (t) => masteryTier(type, t, path).name, icon: (t) => masteryIconKey(type, path, t),
          isSel: (t) => !!selected.mastery && (selected.path || 'a') === path && selected.tier === t, pick: (t) => ({ mastery: true, path, tier: t }),
          limit: lab && !masteryLocked ? (pathDone ? maxM : Math.min(maxM, Math.max(have, pathFrom - 1))) : 0, path: masteryLocked ? 'a' : path, fx, fxKey: `m:${path}`,
          lockTip: taken ? { title: `Mastery ${path.toUpperCase()} is locked`,
            text: `Your ${mergeConfig(type).name} is on Mastery ${mPath.toUpperCase()}. Reset the path on the left to pick the other one.` } : null
        });
      }
      if (selected.mastery) {
        // The Mastery tier's details: what it does, what it needs, and its Research button (the path's color).
        const t = selected.tier, path = selected.path || 'a', P = path.toUpperCase();
        const info = { ...masteryTier(type, t, path), ...masteryPrice(gs, type, t) }, mc = checkMastery(gs, type, t, path), s = mState(path)(t), M = mergeConfig(type);
        const n = gs.buildings.filter((b) => b.type === type && b.merged).length;
        const facts = [{ label: 'Tier', value: `${t} of ${masteryTierCount(type)}` }];
        if (s.state === 'taken') facts.push({ label: 'Your path', value: `Mastery ${mPath.toUpperCase()} · ${masteryPathName(type, mPath)}`, ink: MASTERY_PATH_INK[mPath] });
        else facts.push({ label: 'Goes onto', value: n ? `${n} ${M.name}${n > 1 ? 's' : ''}` : `Every ${M.name}` });
        if (s.state !== 'owned' && s.state !== 'taken') {
          facts.push({ label: 'Needs RV Lab', value: `Level ${info.labLevel}${lab ? ` (yours ${lab})` : ''}`, ink: good(lab >= info.labLevel) }); // (v0.24.1)
          if (!masteryLocked && t >= masteryPathFromTier(type)) facts.push({ label: 'Needs path', value: basePath ? `Path ${basePath} finished` : 'A perk path finished', ink: good(pathDone) });
          if (t > 1 && !masteryLocked) facts.push({ label: 'Needs', value: `Mastery ${t - 1}`, ink: good(have >= t - 1) });
          facts.push({ label: 'When', value: isWaveActive(gs) ? 'Not during a wave' : 'Between waves', ink: good(!isWaveActive(gs)) });
          if (!mPath && !masteryLocked) facts.push({ label: 'Path lock', value: `Picks Mastery ${P}` });
        }
        const color = masteryLocked ? MASTERY_GREY : MASTERY_COLOR[path];
        const detail = {
          type, path: 'a', tier: t, rp: true, color, ink: masteryLocked ? '#8c8170' : MASTERY_PATH_INK[path], buttonColor: MASTERY_BTN[path],
          icon: masteryIconKey(type, path, t), info: { name: info.name, desc: info.desc },
          subtitle: `Mastery ${P} · ${masteryPathName(type, path)} · Tier ${t}`, facts, button: null
        };
        if (masteryLocked) {
          facts.splice(1, 1, { label: 'Needs', value: `A ${M.name}, merge two`, ink: COLORS.inkBad });
          detail.button = { label: 'Research', costs: masteryCosts(info), ok: false, sub: needsMergeReason(type) };
        } else if (s.state === 'owned') {
          detail.note = have === masteryTierCount(type) ? 'Fully mastered' : '✔ Mastered';
          detail.noteGood = true;
          detail.noteRibbon = have === masteryTierCount(type);
        } else if (s.state === 'taken') {
          detail.note = `Your ${M.name} is locked to Mastery ${mPath.toUpperCase()}. Reset the path to switch.`;
        } else {
          const target = type;
          const costs = masteryCosts(info);
          detail.button = { label: 'Research', costs, ok: mc.ok, sub: mc.reason,
            onClick: () => confirmResearch(target, { mastery: true, path, tier: t }, { mastery: true, path, tier: Math.min(masteryTierCount(target), t + 1) }) };
        }
        drawDetails(scene, m, panelX, by, PANEL_W, bodyH, detail);
      }
    }
    drawPerkRows(scene, m, rowsX, by, rowsW, bodyH, rows, (sel) => { selected = sel; refresh(); });
    if (mastery) {
      // Thirds (v0.19, Brady): Mastery Path A, Mastery Path B, then the merged ability's box.
      const rh = perkRowH(bodyH), top = by + 2 * (rh + ROW_GAP) + 4;
      drawMergedAbility(rowsX, top, rowsW, rh - 4);
    }

    if (!selected.mastery) {
      const { path, tier } = selected;
      const s = st(path, tier);
      const c = checkResearch(gs, type, path, tier);
      const count = labTierCount(gs, type);
      const n = gs.buildings.filter((b) => b.type === type).length;
      const facts = [{ label: 'Tier', value: `${tier} of ${tierCountOf(type, path)}` }];
      if (s.state === 'taken') facts.push({ label: 'Your path', value: `Path ${locked.toUpperCase()} · ${pathName(type, locked)}`, ink: INK[locked] });
      else facts.push(goesOnto(n, tier));
      if (s.state !== 'owned' && s.state !== 'taken') {
        facts.push({ label: 'Needs RV Lab', value: `Level ${labLevelForTier(tier, type)}${lab ? ` (yours ${lab})` : ''}`, ink: good(lab >= labLevelForTier(tier, type)) });
        if (tier > 1) facts.push({ label: 'Needs', value: `Tier ${tier - 1}`, ink: good(count >= tier - 1) });
        if (!s.hidden) facts.push({ label: 'When', value: isWaveActive(gs) ? 'Not during a wave' : 'Between waves', ink: good(!isWaveActive(gs)) });
        if (!locked && !s.hidden) facts.push({ label: 'Path lock', value: `Picks Path ${path.toUpperCase()}` });
      }
      const detail = { type, path, tier, facts, hidden: !!s.hidden, rp: true, button: null,
        icon: s.hidden ? null : perkIconKey(type, path, tier) };
      if (s.hidden) detail.button = { label: 'Research', costs: shakeCost(c.cost ?? researchCost(tier)), ok: false, sub: c.reason };
      else if (s.state === 'owned') { const full = count === tierCountOf(type, path); detail.note = full ? 'Fully researched' : '✔ Researched'; detail.noteGood = true; detail.noteRibbon = full; }
      else if (s.state === 'taken') detail.note = `Your ${buildingName(type)}s are locked to Path ${locked.toUpperCase()}. Reset the path to switch.`;
      else {
        const target = type;
        detail.button = { label: c.cost === 0 ? 'Research (free)' : 'Research', costs: shakeCost(c.cost ?? researchCost(tier)), ok: c.ok, sub: c.reason,
          onClick: () => confirmResearch(target, { path, tier }, { path, tier: Math.min(tierCountOf(type, path), tier + 1) }) };
      }
      drawDetails(scene, m, panelX, by, PANEL_W, bodyH, detail);
    }
    wantIcons(type);
  };
  /**
   * The Overdrive tab (v0.19, Brady: laid out like Research). The strip along the top holds every track (◀ ▶ step
   * through them); under it the track's card on the left, its next five levels as big circles in the top third of the
   * middle (each with its price or bonus), its damage and health bonus on a meter in the middle third, and what
   * Overdrive is in the bottom third. The details panel on the right shows the picked level's stat bars and the Upgrade
   * button, which opens the "Upgrade Overdrive?" window (OverdriveConfirmWindow.js). Before the Final Siege is beaten
   * every track can be looked at, greyed, with what opens it.
   */
  const drawOverdriveTab = (bodyY, bodyH) => {
    // v0.24.4 (Brady): at the top Village Hall before the Final Siege, `preview` shows it all in color, nothing to buy.
    const open = !!gs.finaleBeaten, preview = overdrivePreview(gs), shown = open || preview, t = odType;
    const o = overdriveTrack(gs, t), cur = gs.overdrive?.[t] || 0, L = cur + odSel;
    const cardX = m.x + 22, by = m.y + bodyY;
    const panelX = m.x + W - 22 - PANEL_W;
    const rowsX = cardX + CARD_W + 12, rowsW = panelX - 12 - rowsX;
    drawOdCard(cardX, by, CARD_W, bodyH, o, cur);
    const color = shown ? OD_BLUE : 0x8f9aa6;
    const blocked = o && o.reason && o.reason !== 'More resources needed';
    const row = {
      color, ink: shown ? OD_INK : '#8c8170', letter: '+', badge: TEX.overdrive, name: 'Next levels', n: MAX_TIER, noCap: true,
      placeholder: typePicture(scene, t, 1), limit: 0,
      state: (k) => {
        if (!o) return { state: 'future', nodeLine: preview ? overdriveBonusText(cur + k) : k === 1 ? 'Locked' : '' };
        if (k > 1) return { state: 'future', nodeLine: overdriveBonusText(cur + k) };
        if (blocked) return { state: 'locked', nodeLine: o.reason };
        return { state: 'available', costs: overdriveCosts(o.cost), short: !!o.reason };
      },
      title: (k) => `Level ${cur + k}`, icon: () => TEX.overdrive,
      isSel: (k) => k === odSel, pick: (k) => k,
      fx, fxKey: 'od', flowAll: true, still: !open || !o // (v0.19, Brady: Overdrive in motion too: PerkRowFx)
    };
    drawPerkRows(scene, m, rowsX, by, rowsW, bodyH, [row], (k) => { odSel = k; refresh(); });
    const rh = perkRowH(bodyH), top = by + rh + ROW_GAP + 4;
    drawOdMeter(rowsX, top, rowsW, rh - 4, cur, L);
    noteBox(rowsX, top + rh + ROW_GAP, rowsW, rh - 4, open ? [
      'Overdrive goes past the top level. Each level makes a whole type stronger.',
      'Finish a type\'s perks and its Mastery first. Then buy levels with Bitcoin and Shakes.',
      'Your Overdrive Power is all your levels added up. It shows on your profile.'
    ] : preview ? [
      'Your Village Hall is at its top level. Here is what Overdrive will do.',
      `Beat the Final Siege at wave ${CONFIG.rules.finale.wave} to buy levels.`,
      'Each level adds damage and health to all of that type at once.'
    ] : [
      `Beat the Final Siege at wave ${CONFIG.rules.finale.wave} to open Overdrive.`,
      'Then finish a type\'s perks and Mastery to level it up past the top.',
      'Each level adds damage and health to all of that type at once.'
    ], TEX.overdrive);

    // The picked level's details: its bars and the Upgrade button (only the next level can be bought).
    const sample = overdriveShowcase(gs, t) || { type: t, level: HERO_TYPES.includes(t) ? maxLevel(t) : 1, picks: labPicks(gs, t), overdrive: cur };
    const bars = trimBars(overdriveBars(gs, sample, L), 3).map((r) => ({ ...r, icon: statIconFor(r.label, t) }));
    const facts = [{ label: 'Bonus', value: `${cur ? overdriveBonusText(cur) : '+0%'} → ${overdriveBonusText(L)}` }];
    if (open) facts.push({ label: 'When', value: isWaveActive(gs) ? 'Not during a wave' : 'Between waves', ink: good(!isWaveActive(gs)) });
    const why = !o ? 'Beat the Final Siege first' : odSel > 1 ? `Buy Level ${L - 1} first` : o.reason;
    drawInfoPanel(scene, m, panelX, by, PANEL_W, bodyH, {
      color, icon: TEX.overdrive, title: `Level ${L}`, subtitle: `Overdrive · ${overdriveName(t)}`, subInk: shown ? OD_INK : '#8c8170',
      desc: overdriveWhat(t), bars, facts,
      button: { label: 'Upgrade', costs: overdriveCosts(overdriveCost(L)), ok: !why, sub: why, color: COLORS.buttonGood,
        onClick: () => openOverdriveConfirm(scene, gs, t, { onDone: () => { odSel = 1; refresh(); fx.startUnlock({ key: 'od', tier: 1, stamp: false, shimmer: true }); } }) }
    });
  };

  /** The track's card on the left: its name over its picture on the grass tile, its level tag, and how many are built. */
  const drawOdCard = (x, y, w, h, o, cur) => {
    const t = odType, g = m.add(scene.add.graphics());
    g.fillStyle(COLORS.frame, 0.12).fillRoundedRect(x, y, w, h, 14);
    g.fillStyle(0xf6f1e6, 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 13);
    const own = gs.buildings.filter((b) => b.type === t);
    const level = own.reduce((top, b) => Math.max(top, b.level || 1), 1);
    const tileY = y + (IS_TOUCH ? 210 : 206);
    const img = drawShowcaseTile(scene, m, g, { cx: x + w / 2, tileY, hw: 84, topY: y + 54, box: [w - 40, 150],
      picture: { key: buildingTextureKey(scene, t, level), level, footing: showcaseFooting(t, level) } });
    if ((!o && !overdrivePreview(gs)) || !own.length) [img, img?.heroImage].forEach((p) => p && p.setAlpha && p.setAlpha(0.55));
    const name = m.add(scene.add.text(x + w / 2, y + 28, overdriveName(t), textStyle(21, COLORS.text, { align: 'center', wordWrap: { width: w - 20 } })).setOrigin(0.5));
    name.setScale(Math.min(1, (w - 16) / name.width, 46 / name.height));
    const tagY = tileY + 58;
    drawYellowTag(scene, m, x + 16, tagY, { small: 'Overdrive level', big: gs.finaleBeaten ? String(cur) : overdrivePreview(gs) ? 'Preview' : 'Locked' }, { w: w - 32, h: 52 });
    let cy = tagY + 70;
    const hero = HERO_TYPES.includes(t);
    const built = hero ? (own.length ? `Hero level ${level}` : 'Altar not built') : own.length ? `${own.length} built` : 'None built yet';
    fitWidth(m.add(scene.add.text(x + w / 2, cy, built, bodyStyle(16, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0.5)), w - 30);
    cy += 28;
    fitWidth(m.add(scene.add.text(x + w / 2, cy, cur ? `${overdriveBonusText(cur)} damage and health` : 'No bonus yet',
      bodyStyle(15, cur ? OD_INK : COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0.5)), w - 24);
    const note = m.add(scene.add.text(x + w / 2, y + h - 36, hero && level < maxLevel(t) ? `Needs hero level ${maxLevel(t)}.`
      : hero ? `Levels go onto your ${overdriveName(t)}.` : `Levels go onto every ${overdriveName(t)} at once.`,
      bodyStyle(IS_TOUCH ? 15 : 14, COLORS.inkDim, { align: 'center', fontStyle: 'bold', wordWrap: { width: w - 28 } })).setOrigin(0.5));
    note.setScale(Math.min(1, 60 / note.height));
  };

  /**
   * The middle third: the track's damage and health bonus on a meter out of the most Overdrive can add, now in blue and
   * up to the picked level in light blue, with both numbers.
   */
  const drawOdMeter = (x, y, w, h, cur, L) => {
    const g = m.add(scene.add.graphics()), preview = overdrivePreview(gs), open = !!gs.finaleBeaten || preview;
    g.fillStyle(COLORS.frame, 0.18).fillRoundedRect(x, y, w, h, 14);
    g.fillStyle(mix(0xf6f1e6, OD_BLUE, open ? 0.1 : 0.03), 1).fillRoundedRect(x + 2, y + 2, w - 4, h - 5, 13);
    const cap = CONFIG.overdrive.bonusCap, pad = 24;
    const title = m.add(scene.add.text(x + pad, y + 16, 'Damage and health bonus', textStyle(IS_TOUCH ? 21 : 20)));
    fitWidth(title, w * 0.6);
    m.add(scene.add.text(x + w - pad, y + 14, cur ? overdriveBonusText(cur) : '+0%', textStyle(30, open ? COLORS.textGold : COLORS.textDim)).setOrigin(1, 0));
    const bx = x + pad, bw = w - pad * 2, bh = IS_TOUCH ? 30 : 26, barY = y + Math.max(58, h / 2 - bh / 2);
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(bx, barY, bw, bh, bh / 2);
    g.fillStyle(0x2c3440, 1).fillRoundedRect(bx + 3, barY + 3, bw - 6, bh - 6, (bh - 6) / 2);
    const fill = (share, c) => { if (share > 0) g.fillStyle(c, 1).fillRoundedRect(bx + 3, barY + 3, Math.max(bh - 6, (bw - 6) * Math.min(1, share)), bh - 6, (bh - 6) / 2); };
    if (open) {
      fill(overdriveBonus(L) / cap, mix(OD_BLUE, 0xffffff, 0.55));
      fill(overdriveBonus(cur) / cap, OD_BLUE);
    }
    g.fillStyle(0xffffff, 0.25).fillRect(bx + 10, barY + 5, bw - 20, 3);
    const under = preview ? `Level ${L} would add ${overdriveBonusText(L)}. Beat the Final Siege to buy it.`
      : open ? `Level ${L}: ${overdriveBonusText(L)}. Each level adds a little less, up to almost +${Math.round(cap * 100)}%.`
      : `Overdrive opens after the Final Siege. It adds up to almost +${Math.round(cap * 100)}%.`;
    const u = m.add(scene.add.text(x + pad, barY + bh + 12, under, bodyStyle(IS_TOUCH ? 17 : 16, COLORS.ink, { fontStyle: 'bold', wordWrap: { width: w - pad * 2 } })));
    u.setScale(Math.min(1, (y + h - 10 - u.y) / u.height));
  };

  const stopFollowing = follow(scene, gs, refresh);
  const onGoldChanged = () => {
    if (tab === 'overdrive') { refresh(); return; }
    if (goldThresholds.some((met, index) => met !== (gs.gold >= masteryGoldCosts(type)[index]))) refresh();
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
