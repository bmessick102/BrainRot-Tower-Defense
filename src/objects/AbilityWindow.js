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
import { buildingTextureKey, buildingPictureKey, isMergedStandIn, showcaseFooting } from './BuildingView.js';
import { drawBadge, fitWidth, fitIcon, fillGradientRounded } from './uiDraw.js';
import { abilityIcon } from './MergeIcons.js';
import { drawShowcaseTile, drawFacts, drawYellowTag, standAltar } from './PurchasePreview.js';
import { openPerkConfirm } from './PerkConfirmWindow.js';
import { COLORS, bodyStyle, textStyle, mix, shade, RP_TEXT_COLOR, BODY_OUTLINE } from '../theme.js';
import { rpText } from '../logic/researchPoints.js';
import { PATH_COLORS, PATH_TEXT_COLORS } from '../abilityConfig.js';
import {
  ABILITY_TYPES, DEFENSE_ABILITY_TYPES, ECONOMY_ABILITY_TYPES, MAX_TIER, PATH_KEYS, tierInfo, pathName, pathTiers, labLevel, labPicks, labTierCount,
  checkResearch, canResearchFor, researchCost, lockedPath, checkRespec, labMaxTier, labLevelForTier
} from '../logic/abilities.js';
import { buildingName } from '../logic/buildings.js';
import { formatGold } from '../logic/economy.js';
import { isWaveActive } from '../logic/util.js';
import { labGuideHint } from '../logic/labGuide.js';
import { LAB_NOTE, pickFontSize } from '../logic/guideFit.js';
import { notifyGuideMessage, playClick } from '../audio.js';
import { TEX, MASTERY_ICON } from '../assetKeys.js';
import { isMergeable, hasMergedOf, masteryLevel, masteryTier, masteryTierCount, checkMastery, needsMergeReason, masteryLabLevels, masteryPrice } from '../logic/merge.js';
import { mergeConfig, maxLevel } from '../logic/buildings.js';
import { MERGE_GEAR } from './BuildingView.js';
import { IS_TOUCH } from '../device.js';
import { overdriveTracks, overdriveTrack, isTrack } from '../logic/overdrive.js';
import { overdriveName, overdriveBonusText, overdriveCosts } from './LateGameWindow.js';
import { HERO_TYPES } from '../logic/buildings.js';
import { CONFIG } from '../config.js';
import { requestImages } from '../assetLoader.js';
import { imagePath } from '../assetPlan.js';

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
const MIN_CAP_R = 20, MAX_CAP_R = 46;
const W = IS_TOUCH ? 1264 : 1244;
const CARD_W = IS_TOUCH ? 204 : 196, PANEL_W = 296, PATH_W = IS_TOUCH ? 96 : 92;
const TILE_W = IS_TOUCH ? 84 : 66, TILE_GAP = 6;
const TABS_W = IS_TOUCH ? 470 : 456;                  // the four tabs over the strip's left end (v0.18: + Heroes)
// Merged defenses' Mastery (merge.js): a gold fourth row under the three paths, for every type that can merge
// (v0.9.3); greyed out, with no glow, until the village has a merged one.
const GOLD = 0xffc83a, GOLD_INK = '#8a5a00';
// The RV Lab's limit (v0.18): the padlocks and dashed line on tiers past what the lab researches, and their line's ink.
const LAB_LIMIT = 0xb5452f, LAB_LIMIT_INK = '#a8402a';
// The Mastery row's text: tier names, their status line, and not-yet tiers (all gold tones).
const MASTERY_INK = { name: '#6b4500', line: '#a06a00', dim: '#a8874a' };
const NAME_DIM = '#857a68'; // a perk's name before it can be taken (v0.18: darker, it was too faint to read)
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
export function balance(scene, m, gs, rp, x, y, maxW = Infinity) { // (also the Fuel Station window's Shakes pill)
  const pill = m.add(scene.add.graphics());
  const text = rp ? rpText(gs.researchPoints || 0) : `${formatGold(Math.floor(gs.gold))} Bitcoin`;
  const t = m.add(scene.add.text(x - 14, y, text, textStyle(18, rp ? RP_TEXT_COLOR : COLORS.textGold)).setOrigin(1, 0.5));
  fitWidth(t, maxW - 54); // (a pill kept to maxW: its text shrinks)
  const key = rp ? TEX.researchPoint : TEX.coin;
  let left = t.x - t.displayWidth - 12;
  if (scene.textures.exists(key)) {
    const icon = m.add(scene.add.image(t.x - t.displayWidth - 20, y, key));
    icon.setScale(26 / icon.frame.height);
    left = icon.x - 20;
  }
  pill.fillStyle(0x000000, 0.45).fillRoundedRect(left, y - 17, x - left, 34, 17);
  return left;
}

/**
 * The RV Lab guide's note: its hint for this window in a yellow box across (x, y, width), with the close button that
 * ends the guide (v0.17). Returns its height; 0 (nothing drawn) when the guide has nothing to say here.
 */
function guideNote(scene, m, gs, kind, x, y, width) {
  const hint = labGuideHint(gs, kind);
  if (!hint) return 0;
  notifyGuideMessage(scene, gs, `lab-${gs.labGuideStep}`);
  const g = m.add(scene.add.graphics());
  const SKIP_W = 40;
  const t = scene.add.text(x + 12, 0, `Guide: ${hint}`, bodyStyle(15, '#5a3a00', { fontStyle: 'bold', wordWrap: { width: width - 24 - SKIP_W } }));
  // At most three lines: a long hint steps its font down (the guide bubbles' fit, src/logic/guideFit.js).
  t.setFontSize(pickFontSize((size) => t.setFontSize(size).height, LAB_NOTE.sizes, LAB_NOTE.maxH));
  const h = Math.max(38, t.height + 12);
  t.setY(y + (h - t.height) / 2);
  g.fillStyle(0xffd84a, 0.9).fillRoundedRect(x, y, width, h, 10);
  m.add(t);
  m.add(new Button(scene, x + width - SKIP_W / 2 - 4, y + h / 2, 32, 30, '', () => gs.skipLabGuide(), { color: COLORS.buttonDanger, icon: 'x', radius: 8 }));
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
function drawPerkRows(scene, m, x, y, w, h, rows, onSelect) {
  // Always four rows' room: a type with no Mastery row (traps, heroes, economy) leaves the fourth blank, so its paths
  // are the same size as every other type's (v0.18, Brady; Mastery may come to them later).
  const rh = (h - ROW_GAP * 3) / 4;
  // The circles take the room the name and the price line leave (and fit their slot across), so nothing overlaps.
  const nameH = textHeight(scene, 'name', nameStyle('#000000'));
  const lineH = Math.max(textHeight(scene, 'line', lineStyle('#000000')), LINE_SIZE + 4); // (the price's Shake icon)
  const slot = (w - PATH_W - 14) / MAX_TIER;
  const room = (rh - ROW_PAD_T - ROW_PAD_B - 2 * SEL_OUT - NAME_GAP - nameH - lineH) / 2;
  const capR = Math.floor(Math.max(MIN_CAP_R, Math.min(MAX_CAP_R, (slot - 2 * SEL_OUT - 4) / 2, room)));
  const L = { capR, nodeR: capR - NODE_INSET, nameH, lineH };
  rows.forEach((row, i) => drawPerkRow(scene, m, x, y + i * (rh + ROW_GAP), w, rh, row, onSelect, L));
}

function drawPerkRow(scene, m, x, ry, w, rh, row, onSelect, L) {
  const g = m.add(scene.add.graphics());
  const color = row.color;
  // The open Mastery row glows gold (steady, no flashing: user, v0.8.2).
  if (row.gold) for (let k = 3; k >= 1; k--) g.fillStyle(GOLD, 0.07 * (4 - k)).fillRoundedRect(x - 3 * k, ry - 3 * k, w + 6 * k, rh + 6 * k, 14 + 3 * k);
  g.fillStyle(COLORS.frame, row.taken ? 0.1 : 0.18).fillRoundedRect(x, ry, w, rh, 14);
  g.fillStyle(mix(0xf6f1e6, color, row.taken ? 0.04 : row.gold ? 0.2 : 0.12), 1).fillRoundedRect(x + 2, ry + 2, w - 4, rh - 5, 13);
  if (row.gold) g.lineStyle(3, GOLD, 0.95).strokeRoundedRect(x, ry, w, rh, 14);
  // The label block: the path's letter (Mastery's icon, MASTERY_ICON) over its name.
  const lx = x + 6, ly = ry + 6, lw = PATH_W - 8, lh = rh - 12;
  const face = row.taken ? mix(color, 0x9a958c, 0.7) : color;
  g.fillStyle(COLORS.frame, 1).fillRoundedRect(lx, ly, lw, lh, 11);
  g.fillStyle(shade(face, 0.72), 1).fillRoundedRect(lx + 2, ly + 2, lw - 4, lh - 4, 10);
  g.fillStyle(face, 1).fillRoundedRect(lx + 2, ly + 2, lw - 4, lh - 8, 10);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(lx + 6, ly + 5, lw - 12, 8, 4);
  if (row.badge && scene.textures.exists(row.badge)) {
    const b = m.add(fitIcon(scene.add.image(lx + lw / 2, ly + lh * 0.34, row.badge), Math.min(lw - 16, lh * 0.5)));
    if (row.taken) b.setAlpha(0.6);
  } else m.add(scene.add.text(lx + lw / 2, ly + lh * 0.34, row.letter, textStyle(IS_TOUCH ? 32 : 30)).setOrigin(0.5));
  const label = m.add(scene.add.text(lx + lw / 2, ly + lh * 0.72, row.name,
    textStyle(IS_TOUCH ? 14 : 13, COLORS.text, { align: 'center', wordWrap: { width: lw - 10 } })).setOrigin(0.5));
  label.setScale(Math.min(1, (lw - 8) / label.width, (lh * 0.5) / label.height));
  // The nodes: evenly spaced over the rest of the row, their block centered in it.
  const nx = x + PATH_W + 6, nw = w - PATH_W - 14, slot = nw / row.n;
  const cy = ry + ROW_PAD_T + SEL_OUT + L.capR;
  const cxOf = (t) => nx + slot * (t - 0.5);
  const radius = (t) => (t === row.n && row.n > 1 ? L.capR : L.nodeR);
  for (let t = 1; t < row.n; t++) {
    const done = row.state(t).state === 'owned' && row.state(t + 1).state === 'owned';
    const half = row.state(t).state === 'owned';
    g.lineStyle(IS_TOUCH ? 8 : 7, COLORS.frame, row.taken ? 0.15 : 0.3).lineBetween(cxOf(t), cy, cxOf(t + 1), cy);
    g.lineStyle(IS_TOUCH ? 5 : 4, done ? color : half ? mix(color, 0xffffff, 0.45) : 0xc9c0ae, 1).lineBetween(cxOf(t), cy, cxOf(t + 1), cy);
  }
  // The RV Lab's limit (v0.18, Brady: show where the lab stops): a dashed red line with a padlock between the last tier
  // the lab can research and the first it can't, over the circles only (never through the names).
  if (row.limit >= 1 && row.limit < row.n && !row.taken) {
    const lx2 = nx + slot * row.limit, top = ry + ROW_PAD_T + 4, bottom = cy + L.capR;
    for (let yy = top; yy < bottom; yy += 9) g.lineStyle(2.5, LAB_LIMIT, 0.7).lineBetween(lx2, yy, lx2, Math.min(bottom, yy + 5));
    const chip = m.add(scene.add.graphics());
    const cr = IS_TOUCH ? 12 : 11;
    chip.fillStyle(COLORS.frame, 1).fillCircle(lx2, cy, cr + 2);
    chip.fillStyle(LAB_LIMIT, 1).fillCircle(lx2, cy, cr);
    drawLock(chip, lx2, cy + 1, cr * 1.15);
  }
  for (let t = 1; t <= row.n; t++) drawPerkNode(scene, m, row, t, cxOf(t), cy, radius(t), slot, onSelect, L);
}

function drawPerkNode(scene, m, row, t, cx, cy, r, slot, onSelect, L) {
  const st = row.state(t);
  const owned = st.state === 'owned', avail = st.state === 'available';
  const dim = st.state === 'taken' || st.state === 'future' || row.grey;
  const cap = t === row.n && row.n > 1;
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
    fitIcon(img, (r - 5) * (has ? 1.72 : 1.5));
    if (dim) img.setAlpha(0.45);
    else if (!owned && !avail) img.setAlpha(0.7);
    if (!has && (dim || !owned)) img.setTint(dim ? 0x9a958c : 0xd8d2c4);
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
  const nameInk = gold ? (dim ? MASTERY_INK.dim : MASTERY_INK.name) : dim || st.hidden ? NAME_DIM : owned ? row.ink : COLORS.ink;
  const nameY = cy + L.capR + SEL_OUT + NAME_GAP;
  const name = m.add(scene.add.text(cx, nameY, row.title(t, st), nameStyle(nameInk)).setOrigin(0.5, 0));
  fitWidth(name, slot - 4);
  const lineY = nameY + L.nameH + L.lineH / 2;
  const lineInk = gold ? (owned ? row.ink : dim ? MASTERY_INK.dim : MASTERY_INK.line)
    : owned ? row.ink : avail ? (st.short ? COLORS.inkBad : COLORS.inkGood) : COLORS.inkDim;
  const style = lineStyle(st.labLock && !owned ? LAB_LIMIT_INK : lineInk);
  if (st.costs && !dim) {
    const price = m.add(currencyCost(scene, st.costs, style, '', LINE_SIZE + 3));
    const s = Math.min(1, (slot - 6) / price.width); // (Bitcoin and Shakes on Mastery: shrinks to its slot)
    price.setScale(s).setPosition(cx - (price.width * s) / 2, lineY);
  } else if (st.nodeLine) {
    fitWidth(m.add(scene.add.text(cx, lineY, st.nodeLine, style).setOrigin(0.5)), slot - 6);
  }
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
    ? { name: 'Locked tier', desc: `Level up your RV Lab to ${labLevelForTier(d.tier)} to reveal this tier and research it.` }
    : tierInfo(d.type, d.path, d.tier));
  drawInfoPanel(scene, m, x, y, w, h, {
    color: d.color ?? PATH_COLORS[d.path], icon: d.icon, title: info.name, desc: info.desc, facts: d.facts,
    subtitle: d.subtitle || `Path ${d.path.toUpperCase()} · ${pathName(d.type, d.path)} · Tier ${d.tier}`, subInk: d.ink || INK[d.path],
    button: d.button && { ...d.button, color: d.buttonColor }, note: d.note, noteGood: d.noteGood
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
  const iconKey = p.icon && scene.textures.exists(p.icon) ? p.icon : null;
  if (iconKey) {
    if (!p.iconPlain) {
      const ig = m.add(scene.add.graphics());
      ig.fillStyle(COLORS.frame, 1).fillCircle(x + w - 46, y + 50, 30);
      ig.fillStyle(color, 1).fillCircle(x + w - 46, y + 50, 28);
      ig.fillStyle(0xfffaf0, 1).fillCircle(x + w - 46, y + 50, 24);
    }
    const img = fitIcon(m.add(scene.add.image(x + w - 46, y + 50, iconKey)), p.iconPlain ? 64 : 40);
    if (p.iconAlpha !== undefined) img.setAlpha(p.iconAlpha);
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
  } else if (p.note) {
    const nt = m.add(scene.add.text(x + w / 2, 0, p.note, textStyle(17, COLORS.text, { align: 'center', wordWrap: { width: bandW - 28 } })).setOrigin(0.5));
    const bandH = nt.height + 22;
    footTop = bottom - bandH;
    g.fillStyle(p.noteGood ? 0x4caf50 : 0x8f887a, 1).fillRoundedRect(bandX, footTop, bandW, bandH, 12);
    g.fillStyle(0xffffff, 0.14).fillRoundedRect(bandX, footTop, bandW, 8, { tl: 12, tr: 12, bl: 0, br: 0 });
    nt.setY(footTop + bandH / 2);
    footTop -= 8;
  }

  // What it does, then the number rows: the largest type that fits above the bottom.
  let facts = p.facts || [];
  const desc = m.add(scene.add.text(x + 18, cy, p.desc, bodyStyle(17, COLORS.ink, { wordWrap: { width: w - 36 }, lineSpacing: 3 })));
  let rowH = 27, size = 15;
  const fit = (n) => {
    for (const [ds, rh, fs] of [[17, 27, 15], [16, 25, 14], [15, 23, 14], [14, 21, 13], [13, 20, 12]]) {
      desc.setFontSize(ds);
      rowH = rh; size = fs;
      if (cy + desc.height + 12 + n * rowH <= footTop) return true;
    }
    return false;
  };
  // Still too many at the smallest size: the last rows go rather than land on the bottom band (v0.18), and the
  // rest take the largest type that fits.
  if (!fit(facts.length)) {
    facts = facts.slice(0, Math.max(0, Math.floor((footTop - cy - desc.height - 12) / rowH)));
    fit(facts.length);
  }
  if (facts.length) drawFacts(scene, m, g, facts, cy + desc.height + 12 - m.y, { x: x + 18 - m.x, width: w - 36, size, rowH });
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
  // A mergeable type's card switches between its towers (Paths A-C) and its merged building (the Mastery row), so
  // Mastery reads as the merged building's research (v0.18, Brady: it showed under the unmerged building).
  let view = 'tower';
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
    // (v0.18: tier T needs lab level 2T - 1; labLock draws the padlock.)
    const need = labLevelForTier(t);
    if (t > Math.max(1, labMaxTier(lab))) return { state: t > count + 1 ? 'future' : 'locked', line: `Locked · RV Lab lv ${need}`, nodeLine: `RV Lab lv ${need}`, hidden: true, labLock: lab > 0 };
    if (t > count + 1) return { state: 'future', line: `After tier ${t - 1}` };
    if (!lab) {
      const line = gs.buildings.some((b) => b.type === 'rvlab') ? 'RV Lab destroyed' : 'Build an RV Lab';
      return { state: 'locked', line, nodeLine: line };
    }
    if (t > labMaxTier(lab)) return { state: 'locked', line: `RV Lab level ${need}`, nodeLine: `RV Lab lv ${need}`, labLock: true };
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
  // Four tabs: Defenses, Economy (the economy buildings' trees), Heroes (the heroes' altars, v0.18: Brady moved them
  // out of Defenses) and Overdrive (locked until the Final Siege is beaten). Open on the given type's tab, else on the
  // first building with research ready, else the first defense.
  const heroTypes = HERO_TYPES.filter((t) => DEFENSE_ABILITY_TYPES.includes(t));
  const TABS = [{ key: 'defenses', label: 'Defenses', types: DEFENSE_ABILITY_TYPES.filter((t) => !heroTypes.includes(t)) },
    { key: 'economy', label: 'Economy', types: ECONOMY_ABILITY_TYPES }, { key: 'heroes', label: 'Heroes', types: heroTypes }];
  const OD_TAB = { key: 'overdrive', label: 'Overdrive', types: overdriveTracks() };
  if (!type) type = ABILITY_TYPES.find((t) => canResearchFor(gs, t)) || DEFENSE_ABILITY_TYPES[0];
  let tab = (TABS.find((tb) => tb.types.includes(type)) || TABS[0]).key;
  // The Overdrive tab: `odFocus` is the track whose card is outlined (the building it was opened from).
  let odFocus = isTrack(startType) ? startType : null;
  if (startTab === 'overdrive') tab = 'overdrive';
  const odReady = () => gs.finaleBeaten && overdriveTracks().some((t) => { const o = overdriveTrack(gs, t); return o && !o.reason; });

  const shakeCost = (amount) => amount > 0 ? [{ currency: 'rp', amount }] : [];
  // Research asks first in the Upgrade window's look (PerkConfirmWindow.js, v0.18), then moves on to the next tier.
  const confirmResearch = (target, pick, next) => openPerkConfirm(scene, gs, target, pick, { onDone: () => { selected = next; refresh(); } });
  const good = (ok) => (ok ? COLORS.inkGood : COLORS.inkBad);
  /** "Goes onto: 3 built" (every one of the type, whatever its level). */
  const goesOnto = (n) => ({ label: 'Goes onto', value: n ? `${n} built, any level` : 'Every one you build' });

  /** Does this type show its Mastery row? (Every mergeable type; greyed out until it has a merged building.) */
  const masteryShown = (t) => isMergeable(t);
  const masteryOpen = (t) => isMergeable(t) && hasMergedOf(gs, t);
  const masteryGoldCosts = (t) => mergeConfig(t).mastery.goldCosts.map((_, i) => masteryPrice(gs, t, i + 1).goldCost);
  // A merged building's Mastery button opens on the Mastery row (its next tier), when the type has one.
  const nextMastery = (t) => ({ mastery: true, tier: masteryOpen(t) ? Math.min(masteryTierCount(t), masteryLevel(gs, t) + 1) : 1 });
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
    const types = TABS.find((tb) => tb.key === tab).types;
    const x0 = m.x + 22 + TABS_W + 12, x1 = m.x + W - 22 - PILL_W - 10, y = m.y + ROW1_Y;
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
      boxPicture(scene, m, t, 1, tx + 6, ty + 7, TILE_W - 12, th - 20);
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
    const tileY = y + (IS_TOUCH ? 210 : 206);
    const mergeable = masteryShown(type), mergedView = mergeable && view === 'merged';
    const M = mergeable ? mergeConfig(type) : null;
    if (mergeable) drawViewSwitch(x + 12, y + 52, w - 24);
    drawShowcaseTile(scene, m, g, { cx: x + w / 2, tileY, hw: 84, topY: y + (mergeable ? 96 : 54), box: [w - 40, mergeable ? 118 : 150],
      picture: mergedView ? { key: mergedPicture(type), footing: null }
        : { key: buildingTextureKey(scene, type, level), footing: showcaseFooting(type, level) } });
    const name = m.add(scene.add.text(x + w / 2, y + 28, mergedView ? M.name : buildingName(type), textStyle(21, COLORS.text, { align: 'center', wordWrap: { width: w - 20 } })).setOrigin(0.5));
    name.setScale(Math.min(1, (w - 16) / name.width, 46 / name.height));
    const merged = own.filter((b) => b.merged).length;
    // The yellow tag starts under the grass tile's front corner and soil edge (v0.18: it covered the tile's front).
    const tagY = tileY + 58;
    let cy = tagY + 70;
    if (mergedView) {
      // The merged building: its Mastery count, how many the village has, and its ability.
      drawYellowTag(scene, m, x + 16, tagY, { small: 'Mastered', big: `${masteryLevel(gs, type)} / ${masteryTierCount(type)}` }, { w: w - 32, h: 52 });
      fitWidth(m.add(scene.add.text(x + w / 2, cy, merged ? `${merged} merged` : 'None merged yet', bodyStyle(16)).setOrigin(0.5)), w - 30);
      // (v0.18.1: the ability's pill moved to its own box beside the card, drawMergedAbility.)
      const note = m.add(scene.add.text(x + w / 2, y + h - 36, merged ? `Mastery goes onto every ${M.name} at once.`
        : `Merge two Level ${maxLevel(type)} ${buildingName(type)}s to make one.`,
      bodyStyle(IS_TOUCH ? 15 : 14, COLORS.inkDim, { align: 'center', wordWrap: { width: w - 28 } })).setOrigin(0.5));
      note.setScale(Math.min(1, 60 / note.height));
      return;
    }
    const count0 = labTierCount(gs, type);
    drawYellowTag(scene, m, x + 16, tagY, { small: 'Researched', big: `${count0} / ${MAX_TIER}` }, { w: w - 32, h: 52 });
    const built = own.length ? `${own.length} built${merged ? ` · ${merged} merged` : ''}` : 'None built yet';
    fitWidth(m.add(scene.add.text(x + w / 2, cy, built, bodyStyle(16, COLORS.ink, { fontStyle: 'bold' })).setOrigin(0.5)), w - 30);
    cy += 28;
    drawPips(g, x + w / 2, cy, labPicks(gs, type));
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
            `Its ${count} researched tier${count > 1 ? 's are' : ' is'} lost with no refund, and you pick a path again.`],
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
   * its icon, name and what it does, then a strip of the Mastery tiers that power it up (researched ones in color, the
   * rest faded). Returns its height.
   */
  const drawMergedAbility = (x, y, w, locked) => {
    const M = mergeConfig(type), g = m.add(scene.add.graphics());
    const have = masteryLevel(gs, type), n = masteryTierCount(type), icon = IS_TOUCH ? 84 : 76;
    const tx = x + icon + 36, tw = w - (tx - x) - 18;
    const title = m.add(scene.add.text(tx, y + 14, `Ability: ${M.ability}`, textStyle(21, COLORS.textGold)));
    fitWidth(title, tw);
    const desc = m.add(scene.add.text(tx, y + 46, M.abilityText || M.abilityShort, bodyStyle(IS_TOUCH ? 17 : 16, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 2 })));
    const topH = Math.max(icon + 28, desc.y + desc.height - y + 14);
    m.add(abilityIcon(scene, M.abilityIcon, x + 18 + icon / 2, y + topH / 2, icon));
    // The Mastery strip: each tier's icon and name, one slot each.
    const sy = y + topH, stripH = IS_TOUCH ? 44 : 40, slot = (w - 24) / n, size = stripH - 10;
    g.fillStyle(0xc99a2c, 0.45).fillRect(x + 12, sy, w - 24, 2);
    for (let t = 1; t <= n; t++) {
      const on = !locked && t <= have, cx = x + 12 + slot * (t - 1), mid = sy + 4 + stripH / 2;
      const key = [perkIconKey(type, 'm', t), MASTERY_ICON].find((k) => scene.textures.exists(k));
      const img = key ? m.add(fitIcon(scene.add.image(cx + 8 + size / 2, mid, key), size)) : null;
      if (img && !on) img.setAlpha(0.35);
      const nameX = cx + 8 + (img ? size + 6 : 0);
      const label = m.add(scene.add.text(nameX, mid, masteryTier(type, t).name, bodyStyle(IS_TOUCH ? 15 : 14, on ? COLORS.ink : COLORS.inkDim, { fontStyle: 'bold' })).setOrigin(0, 0.5));
      fitWidth(label, cx + slot - 4 - nameX);
      if (on) label.setColor(GOLD_INK);
    }
    const h = topH + stripH + 10;
    g.fillStyle(0xc99a2c, 1).fillRoundedRect(x, y, w, h, 14);
    fillGradientRounded(g, x + 3, y + 3, w - 6, h - 6, 12, 0xfff4d2, 0xf3e1b0);
    g.fillStyle(0xc99a2c, 0.45).fillRect(x + 12, sy, w - 24, 2);
    return h;
  };

  /** Under the Mastery row (the card's Merged side): what Mastery is for, in a few short lines. */
  const drawMasteryNote = (x, y, w, h, notMerged) => {
    const M = mergeConfig(type), g = m.add(scene.add.graphics());
    const lines = [
      `Mastery is research for your merged ${M.name} only. Your other ${buildingName(type)}s don't get it.`,
      `Each tier powers up its ability, ${M.ability}. Your path perks stay on it too.`,
      `Tiers open at RV Lab level ${masteryLabLevels().join(', ')} and cost Shakes and Bitcoin.`
    ];
    if (notMerged) lines.unshift(`Merge two Level ${maxLevel(type)} ${buildingName(type)}s to make a ${M.name} and open Mastery.`);
    // One line each, after Mastery's icon (★ without it); all of them shrink together to fit h.
    const size = IS_TOUCH ? 18 : 17, icon = scene.textures.exists(MASTERY_ICON), bw = 30;
    const texts = lines.map((l) => m.add(scene.add.text(0, 0, icon ? l : `★  ${l}`,
      bodyStyle(size, COLORS.ink, { wordWrap: { width: w - 48 - (icon ? bw : 0) }, lineSpacing: 2 }))));
    const gap = size, total = texts.reduce((s, t) => s + t.height, 0) + gap * (texts.length - 1);
    const k = Math.min(1, (h - 36) / total);
    let ty = y + 20;
    for (const t of texts) {
      t.setScale(k).setPosition(x + 24 + (icon ? bw * k : 0), ty);
      if (icon) m.add(fitIcon(scene.add.image(x + 24 + (bw * k) / 2 - 2, ty + (size * 0.7) * k, MASTERY_ICON), 24 * k));
      ty += (t.height + gap) * k;
    }
    g.fillStyle(COLORS.frame, 0.1).fillRoundedRect(x, y, w, total * k + 40, 14);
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
    const pathsReady = labPicks(gs, type).length < MAX_TIER && PATH_KEYS.some((p) => checkResearch(gs, type, p, labPicks(gs, type).length + 1).ok);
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
    const lab = labLevel(gs);
    const od = tab === 'overdrive';
    const maxT = labMaxTier(lab), maxM = masteryLabLevels().filter((l) => l <= lab).length;
    const reach = `${maxT > 1 ? `tiers 1-${maxT}` : 'tier 1'}${maxM > 1 ? `, Mastery 1-${maxM}` : maxM ? ', Mastery 1' : ''}`;
    m.setTitle(od ? 'RV Lab · Overdrive' : lab ? `RV Lab · Research (level ${lab}: ${reach})` : 'RV Lab · Research');
    drawTabs();
    // The guide's note, while it has something to say, takes a row of its own over the body.
    const noteH = guideNote(scene, m, gs, 'research', m.x + 22, m.y + BODY_Y, W - 44);
    const bodyY = BODY_Y + (noteH ? noteH + 6 : 0), bodyH = WIN_H - 14 - bodyY;
    const rowMid = m.y + ROW1_Y + STRIP_H / 2;
    if (od) {
      // Overdrive: both balances at the row's right end, what it is between them and the tabs.
      const left = balance(scene, m, gs, false, balance(scene, m, gs, true, m.x + W - 22, rowMid) - 10, rowMid);
      const tx = m.x + 22 + TABS_W + 16;
      m.add(scene.add.text(tx, rowMid, gs.finaleBeaten ? 'Power past the top level: each level boosts every building of a type at once.' : 'Overdrive opens once you beat the Final Siege.',
        bodyStyle(15, COLORS.ink, { wordWrap: { width: left - 14 - tx } })).setOrigin(0, 0.5));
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
    const rows = mastery ? [] : PATH_KEYS.map((p) => ({
      color: PATH_COLORS[p], ink: INK[p], letter: p.toUpperCase(), name: pathName(type, p), n: MAX_TIER, placeholder,
      state: (t) => st(p, t), title: (t, s) => (s.hidden ? '? ? ?' : tierInfo(type, p, t).name), icon: (t) => perkIconKey(type, p, t),
      isSel: (t) => !selected.mastery && selected.path === p && selected.tier === t, pick: (t) => ({ path: p, tier: t }),
      taken: !!locked && locked !== p, limit: lab ? labMaxTier(lab) : 0
    }));
    const masteryLocked = mastery && !masteryOpen(type);
    if (mastery) {
      const have = masteryLevel(gs, type);
      const masteryCosts = (info) => [{ currency: 'gold', amount: info.goldCost }, ...shakeCost(info.cost)]; // (info: after Master Class)
      const mState = (t) => {
        if (masteryLocked) return { state: 'future', line: t === 1 ? 'Merge to unlock' : `After Mastery ${t - 1}`, nodeLine: t === 1 ? 'Merge to unlock' : '' };
        if (t <= have) return { state: 'owned', line: '✔ Mastered', nodeLine: 'Mastered' };
        const info = { ...masteryTier(type, t), ...masteryPrice(gs, type, t) }, labLock = lab < info.labLevel;
        if (t > have + 1) return { state: 'future', line: `After Mastery ${t - 1}`, nodeLine: labLock ? `RV Lab lv ${info.labLevel}` : undefined, labLock };
        if (labLock) return { state: 'locked', line: `Locked · RV Lab lv ${info.labLevel}`, nodeLine: `RV Lab lv ${info.labLevel}`, labLock };
        return { state: 'available', costs: masteryCosts(info), short: (gs.researchPoints || 0) < info.cost || gs.gold < info.goldCost };
      };
      rows.push({
        color: masteryLocked ? MASTERY_GREY : GOLD, ink: masteryLocked ? '#8c8170' : GOLD_INK, letter: '★', badge: MASTERY_ICON, name: 'Mastery',
        n: masteryTierCount(type), placeholder, gold: !masteryLocked, grey: masteryLocked,
        state: mState, title: (t) => masteryTier(type, t).name, icon: (t) => perkIconKey(type, 'm', t),
        isSel: (t) => !!selected.mastery && selected.tier === t, pick: (t) => ({ mastery: true, tier: t }),
        limit: lab && !masteryLocked ? maxM : 0
      });
      if (selected.mastery) {
        // The Mastery tier's details: what it does, what it needs, and its Research button (gold).
        const t = selected.tier, info = { ...masteryTier(type, t), ...masteryPrice(gs, type, t) }, mc = checkMastery(gs, type, t), s = mState(t), M = mergeConfig(type);
        const n = gs.buildings.filter((b) => b.type === type && b.merged).length;
        const facts = [{ label: 'Tier', value: `${t} of ${masteryTierCount(type)}` },
          { label: 'Goes onto', value: n ? `${n} ${M.name}${n > 1 ? 's' : ''}` : `Every ${M.name}` }];
        if (s.state !== 'owned') {
          facts.push({ label: 'Needs RV Lab', value: `Level ${info.labLevel}${lab ? ` (yours ${lab})` : ''}`, ink: good(lab >= info.labLevel) });
          if (t > 1 && !masteryLocked) facts.push({ label: 'Needs', value: `Mastery ${t - 1}`, ink: good(have >= t - 1) });
          facts.push({ label: 'When', value: isWaveActive(gs) ? 'Not during a wave' : 'Between waves', ink: good(!isWaveActive(gs)) });
        }
        const detail = {
          type, path: 'a', tier: t, rp: true, color: GOLD, ink: GOLD_INK, buttonColor: 0xd9a21b, icon: perkIconKey(type, 'm', t),
          info: { name: info.name, desc: info.desc }, subtitle: `Mastery ${t} · ${M.ability} (${M.name})`, facts, button: null
        };
        if (masteryLocked) {
          detail.color = MASTERY_GREY; detail.ink = '#8c8170';
          facts.splice(1, 1, { label: 'Needs', value: `A ${M.name} (merge two)`, ink: COLORS.inkBad });
          detail.button = { label: 'Research', costs: masteryCosts(info), ok: false, sub: needsMergeReason(type) };
        } else if (s.state === 'owned') {
          detail.note = have === masteryTierCount(type) ? '✔ Fully mastered' : '✔ Mastered';
          detail.noteGood = true;
        } else {
          const target = type;
          const costs = masteryCosts(info);
          detail.button = { label: 'Research', costs, ok: mc.ok, sub: mc.reason,
            onClick: () => confirmResearch(target, { mastery: true, tier: t }, { mastery: true, tier: Math.min(masteryTierCount(target), t + 1) }) };
        }
        drawDetails(scene, m, panelX, by, PANEL_W, bodyH, detail);
      }
    }
    drawPerkRows(scene, m, rowsX, by, rowsW, bodyH, rows, (sel) => { selected = sel; refresh(); });
    if (mastery) {
      // Under the Mastery row: the ability's box, then the note in what is left.
      const top = by + (bodyH - ROW_GAP * 3) / 4 + ROW_GAP + 8, room = (bodyH - ROW_GAP * 3) * 3 / 4 + ROW_GAP * 2 - 8;
      const abH = drawMergedAbility(rowsX, top, rowsW, masteryLocked) + 10;
      drawMasteryNote(rowsX, top + abH, rowsW, room - abH, masteryLocked);
    }

    if (!selected.mastery) {
      const { path, tier } = selected;
      const s = st(path, tier);
      const c = checkResearch(gs, type, path, tier);
      const count = labTierCount(gs, type);
      const n = gs.buildings.filter((b) => b.type === type).length;
      const facts = [{ label: 'Tier', value: `${tier} of ${MAX_TIER}` }];
      if (s.state === 'taken') facts.push({ label: 'Your path', value: `Path ${locked.toUpperCase()} · ${pathName(type, locked)}`, ink: INK[locked] });
      else facts.push(goesOnto(n));
      if (s.state !== 'owned' && s.state !== 'taken') {
        facts.push({ label: 'Needs RV Lab', value: `Level ${labLevelForTier(tier)}${lab ? ` (yours ${lab})` : ''}`, ink: good(lab >= labLevelForTier(tier)) });
        if (tier > 1) facts.push({ label: 'Needs', value: `Tier ${tier - 1}`, ink: good(count >= tier - 1) });
        if (!s.hidden) facts.push({ label: 'When', value: isWaveActive(gs) ? 'Not during a wave' : 'Between waves', ink: good(!isWaveActive(gs)) });
        if (!locked && !s.hidden) facts.push({ label: 'Path lock', value: `Picks Path ${path.toUpperCase()}` });
      }
      const detail = { type, path, tier, facts, hidden: !!s.hidden, rp: true, button: null,
        icon: s.hidden ? null : perkIconKey(type, path, tier) };
      if (s.hidden) detail.button = { label: 'Research', costs: shakeCost(c.cost ?? researchCost(tier)), ok: false, sub: c.reason };
      else if (s.state === 'owned') { detail.note = count === MAX_TIER ? '✔ Fully researched' : '✔ Researched'; detail.noteGood = true; }
      else if (s.state === 'taken') detail.note = `Your ${buildingName(type)}s are locked to Path ${locked.toUpperCase()}. Reset the path to switch.`;
      else {
        const target = type;
        detail.button = { label: c.cost === 0 ? 'Research (free)' : 'Research', costs: shakeCost(c.cost ?? researchCost(tier)), ok: c.ok, sub: c.reason,
          onClick: () => confirmResearch(target, { path, tier }, { path, tier: Math.min(MAX_TIER, tier + 1) }) };
      }
      drawDetails(scene, m, panelX, by, PANEL_W, bodyH, detail);
    }
    wantIcons(type);
  };
  /**
   * The Overdrive tab: a summary card on the left (icon, Overdrive Power, what it does) and one card per track in two
   * columns (picture, name, level and bonus, the next level's price on its Upgrade button, or why it can't be bought).
   * Before the Final Siege is beaten every card is greyed with a padlock and the summary says what opens it.
   */
  const drawOverdriveTab = (bodyY, bodyH) => {
    const SUM_W = 234;
    const lx = m.x + 22, ly = m.y + bodyY, areaH = bodyH;
    const right = m.x + W - 22;
    const open = !!gs.finaleBeaten;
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
    const pics = boxPicture(scene, m, t, own ? own.level : 1, x + 8, y + 6, tile - 4, tile - 4);
    if (!own) pics.forEach((p) => p.setAlpha(0.45));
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
    zone.on('pointerdown', () => { playClick(scene); if (odFocus !== t) { odFocus = t; refresh(); } });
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

/** Short summary of a defense's picks for its info panel: "Heavy Shot: tiers 1, 3" per path. */
export function abilitySummary(b) {
  return PATH_KEYS.map((p) => {
    const tiers = pathTiers(b, p);
    const text = tiers.length ? `${pathName(b.type, p)}: tier${tiers.length > 1 ? 's' : ''} ${tiers.join(', ')}` : `${pathName(b.type, p)}: none`;
    return { path: p, text, color: PATH_TEXT_COLORS[p] };
  });
}
