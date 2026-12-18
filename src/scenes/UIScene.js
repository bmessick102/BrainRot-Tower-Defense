// HUD overlay: gold, wave status, pause, shop, building info panel, banners, tutorial guide.
// Runs in parallel with GameScene. Text only changes in response to GameState events.
// v0.17 late game
import { drawOverdriveSummary, victoryWindow } from '../objects/LateGameWindow.js';
import { overdriveOffer } from '../logic/overdrive.js';
import Phaser from 'phaser';
import { CONFIG } from '../config.js';
import { IS_TOUCH } from '../device.js';
import {
  DEFENSE_TYPES, ECONOMY_TYPES, WALL_TYPES, buildableCount, buildCost, buildingName, checkBuy, checkUpgrade, countOwned, isDefense,
  levelStats, limitFor, maxHp, maxLevel, typeConfig, wallLevel, hallUnlocks, displayName, mergedConfigOf,
  capacityGroupOf, capacityWeight, capacityUsed, capacityFor, capacityFree, CAPACITY_NAMES, unlockTownHall
} from '../logic/buildings.js';
import { checkMerge, plainName } from '../logic/merge.js';
import { abilityIcon } from '../objects/MergeIcons.js';
import { masteryLevel, masteryTierCount, masteryTiersAtLab } from '../logic/merge.js';
import { volleyStats } from '../logic/multiTurret.js';
import { checkRepair, formatGold, repairCost, hallIncomeRate, mineStockCap } from '../logic/economy.js';
import { enemiesLeft, nightWaveNumber, nextWaveInfo, wavePlanCounts, themeInfo } from '../logic/waves.js';
import { isSiegeKey } from '../logic/finale.js';
import { liveStars, starText } from '../logic/waveStars.js';
import { isClockRunning, canStartWave, secondsToNextPhase, nightAmount, isDark } from '../logic/dayNight.js';
import {
  currentStep, goldNeeded, isGuideVisible, isWaitingForGold, tutorialAllows
} from '../logic/tutorial.js';
import { isWaveActive } from '../logic/util.js';
import { canFastForward, getWaveSpeed, setWaveSpeed, nextWaveSpeed } from '../logic/fastForward.js';
import { loadWaveSpeed, saveFastSetting } from '../logic/save.js';
import { gnomeStats, gnomeTier } from '../logic/villagers.js';
import { markShort } from '../objects/CurrencyCost.js';
import { Button } from '../objects/Button.js';
import { ResourceBar, formatSpaced } from '../objects/ResourceBar.js';
import { drawWindow, drawGlossy, drawHudPill, drawHeaderBand, drawCard, drawRibbon, drawBadge, drawShowcaseCard, drawCardStrip, drawAngledArrow, drawGuideRing, drawGuideArrow, fitWidth, fitIcon, addHeroBadge, heroKindOf, addCapacityBadge, addCapacityMeter } from '../objects/uiDraw.js';
import {
  TOP_ROW_CY, topRowY, GOLD_BAR, RP_BAR, CLOCK, clockRect, PROFILE, WAVE_CX, waveSpan,
  fitInSpan, fitPill, liftClear, rectsOverlap, findOverlaps, SCREEN, SHOP_TAB, shopTabLayout
} from '../logic/hudLayout.js';
import { MAP } from '../mapTiles.js';
import { BUILDING_DESCRIPTIONS } from '../buildingText.js';
import { buildingTextureKey, buildingPictureKey, MERGE_GEAR, showcaseFooting, plotWidthShare } from '../objects/BuildingView.js';
import { drawShowcaseTile, drawStatBars, drawFacts, isTallArt } from '../objects/PurchasePreview.js';
import { TEX, SFX } from '../assetKeys.js';
import { MASTERY_BUTTONS } from '../abilityConfig.js';
import { playSfx, playSfxCapped, notifyGuideMessage } from '../audio.js';
import { COLORS, bodyStyle, textStyle, RP_BAR_COLORS } from '../theme.js';
import { achievementById } from '../logic/achievements.js';
import { LEAGUES } from '../logic/leagues.js';
import { RESEARCH_TYPES, UTILITY_TYPES, HERO_TYPES, SPELL_TYPES } from '../logic/buildings.js';
import { AbilityHotbar } from '../objects/AbilityHotbar.js';
import { openFuelStationWindow } from '../objects/FuelStationWindow.js';
import { SPELL_KINDS, spellConfig, spellFullName, spellSlots, brewedSpells } from '../logic/spells.js';
import { rpCap, rpText, RP_NAME, hallShakeCapacity, shakeStorageCapacity } from '../logic/researchPoints.js';
import { collectorProduction, collectorStockCap, hallShakeRate } from '../logic/shakes.js';
import { heroStats, poundFill } from '../logic/hero.js';
import { drawHeroAbilityProgress } from '../objects/HeroWindow.js';
import { ensureAegisTexture, AEGIS_COLOR } from '../objects/AegisIcon.js';
import { heroStatsFor, heroOfAltar } from '../logic/heroes.js';
import { ensureEncoreTextures, ENCORE_COLOR } from '../objects/EncoreIcon.js';
import { EFFECT_COLORS } from '../effectColors.js';
import { hypeNeeded } from '../logic/dj.js';
import { hotbarGroups, isStored as isStoredIn } from '../logic/layout.js';
import { abilityFx, hasAbilities, canResearchFor, labLevel, labMaxTier, towerMinRange, towerRange } from '../logic/abilities.js';
import { openResearchWindow, prefetchResearchIcons } from '../objects/AbilityWindow.js';
import { currentTip, tipEvent } from '../logic/tips.js';
import { isLabGuideVisible, isLabGuideActive, labGuideStep, labGuideText } from '../logic/labGuide.js';
import { isFuelGuideVisible, fuelGuideCurrent, fuelGuideText } from '../logic/fuelGuide.js';
import { isOdGuideVisible, odGuideCurrent, odGuideText } from '../logic/overdriveGuide.js';
import { GUIDE_BUBBLE, TUTORIAL_SIZES, GUIDE_SIZES, layoutGuide } from '../logic/guideFit.js';
import { getBell, checkRing, bellStats, isBellRinging, isBellGuideVisible, bellGuideCurrent, bellGuideText } from '../logic/bell.js';
import { checkRemoveDecor, decorKind } from '../logic/decor.js';
import { isBellRuin } from '../logic/buildings.js';
import { Modal } from '../objects/Modal.js';
import { openSellWindow } from '../objects/SellWindow.js';
import { checkSell } from '../logic/sell.js';
import { openUpgradeWindow, infoBars, statIconFor } from '../objects/UpgradeWindow.js';
import { drawTags } from '../objects/statChips.js'; // v0.20
import { drawPerkBar } from '../objects/PerkBar.js'; // v0.24
import { openBuildingInfo } from '../objects/BuildingInfoWindow.js';
import { openMergeWindow } from '../objects/MergeWindow.js';
import { ProfileWindow } from '../objects/ProfileWindow.js';
import { profileNews, markProfileSeen } from '../net/profileNews.js';
import { session } from '../net/account.js';
import { leagueFor, leagueBadgeSize } from '../logic/leagues.js';
import { PRIORITIES, PRIORITY_LABEL, PRIORITY_HINT, hasPriority, priorityOf } from '../logic/targeting.js'; // v0.19
import { hasBattleStats, waveRank } from '../logic/battleStats.js'; // v0.19
import { ensurePoundTexture, POUND_COLOR } from '../objects/PoundIcon.js'; // v0.19
import { heroByAltar } from '../heroList.js';

// Shop window: slate header (title + category tabs), recessed card tray, green gold strip.
const SHOP_W = 1100;
const SHOP_H = 330;
const SHOP_HEADER = 58;
const SHOP_OPEN_Y = 720 - SHOP_H - 10;
const SHOP_CLOSED_Y = 740;
const TRAY = { x: 14, y: 72, h: 206 };
const CARD_Y = TRAY.y + 6;
const CARD_H = TRAY.h - 12;
const FOOTER = { y: 286, h: 34 };
const SHOP_CARD_W = 200; // every shop card is this wide; more than fit = more pages
/** Card grid: left edge, gap and how many cards fit on a page. */
function shopCardGrid() {
  const x0 = TRAY.x + 8, gap = 12;
  return { x0, gap, perPage: Math.max(1, Math.floor((SHOP_W - x0 * 2 + gap) / (SHOP_CARD_W + gap))) };
}
// Traps (hidden, like the Mousetrap) get their own tab; they're still defenses in the game rules.
const TRAP_TYPES = DEFENSE_TYPES.filter((t) => CONFIG.defenses[t].trap);
// v0.18: the capacity a shop tab's meter shows (in the footer strip, in place of the hint).
const TAB_CAPACITY = { defenses: 'defense', traps: 'trap', economy: 'economy' };
const SHOP_TABS = [
  { key: 'defenses', label: 'Defenses', types: DEFENSE_TYPES.filter((t) => !TRAP_TYPES.includes(t)) },
  { key: 'traps', label: 'Traps', types: TRAP_TYPES },
  { key: 'economy', label: 'Economy', types: [...ECONOMY_TYPES, ...RESEARCH_TYPES, ...UTILITY_TYPES, ...SPELL_TYPES] }, // the RV Lab, DJ Babyface and Fuel Station sit with the economy buildings
  { key: 'heroes', label: 'Heroes', types: HERO_TYPES }, // v0.14: the three heroes' altars (they were at the end of Defenses)
  { key: 'walls', label: 'Walls', types: WALL_TYPES }
];

// Quick bar: a compact strip along the bottom, right-aligned just left of the Edit / Shop buttons.
// Centered on the same line as the Edit button (y 650), about its height.
const QB = { y: 650 - 40, h: 80, right: 1004, btnH: 52, upgradeW: 200, infoW: 74, abilityW: 132 };

const INFO_W = 440;
const INFO_X = 1280 - 16 - INFO_W;
const INFO_Y = Math.ceil(CLOCK.cy + CLOCK.h / 2) + 8; // below the gold bar and the day/night pill under it
const INFO_TOP_MIN = TOP_ROW_CY + 36;                    // a very tall panel may rise to here (just under the top row)
const INFO_HEADER = 62;
const INFO_TABS_Y = 90; // Info / Stats tab buttons
// Building picture card on the left; the tabs and their content sit in the column to its right.
const PIC = { x: 18, w: 128, h: 150 };
const INFO_PIC_Y = INFO_HEADER + 12;
const INFO_COL = PIC.x + PIC.w + 16;
const INFO_COL_W = INFO_W - INFO_COL - 18;
const INFO_BTN_H = 48; // keeps the tallest panel (Upgrade + abilities + Repair) clear of the Settings icon
// The panel in the upgrade window's look (v0.15.4, PurchasePreview.js): the picture on its grass tile (a smaller tile,
// INFO_TILE.hw half wide, its top face centered at INFO_TILE.y), the same stat bars and fact rows, sized for the panel.
const INFO_TILE = { hw: 62, y: INFO_PIC_Y + PIC.h - 44 };
const INFO_BARS = { step: 38, font: 14 };                    // stat bars (drawStatBars)
const INFO_FACTS = { size: 14, rowH: 22 };                   // label / value rows (drawFacts)
const INFO_NOTES = { size: 15, rowH: 22, wrap: true };       // a line of text each (drawFacts, wrapped)
// v0.18: a panel too tall for the screen (a merged defense's Stats tab: bars, tags, perk chips and Mastery over three
// button rows; a hero's Hero tab) redraws its body tighter, one step at a time: the hero tab's closing tip (what the
// description says) goes, then the bars move closer and the chips and notes get smaller (v0.20: chips for path lines).
const INFO_TIGHT = [
  { barStep: 38, notes: INFO_NOTES, pathSize: 14, chipH: 32, tagSize: 13, heroTip: true },
  { barStep: 38, notes: INFO_NOTES, pathSize: 14, chipH: 32, tagSize: 13, heroTip: false },
  { barStep: 34, notes: { size: 14, rowH: 19, wrap: true }, pathSize: 13, chipH: 30, tagSize: 13, heroTip: false },
  { barStep: 32, notes: { size: 13, rowH: 17, wrap: true }, pathSize: 12, chipH: 28, tagSize: 12, heroTip: false }
];
/** A container as the PurchasePreview helpers' drawing target (they draw into a Modal: m.x, m.y, m.add). */
const panelTarget = (box) => ({ x: 0, y: 0, add: (...objs) => { const list = objs.flat(); box.add(list); return list[0]; } });
const BANNER_MS = 2500;
/** The Mastery button's second line: how far the type's Mastery is ("1 / 3 tiers"). */
const masteryButtonSub = (gs, type) => `${masteryLevel(gs, type)} / ${masteryTierCount(type)} tiers`;
/** A Mastery button in its path's color (v0.19): gold before any Mastery and on Path A, emerald on Path B. */
const paintMastery = (btn, b) => {
  const color = b.masteryPath === 'b' ? MASTERY_BUTTONS.b : MERGE_COLOR;
  if (btn.color !== color) { btn.color = color; btn.redraw(); }
  return btn;
};
const MERGE_COLOR = 0xd9a21b; // the Merge buttons and the "MERGED" tag: gold
// The greyed Merge preview on a mergeable building below its top level (v0.8.12): a dimmed gold, narrower than Upgrade.
const MERGE_PREVIEW_DIM = 0xa8955e;
const MERGE_PREVIEW_W = { info: 118, qb: 104 };
const INFO_SELL_W = 92; // v0.18: the Info panel's Sell, at the right end of its last row
const EARLY_W = 150; // "Start Wave" button beside the wave pill
const EARLY_GAP = 10;
const FAST_D = 46;  // the "1x" / "2x" / "4x" wave speed button after the Start Wave / Cancel buttons (its height)
const FAST_W = 70;  // (v0.24: a rounded button with a fast-forward mark, as tall as the wave plate; it was a 46 px circle)
const FAST_ON = 0xf08a1a, FAST_MAX = 0xe0402a, FAST_OFF = 0x5b5750; // the wave speed button: 2x, 4x, off
const CANCEL_W = 112; // "Cancel" beside Start Now during the countdown
const EARLY_H = 54;         // Start Wave button height: room for its label and a hint line without touching the edges
const PILL_H = 46;          // the wave pill beside it
const SPECIAL_BTN_MAX = 300; // the widest the button grows for a long hint
// Top row: Profile, wave pill + Start Wave, the RP bar and the gold bar all share one centre line; the geometry
// lives in src/logic/hudLayout.js (TOP_ROW_CY, topRowY, GOLD_BAR, RP_BAR, CLOCK, waveSpan), where tests check
// that nothing overlaps. To add a bar to the row, place it with topRowY(its height) (its top y).
// The wave pill + button are centered near WAVE_CX, inside the free span between the profile and the RP bar.
// Layout editor hotbar (bottom left, beside the Edit button) and its cards.
const HOTBAR = { x: 16, y: 598, w: 988, h: 114 };
const HOTBAR_CARD = { w: 84, h: 92, gap: 8 };
// Edit mode's controls (v0.15.4): one row just above the hotbar, every control EDIT_ROW.h tall on one center line
// (Shift arrows, Select Row, the carried building's buttons, Remove All, Cancel, Save), the hint on a slim line above.
// Buttons are their label's width plus `pad` a side (at least `minW`); a row too wide for the hotbar tightens the
// padding to `minPad`, then the type to `minFont`. layoutEditRow places it all.
const EDIT_ROW = { h: 40, gap: 6, groupGap: 14, font: 17, minFont: 14, pad: 12, minPad: 6, minW: 80, hintH: 26, hintGap: 4 };
// Shift (a part of the row): "Shift" and four small arrow buttons side by side, on a dark pill.
const SHIFT_ARROW = { w: 32, h: 32, gap: 4, label: 10 }; // label: the space before "Shift" (and between it and the arrows)
// Placement buttons outside edit mode (placing from the shop): [width, height, font] each.
const PLACE_SIZE = { rotate: [170, 52, 19], place: [160, 52, 21], cancel: [160, 52, 21], store: [180, 52, 18] };

/** A button's type size (its label and the smaller line under it), redrawn. */
function setButtonFont(b, size) {
  if (b.fontSize === size) return;
  b.fontSize = size;
  b.label.setFontSize(size);
  b.sub.setFontSize(Math.max(12, Math.round(size * 0.7)));
  b.redraw();
}

// The day/night clock's phase names (v0.20: also its icon keys, ui_time_<phase>).
const CLOCK_LABELS = { day: 'Day', dusk: 'Dusk', night: 'Night', dawn: 'Dawn' };

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
  }

  create() {
    this.gs = this.registry.get('gameState');
    this.world = this.scene.get('GameScene');
    this.shopOpen = false;
    this.shopTab = 'defenses';
    this.selectedId = null;
    this.placementActive = false;
    // The scene object is reused for every game (maybe another village): nothing from the last one carries over.
    this.toastQueue = []; this.toastBusy = false; // a toast cut off mid-show would block every later one
    this.cornerRects = null; this.babyCarAnnounced = null; this.profileBadgeCount = undefined;
    this.storageFullShown = false;
    this.tipShown = false; this.rpLostSum = 0; this.heroTabAt = 0;
    // HUD pieces the build steps below check for (the profile pill redraws the wave pill if it exists): the last
    // game's were destroyed with it. (A stale wave pill crashed the HUD when the player or league changed.)
    this.waveText = null; this.waveBg = null; this.wavePillRect = null; this.profileRight = undefined; this.waveSpanFor = undefined;
    this.rpBar = null; this.rpLostText = null; this.clockText = null; this.clockRect = null; this.infoPanel = null;

    this.buildGold();
    this.buildResearchPoints();
    this.buildClock();
    this.buildProfile();
    this.buildWave();
    this.buildPauseButton();
    this.buildShop();
    this.buildShopButton();
    this.buildShopBadge();
    this.buildEditButton();
    this.abilityBar = new AbilityHotbar(this, this.gs, this.world); // the ability hotbar (bottom middle)
    this.buildRotateButton();
    this.buildInfo();
    this.buildQuickBar();
    this.buildGuide();
    this.buildBanner();
    this.buildMergePick();
    this.focusGfx = this.add.graphics().setDepth(900);
    this.focusDim = this.add.graphics().setDepth(-1); // the guide's dim: over the village, under the HUD (drawFocus)

    this.subscribe();
    this.refreshAll();
    const pending = this.registry.get('pendingBanner');
    if (pending) { this.registry.set('pendingBanner', null); this.time.delayedCall(300, () => this.showBanner(pending)); }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.gs.offContext(this));
  }

  update(time) {
    // The Hero tab's status (nap timer, health) changes every second: redraw it now and then.
    if (this.infoTab === 'hero' && this.infoPanel && this.infoPanel.visible && time >= (this.heroTabAt || 0)) {
      this.heroTabAt = time + 500;
      const b = this.selectedId && this.gs.getBuilding(this.selectedId);
      if (b && HERO_TYPES.includes(b.type)) this.refreshInfo();
    }
    // v0.19: the Battle tab's numbers change with every hit: redraw it twice a second during a wave.
    if (this.infoTab === 'battle' && this.infoPanel && this.infoPanel.visible && time >= (this.battleTabAt || 0) && isWaveActive(this.gs)) {
      this.battleTabAt = time + 500;
      this.refreshInfo();
    }
    // The Ring the Bell button counts its boost down (v0.16).
    if (this.selectedId && time >= (this.bellBtnAt || 0) && isBellRinging(this.gs) && this.gs.getBuilding(this.selectedId)?.type === 'bell') {
      this.bellBtnAt = time + 500;
      this.refreshInfo();
    }
    this.drawFocus(time);
    this.abilityBar.update(time);
    this.layoutAroundAbilityBar(); // the info panel keeps clear of it
    this.refreshClock();
    if (this.selectedId && this.infoPanel.visible) this.syncInfoPic();
    if (this.quickBar && this.quickBar.visible) this.quickBar.setY(this.quickBarY()); // follows the guide opening / closing
  }

  /** GameScene asks this before treating a click as a map click. */
  isPointerOverUI(pointer) {
    return this.input.hitTestPointer(pointer).length > 0;
  }

  // ---------- spawn corners: the map's wave markers ----------
  /**
   * Per attack corner of the next wave (the running one while it lasts): GameScene's WaveMarkers draw an arrow
   * and the enemy kinds with counts on the map at the back of that corner's path (world space, under this HUD).
   * The fog over the back of every path is GameScene's too (SpawnFog), always on.
   */
  syncCornerHud() {
    let counts = {};
    try { counts = wavePlanCounts(this.gs); } catch (e) { counts = {}; }
    if (this.gs.gameOver) counts = {};
    if (this.world && this.world.waveMarkers) this.world.waveMarkers.setCounts(counts);
  }

  // ---------- gold ----------
  buildGold() {
    // Top right: the coin's right edge sits ~18 px from the screen edge.
    this.goldBar = new ResourceBar(this, GOLD_BAR.x, GOLD_BAR.y, GOLD_BAR.w, GOLD_BAR.h, TEX.coin);
    const r = this.goldBar.bounds();
    this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive();
  }

  refreshGold() {
    this.goldBar.setValue(this.gs.gold, this.gs.capacity);
  }

  // ---------- Shakes (research points; the bar left of the gold bar) ----------
  /** A small drawn shake cup for the Shakes icon, made once unless the real art (TEX.researchPoint, ui_shake) was loaded. */
  ensureRpIcon() {
    if (this.textures.exists(TEX.researchPoint)) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xd23a3a, 1).fillRect(18, 1, 4, 10);                                    // straw
    g.fillStyle(0x14061f, 1).fillEllipse(16, 10, 24, 12).fillTriangle(5, 12, 27, 12, 16, 31); // outline
    g.fillStyle(0xe9dcff, 1).fillEllipse(16, 9, 20, 8);                                 // whipped top
    g.fillStyle(0x9b4dff, 1).fillTriangle(7, 13, 25, 13, 16, 29);                       // the purple cup
    g.fillStyle(0xd2a6ff, 0.9).fillRect(10, 14, 3, 6);                                  // shine
    g.generateTexture(TEX.researchPoint, 32, 32);
    g.destroy();
  }

  /**
   * The Shakes resource bar (research points; internally rp): same look and size as the gold bar's, Grimace purple
   * (RP_BAR_COLORS), in the top row just left of it. Its "Max" is the cap (the Village Hall's Shake store plus every
   * Shake Storage); any earned past it is lost (see showRpLost).
   */
  buildResearchPoints() {
    this.ensureRpIcon();
    this.rpBar = new ResourceBar(this, RP_BAR.x, RP_BAR.y, RP_BAR.w, RP_BAR.h, TEX.researchPoint,
      RP_BAR_COLORS);
    const r = this.rpBar.bounds();
    this.add.zone(r.x, r.y, r.w, r.h).setOrigin(0).setInteractive();
    this.rpLostSum = 0;
    // "Shakes full: n lost" takes the place of the bar's "Max" label for a moment (so it never lands on the wave
    // banner or the info panel below the row).
    const mt = this.rpBar.maxText;
    this.rpLostText = this.add.text(mt.x, mt.y, '', { fontFamily: mt.style.fontFamily, fontSize: mt.style.fontSize, color: '#ffb0b0', stroke: '#000000', strokeThickness: 4 }).setOrigin(0, 1).setAlpha(0).setDepth(460);
    this.refreshResearchPoints();
  }

  refreshResearchPoints() {
    if (!this.rpBar) return;
    this.rpBar.setValue(this.gs.researchPoints || 0, rpCap(this.gs));
  }

  /** "Shakes full: 12 lost" under the bar when Shakes are earned past the cap; adds up while kills keep coming. */
  showRpLost(n) {
    if (!this.rpLostText) return;
    this.rpLostSum += n;
    const max = this.rpBar.maxText;
    this.tweens.killTweensOf([this.rpLostText, max]);
    this.rpLostText.setText(`${RP_NAME} full: ${formatSpaced(this.rpLostSum)} lost`).setAlpha(1);
    // Kept left of the bar's icon (a long count shrinks).
    const room = this.rpBar.x + this.rpBar.w - this.rpBar.iconRadius - 4 - this.rpLostText.x;
    this.rpLostText.setScale(this.rpLostText.width > room ? room / this.rpLostText.width : 1);
    max.setAlpha(0);
    this.tweens.add({
      targets: this.rpLostText, alpha: 0, delay: 900, duration: 500,
      onComplete: () => { this.rpLostSum = 0; this.tweens.add({ targets: max, alpha: 1, duration: 200 }); }
    });
  }

  // ---------- time of day (directly below the gold bar) ----------
  /**
   * The day/night clock, which runs on its own (waves come whenever Start Wave is pressed): a sun or moon and
   * the phase with the time left in it, e.g. "Day 3:12", "Night 1:05". Hidden until the clock runs.
   */
  buildClock() {
    this.clockBg = this.add.graphics();
    this.clockIcon = this.add.graphics();
    this.clockImage = this.add.image(0, 0, '__WHITE').setVisible(false);
    this.clockText = this.add.text(0, 0, '', textStyle(16)).setOrigin(1, 0.5);
    this.clockKey = '';
    // v0.20 (Brady): the pill keeps one width, the widest phase name with the widest time it can show, so it no longer
    // grows and shrinks as the time counts down.
    const longest = Math.max(...Object.values(CONFIG.dayNight)), mins = String(Math.floor(longest / 60));
    this.clockTextW = Math.max(...Object.values(CLOCK_LABELS).flatMap((label) => [...'0123456789'].map((d) => {
      this.clockText.setText(`${label} ${d.repeat(mins.length)}:${d}${d}`);
      return this.clockText.width;
    })));
    this.clockText.setText('');
  }

  refreshClock() {
    if (!this.clockText) return;
    const gs = this.gs, c = gs.clock;
    const show = !!c && isClockRunning(gs);
    if (!show) {
      if (this.clockKey !== 'off') { this.clockKey = 'off'; this.clockBg.clear(); this.clockIcon.clear(); this.clockImage.setVisible(false); this.clockText.setText(''); this.clockRect = null; }
      return;
    }
    const left = Math.ceil(secondsToNextPhase(c));
    const phase = CLOCK_LABELS[c.phase] ? c.phase : 'day';
    const text = `${CLOCK_LABELS[phase]} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    const night = nightAmount(c);
    const key = `${text}|${night.toFixed(2)}`;
    if (key === this.clockKey) return;
    this.clockKey = key;
    const { cy, right } = CLOCK; // directly below the gold bar, right-aligned with its coin
    // Fixed layout: the icon at the pill's left, the text right-aligned in the room measured in buildClock.
    const w = this.clockTextW + 12 + 36, leftEdge = right - w, ix = leftEdge + 18;
    this.clockText.setText(text).setPosition(right - 12, cy).setColor(night > 0.5 ? '#cfd8ff' : '#fff3c4');
    const g = this.clockIcon;
    g.clear();
    // The phase's icon (ui_time_day / _dusk / _night / _dawn) once its picture exists; until then a drawn sun or moon.
    const tex = `ui_time_${phase}`;
    if (this.textures.exists(tex)) {
      fitIcon(this.clockImage.setTexture(tex).setPosition(ix, cy).setVisible(true), 24);
    } else if (night <= 0.5) {
      this.clockImage.setVisible(false);
      // Sun: a disc with short rays.
      g.fillStyle(0xffc93c, 1);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        g.fillCircle(ix + Math.cos(a) * 10, cy + Math.sin(a) * 10, 2);
      }
      g.fillStyle(0xffe27a, 1).fillCircle(ix, cy, 6.5);
      g.lineStyle(1.5, 0xc98a12, 1).strokeCircle(ix, cy, 6.5);
    } else {
      this.clockImage.setVisible(false);
      // Moon: a crescent (a pale disc with the pill's color bitten out).
      g.fillStyle(0xe6ecff, 1).fillCircle(ix, cy, 8);
      g.fillStyle(0x2b3350, 1).fillCircle(ix + 4.5, cy - 3, 7);
    }
    this.clockBg.clear();
    drawHudPill(this.clockBg, leftEdge, cy - CLOCK.h / 2, w, CLOCK.h);
    this.clockRect = clockRect(w); // the wave banner keeps clear of it
  }

  // ---------- profile (top left) ----------
  /**
   * Who's playing: league badge, league name and username in a HUD pill, with a red badge counting
   * achievement rewards ready to claim. Clicking it opens the Profile window. Only when logged in.
   */
  buildProfile() {
    this.profile = null;
    if (!session.loggedIn || !session.user) return;
    const c = this.add.container(PROFILE.x, topRowY(PROFILE.h)).setDepth(450);
    this.profile = c;
    this.refreshProfile();
  }

  refreshProfile() {
    const c = this.profile;
    if (!c) return;
    c.removeAll(true);
    const league = leagueFor(session.stats.bestWave);
    const hasBadge = !!(league && this.textures.exists(league.texture));
    const tx = hasBadge ? 58 : 18;
    const name = this.add.text(tx, 36, session.user.username, textStyle(20)).setOrigin(0, 0.5);
    const small = this.add.text(tx, 15, hasBadge ? `${league.name} League` : 'Profile', textStyle(13, hasBadge ? COLORS.textGold : COLORS.textDim)).setOrigin(0, 0.5);
    // A long username (up to 16 wide letters) shrinks so the pill leaves room for the wave pill beside it.
    for (const t of [name, small]) fitWidth(t, PROFILE.maxTextW);
    const w = Math.max(name.displayWidth, small.displayWidth) + tx + 18;
    this.profileRight = PROFILE.x + w + 22; // with the news badge on its corner
    const bg = this.add.graphics();
    drawHudPill(bg, 0, 0, w, 50);
    const hover = this.add.graphics().setVisible(false);
    hover.fillStyle(0xffffff, 0.12).fillRoundedRect(0, 0, w, 50, 25);
    c.add([bg, hover, small, name]);
    if (hasBadge) {
      const img = this.add.image(28, 25, league.texture);
      fitIcon(img, leagueBadgeSize(league, 52));
      c.add(img);
    }
    // What's new (like the shop's badge): rewards to claim + achievements / league not seen yet. It pops when
    // the count goes up.
    const n = profileNews(session).count;
    if (n) {
      const badge = this.add.container(w + 4, 4); // on the corner, clear of the league name
      const circle = this.add.graphics();
      drawBadge(circle, 0, 0, 16);
      badge.add([circle, this.add.text(0, 0, n > 99 ? '99+' : String(n), textStyle(17)).setOrigin(0.5)]);
      c.add(badge);
      if (this.profileBadgeCount !== undefined && n > this.profileBadgeCount) {
        badge.setScale(1.5);
        this.tweens.add({ targets: badge, scale: 1, duration: 320, ease: 'Back.easeOut' });
      }
    }
    this.profileBadgeCount = n;
    const zone = this.add.zone(0, 0, w, 50).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => hover.setVisible(true));
    zone.on('pointerout', () => hover.setVisible(false));
    zone.on('pointerdown', () => { playSfx(this, SFX.uiClick); this.openProfile(); });
    c.add(zone);
    if (this.waveText && this.profileRight !== this.waveSpanFor) this.refreshWave(); // the wave pill keeps clear of it
  }

  openProfile() {
    if (Modal.isOpen(this)) return;
    // The window highlights what's new; opening it counts as seeing it (unclaimed rewards stay counted).
    const news = profileNews(session);
    markProfileSeen(session);
    new ProfileWindow(this, { session, gs: this.gs, news, onClose: () => { this.refreshProfile(); this.refreshGuide(); } });
    this.refreshProfile();
    this.refreshGuide(); // the guide bubble hides behind windows
  }

  // ---------- wave status ----------
  buildWave() {
    this.waveBg = this.add.graphics();
    this.waveText = this.add.text(WAVE_CX, TOP_ROW_CY, '', textStyle(22)).setOrigin(0.5);
    // "Start Wave" sits right of the pill: waves only come when the player starts them. During the countdown it
    // turns into "Start Now" (the wave attacks right away).
    this.earlyBtn = new Button(this, 0, TOP_ROW_CY, EARLY_W, EARLY_H, 'Start Wave', () => {
      if (this.gs.wave && this.gs.wave.phase === 'countdown') this.gs.startWaveNow();
      else {
        const result = this.gs.startWave();
        if (!result.ok && result.reason) this.showBanner(result.reason);
      }
    },
      { color: COLORS.buttonGood, fontSize: 19, radius: 12 });
    // During the countdown: Cancel puts the wave back (same number), as if Start Wave was never pressed.
    this.cancelWaveBtn = new Button(this, 0, -500, CANCEL_W, EARLY_H, 'Cancel', () => this.gs.cancelWave(),
      { color: COLORS.buttonDanger, fontSize: 19, radius: 12 });
    this.cancelWaveBtn.setLabel('Cancel', 'Not yet');
    this.cancelWaveBtn.setVisible(false);
    // The wave speed button (also the T key): during the countdown and the wave. It shows the speed the wave runs at
    // (v0.12.5: 1x, then 2x, then 4x, then back to 1x; before, it showed the next speed and pulsed a ring while sped
    // up). The choice is remembered (settings) for the following waves.
    setWaveSpeed(loadWaveSpeed(this.gs.storage));
    this.fastBtn = new Button(this, 0, -500, FAST_W, FAST_D, '1x', () => this.toggleFast(),
      { fontSize: 18, color: FAST_OFF, radius: 12 });
    // v0.24: the marks on the wave buttons (a play triangle on Start Wave, a fast-forward one on the speed button),
    // drawn in the buttons themselves beside their labels.
    this.earlyGlyph = this.add.graphics();
    this.earlyBtn.add(this.earlyGlyph);
    this.fastGlyph = this.add.graphics();
    this.fastBtn.add(this.fastGlyph);
    this.fastBtn.setVisible(false);
    this.input.keyboard.on('keydown-T', () => {
      if (!this.fastBtn.visible || Modal.isOpen(this)) return;
      playSfx(this, SFX.uiClick);
      this.toggleFast();
    });
  }

  /** v0.24: a play triangle before "Start Wave" / "Start Now", with the label nudged right to make room. */
  drawStartGlyph() {
    const b = this.earlyBtn, g = this.earlyGlyph;
    if (!g) return;
    g.clear();
    const lw = b.label.width * b.label.scaleX;
    b.label.setX(9);
    const s = 8, x = b.label.x - lw / 2 - 16, y = b.label.y;
    g.fillStyle(COLORS.frame, 0.9).fillTriangle(x - 1, y - s - 1, x - 1, y + s + 1, x + s * 1.5 + 2, y);
    g.fillStyle(0xffffff, 1).fillTriangle(x, y - s, x, y + s, x + s * 1.5, y);
  }

  /** Each press (or T): off -> 2x -> 4x -> off. */
  toggleFast() {
    setWaveSpeed(nextWaveSpeed(getWaveSpeed()));
    saveFastSetting(this.gs.storage, getWaveSpeed());
    this.styleFast();
  }

  /** The current speed on the button: "1x" (dark grey), "2x" (orange) or "4x" (red). No ring or pulse around it. */
  styleFast() {
    const speed = getWaveSpeed(), b = this.fastBtn;
    const label = `${speed}x`;
    if (b.label.text !== label) b.setLabel(label);
    b.color = speed === 4 ? FAST_MAX : speed > 1 ? FAST_ON : FAST_OFF;
    b.redraw();
    // (v0.24) a fast-forward mark before the speed: two small triangles.
    b.label.setX(10);
    const g = this.fastGlyph;
    if (g) {
      g.clear();
      const x = b.label.x - b.label.width / 2 - 18, y = -2, s = 6;
      for (const dx of [0, 8]) {
        g.fillStyle(COLORS.frame, 0.9).fillTriangle(x + dx - 1, y - s - 1, x + dx - 1, y + s + 1, x + dx + s + 2, y);
        g.fillStyle(0xffffff, 1).fillTriangle(x + dx, y - s, x + dx, y + s, x + dx + s, y);
      }
    }
  }

  refreshWave() {
    this.syncCornerHud();
    const w = this.gs.wave;
    // Each state has shorter versions of its text for when the top row is tight (a long username, the
    // countdown's three buttons): refreshWave uses the longest that fits.
    let texts = [], special = null;
    if (w.phase === 'countdown') {
      // The countdown: how long until it attacks ("!" markers show where from).
      special = themeInfo(w.special);
      const s = Math.max(0, Math.ceil(w.countdown));
      texts = [`Wave ${w.number}${special ? ` · ${special.name}` : ''} attacks in ${s}s`, ...(special ? [`${special.name} in ${s}s`] : []), `Wave ${w.number} in ${s}s`, `${s}s`];
    } else if (w.phase === 'active') {
      special = themeInfo(w.special);
      const live = liveStars(this.gs); // the rating this wave is on track for
      const left = enemiesLeft(this.gs), stars = live ? `  ${starText(live)}` : '';
      // v0.19: a 3-star streak to protect, while this wave is still on track for 3 stars.
      const streak = live === 3 && this.gs.starStreak > 0 ? ` · Streak ${this.gs.starStreak}` : '';
      // (A themed wave keeps its name in the shorter versions too, ahead of the wave number.)
      texts = [`Wave ${w.number}${special ? ` · ${special.name}` : ''} · ${left} enemies left${w.enraged ? ' · Enraged!' : w.restless ? ' · Restless' : ''}${stars}${streak}`,
        ...(streak ? [`Wave ${w.number}${special ? ` · ${special.name}` : ''} · ${left} enemies left${stars}${streak}`] : []),
        ...(special ? [`${special.name} · ${left} left${stars}`, `${special.name} · ${left} left`] : []),
        `Wave ${w.number} · ${left} left${stars}`, `${left} left`];
    } else if (this.gs.tutorialDone && this.gs.townHall && this.gs.townHall.level === 0) texts = ['Rebuild your Village Hall to begin', 'Rebuild your Village Hall'];
    else if (isClockRunning(this.gs)) {
      // Warn about a special wave (or Da Baby Car, the raid boss) all through the build time before it.
      const info = nextWaveInfo(this.gs);
      special = info.specialInfo || (info.babyCars ? { name: info.babyCars > 1 ? `${info.babyCars} ${CONFIG.enemies.babycar.name}s` : CONFIG.enemies.babycar.name, hint: 'Raid boss: rams straight at your Village Hall' } : null);
      const n = nightWaveNumber(this.gs);
      // (v0.16: and its capacity, the Space its enemies fill, when the pill has room for it; v0.18: beside the Defense
      // Capacity the village uses, "Your defense 41 · Wave 50")
      const head = `Next: Wave ${n}${special ? ` · ${special.name}!` : ''}`;
      texts = [`${head} · Your defense ${capacityUsed(this.gs, 'defense')} · Wave ${info.capacity}`, `${head} · Capacity ${info.capacity}`, head, `Wave ${n}${special ? '!' : ''}`];
    }
    const text = texts[0] || '';
    this.waveText.setText(text).setColor(special ? COLORS.textBad : COLORS.text);
    this.waveBg.clear();
    this.wavePillRect = null;

    const counting = w.phase === 'countdown' && this.gs.tutorialDone;
    const canCall = (canStartWave(this.gs) || counting) && !this.world.editMode;
    this.earlyBtn.setVisible(canCall);
    this.cancelWaveBtn.setVisible(counting && canCall);
    if (!counting || !canCall) this.cancelWaveBtn.setY(-500);
    const fastShown = canFastForward(this.gs) && !this.world.editMode && !!text;
    this.fastBtn.setVisible(fastShown);
    if (!fastShown) this.fastBtn.setY(-500);
    this.styleFast();
    if (!text) { this.earlyBtn.setY(-500); return; }
    // Before a special wave the button turns red and says what's coming; at night it says the wave will be
    // restless (a special wave's hint comes first); in the countdown it's "Start Now". Its width follows the
    // hint, so the text never spills out of it.
    let bw = 0;
    if (canCall) {
      const nightHint = isDark(this.gs.clock) ? `Night: restless, +${Math.round(CONFIG.rules.night.lootBonus * 100)}% loot` : '';
      this.earlyBtn.color = special ? COLORS.buttonDanger : COLORS.buttonGood;
      if (counting) this.earlyBtn.setLabel('Start Now', 'Skip the countdown');
      else this.earlyBtn.setLabel('Start Wave', special ? special.hint : nightHint);
      const sub = this.earlyBtn.sub;
      sub.setScale(1);
      this.earlyBtn.label.setScale(1);
      bw = Math.min(SPECIAL_BTN_MAX, Math.max(EARLY_W, Math.ceil(sub.width) + 40));
      fitWidth(sub, bw - 28); // a very long hint shrinks to fit
      this.earlyBtn.resize(bw, EARLY_H);
    }
    // Center the pill (+ buttons, when shown) as one group near WAVE_CX, inside the free span between the profile
    // and the RP bar: the pill text steps down to a shorter version (then shrinks), and if that's still not
    // enough the Start button narrows (its hint shrinks with it).
    const span = waveSpan(this.profile ? this.profileRight : 0);
    this.waveSpanFor = this.profile ? this.profileRight : undefined;
    const avail = span.hi - span.lo;
    const widths = texts.map((t) => this.waveText.setScale(1).setText(t).width);
    let gap = (canCall ? EARLY_GAP + bw : 0) + (counting && canCall ? EARLY_GAP + CANCEL_W : 0) + (fastShown ? EARLY_GAP + FAST_W : 0);
    let fit = fitPill(avail, widths, gap);
    if (fit.overflow > 0 && canCall) {
      const nbw = Math.max(EARLY_W - 20, bw - Math.ceil(fit.overflow));
      gap -= bw - nbw;
      bw = nbw;
      const sub = this.earlyBtn.sub;
      sub.setScale(1);
      fitWidth(sub, bw - 28);
      fitWidth(this.earlyBtn.label, bw - 16);
      this.earlyBtn.resize(bw, EARLY_H);
      fit = fitPill(avail, widths, gap);
    }
    this.waveText.setText(texts[fit.index]).setScale(fit.scale);
    const tw = fit.pillW;
    const left = fitInSpan(span.lo, span.hi, tw + gap, WAVE_CX).left;
    this.waveText.setX(left + tw / 2);
    // v0.24 (Brady: the game's style): the wave plate is a slate header band (the windows' title bars), a red one
    // before a special wave, not a see-through black pill.
    drawHeaderBand(this.waveBg, left, TOP_ROW_CY - PILL_H / 2, tw, PILL_H, special ? 0x8a2f26 : COLORS.header);
    this.wavePillRect = { x: left, y: TOP_ROW_CY - PILL_H / 2, w: tw, h: PILL_H };
    if (canCall) { this.earlyBtn.setPosition(left + tw + EARLY_GAP + bw / 2, TOP_ROW_CY); this.drawStartGlyph(); }
    else this.earlyBtn.setY(-500);
    if (counting && canCall) this.cancelWaveBtn.setPosition(left + tw + EARLY_GAP + bw + EARLY_GAP + CANCEL_W / 2, TOP_ROW_CY);
    if (fastShown) {
      const fx = left + tw + (canCall ? EARLY_GAP + bw : 0) + (counting && canCall ? EARLY_GAP + CANCEL_W : 0) + EARLY_GAP + FAST_W / 2;
      this.fastBtn.setPosition(fx, TOP_ROW_CY);
    }
  }

  // ---------- pause ----------
  buildPauseButton() {
    // Bottom right, just above the Shop icon.
    const img = this.add.image(1198, 516, TEX.settingsButton);
    const s = 72 / img.frame.height;
    img.setScale(s).setInteractive({ useHandCursor: true });
    img.on('pointerover', () => img.setScale(s * 1.06));
    img.on('pointerout', () => img.setScale(s));
    img.on('pointerdown', () => { playSfx(this, SFX.uiClick); this.world.openPause(); });
    this.settingsButton = img;
  }

  // ---------- shop ----------
  buildShopButton() {
    const img = this.add.image(1198, 630, TEX.shopButton);
    const s = 140 / img.frame.height;
    img.setScale(s).setInteractive({ useHandCursor: true });
    img.on('pointerover', () => { if (this.shopButtonEnabled()) img.setScale(s * 1.06); });
    img.on('pointerout', () => img.setScale(s));
    img.on('pointerdown', () => {
      if (!this.shopButtonEnabled() && !this.shopOpen) { playSfxCapped(this, SFX.invalid, 1); return; }
      playSfx(this, SFX.uiClick);
      this.toggleShop();
    });
    this.shopButton = img;
  }

  /** Red notification bubble on the Shop icon: buildings + wall segments still allowed at this Town Hall level. */
  buildShopBadge() {
    const b = this.shopButton.getBounds();
    const x = b.right - 18, y = b.top + 18;
    this.badge = this.add.container(x, y).setDepth(600);
    const circle = this.add.graphics();
    drawBadge(circle, 0, 0, 16);
    this.badgeText = this.add.text(0, 0, '', textStyle(17)).setOrigin(0.5);
    this.badge.add([circle, this.badgeText]);
    this.badgeCount = -1;
    this.badge.setVisible(false);
  }

  refreshShopBadge() {
    const n = buildableCount(this.gs);
    if (n === this.badgeCount) return;
    const grew = n > this.badgeCount && this.badgeCount >= 0;
    this.badgeCount = n;
    this.badge.setVisible(n > 0);
    this.badgeText.setText(n > 99 ? '99+' : String(n));
    if (grew) {
      this.tweens.killTweensOf(this.badge);
      this.badge.setScale(1.5);
      this.tweens.add({ targets: this.badge, scale: 1, duration: 320, ease: 'Back.easeOut' });
    }
  }

  shopButtonEnabled() {
    return !isWaveActive(this.gs) && !this.world.editMode && tutorialAllows(this.gs, 'shop');
  }

  refreshShopButton() {
    this.shopButton.setAlpha(this.shopButtonEnabled() || this.shopOpen ? 1 : 0.4);
  }

  // ---------- ability hotbar (src/objects/AbilityHotbar.js): what keeps clear of it ----------
  /**
   * The hotbar (bottom middle: spells, Brisket Feast, Drop the Beat). Each frame it steps around the guide
   * bubble (and a tall info panel that can't move); when it moves, the info panel is placed again.
   * The quick bar sits above it (quickBarY).
   */
  layoutAroundAbilityBar() {
    const bar = this.abilityBar;
    if (!bar) return;
    bar.avoid = [this.guideRect()].filter(Boolean);
    bar.extraAvoid = this.infoPanel && this.infoPanel.visible && this.infoPanelBlocksBar
      ? { x: this.infoPanel.x, y: this.infoPanel.y, w: INFO_W, h: this.infoH || 0 } : null;
    const r = bar.rect();
    const key = r ? `${r.x},${r.y},${r.w},${r.h}` : '';
    if (key === this.abilityBarKey) return;
    this.abilityBarKey = key;
    if (this.infoPanel && this.infoPanel.visible) this.placeInfoPanel();
  }

  /** Screen rects of the fixed corner buttons (Settings, Shop, Edit), measured once at their resting size. */
  cornerButtonRects() {
    if (!this.cornerRects) {
      const rect = (img) => { const b = img.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
      this.cornerRects = [this.settingsButton, this.shopButton, this.editButton].filter(Boolean).map(rect);
    }
    return this.cornerRects;
  }

  /**
   * The full info panel (top right, under the day/night pill) steps left when it would cover something: a tall
   * panel clears the Settings / Shop / Edit buttons, then the hotbar (to the hotbar's left if there's room, else
   * it stays and the hotbar steps left of it instead: infoPanelBlocksBar).
   */
  placeInfoPanel() {
    const h = this.infoH || 0;
    let x = INFO_X, y = INFO_Y;
    // Too tall to fit under the day/night pill (the Brisket King's Hero tab): it rises to just under the top
    // row instead, left of the pill.
    if (y + h > SCREEN.h - 8) {
      y = Math.max(INFO_TOP_MIN, SCREEN.h - 8 - h);
      const clock = this.clockRect || clockRect(130);
      x = Math.min(x, clock.x - 8 - INFO_W);
    }
    const at = (px) => ({ x: px, y, w: INFO_W, h });
    const fixed = this.cornerButtonRects();
    for (let i = 0; i < fixed.length; i++) {
      const hit = fixed.find((o) => rectsOverlap(at(x), o, 8));
      if (!hit) break;
      x = hit.x - 8 - INFO_W;
    }
    this.infoPanelBlocksBar = false;
    const r = this.abilityBar && this.abilityBar.naturalRect();
    if (r && rectsOverlap(at(x), r, 8)) {
      const left = r.x - 8 - INFO_W;
      if (left >= 16 && !fixed.some((o) => rectsOverlap(at(left), o, 8))) x = left; else this.infoPanelBlocksBar = true;
    }
    this.infoPanel.setX(Math.max(16, x)).setY(y);
    if (this.guide) this.refreshGuide(); // the bubble hides if the panel had to spread over it
  }

  // ---------- edit mode ----------
  /**
   * Buttons shown while a building is being placed or moved: "Rotate (R)" for walls, and on touch screens
   * Cancel and Place too (with a mouse: click to place, right-click / Esc to cancel).
   */
  buildRotateButton() {
    const P = PLACE_SIZE;
    this.rotateBtn = new Button(this, 640, 628, P.rotate[0], P.rotate[1], IS_TOUCH ? 'Rotate' : 'Rotate (R)', () => this.world.rotatePlacement(), { fontSize: P.rotate[2] });
    this.placeBtn = new Button(this, 640, 628, P.place[0], P.place[1], 'Place', () => this.world.confirmPlacement(), { color: COLORS.buttonGood, fontSize: P.place[2] });
    this.cancelPlaceBtn = new Button(this, 640, 628, P.cancel[0], P.cancel[1], 'Cancel', () => this.world.cancelPlacement(), { color: COLORS.buttonDanger, fontSize: P.cancel[2] });
    this.storeBtn = new Button(this, 640, 628, P.store[0], P.store[1], 'Store in Hotbar', () => this.world.storeHeld(), { color: COLORS.buttonBlue, fontSize: P.store[2] });
    this.rotateBtn.normalSize = P.rotate; this.placeBtn.normalSize = P.place; this.cancelPlaceBtn.normalSize = P.cancel; this.storeBtn.normalSize = P.store;
    for (const b of [this.rotateBtn, this.placeBtn, this.cancelPlaceBtn, this.storeBtn]) b.setDepth(650);
    this.placeRow = [];
    this.showPlacementButtons(null);
  }

  /**
   * Lay out the placement buttons in a centered row: [Cancel] [Rotate] [Place]. `d`: placementChanged data.
   * In edit mode they're the middle of the edit row instead (layoutEditRow).
   */
  showPlacementButtons(d) {
    this.placementData = d; // (laid out again when the guide bubble changes height)
    const active = !!(d && d.active);
    const rotate = active && d.type === 'wall' && CONFIG.walls.segmentLength > 1; // single-tile walls don't turn
    const touch = active && this.world.touchMode;
    if (this.world.touchMode) this.rotateBtn.setLabel('Rotate');
    // Moving a building in edit mode, Cancel puts it back where it was.
    const mode = this.world.placement && this.world.placement.mode;
    const stocked = active && this.world.placement?.fromHotbar;
    const store = active && mode === 'move' && !stocked;
    this.cancelPlaceBtn.setLabel(stocked ? 'Deselect' : mode === 'move' || mode === 'row' ? 'Put Back' : 'Cancel');
    const row = [(touch || (active && this.world.editMode)) && this.cancelPlaceBtn, store && this.storeBtn, rotate && this.rotateBtn, touch && this.placeBtn].filter(Boolean);
    for (const b of [this.rotateBtn, this.placeBtn, this.cancelPlaceBtn, this.storeBtn]) if (!row.includes(b)) b.setVisible(false).setY(-500);
    this.placeRow = row;
    if (this.editRowOn()) { this.layoutEditRow(); return; }
    for (const b of row) { const [w, h, font] = b.normalSize; setButtonFont(b, font); b.resize(w, h); }
    const gap = 14, rowW = row.reduce((t, b) => t + b.btnW, 0) + gap * (row.length - 1);
    let x = 640 - rowW / 2;
    let y = this.world.editMode ? HOTBAR.y - 90 : 628; // above the hotbar in edit mode
    // ...and lifted above the ability hotbar and the guide bubble when they're in the way.
    const h = 52, obstacles = [this.abilityBar && this.abilityBar.rect(), this.guideRect()];
    y = liftClear({ x, y: y - h / 2, w: rowW, h }, obstacles) + h / 2;
    for (const b of row) { b.setVisible(true).setPosition(x + b.btnW / 2, y); x += b.btnW + gap; }
  }

  buildEditButton() {
    const img = this.add.image(1062, 650, TEX.editButton);
    const s = 96 / img.frame.height;
    img.setScale(s).setInteractive({ useHandCursor: true });
    img.on('pointerover', () => { if (this.world.canEdit()) img.setScale(s * 1.06); });
    img.on('pointerout', () => img.setScale(this.world.editMode ? s * 1.1 : s));
    img.on('pointerdown', () => {
      if (!this.world.editMode && !this.world.canEdit()) { playSfxCapped(this, SFX.invalid, 1); return; }
      playSfx(this, SFX.uiClick);
      this.closeShop();
      if (this.world.editMode) this.world.leaveEdit(); // asks first if the layout changed
      else this.world.setEditMode(true);
    });
    this.editButton = img;
    this.editButtonScale = s;
    this.editGlow = this.add.graphics();

    this.buildHotbar();
  }

  // ---------- layout editor hotbar (edit mode; GameScene keeps the draft, src/logic/layout.js) ----------
  buildHotbar() {
    const H = HOTBAR;
    const c = this.add.container(H.x, H.y).setDepth(600).setVisible(false);
    const bg = this.add.graphics();
    drawWindow(bg, 0, 0, H.w, H.h, { radius: 16 });
    bg.fillStyle(COLORS.frame, 0.25).fillRoundedRect(12, 12, H.w - 24, H.h - 24, 12);
    bg.fillStyle(COLORS.tray, 1).fillRoundedRect(14, 15, H.w - 28, H.h - 29, 11);
    // Clicking the hotbar itself stores the building being carried (or puts a hotbar one back).
    const zone = this.add.zone(0, 0, H.w, H.h).setOrigin(0).setInteractive();
    zone.on('pointerdown', () => { if (this.world.placement && !this.world.storeHeld()) this.world.cancelPlacement(); });
    this.hotbarEmpty = this.add.text(H.w / 2, H.h / 2, '', bodyStyle(17, COLORS.inkDim, { align: 'center' })).setOrigin(0.5);
    this.hotbarPrev = new Button(this, 34, H.h / 2, 34, 60, '', () => { this.hotbarPage--; this.refreshHotbar(); }, { icon: 'left', radius: 9, color: COLORS.buttonDark });
    this.hotbarNext = new Button(this, H.w - 34, H.h / 2, 34, 60, '', () => { this.hotbarPage++; this.refreshHotbar(); }, { icon: 'right', radius: 9, color: COLORS.buttonDark });
    this.hotbarCards = this.add.container(0, 0);
    c.add([bg, zone, this.hotbarEmpty, this.hotbarCards, this.hotbarPrev, this.hotbarNext]);
    this.hotbar = c;
    this.hotbarPage = 0;

    // The edit row above the hotbar (layoutEditRow places it): the hint on a slim line, then Shift and Select Row
    // (left), the carried building's buttons (middle), Remove All, Cancel and Save (right).
    const R = EDIT_ROW, opts = { fontSize: R.font, radius: 10 };
    this.editHintBg = this.add.graphics().setDepth(600).setVisible(false);
    this.editHint = this.add.text(H.x + 14, -500, 'Click a building to pick it up · click the hotbar to store it', textStyle(15)).setOrigin(0, 0.5).setDepth(601).setVisible(false);
    this.layoutSave = new Button(this, 0, -500, R.minW, R.h, 'Save', () => this.world.saveLayout(), { ...opts, color: COLORS.buttonGood });
    this.layoutCancel = new Button(this, 0, -500, R.minW, R.h, 'Cancel', () => this.world.leaveEdit(), { ...opts, color: COLORS.buttonDark });
    this.layoutRemoveAll = new Button(this, 0, -500, R.minW, R.h, 'Remove All', () => this.world.storeAllBuildings(), { ...opts, color: COLORS.button });
    for (const b of [this.layoutSave, this.layoutCancel, this.layoutRemoveAll]) b.setDepth(601).setVisible(false);
    this.buildShiftPad();
    // Select Row: green while on (like a selected tab).
    this.rowBtn = new Button(this, 0, -500, R.minW, R.h, 'Select Row', () => this.world.setRowSelect(!this.world.rowSelect),
      { ...opts, color: COLORS.buttonDark });
    this.rowBtn.setDepth(601).setVisible(false);
  }

  /** Is the edit row up (edit mode with its layout draft)? */
  editRowOn() {
    return !!(this.hotbar && this.world.editMode && this.world.layout);
  }

  /** Center y of the edit row: just above the hotbar, lifted (with its hint) over the guide bubble while that's up. */
  editRowY() {
    const R = EDIT_ROW, cy = HOTBAR.y - 8 - R.h / 2;
    const top = cy - R.h / 2 - R.hintGap - R.hintH;
    const r = { x: HOTBAR.x, y: top, w: HOTBAR.w, h: cy + R.h / 2 - top };
    return liftClear(r, [this.guideRect(), this.abilityBar && this.abilityBar.rect()]) + (cy - top);
  }

  /**
   * Edit mode's controls in one straight row just above the hotbar (v0.15.4, Brady's request; before, they sat at four
   * heights): Shift and Select Row on the left, the carried building's buttons centered between them and Remove All /
   * Cancel / Save on the right, all EDIT_ROW.h tall on one center line, with the hint on a slim line above. Only the
   * controls showing are packed (no gaps), and the hidden ones wait off screen so they never block clicks. A row too
   * wide for the hotbar (a phone carrying a wall: Put Back, Store, Rotate and Place too) tightens its buttons' padding,
   * then their type.
   */
  layoutEditRow() {
    if (!this.editRowOn()) return;
    const R = EDIT_ROW;
    const left = [this.shiftPad.visible && this.shiftPad, this.rowBtn.visible && this.rowBtn].filter(Boolean);
    const mid = this.placeRow || [];
    const right = [this.layoutRemoveAll, this.layoutCancel, this.layoutSave];
    const groups = [left, mid, right].filter((grp) => grp.length);
    const buttons = [...left, ...mid, ...right].filter((o) => o !== this.shiftPad);
    let pad = R.pad, font = R.font;
    const fontOf = (b) => (b === this.placeBtn ? font + 1 : font);
    const widthOf = (o) => (o === this.shiftPad ? this.shiftPadW : Math.max(R.minW - (R.pad - pad) * 2, Math.ceil(o.contentWidth) + pad * 2));
    const groupW = (grp) => grp.reduce((t, o) => t + widthOf(o), 0) + R.gap * (grp.length - 1);
    const total = () => groups.reduce((t, grp) => t + groupW(grp), 0) + R.groupGap * (groups.length - 1);
    const setFonts = () => { for (const b of buttons) setButtonFont(b, fontOf(b)); };
    setFonts();
    while (total() > HOTBAR.w && pad > R.minPad) pad -= 2;
    while (total() > HOTBAR.w && font > R.minFont) { font--; setFonts(); }

    const y = this.editRowY();
    const put = (list, x0) => {
      let x = x0;
      for (const o of list) {
        const w = widthOf(o);
        if (o === this.shiftPad) o.setPosition(x, y);
        else o.resize(w, R.h).setVisible(true).setPosition(x + w / 2, y);
        x += w + R.gap;
      }
    };
    put(left, HOTBAR.x);
    const rightX = HOTBAR.x + HOTBAR.w - groupW(right);
    put(right, rightX);
    if (mid.length) {
      // Centered over the hotbar, kept clear of the groups beside it.
      const leftEnd = left.length ? HOTBAR.x + groupW(left) + R.groupGap : HOTBAR.x;
      const w = groupW(mid);
      const x = Math.max(leftEnd, Math.min(rightX - R.groupGap - w, HOTBAR.x + (HOTBAR.w - w) / 2));
      put(mid, x);
    }
    // The hint: a slim pill above the row's left end.
    const hy = y - R.h / 2 - R.hintGap - R.hintH / 2;
    this.editHint.setPosition(HOTBAR.x + 14, hy);
    this.editHintRect = { x: HOTBAR.x, y: hy - R.hintH / 2, w: this.editHint.width + 28, h: R.hintH };
    this.editHintBg.clear();
    drawHudPill(this.editHintBg, this.editHintRect.x, this.editHintRect.y, this.editHintRect.w, this.editHintRect.h);
  }

  /** The Select Row toggle's look (green + "On" while on) and the hint that goes with it. */
  refreshRowSelect() {
    const on = !!this.world.rowSelect;
    this.rowBtn.color = on ? COLORS.buttonGood : COLORS.buttonDark;
    this.rowBtn.setLabel('Select Row', on ? 'On: click a wall' : '');
    this.editHint.setText(on ? 'Select a wall to pick up its whole row'
      : 'Select a building by its base · select walls from the hotbar to draw');
  }

  /**
   * Shift (the edit row's left end): "Shift" and four small arrow buttons side by side on a dark pill, each arrow
   * along the map's diagonal grid line it slides the whole placed layout one tile (GameScene.shiftWholeLayout; nothing
   * changes until Save). The container's origin is the pill's left end, at the row's center line (this.shiftPadW wide).
   */
  buildShiftPad() {
    const A = SHIFT_ARROW, h = EDIT_ROW.h;
    const c = this.add.container(0, -500).setDepth(601).setVisible(false);
    const bg = this.add.graphics();
    const label = this.add.text(A.label, -1, 'Shift', textStyle(14)).setOrigin(0, 0.5);
    const x0 = A.label * 2 + Math.ceil(label.width);
    const w = x0 + 4 * A.w + 3 * A.gap + 4;
    drawHudPill(bg, 0, -h / 2, w, h);
    c.add([bg, label]);
    // Screen angle of one tile step: col+1 runs down-right, row+1 down-left. Left to right: down-left, up-left, up-right,
    // down-right (a clockwise sweep).
    const a = Math.atan2(MAP.tileHeight / 2, MAP.tileWidth / 2);
    const dirs = [[0, 1, Math.PI - a], [-1, 0, Math.PI + a], [0, -1, -a], [1, 0, a]];
    dirs.forEach(([dc, dr, ang], i) => {
      const b = new Button(this, x0 + A.w / 2 + i * (A.w + A.gap), 0, A.w, A.h, '', () => this.world.shiftWholeLayout(dc, dr), { circle: true, color: COLORS.buttonBlue });
      // Touch screens grow a small button's click area; side by side, each arrow's stops halfway to the next one.
      if (IS_TOUCH && b.input) b.input.hitArea.setTo(-A.w / 2 - A.gap / 2, -h / 2 - 8, A.w + A.gap, h + 16);
      const arrow = this.add.graphics();
      drawAngledArrow(arrow, 0, -2, 20, ang);
      b.add(arrow);
      c.add(b);
    });
    this.shiftPad = c;
    this.shiftPadW = w;
  }

  /** Show / hide the editor and rebuild the hotbar cards from the draft. */
  refreshHotbar() {
    const world = this.world, on = !!(world.editMode && world.layout);
    this.hotbar.setVisible(on);
    for (const o of [this.layoutSave, this.layoutCancel, this.layoutRemoveAll, this.editHint, this.editHintBg]) o.setVisible(on);
    // Shift, while anything is placed (hidden controls move off screen so they never block clicks; layoutEditRow
    // places the ones showing).
    const canShift = on && world.layout.stored.length < this.gs.buildings.length;
    this.shiftPad.setVisible(canShift);
    if (!canShift) this.shiftPad.setY(-500);
    // Select Row, while any wall is placed.
    const walls = on && this.gs.buildings.some((b) => b.type === 'wall' && !isStoredIn(world.layout, b.id));
    this.rowBtn.setVisible(walls);
    if (!walls) this.rowBtn.setY(-500);
    if (on) this.refreshRowSelect();
    if (!on) for (const b of [this.layoutSave, this.layoutCancel, this.layoutRemoveAll]) b.setY(-500);
    this.hotbarCards.removeAll(true);
    if (!on) return;
    const H = HOTBAR;

    const groups = hotbarGroups(this.gs, world.layout);
    const left = world.layout.stored.length;
    this.layoutSave.setEnabled(left === 0);
    this.layoutSave.setLabel('Save', left ? `${left} to place` : '');
    this.layoutRemoveAll.setEnabled(left < this.gs.buildings.length);
    this.hotbarEmpty.setText(groups.length ? '' : 'Everything is placed. Save to keep this layout, or click a building to pick it up.');
    this.layoutEditRow();

    // Paging: as many cards as fit between the arrows.
    const x0 = 64, x1 = H.w - 64, cw = HOTBAR_CARD.w, gap = HOTBAR_CARD.gap;
    const perPage = Math.max(1, Math.floor((x1 - x0 + gap) / (cw + gap)));
    const pages = Math.max(1, Math.ceil(groups.length / perPage));
    this.hotbarPage = Math.max(0, Math.min(this.hotbarPage, pages - 1));
    this.hotbarPrev.setVisible(pages > 1).setEnabled(this.hotbarPage > 0);
    this.hotbarNext.setVisible(pages > 1).setEnabled(this.hotbarPage < pages - 1);
    const shown = groups.slice(this.hotbarPage * perPage, (this.hotbarPage + 1) * perPage);
    const held = world.placement && world.placement.fromHotbar ? world.placement : null;
    const startX = x0 + (x1 - x0 - (perPage * (cw + gap) - gap)) / 2; // (a full page's slots, filled from the left: v0.18)
    shown.forEach((grp, i) => this.hotbarCards.add(this.makeHotbarCard(grp, startX + i * (cw + gap), (H.h - HOTBAR_CARD.h) / 2, held)));
  }

  /** One hotbar card: the building's picture, its level, and how many are waiting. Click to place the next one. */
  makeHotbarCard(grp, x, y, held) {
    const { w, h } = HOTBAR_CARD;
    const card = this.add.container(x, y);
    const g = this.add.graphics();
    const tileY = h - 24;
    drawShowcaseCard(g, 0, 0, w, h, { tileY, tileW: 28 });
    const active = held && held.type === grp.type && held.level === grp.level && !!held.merged === grp.merged;
    if (active) g.lineStyle(3, 0xffe066, 1).strokeRoundedRect(1, 1, w - 2, h - 2, 12);
    const icon = this.add.image(w / 2, tileY + 8, grp.merged ? buildingPictureKey(this, { type: grp.type, level: grp.level, merged: true }) : buildingTextureKey(this, grp.type, grp.level)).setOrigin(0.5, 1);
    fitIcon(icon, w - 18, h - 26);
    const lv = this.add.text(8, h - 6, `Lv ${grp.level}`, textStyle(13)).setOrigin(0, 1);
    const badge = this.add.graphics();
    drawBadge(badge, w - 14, 14, 13);
    const count = this.add.text(w - 14, 13, `${grp.ids.length}`, textStyle(grp.ids.length > 99 ? 11 : 14)).setOrigin(0.5);
    const hover = this.add.graphics().setVisible(false);
    hover.fillStyle(0xffffff, 0.16).fillRoundedRect(3, 3, w - 6, h - 6, 10);
    const zone = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => hover.setVisible(true));
    zone.on('pointerout', () => hover.setVisible(false));
    zone.on('pointerdown', () => {
      // Carrying a building from the map: it goes into the hotbar first.
      if (this.world.placement && !this.world.placement.fromHotbar) this.world.storeHeld();
      this.world.pickFromHotbar(grp.type, grp.level, grp.merged);
    });
    card.add([g, icon, lv, hover, badge, count]);
    // A merged defense's card carries the gear, top left.
    if (grp.merged && this.textures.exists(MERGE_GEAR)) card.add(fitIcon(this.add.image(16, 16, MERGE_GEAR), 22));
    if (HERO_TYPES.includes(grp.type)) card.add(addHeroBadge(this, 16, 18, 24, heroKindOf(grp.type))); // the hero's portrait
    card.add(zone);
    return card;
  }

  refreshEditButton() {
    const on = this.world.editMode;
    const usable = on || this.world.canEdit();
    this.editButton.setAlpha(usable ? 1 : 0.4);
    this.editButton.setScale(this.editButtonScale * (on ? 1.1 : 1));
    this.editGlow.clear();
    if (on) {
      const b = this.editButton.getBounds();
      this.editGlow.lineStyle(4, 0xffe066, 1).strokeRoundedRect(b.x - 4, b.y - 4, b.width + 8, b.height + 8, 16);
    }
    this.refreshHotbar();
  }

  buildShop() {
    const c = this.add.container(16, SHOP_CLOSED_Y).setDepth(500);
    const bg = this.add.graphics();
    drawWindow(bg, 0, 0, SHOP_W, SHOP_H, { header: SHOP_HEADER });
    // Recessed tray behind the cards.
    const t = { ...TRAY, w: SHOP_W - TRAY.x * 2 };
    bg.fillStyle(COLORS.frame, 0.25).fillRoundedRect(t.x, t.y, t.w, t.h, 12);
    bg.fillStyle(COLORS.tray, 1).fillRoundedRect(t.x + 2, t.y + 3, t.w - 4, t.h - 5, 11);
    // Green gold strip along the bottom.
    drawGlossy(bg, TRAY.x, FOOTER.y, SHOP_W - TRAY.x * 2, FOOTER.h, COLORS.footer, { radius: 10, lip: 3, shadow: false });
    const blocker = this.add.zone(0, 0, SHOP_W, SHOP_H).setOrigin(0).setInteractive();
    const headerMid = 4 + SHOP_HEADER / 2;
    const title = this.add.text(26, headerMid, 'Build', textStyle(32)).setOrigin(0, 0.5);
    c.add([bg, blocker, title]);

    // Category tabs (green = selected) with a red count of what's still buildable in each.
    this.tabButtons = {};
    this.tabBadges = {};
    // (v0.14: five tabs with Heroes; shopTabLayout narrows them so they stay clear of the page arrows)
    const tabH = SHOP_TAB.h, tabRects = shopTabLayout(SHOP_TABS.length);
    SHOP_TABS.forEach((tab, i) => {
      const tabW = tabRects[i].w, cx = tabRects[i].x + tabW / 2;
      const btn = new Button(this, cx, headerMid, tabW, tabH, tab.label, () => this.setShopTab(tab.key), { fontSize: 19, radius: 10 });
      const badge = this.add.container(cx + tabW / 2 - 6, headerMid - tabH / 2 + 4);
      const bgfx = this.add.graphics();
      drawBadge(bgfx, 0, 0, 12);
      const txt = this.add.text(0, 0, '', textStyle(14)).setOrigin(0.5);
      badge.add([bgfx, txt]);
      badge.text = txt;
      this.tabButtons[tab.key] = btn;
      this.tabBadges[tab.key] = badge;
      c.add([btn, badge]);
    });
    const close = new Button(this, SHOP_W - 18, 16, 48, 46, '', () => this.closeShop(), { color: COLORS.buttonDanger, icon: 'x', radius: 10 });
    c.add(close);
    // Page arrows (shown only when a tab has more cards than fit), left of the close button.
    this.shopPage = 0;
    const pgY = headerMid - 2;
    // Blue like every other paging arrow (How to Play); greyed-down blue at the first / last page.
    const arrow = { radius: 10, color: COLORS.buttonBlue, disabledColor: COLORS.buttonBlueDisabled };
    this.shopPrev = new Button(this, 884, pgY, 44, 40, '', () => { this.shopPage--; this.refreshShop(); }, { icon: 'left', ...arrow });
    this.shopPageText = this.add.text(948, pgY, '', textStyle(18)).setOrigin(0.5);
    this.shopNext = new Button(this, 1012, pgY, 44, 40, '', () => { this.shopPage++; this.refreshShop(); }, { icon: 'right', ...arrow });
    c.add([this.shopPrev, this.shopPageText, this.shopNext]);

    this.cardLayer = this.add.container(0, 0);
    c.add(this.cardLayer);

    // Footer: hint on the left, gold / capacity in a dark pill in the middle.
    const fy = FOOTER.y + FOOTER.h / 2 - 2;
    this.footerHint = this.add.text(TRAY.x + 18, fy, IS_TOUCH ? 'Tap a building, drag it where you want it, then tap Place' : 'Pick a building, then click the map to place it', textStyle(15)).setOrigin(0, 0.5);
    this.footerMeter = this.add.container(0, 0); // (v0.18: the tab's capacity meter, refreshShopFooter)
    c.add([this.footerHint, this.footerMeter]);
    this.footerPill = this.add.graphics();
    this.footerGold = this.add.text(0, fy, '', textStyle(18)).setOrigin(1, 0.5);
    this.footerCoin = this.add.image(0, fy, TEX.coin);
    this.footerCoin.setScale(30 / this.footerCoin.frame.height);
    c.add([this.footerPill, this.footerGold, this.footerCoin]);
    this.shopPanel = c;
  }

  refreshShopFooter() {
    const fy = FOOTER.y + FOOTER.h / 2 - 2;
    // v0.18: on the Defenses, Traps and Economy tabs, the tab's capacity meter ("Defense Capacity 34 / 41") replaces the hint.
    const group = TAB_CAPACITY[this.shopTab];
    this.footerMeter.removeAll(true);
    this.footerHint.setVisible(!group);
    if (group) {
      const meter = addCapacityMeter(this, TRAY.x + 16, fy, 440, group, CAPACITY_NAMES[group], capacityUsed(this.gs, group), capacityFor(group, this.gs.townHallLevel), textStyle);
      this.footerMeter.add(meter);
    }
    this.footerGold.setText(`${formatSpaced(this.gs.gold)} / ${formatSpaced(this.gs.capacity)}`);
    const w = this.footerGold.width + 56, right = SHOP_W - TRAY.x - 40;
    this.footerPill.clear().fillStyle(0x000000, 0.4).fillRoundedRect(right - w, fy - 13, w, 26, 13);
    this.footerCoin.setX(right - 4);
    this.footerGold.setX(right - 26);
  }

  /**
   * The tab's red count: free capacity points of its capacity (v0.18, once one of its types is open), plus how many more
   * of its other buildings the Village Hall still allows.
   */
  tabBuildable(types) {
    const th = this.gs.townHallLevel;
    const groups = new Set(types.filter((t) => capacityGroupOf(t) && th >= unlockTownHall(t)).map(capacityGroupOf));
    let n = 0;
    for (const g of groups) n += capacityFree(this.gs, g);
    return n + types.filter((t) => !capacityGroupOf(t)).reduce((k, t) => k + Math.max(0, limitFor(t, th) - countOwned(this.gs.buildings, t)), 0);
  }

  setShopTab(tab) {
    if (tab !== this.shopTab) this.shopPage = 0;
    this.shopTab = tab;
    this.refreshShop();
  }

  toggleShop() {
    if (this.shopOpen) this.closeShop();
    else this.openShop();
  }

  openShop() {
    if (!this.shopButtonEnabled()) return;
    if (this.world.placement) this.world.cancelPlacement();
    if (this.selectedId) this.world.select(null);
    this.shopOpen = true;
    // RV Lab guide, "build one": open on the Economy tab, where the RV Lab is.
    // (and the Fuel Station guide's): on its page, since the Economy tab has more cards than fit on one.
    const guideCard = isGuideVisible(this.gs) ? null
      : fuelGuideCurrent(this.gs)?.key === 'build' ? 'fuelStation' : labGuideStep(this.gs)?.key === 'build' ? 'rvlab' : null;
    if (guideCard) {
      this.shopTab = 'economy';
      const types = SHOP_TABS.find((t) => t.key === 'economy').types;
      this.shopPage = Math.max(0, Math.floor(types.indexOf(guideCard) / shopCardGrid().perPage));
    }
    this.gs.tutorialEvent('shopOpened');
    // Tutorial: jump to the tab with the building the guide asks for (after the step advanced).
    const step = currentStep(this.gs);
    if (step && step.allow && Array.isArray(step.allow.cards) && step.allow.cards.length) {
      this.shopTab = (SHOP_TABS.find((t) => t.types.includes(step.allow.cards[0])) || SHOP_TABS[0]).key;
    }
    this.refreshShop();
    this.tweens.killTweensOf(this.shopPanel);
    this.tweens.add({ targets: this.shopPanel, y: SHOP_OPEN_Y, duration: 220, ease: 'Cubic.easeOut' });
    this.refreshGuide();
    this.refreshShopButton();
  }

  closeShop() {
    if (!this.shopOpen) return;
    this.shopOpen = false;
    this.tweens.killTweensOf(this.shopPanel);
    this.tweens.add({ targets: this.shopPanel, y: SHOP_CLOSED_Y, duration: 180, ease: 'Cubic.easeIn' });
    this.refreshGuide();
    this.refreshShopButton();
  }

  /** Card state: { ok, reason } including tutorial restrictions. */
  cardState(type) {
    const r = checkBuy(this.gs, type);
    if (r.ok && !tutorialAllows(this.gs, 'card', type)) return { ok: false, reason: 'Follow the guide' };
    return r;
  }

  refreshShop() {
    for (const tab of SHOP_TABS) {
      const btn = this.tabButtons[tab.key];
      btn.color = tab.key === this.shopTab ? COLORS.buttonGood : COLORS.buttonDark;
      btn.redraw();
      const n = this.tabBuildable(tab.types);
      const badge = this.tabBadges[tab.key];
      badge.setVisible(n > 0);
      badge.text.setText(n > 99 ? '99+' : String(n));
    }
    this.refreshShopFooter();
    this.cardLayer.removeAll(true);
    const types = SHOP_TABS.find((t) => t.key === this.shopTab).types;
    // Every card is the same size; a tab with more cards than fit gets pages (arrows in the header).
    const { x0, gap, perPage } = shopCardGrid();
    const pages = Math.max(1, Math.ceil(types.length / perPage));
    this.shopPage = Math.max(0, Math.min(this.shopPage || 0, pages - 1));
    this.shopPrev.setVisible(pages > 1).setEnabled(this.shopPage > 0);
    this.shopNext.setVisible(pages > 1).setEnabled(this.shopPage < pages - 1);
    this.shopPageText.setVisible(pages > 1).setText(`${this.shopPage + 1} / ${pages}`);
    types.slice(this.shopPage * perPage, (this.shopPage + 1) * perPage).forEach((type, i) => {
      this.cardLayer.add(this.makeCard(type, x0 + i * (SHOP_CARD_W + gap), CARD_Y, SHOP_CARD_W, CARD_H));
    });
  }

  /** Short trait line for the bottom-left of a shop card. */
  cardTrait(type, narrow = false) {
    if (type === 'flock') return narrow ? 'Reveals' : 'Reveals & marks';
    if (type === 'mousetrap') return 'Hidden trap';
    if (type === 'ra') return narrow ? 'Beam' : 'Beam · Ground & Air';
    if (type === 'ksi') return narrow ? 'Slows' : 'Slows · Ground & Air';
    if (type === 'multiTurret') return narrow ? 'Volleys' : 'Volleys · Ground & Air';
    if (type === 'boomerang') return narrow ? 'Sweeps' : 'Sweeps · Ground & Air'; // v0.23 Blade Tower
    if (type === 'sniper') return narrow ? 'Snipes' : 'Snipes · Ground & Air'; // v0.23.3 (like the other special defenses)
    if (isDefense(type)) {
      const cfg = typeConfig(type);
      return cfg.hitsGround && cfg.hitsAir ? 'Ground & Air' : cfg.hitsAir ? 'Air only' : 'Ground only';
    }
    if (type === 'mine') return `+${levelStats('mine', 1).production} / s`;
    if (type === 'storage') return `Holds ${formatGold(levelStats('storage', 1).capacity)}`;
    if (type === 'house') return `+${levelStats('house', 1).gnomes} gnome workers`;
    if (type === 'shakeCollector') return narrow ? 'Makes Shakes' : `+${Math.round(levelStats('shakeCollector', 1).production * 60 * 10) / 10} Shakes / min`;
    if (type === 'shakeStorage') return `Holds ${formatGold(levelStats('shakeStorage', 1).capacity)} Shakes`;
    if (type === 'wall') return CONFIG.walls.segmentLength > 1 ? `${CONFIG.walls.segmentLength}-tile segment` : 'Joins any wall';
    if (type === 'rvlab') return 'Defense abilities';
    if (type === 'dj') return 'Boosts gnomes and defenses';
    if (type === 'bell') return 'Rings for a boost';
    if (type === 'fuelStation') return narrow ? 'Spells' : `Brews spells (${RP_NAME})`;
    const hero = heroByAltar(type); // (v0.19.10: src/heroList.js)
    if (hero) return narrow ? 'Hero' : `Hero: ${hero.title}`;
    return '';
  }

  /** Text shown across a locked card, or '' when the card only lacks gold (or is buyable). */
  lockedText(reason, type = null) {
    const vh = /^Requires VH(\d+)/.exec(reason || '');
    if (vh) return `Village Hall ${vh[1]}\nrequired`;
    // v0.18: its capacity is full (or over it), and the next Village Hall with room for one; at the top hall, sell one.
    const full = /^(Defense|Economy|Trap) Capacity full$/.exec(reason || '');
    if (full && type) {
      const g = capacityGroupOf(type), used = capacityUsed(this.gs, g), w = capacityWeight(type);
      const head = used > capacityFor(g, this.gs.townHallLevel) ? `Over ${CAPACITY_NAMES[g]}` : reason;
      for (let l = this.gs.townHallLevel + 1; l <= CONFIG.rules.maxTownHallLevel; l++) if (capacityFor(g, l) - used >= w) return `${head}\nMore at VH${l}`;
      return `${head}\nSell ${g === 'defense' ? 'a defense' : g === 'trap' ? 'a trap' : 'one'} to make room`;
    }
    if (/^Needs \d+ · \d+ free$/.test(reason || '')) return reason.replace(' · ', '\n'); // "Needs 3\n1 free"
    // At the cap (or over it: built with v0.6.1-v0.7's Bonus Slots), and the next Village Hall that allows more of it.
    if (reason === 'Limit reached' && type) {
      const owned = countOwned(this.gs.buildings, type);
      const head = owned > limitFor(type, this.gs.townHallLevel) ? 'Over the limit' : 'Limit reached';
      for (let l = this.gs.townHallLevel + 1; l <= CONFIG.rules.maxTownHallLevel; l++) if (limitFor(type, l) > owned) return `${head}\nMore at VH${l}`;
      return head;
    }
    return reason || '';
  }

  makeCard(type, x, y, w, h) {
    // v0.16: every village has its one Village Bell (a ruin at first): from VH3 its card finds it on the map.
    // v0.16.1: once it's rebuilt, its card is greyed out like any building at its limit ("1/1 built"); tapping it does nothing.
    const bell = type === 'bell' ? getBell(this.gs) : null;
    const bellBuilt = !!bell && !isBellRuin(bell);
    const bellCard = !!bell && !bellBuilt && this.gs.townHallLevel >= (typeConfig('bell').unlockTownHall ?? 1);
    const st = bellBuilt ? { ok: false, reason: 'Built' } : bellCard ? { ok: true, reason: '' } : this.cardState(type);
    const th = this.gs.townHallLevel;
    const short = !st.ok && /^Need /.test(st.reason); // only short on gold: stays blue, price turns red
    const locked = !st.ok && !short;
    const card = this.add.container(x, y);
    const g = this.add.graphics();
    // Gradient card with a spotlight and a diamond tile for the building to stand on.
    const cx = w / 2, tileY = h - 66, thh = Math.min(64, w * 0.32) / 2;
    drawShowcaseCard(g, 0, 0, w, h, { locked, tileY });

    // (Walls show the village's wall level: new walls are placed at it.)
    const icon = this.add.image(cx, tileY + thh * 0.6, buildingTextureKey(this, type, type === 'wall' ? wallLevel(this.gs) : bell ? bell.level : 1)).setOrigin(0.5, 1);
    // (A tall picture, the Sniper Tower's, may stand up to just under the card's name: v0.22.2, Brady.)
    fitIcon(icon, w - 46, isTallArt(icon.texture.key) ? Math.max(96, Math.min(116, tileY + thh * 0.6 - 34)) : 96);
    if (bell) {
      // v0.16.1: the bell's pictures fill their canvas, so fitted to the box it spilled over the card's tile: it stands on
      // the tile at the share of it it takes in the village (plotWidthShare), its base inside the tile like on its plot.
      const k = plotWidthShare('bell', bell.level), tileW = 4 * thh;
      icon.setScale(Math.min((tileW * k) / icon.frame.width, 96 / icon.frame.height)).setY(tileY + thh * k);
    }
    if (locked) { icon.setTint(0x9a9a9a); icon.setAlpha(0.55); }

    // Name top-left (wraps short of the info button).
    const name = this.add.text(10, 7, buildingName(type), textStyle(w < 200 ? 16 : 17, COLORS.text, { wordWrap: { width: w - 44 } }));
    // A long name steps down font sizes until it takes two lines (three small ones at the very worst, which still
    // end well above the lock text and the icon).
    for (let size = (w < 200 ? 16 : 17) - 1; size >= 13 && name.height > size * 2.7; size--) name.setFontSize(size);
    if (name.height > 13 * 3.6) name.setScale((13 * 3.6) / name.height);
    // Bottom row: trait on the left, "Built: n/max" on the right.
    const rowY = h - 40;
    const trait = this.add.text(10, rowY, this.cardTrait(type, w < 130), textStyle(13)).setOrigin(0, 1);
    const builtLabel = this.add.text(w - 10, rowY - 17, type === 'wall' ? 'Walls:' : 'Built:', textStyle(11)).setOrigin(1, 1);
    // (A village over the cap, from v0.6.1-v0.7's Bonus Slots: the count turns gold, e.g. 6/5; the "i" says why.)
    // v0.18: a capacity building shows how many are built (no cap: its shield says what each takes); gold when its
    // capacity is over.
    const group = capacityGroupOf(type);
    const owned = countOwned(this.gs.buildings, type), cap = limitFor(type, th);
    const overGroup = !!group && capacityUsed(this.gs, group) > capacityFor(group, th);
    const built = this.add.text(w - 10, rowY + 1, group ? String(owned) : `${owned}/${cap}`, textStyle(16, (group ? overGroup : owned > cap && type !== 'wall') ? COLORS.textGold : COLORS.text)).setOrigin(1, 1);
    // Narrow cards (a full Defenses tab): wrap the trait onto a second line (growing upward) so it never runs
    // into the Built count.
    const room = w - 10 - Math.max(built.width, builtLabel.width) - 6 - 10;
    if (trait.width > room) { trait.setFontSize(12); trait.setWordWrapWidth(room, true); }
    drawCardStrip(g, 6, h - 36, w - 12);
    const cost = this.add.text(0, h - 22, formatGold(buildCost(type, this.gs)), textStyle(20, short ? COLORS.textBad : COLORS.text)).setOrigin(0.5);
    const coin = this.add.image(0, h - 21, TEX.coin);
    coin.setScale(24 / coin.frame.height);
    const pw = cost.width + 6 + 24;
    cost.setX(w / 2 - pw / 2 + cost.width / 2);
    coin.setX(w / 2 + pw / 2 - 12);
    card.add([g, icon, name, trait, builtLabel, built, cost, coin]);
    if (bellBuilt) { cost.setVisible(false); coin.setVisible(false); } // (built: no price)
    if (bellCard) {
      // The ruin: what rebuilding costs (Level 1's price).
      cost.setText(formatGold(levelStats('bell', 1).cost)).setColor(COLORS.text);
      cost.setX(w / 2 - (cost.width + 30) / 2 + cost.width / 2);
      coin.setX(w / 2 + (cost.width + 30) / 2 - 12);
      const tip = this.add.text(cx, Math.round(h * 0.42), 'Rebuild it:\ntap the ruin', textStyle(14, COLORS.text, { align: 'center' })).setOrigin(0.5);
      fitWidth(tip, w - 20);
      const pill = this.add.graphics();
      pill.fillStyle(0x000000, 0.62).fillRoundedRect(cx - (tip.displayWidth + 18) / 2, tip.y - (tip.displayHeight + 10) / 2, tip.displayWidth + 18, tip.displayHeight + 10, 10);
      card.add([pill, tip]);
    }
    // v0.18: what one takes of its capacity, on a shield under the "i".
    if (group) { const badge = addCapacityBadge(this, w - 18, 54, 30, group, capacityWeight(type)); if (locked) badge.setAlpha(0.7); card.add(badge); }
    // The Brisket King's altar: his portrait beside it.
    if (HERO_TYPES.includes(type)) { const hb = addHeroBadge(this, w - 30, tileY - 22, 38, heroKindOf(type)); if (locked) hb.setAlpha(0.55); card.add(hb); }
    if (locked) {
      const lock = this.add.text(cx, Math.round(h * 0.42), bellBuilt ? `${owned}/${cap} built` : this.lockedText(st.reason, type), textStyle(14, COLORS.text, { align: 'center', wordWrap: { width: w - 16 } })).setOrigin(0.5);
      fitWidth(lock, w - 20);
      const pill = this.add.graphics();
      const pw = lock.displayWidth + 18, ph = lock.displayHeight + 10;
      pill.fillStyle(0x000000, 0.62).fillRoundedRect(cx - pw / 2, lock.y - ph / 2, pw, ph, 10);
      card.add([pill, lock]);
    }

    // Hover brightens buyable cards.
    const hover = this.add.graphics().setVisible(false);
    hover.fillStyle(0xffffff, 0.16).fillRoundedRect(3, 3, w - 6, h - 6, 10);
    card.add(hover);
    const zone = this.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: st.ok });
    zone.on('pointerover', () => hover.setVisible(bellCard || this.cardState(type).ok));
    zone.on('pointerout', () => hover.setVisible(false));
    zone.on('pointerdown', () => {
      if (bellCard) { playSfx(this, SFX.uiClick); this.closeShop(); this.world.focusBuilding(bell.id); return; }
      if (!this.cardState(type).ok) { playSfxCapped(this, SFX.invalid, 1); return; }
      playSfx(this, SFX.uiClick);
      this.closeShop();
      this.world.beginPlacement(type);
    });
    card.add(zone);
    const info = new Button(this, w - 18, 18, 28, 28, 'i', () => this.showShopInfo(type), { fontSize: 17, color: COLORS.buttonBlue, circle: true });
    card.add(info);
    card.cardType = type;
    card.cardW = w;
    card.cardH = h;
    return card;
  }

  // ---------- shop info (the "i" on each shop card) ----------
  /**
   * The building's info window in the Upgrade and Research windows' look (v0.18, Brady; BuildingInfoWindow.js): its
   * picture, standard stat bars, facts and a Build button that does what tapping the card does.
   */
  showShopInfo(type) {
    return openBuildingInfo(this, this.gs, type, {
      state: () => this.cardState(type),
      reasonText: (r) => this.lockedText(r, type),
      onBuild: () => { this.closeShop(); this.world.beginPlacement(type); }
    });
  }

  /**
   * Shop-style picture card (blue gradient, spotlight, diamond tile) drawn into g at (x, y), PIC-sized.
   * Returns the building image standing on the tile; pass `image` to reuse an existing one.
   */
  drawBuildingPic(g, x, y, key, image = null) {
    const tileY = y + PIC.h - 36, tileW = 60;
    drawShowcaseCard(g, x, y, PIC.w, PIC.h, { tileY, tileW });
    const pic = (image || this.add.image(0, 0, key)).setTexture(key).setOrigin(0.5, 1);
    pic.setPosition(x + PIC.w / 2, tileY + tileW * 0.3);
    fitIcon(pic, PIC.w - 24, PIC.h - 44);
    return pic;
  }

  // ---------- building info panel ----------
  // Header (name, level, close) + Info / Stats tabs + the action buttons (Upgrade or Merge, abilities, Repair).
  buildInfo() {
    const c = this.add.container(INFO_X, INFO_Y).setDepth(400);
    this.infoBg = this.add.graphics();
    this.infoBlocker = this.add.zone(0, 0, INFO_W, 400).setOrigin(0).setInteractive();
    this.infoName = this.add.text(18, 10, '', textStyle(22));
    this.infoLevel = this.add.text(18, 38, '', textStyle(15, COLORS.textGold));
    this.infoContent = this.add.container(0, 0); // rebuilt on every refresh
    this.infoPicBox = this.add.container(0, 0); // the picture on its grass tile (syncInfoPic)
    // The Brisket King's portrait on his altar's picture (not on the Hero tab, which shows the king himself).
    this.infoHeroBadge = addHeroBadge(this, PIC.x + PIC.w - 24, INFO_PIC_Y + 24, 36).setVisible(false);
    this.infoQueenBadge = addHeroBadge(this, PIC.x + PIC.w - 24, INFO_PIC_Y + 24, 36, 'queen').setVisible(false); // ...the Hatsune Queen's on hers
    this.infoMageBadge = addHeroBadge(this, PIC.x + PIC.w - 24, INFO_PIC_Y + 24, 36, 'mage').setVisible(false); // ...and the Locklair Mage's on his
    this.infoCaseoBadge = addHeroBadge(this, PIC.x + PIC.w - 24, INFO_PIC_Y + 24, 36, 'caseo').setVisible(false); // ...and Captain Case-O's on his pad (v0.18)
    // A merged defense: the gear in the picture's corner, and a gold "MERGED" tag after its name.
    this.infoGear = this.add.image(PIC.x + PIC.w - 22, INFO_PIC_Y + 22, this.textures.exists(MERGE_GEAR) ? MERGE_GEAR : TEX.coin).setVisible(false);
    fitIcon(this.infoGear, 34);
    this.infoTagBg = this.add.graphics();
    this.infoTagText = this.add.text(0, 24, 'MERGED', textStyle(13)).setOrigin(0.5);
    this.infoPicKey = null;
    this.infoTab = 'info';
    const tabW = (INFO_COL_W - 8) / 2;
    this.infoTabs = {
      overdrive: new Button(this, 0, INFO_TABS_Y, tabW, 32, 'Overdrive', () => { this.infoTab = 'overdrive'; this.refreshInfo(); }, { fontSize: 13, radius: 9 }),
      info: new Button(this, INFO_COL + tabW / 2, INFO_TABS_Y, tabW, 32, 'Info', () => { this.infoTab = 'info'; this.refreshInfo(); }, { fontSize: 17, radius: 9 }),
      stats: new Button(this, INFO_COL + tabW * 1.5 + 8, INFO_TABS_Y, tabW, 32, 'Stats', () => { this.infoTab = 'stats'; this.refreshInfo(); }, { fontSize: 17, radius: 9 }),
      // v0.19: a defense's Battle tab, its target priority and what it has done (drawBattleInfo).
      battle: new Button(this, 0, INFO_TABS_Y, tabW, 32, 'Battle', () => { this.infoTab = 'battle'; this.refreshInfo(); }, { fontSize: 15, radius: 9 }),
      // The Brisket King's altar gets a third tab: the hero himself (layoutInfoTabs).
      hero: new Button(this, 0, INFO_TABS_Y, tabW, 32, 'Hero', () => { this.infoTab = 'hero'; this.refreshInfo(); }, { fontSize: 17, radius: 9 })
    };
    const bw = INFO_W - 32;
    this.infoButtons = {
      collect: this.makeCollectButton(INFO_W / 2, 0, bw, INFO_BTN_H),
      upgrade: new Button(this, INFO_W / 2, 0, bw, INFO_BTN_H, 'Upgrade', () => this.onUpgrade(), { color: COLORS.buttonGood, fontSize: 19, invalidFeedback: true }),
      repair: new Button(this, INFO_W / 2, 0, bw, INFO_BTN_H, 'Repair', () => this.gs.repair(this.selectedId), { invalidFeedback: true, color: COLORS.buttonGood, fontSize: 19 }),
      // RV Lab abilities: a defense's own tiers, or the RV Lab's research.
      abilities: new Button(this, INFO_W / 2, 0, bw, INFO_BTN_H, 'Abilities', () => this.openAbilities(), { color: COLORS.button, fontSize: 19 }),
      research: new Button(this, INFO_W / 2, 0, bw, INFO_BTN_H, 'Research', () => this.openResearch(), { color: COLORS.button, fontSize: 19, invalidFeedback: true }),
      // Fuel Station: its brewing window.
      brew: new Button(this, INFO_W / 2, 0, bw, INFO_BTN_H, 'Brew Spells', () => this.openFuelStation(), { color: 0x8e5bd6, fontSize: 19, invalidFeedback: true }),
      // v0.16: the Village Bell's Ring the Bell.
      ring: this.makeRingButton(INFO_W / 2, 0, bw, INFO_BTN_H, 19),
      // A max-level Cannon / Locklair / Mortar: Merge (in the Upgrade button's place: it has nothing left to upgrade).
      merge: new Button(this, INFO_W / 2, 0, bw, INFO_BTN_H, 'Merge', () => this.onMerge(), { color: MERGE_COLOR, invalidFeedback: true, fontSize: 19 }),
      // Below its top level: a greyed Merge beside Upgrade ("Needs Level 10"); a tap says how merging works.
      mergePreview: new Button(this, INFO_W - 16 - MERGE_PREVIEW_W.info / 2, 0, MERGE_PREVIEW_W.info, INFO_BTN_H, 'Merge', null,
        { color: MERGE_COLOR, disabledColor: MERGE_PREVIEW_DIM, invalidFeedback: true, fontSize: 17, onDisabledClick: () => this.mergePreviewTip() }),
      // A merged defense: its Mastery (gold), the RV Lab opened on the Mastery column.
      mastery: new Button(this, INFO_W / 2, 0, bw, INFO_BTN_H, 'Mastery', () => this.openAbilities(true), { color: MERGE_COLOR, invalidFeedback: true, fontSize: 19 }),
      // v0.18: Sell, a narrow red button at the right end of the last row (the panel keeps at most three rows).
      sell: new Button(this, INFO_W - 16 - INFO_SELL_W / 2, 0, INFO_SELL_W, INFO_BTN_H, 'Sell', () => this.onSell(), { color: COLORS.buttonDanger, fontSize: 19, invalidFeedback: true })
    };
    const close = new Button(this, INFO_W - 12, 12, 42, 40, '', () => this.world.select(null), { color: COLORS.buttonDanger, icon: 'x', radius: 9 });
    c.add([this.infoBg, this.infoBlocker, this.infoName, this.infoLevel, this.infoPicBox, this.infoHeroBadge, this.infoQueenBadge, this.infoMageBadge, this.infoCaseoBadge, this.infoGear, this.infoTagBg, this.infoTagText, this.infoContent,
      ...Object.values(this.infoTabs), ...Object.values(this.infoButtons), close]);
    this.infoPanel = c;
    this.hideInfo();
  }

  /**
   * Info panel picture: the map's art for the current level, held still (or this building's rubble when
   * destroyed). Checked every frame too, because the map swaps its sprite a frame after the state changes.
   */
  syncInfoPic(b = this.gs.getBuilding(this.selectedId)) {
    if (!b) return;
    const view = this.world.views && this.world.views.buildings.get(b.id);
    // A static picture: never the map's turning / filling variants (cannon facings, storage fill). Only rubble
    // copies the map, so it shows the same pile.
    let picKey = b.destroyed && view && view.sprite ? view.sprite.texture.key : buildingPictureKey(this, b); // (a merged one's own art)
    this.infoGear.setVisible(!!mergedConfigOf(b) && !b.destroyed && this.textures.exists(MERGE_GEAR));
    // The Hero tab shows the Brisket King himself (asleep when he is).
    if (b.type === 'altar' && this.infoTab === 'hero') {
      const hs = this.gs.hero && this.gs.hero.status;
      const k = hs === 'down' ? 'hero_brisket_defeated' : hs === 'asleep' || (this.gs.hero && this.gs.hero.resting) ? 'hero_brisket_sleep' : 'hero_brisket';
      if (this.textures.exists(k)) picKey = k;
    }
    // ...and the Hatsune Queen (knocked out, waking up or asleep in her own pictures; shooting while she has a target).
    if (b.type === 'queenAltar' && this.infoTab === 'hero') {
      const q = this.gs.queen;
      const k = !q ? 'hero_queen'
        : q.status === 'down' || (q.status === 'asleep' && q.knockedOut) ? 'hero_queen_defeated'
          : q.status === 'waking' ? 'hero_queen_wake'
            : q.status === 'asleep' || q.resting ? 'hero_queen_sleep' : q.attacking ? 'hero_queen_attack' : 'hero_queen';
      if (this.textures.exists(k)) picKey = k;
    }
    // ...and Captain Case-O (v0.18: the same, firing while he has a target).
    if (b.type === 'caseoAltar' && this.infoTab === 'hero') {
      const c = this.gs.caseo;
      const k = !c ? 'hero_caseo'
        : c.status === 'down' || (c.status === 'asleep' && c.knockedOut) ? 'hero_caseo_defeated'
          : c.status === 'waking' ? 'hero_caseo_wake'
            : c.status === 'asleep' || c.resting ? 'hero_caseo_sleep' : c.attacking ? 'hero_caseo_attack' : 'hero_caseo';
      if (this.textures.exists(k)) picKey = k;
    }
    this.infoHeroBadge.setVisible(b.type === 'altar' && this.infoTab !== 'hero');
    this.infoQueenBadge.setVisible(b.type === 'queenAltar' && this.infoTab !== 'hero');
    this.infoMageBadge.setVisible(b.type === 'mageAltar' && this.infoTab !== 'hero');
    this.infoCaseoBadge.setVisible(b.type === 'caseoAltar' && this.infoTab !== 'hero');
    // A hero's altar (or the Mage's statue, standing when destroyed) stands on its tile like in the village.
    const footing = picKey.startsWith(`bld_${b.type}_lv`) ? showcaseFooting(b.type, b.level) : null;
    const cacheKey = `${picKey}:${b.level}`; // (v0.23: the level sizes the picture too, menuSizing)
    if (cacheKey === this.infoPicKey) return;
    this.infoPicKey = cacheKey;
    // The upgrade window's grass tile and picture (PurchasePreview.drawShowcaseTile), sized to the panel (v0.15.4).
    this.infoPicBox.removeAll(true);
    const g = this.add.graphics();
    this.infoPicBox.add(g);
    drawShowcaseTile(this, panelTarget(this.infoPicBox), g, { cx: PIC.x + PIC.w / 2, tileY: INFO_TILE.y, hw: INFO_TILE.hw,
      picture: { key: picKey, footing, level: b.level }, box: [PIC.w - 12, PIC.h - 34], topY: INFO_PIC_Y + 2 });
  }

  hideInfo() {
    const was = this.infoPanel.visible;
    if (this.perkTip) { this.perkTip.destroy(); this.perkTip = null; }
    this.infoPanel.setVisible(false).setX(2000);
    if (was && this.guide) this.refreshGuide(); // back, if a tall panel had hidden it
  }

  // ---------- RV Lab windows ----------
  /** The selected defense's ability tree: the RV Lab's research window, opened on its type. */
  /** v0.24: a perk bar node's name and text, in a small card over it (the panel's perk bar); gone after a few seconds. */
  showPerkTip(t, x, y) {
    if (this.perkTip) this.perkTip.destroy();
    const W = 240, c = this.add.container(0, 0).setDepth((this.infoPanel.depth || 400) + 20); // (over the panel)
    const g = this.add.graphics();
    const title = this.add.text(12, 8, t.name, textStyle(15));
    fitWidth(title, W - 24);
    const desc = this.add.text(12, 36, t.desc || '', bodyStyle(12.5, COLORS.ink, { wordWrap: { width: W - 24 }, lineSpacing: 2 }));
    const why = t.why ? this.add.text(12, desc.y + desc.height + 4, t.why, bodyStyle(12.5, COLORS.inkAccent, { fontStyle: 'bold', wordWrap: { width: W - 24 } })) : null;
    const h = (why ? why.y + why.height : desc.y + desc.height) + 10;
    drawCard(g, 0, 0, W, h, { frameAlpha: 1, radius: 10 });
    drawHeaderBand(g, 3, 3, W - 6, 28, COLORS.header);
    c.add([g, title, desc, ...(why ? [why] : [])]);
    const wm = this.infoContent.getWorldTransformMatrix(), p = { x: wm.tx, y: wm.ty }; // (the panel's content, in screen space)
    c.setPosition(Math.max(6, Math.min(SCREEN.w - W - 6, p.x + x - W / 2)), Math.max(6, p.y + y - h - 8));
    this.perkTip = c;
    this.time.delayedCall(3500, () => { if (this.perkTip === c) { c.destroy(); this.perkTip = null; } });
  }

  openAbilities(focusMastery = false) {
    const b = this.gs.getBuilding(this.selectedId);
    if (!b || !hasAbilities(b.type) || Modal.isOpen(this)) return;
    // The guide bubble hides while a window is open (the window shows the guide's hint) and comes back after.
    openResearchWindow(this, this.gs, { startType: b.type, focusMastery, onClose: () => this.refreshGuide() }); // its tree in the RV Lab (a merged one's Mastery button: on the Mastery column)
    this.refreshGuide();
  }

  /** The Fuel Station's brewing window (its perk tree opens from its Abilities button, like every building's). */
  openFuelStation() {
    if (Modal.isOpen(this)) return;
    openFuelStationWindow(this, this.gs, { onClose: () => this.refreshGuide() });
    this.refreshGuide();
    this.gs.emit('fuelStationOpened', {}); // Fuel Station guide
  }

  /** The RV Lab's Overdrive tab (v0.17: Overdrive levels are bought there), with `type`'s card picked. */
  openOverdrive(type) {
    if (Modal.isOpen(this)) return;
    openResearchWindow(this, this.gs, { startType: type, startTab: 'overdrive', onClose: () => this.refreshGuide() });
    this.refreshGuide();
  }

  /** The RV Lab's research window, on the RV Lab's own tree (v0.18, Brady). */
  openResearch() {
    if (Modal.isOpen(this)) return;
    // (While the RV Lab guide walks through the first, free research it opens on a defense, as the guide says.)
    openResearchWindow(this, this.gs, { startType: isLabGuideActive(this.gs) ? null : 'rvlab', onClose: () => this.refreshGuide() });
    this.refreshGuide();
    this.gs.emit('researchOpened', {}); // RV Lab guide
  }

  /** v0.16: a Ring the Bell button: a Button with the bell icon on its left. */
  makeRingButton(x, y, w, h, fontSize) {
    const bt = new Button(this, x, y, w, h, 'Ring the Bell', () => this.gs.ringBell(), { color: 0xc98a2e, fontSize, invalidFeedback: true });
    bt.ringIcon = this.add.image(0, -2, TEX.ringBell);
    bt.ringIcon.setScale((h - 14) / Math.max(1, bt.ringIcon.height));
    bt.add(bt.ringIcon);
    bt.label.setX(16);
    bt.sub.setX(16);
    const redraw = bt.redraw.bind(bt);
    bt.redraw = () => { redraw(); bt.ringIcon.setX(-bt.btnW / 2 + 8 + bt.ringIcon.displayWidth / 2).setAlpha(bt.enabled ? 1 : 0.6); };
    bt.redraw();
    return bt;
  }

  /** The Village Bell's Ring the Bell button: { show, label, sub, ok } (none on the ruin). */
  ringButtonState(b) {
    if (b.type !== 'bell' || isBellRuin(b)) return { show: false };
    const r = checkRing(this.gs), st = bellStats(b);
    const left = isBellRinging(this.gs) ? Math.ceil(this.gs.bell.boostT) : 0;
    const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const sub = left > 0 ? `x${st.boost} · ${mmss(left)} left`
      : r.ok ? `x${st.boost} for ${st.seconds} s` : r.reason; // (v0.22.3: "Ready in 3:05", the time-based cooldown)
    return { show: true, label: 'Ring the Bell', sub, ok: r.ok };
  }

  /** v0.16: a selected tree or grove: its name and the Remove button in the quick bar. */
  refreshDecorBar(d) {
    const k = decorKind(d.kind);
    const r = checkRemoveDecor(this.gs, d);
    this.qbName.setText(k.name);
    this.qbLevel.setText(k.blocks ? `Clear it: +${r.shakes} Shakes` : '');
    const btn = this.qbButtons.remove;
    btn.setCosts([{ currency: 'gold', amount: r.cost || 0 }], 'Remove', r.ok ? '' : r.reason).setEnabled(r.ok); // (v0.22.5: x the Village Hall level)
    btn.resize(Math.max(QB.upgradeW, Math.ceil(btn.contentWidth) + 24));
    this.layoutQuickBar(k.blocks ? [btn] : []);
  }

  onRemoveDecor() {
    const d = this.selectedDecor;
    if (!d) return;
    const r = this.gs.removeDecor(`${d.kind}:${d.col},${d.row}`);
    if (!r.ok && r.reason) this.showBanner(r.reason);
  }

  /** Abilities / Research button state for building b: { show, label, sub, ok }. */
  abilityButtonState(b) {
    if (isBellRuin(b)) return { show: false };
    if (b.type === 'rvlab') {
      const lvl = b.destroyed ? 0 : b.level;
      const tiers = labMaxTier(lvl); // (v0.18: tier T at lab level 2T - 1)
      return { show: true, key: 'research', label: 'Research', sub: lvl ? (tiers > 1 ? `Tiers 1-${tiers}` : 'Tier 1') : 'Rebuild first', ok: !b.destroyed };
    }
    if (b.type === 'fuelStation') {
      // This opens the brewing; its perks have their own Abilities button beside it (perkButtonState, v0.18).
      const n = brewedSpells(this.gs).length, slots = spellSlots(this.gs);
      return { show: true, key: 'brew', label: this.infoOpen ? 'Brew Spells' : 'Brew', sub: b.destroyed ? 'Rebuild first' : `${n} / ${slots} spells`, ok: !b.destroyed };
    }
    if (!hasAbilities(b.type)) return { show: false };
    const ready = canResearchFor(this.gs, b.type);
    const sub = ready ? 'Research ready!' : labLevel(this.gs) ? '' : 'Needs an RV Lab';
    return { show: true, key: 'abilities', label: 'Abilities', sub, ok: true };
  }

  /**
   * The Fuel Station's own Abilities button (v0.18, Brady: its perks open like every other building's, not from a
   * Perks tab in its window), beside its Brew button. { show, label, sub, ok }.
   */
  perkButtonState(b) {
    if (b.type !== 'fuelStation' || b.destroyed || !hasAbilities(b.type)) return { show: false };
    const sub = canResearchFor(this.gs, b.type) ? 'Research ready!' : labLevel(this.gs) ? '' : 'Needs an RV Lab';
    return { show: true, label: 'Abilities', sub, ok: true };
  }

  onUpgrade() {
    const b = this.gs.getBuilding(this.selectedId);
    if (!b || Modal.isOpen(this)) return;
    openUpgradeWindow(this, this.gs, b);
  }

  /** Fixed facts shown as text under the bars. */
  statNotes(b, preview = false) {
    if (b.type === 'ra') {
      const cfg = CONFIG.defenses.ra;
      const heat = cfg.stages.slice(1).map((s) => `x${s.mult} after ${s.after} s`).join(', ');
      return ['Hits ground & air', 'Locks onto the toughest enemy in range', `Heats up on one enemy: ${heat}`]; // (range: a bar, v0.18)
    }
    if (b.type === 'mousetrap') {
      const r = CONFIG.defenses.mousetrap.range;
      return ['Hidden: enemies never target it and walk over it', `Snaps on every ground enemy within ${r} tiles`,
        b.sprung && !preview ? 'Sprung: resets when the wave ends' : 'Once per wave · resets after'];
    }
    if (b.type === 'flock') {
      const fz = mergedConfigOf(b)?.zap;
      if (fz) return [`Zaps ${fz.targets} enemies within ${fz.range} tiles each second`, 'Marks and reveals enemies in range'];
      return ['Never attacks: marks every enemy in range, ground and air', 'Reveals invisible enemies in range',
        "Towers don't stack: the strongest bonus applies"];
    }
    if (isDefense(b.type)) {
      const cfg = typeConfig(b.type);
      const tiles = (n) => `${n} tile${n === 1 ? '' : 's'}`;
      // With this building's ability tiers (and a Commander aura) applied; the shop preview shows the base.
      const r2 = (v) => Math.round(v * 100) / 100;
      const minRange = preview ? cfg.minRange : r2(towerMinRange(b));
      // The MultiTurret (v0.16): a volley of balls every so often, and its light balls against huge enemies.
      const balls = cfg.volley ? (preview ? cfg.volley.balls : volleyStats(b).balls) : 0;
      // (v0.18: range and attack speed are bars, perkStats.js; the blind spot and a volley stay as lines.)
      const notes = [...(minRange ? [`Blind spot: ${tiles(minRange)}`] : []), ...(balls ? [`Fires ${balls} balls a volley, one after another`] : [])];
      notes.push(`Hits ${cfg.hitsGround && cfg.hitsAir ? 'ground & air' : cfg.hitsAir ? 'air only' : 'ground only'}${cfg.splashRadius ? ` · splash ${tiles(cfg.splashRadius)}` : ''}`);
      if (cfg.pool) notes.push(`Pink pool ${tiles(cfg.pool.radius * 2)} wide for ${cfg.pool.duration} s · slows ${Math.round(cfg.pool.slow * 100)}%`);
      if (cfg.chill) notes.push(`Chills everything splashed for ${cfg.chill.seconds} s · bosses take half`);
      if (cfg.lightShot && (preview || !abilityFx(b).noLightShot)) notes.push(`Light balls: huge enemies take ${Math.round(cfg.lightShot.mult * 100)}% damage`);
      const merge = !preview && mergedConfigOf(b);
      if (merge) notes.push(`${merge.ability}: ${merge.abilityShort}`); // a merged defense's ability, in one plain line
      return notes;
    }
    const V = CONFIG.villagers;
    const pct = (f) => `${Math.round(f * 1000) / 10}%`; // 0.025 -> 2.5%
    if (b.type === 'house') {
      const gs = gnomeStats(b.level);
      return [`Gnome level ${gnomeTier(b.level)}. Between waves each mines +${pct(gs.mine)} of a Mine's or Shake Collector's rate, up to ${V.maxPerMine} per building`,
        `In attacks: each repairs ${pct(gs.repair)} of a building's HP per second`];
    }
    if (b.type === 'mine' && preview) return [];
    // Gnomes working a Mine or (v0.16) a Shake Collector: how many, and what they add on top of its own rate.
    const gnomeLine = () => {
      const crew = (this.gs._gnomes ? [...this.gs._gnomes.values()] : []).filter((g) => g.task === 'mine' && g.targetId === b.id);
      const extra = crew.reduce((sum, g) => sum + gnomeStats(g.level).mine, 0);
      return `Gnome workers: ${crew.length} / ${V.maxPerMine}, +${pct(extra)} to storage`;
    };
    if (b.type === 'mine') {
      return [`Bitcoin inside: ${formatGold(b.stock || 0)} / ${formatGold(Math.round(mineStockCap(b)))}`, gnomeLine()];
    }
    if (b.type === 'shakeCollector') {
      const per = (n) => `${Math.round(n * 600) / 10} Shakes a minute`;
      if (preview) return [`Makes ${per(levelStats(b.type, 1).production)}`, 'Click it between waves when the Shake shows'];
      return [`Stock now ${formatGold(b.stock || 0)} / ${formatGold(collectorStockCap(b))} · ${per(collectorProduction(b, this.gs))}`,
        'Click it between waves when the Shake shows. It stops when full.', gnomeLine()];
    }
    if (b.type === 'shakeStorage') {
      const cap = rpCap(this.gs), have = this.gs.researchPoints || 0;
      return [`Holds ${rpText(shakeStorageCapacity(b.level, b, this.gs))} of your cap`, preview ? 'Enemies that hit it spill some Shakes'
        : `Your Shakes: ${formatGold(have)} / ${formatGold(cap)}${have > cap ? ' (over the cap: no more come in until you spend some)' : ''}`];
    }
    if (b.type === 'wall') return [CONFIG.walls.segmentLength > 1 ? `Segment of ${CONFIG.walls.segmentLength} tiles` : 'Joins every wall it touches'];
    if (b.type === 'altar') {
      const st = heroStats(b), h = this.gs.hero;
      const status = !h ? '' : h.status === 'asleep' ? `asleep (${Math.floor(Math.ceil(h.sleepT) / 60)}:${String(Math.ceil(h.sleepT) % 60).padStart(2, '0')})` : h.status === 'waking' ? 'waking up' : h.resting ? 'sleeping (night)' : 'ready';
      return [`Brisket King Lv ${b.level}: ${formatGold(st.maxHp)} HP, ${formatGold(Math.round(st.damage))} per hit${preview ? '' : ` · ${status}`}`,
        `Guards ${st.guardRange} tiles · Brisket Feast ${st.feastCharges}x per wave`];
    }
    if (b.type === 'queenAltar') {
      const st = heroStatsFor(b), h = this.gs.queen;
      const status = !h ? '' : h.status === 'asleep' ? `asleep (${Math.floor(Math.ceil(h.sleepT) / 60)}:${String(Math.ceil(h.sleepT) % 60).padStart(2, '0')})` : h.status === 'waking' ? 'waking up' : h.status === 'down' ? 'knocked out' : h.resting ? 'sleeping (night)' : 'ready';
      return [`Hatsune Queen Lv ${b.level}: ${formatGold(st.maxHp)} HP, ${formatGold(Math.round(st.damage))} per bolt${preview ? '' : ` · ${status}`}`,
        `Shoots ground & air ${st.attackRange} tiles · guards ${st.guardRange} · Encore Cloak ${st.encoreCharges}x per wave`];
    }
    if (b.type === 'caseoAltar') {
      const st = heroStatsFor(b), h = this.gs.caseo;
      const status = !h ? '' : h.status === 'asleep' ? `asleep (${Math.floor(Math.ceil(h.sleepT) / 60)}:${String(Math.ceil(h.sleepT) % 60).padStart(2, '0')})` : h.status === 'waking' ? 'waking up' : h.status === 'down' ? 'knocked out' : h.resting ? 'sleeping (night)' : h.overheatT > 0 ? 'overheated' : 'ready';
      return [`Captain Case-O Lv ${b.level}: ${formatGold(st.maxHp)} HP, ${formatGold(Math.round(st.damage))} per bullet${preview ? '' : ` · ${status}`}`,
        `Minigun ${st.minRate}-${st.maxRate} shots/s, ground & air ${st.attackRange} tiles · Zero-G ${st.zeroGCharges}x per wave`];
    }
    if (b.type === 'mageAltar') {
      const st = heroStatsFor(b), h = this.gs.mage;
      const status = !h ? '' : b.destroyed || h.status === 'down' ? 'knocked out' : h.status === 'asleep' ? `asleep (${Math.floor(Math.ceil(h.sleepT) / 60)}:${String(Math.ceil(h.sleepT) % 60).padStart(2, '0')})` : h.status === 'waking' ? 'waking up' : h.resting ? 'sleeping (night)' : 'ready';
      return [`Locklair Mage Lv ${b.level}: ${formatGold(Math.round(st.damage))} per zap, ground & air ${st.attackRange} tiles${preview ? '' : ` · ${status}`}`,
        `Heals buildings and heroes ${Math.round(st.heal)} HP/s within ${st.auraRadius} tiles · Arcane Aegis ${st.aegisCharges}x per wave`];
    }
    if (b.type === 'bell') {
      const s = bellStats(b);
      if (!s) return ['In ruins: rebuild it to ring it', `Ring the Bell: Bitcoin Mines and Shake Collectors make ${CONFIG.bell.levels[0].ringBoost}x for ${CONFIG.bell.levels[0].ringSeconds} s`];
      const left = !preview && isBellRinging(this.gs) ? ` · ringing, ${Math.ceil(this.gs.bell.boostT)} s left` : '';
      return [`Ring the Bell once between waves: mines and Shake Collectors make ${s.boost}x for ${s.seconds} s${left}`,
        `In a wave: every ${s.every} s an enemy is within ${s.radius} tiles, it pushes them back ${s.push} tile${s.push === 1 ? '' : 's'}`];
    }
    if (b.type === 'dj') {
      // (v0.18: its range, gnome boost and Drop the Beat numbers are bars)
      return [`Hype ${Math.floor(b.hype || 0)} / ${hypeNeeded(b)}. When full, Drop the Beat on the hotbar`];
    }
    if (b.type === 'fuelStation') {
      const names = (lvl) => SPELL_KINDS.filter((k) => spellConfig(k).level === lvl).map((k) => spellFullName(k));
      const open = SPELL_KINDS.filter((k) => spellConfig(k).level <= b.level).map((k) => spellConfig(k).name);
      const next = b.level < maxLevel('fuelStation') ? names(b.level + 1) : [];
      const all = open.length >= SPELL_KINDS.length;
      return [all ? 'Every spell unlocked' : open.length > 3 ? `Brews ${open.length} of ${SPELL_KINDS.length} spells` : `Brews ${open.join(', ')}`,
        `Spell slots: ${spellSlots(this.gs)} · ${brewedSpells(this.gs).length} brewed`,
        ...(next.length ? [`Level ${b.level + 1} adds ${next.join(' and ')}`] : [])];
    }
    if (b.type === 'rvlab') {
      // v0.18: odd levels open perk tiers (tier T at level 2T - 1). v0.24: Mastery tiers follow the Village Hall.
      const n = b.level + 1, next = b.level < maxLevel('rvlab') ? levelStats('rvlab', n) : null;
      // v0.24.1: Levels 1-5 open perk tiers, Levels 6-10 Mastery tiers.
      const tiers = labMaxTier(b.level), mast = masteryTiersAtLab(b.level);
      const opens = labMaxTier(n) > tiers ? `perk tier ${labMaxTier(n)}` : masteryTiersAtLab(n) > mast ? `Mastery tier ${masteryTiersAtLab(n)}` : '';
      return [`Researches ${tiers > 1 ? `perk tiers 1-${tiers}` : 'perk tier 1'}${mast ? `, Mastery ${mast > 1 ? `1-${mast}` : '1'}` : ''}`,
        next ? `Level ${n}${opens ? ` opens ${opens} and` : ''} needs Village Hall ${next.townHall}` : 'Every tier unlocked'];
    }
    if (b.type === 'townHall') {
      const rate = Math.round(hallIncomeRate(b.level, b) * 10) / 10;
      const next = nextWaveInfo(this.gs);
      // What the next upgrade lets the village build (more of each type it raises the cap of).
      const adds = b.level >= 1 ? hallUnlocks(b.level + 1) : [];
      // (v0.18: capacities first, "+11 Defense Capacity", then each type it opens and every other cap it raises)
      const addText = (u) => (u.capacity ? `+${u.add} ${CAPACITY_NAMES[u.capacity]}` : u.isNew ? `New: ${buildingName(u.type)}`
        : u.type === 'wall' ? `${u.add} walls` : `${u.add > 1 ? `${u.add} ` : ''}${buildingName(u.type)}`);
      const nextText = adds.length ? [`Level ${b.level + 1} adds: ${adds.map(addText).join(', ')}`] : [];
      // (v0.14: and a trickle of Shakes, a minute's worth, plus its own Shake store)
      const shakes = Math.round(hallShakeRate(b.level, b) * 600) / 10;
      const own = rate > 0 ? [`Makes ${rate} Bitcoin / s and ${shakes} Shakes / min · holds ${formatGold(hallShakeCapacity(b.level))} Shakes`] : [];
      return [`Next attack: wave ${next.number}${next.specialInfo ? ` (${next.specialInfo.name})` : ''}`, ...own, ...nextText];
    }
    return [];
  }

  /** A hero's state as a tag for the Stats tab: Ready, Asleep 1:20, Knocked out... (v0.20) */
  heroStatusTag(b) {
    const h = heroOfAltar(this.gs, b);
    if (!h) return null;
    const clock = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
    if (b.destroyed || h.status === 'down') return { text: 'Knocked out', ink: COLORS.inkBad };
    if (h.status === 'asleep') return { text: `Asleep ${clock(h.sleepT)}`, ink: COLORS.inkDim };
    if (h.status === 'waking') return { text: 'Waking up', ink: COLORS.inkDim };
    if (h.resting) return { text: 'Resting for the night', ink: COLORS.inkDim };
    if (h.overheatT > 0) return { text: 'Overheated', ink: COLORS.inkBad };
    return { text: 'Ready', ink: COLORS.inkGood };
  }

  /**
   * v0.20 (Brady): the Stats tab past its standard bars. Every number that fills up or has a top (Bitcoin inside, gnome
   * workers, Hype, a blind spot out of the range, a hero's guard range and charges out of the top level's) is a bar
   * too: { label, icon, value, of | max, unit }. What a building is or does goes in short tags ({ text, ink }), and a
   * sentence too long for a tag in `lines`. Nothing here repeats the standard bars or the Info tab.
   */
  statExtras(b) {
    const bars = [], tags = [], lines = [];
    const V = CONFIG.villagers;
    const tiles = (n) => `${n} tile${n === 1 ? '' : 's'}`;
    const pct = (f) => Math.round(f * 1000) / 10; // 0.025 -> 2.5
    const atTop = (fn) => fn({ ...b, level: maxLevel(b.type) });
    const gnomeBar = () => {
      const crew = (this.gs._gnomes ? [...this.gs._gnomes.values()] : []).filter((g) => g.task === 'mine' && g.targetId === b.id);
      const extra = crew.reduce((sum, g) => sum + gnomeStats(g.level).mine, 0);
      bars.push({ label: 'Gnome workers', icon: 'gnomes', value: crew.length, of: V.maxPerMine, suffix: extra ? `  +${pct(extra)}%` : '' });
    };
    if (b.type === 'ra') {
      const stages = CONFIG.defenses.ra.stages;
      tags.push({ text: 'Ground & air' }, { text: 'Locks onto the toughest' }, { text: `Heats up to x${stages[stages.length - 1].mult}` });
    } else if (b.type === 'mousetrap') {
      tags.push({ text: 'Hidden' }, { text: 'Ground only' }, { text: 'Once a wave' },
        b.sprung ? { text: 'Sprung until the wave ends', ink: COLORS.inkDim } : { text: 'Set', ink: COLORS.inkGood });
    } else if (b.type === 'flock') {
      const fz = mergedConfigOf(b)?.zap;
      if (fz) tags.push({ text: `Zaps ${fz.targets} enemies a second` }, { text: 'Marks enemies' }, { text: 'Reveals invisible' });
      else tags.push({ text: 'Never attacks' }, { text: 'Marks ground & air' }, { text: 'Reveals invisible' }, { text: 'Strongest bonus applies' });
    } else if (isDefense(b.type)) {
      const cfg = typeConfig(b.type);
      tags.push({ text: cfg.hitsGround && cfg.hitsAir ? 'Ground & air' : cfg.hitsAir ? 'Air only' : 'Ground only' });
      tags.push({ text: cfg.splashRadius ? `Splash ${tiles(cfg.splashRadius)}` : 'Single target' });
      const minRange = Math.round(towerMinRange(b) * 100) / 100;
      if (minRange) bars.push({ label: 'Blind spot', icon: 'range', value: minRange, max: towerRange(b), unit: ' tiles' });
      if (cfg.volley) tags.push({ text: `${volleyStats(b).balls}-ball volley` });
      if (cfg.pool) {
        tags.push({ text: `Pink pool ${tiles(cfg.pool.radius * 2)} wide, ${cfg.pool.duration} s` });
        bars.push({ label: 'Pool slow', icon: 'slow', value: Math.round(cfg.pool.slow * 100), max: 100, unit: '%' });
      }
      if (cfg.chill) tags.push({ text: `Chills ${cfg.chill.seconds} s, bosses half` });
      if (cfg.lightShot && !abilityFx(b).noLightShot) bars.push({ label: 'Light balls on huge enemies', icon: 'damage', value: Math.round(cfg.lightShot.mult * 100), max: 100, unit: '%' });
    } else if (b.type === 'house') {
      // (its gnomes' mining and repair speeds are standard bars)
      tags.push({ text: `Gnome level ${gnomeTier(b.level)}` }, { text: `Up to ${V.maxPerMine} on each Mine or Shake Collector` });
    } else if (b.type === 'mine') {
      bars.push({ label: 'Bitcoin inside', icon: 'gold_capacity', value: Math.floor(b.stock || 0), of: Math.round(mineStockCap(b)), fmt: formatGold });
      gnomeBar();
    } else if (b.type === 'shakeCollector') {
      bars.push({ label: 'Shakes inside', icon: 'shake_capacity', value: Math.floor(b.stock || 0), of: collectorStockCap(b), fmt: formatGold });
      gnomeBar();
    } else if (b.type === 'shakeStorage') {
      const cap = rpCap(this.gs), have = Math.floor(this.gs.researchPoints || 0);
      bars.push({ label: 'Your Shakes', icon: 'shake', value: have, of: cap, fmt: formatGold });
      if (have > cap) tags.push({ text: 'Over the cap: spend some first', ink: COLORS.inkBad });
    } else if (b.type === 'wall') {
      tags.push({ text: CONFIG.walls.segmentLength > 1 ? `Segment of ${tiles(CONFIG.walls.segmentLength)}` : 'Joins every wall it touches' });
    } else if (HERO_TYPES.includes(b.type)) {
      const status = this.heroStatusTag(b);
      if (status) tags.push(status);
      const st = heroStatsFor(b), top = atTop(heroStatsFor);
      if (b.type === 'caseoAltar') tags.push({ text: `Minigun ${st.minRate}-${st.maxRate} shots a second` });
      if (st.guardRange) bars.push({ label: 'Guard range', icon: 'range', value: st.guardRange, max: top.guardRange, unit: ' tiles' });
      if (st.auraRadius) bars.push({ label: 'Aura radius', icon: 'range', value: st.auraRadius, max: top.auraRadius, unit: ' tiles' });
      const charge = [['feastCharges', 'Brisket Feast'], ['encoreCharges', 'Encore Cloak'], ['zeroGCharges', 'Zero-G'], ['aegisCharges', 'Arcane Aegis']].find(([k]) => st[k] != null);
      if (charge) bars.push({ label: `${charge[1]} a wave`, value: st[charge[0]], max: top[charge[0]] });
    } else if (b.type === 'bell') {
      const s = bellStats(b);
      if (!s) tags.push({ text: 'In ruins: rebuild it to ring it', ink: COLORS.inkBad });
      else {
        if (isBellRinging(this.gs)) bars.push({ label: 'Ringing', icon: 'time', value: Math.ceil(this.gs.bell.boostT), of: s.seconds, unit: ' s' });
        tags.push({ text: 'Ring once between waves' }, { text: `Pushes enemies back ${tiles(s.push)}` });
      }
    } else if (b.type === 'dj') {
      bars.push({ label: 'Hype', icon: 'speed', value: Math.floor(b.hype || 0), of: hypeNeeded(b) });
      tags.push({ text: 'When full, Drop the Beat on the hotbar' });
    } else if (b.type === 'fuelStation') {
      bars.push({ label: 'Spells brewed', icon: 'spells', value: brewedSpells(this.gs).length, of: spellSlots(this.gs) });
      const open = SPELL_KINDS.filter((k) => spellConfig(k).level <= b.level).map((k) => spellConfig(k).name);
      const next = b.level < maxLevel('fuelStation') ? SPELL_KINDS.filter((k) => spellConfig(k).level === b.level + 1).map((k) => spellConfig(k).name) : [];
      if (open.length >= SPELL_KINDS.length) tags.push({ text: 'Every spell unlocked', ink: COLORS.inkGood });
      else lines.push(`Brews ${open.join(', ')}`);
      if (next.length) tags.push({ text: `Level ${b.level + 1} adds ${next.join(' and ')}` });
    } else if (b.type === 'rvlab') {
      const n = b.level + 1, next = b.level < maxLevel('rvlab') ? levelStats('rvlab', n) : null;
      if (next) tags.push({ text: `Level ${n} needs Village Hall ${next.townHall}` });
      else tags.push({ text: 'Every tier unlocked', ink: COLORS.inkGood });
    } else if (b.type === 'townHall') {
      const next = nextWaveInfo(this.gs);
      tags.push({ text: `Next attack: wave ${next.number}${next.specialInfo ? `, ${next.specialInfo.name}` : ''}` });
      const adds = b.level >= 1 ? hallUnlocks(b.level + 1) : [];
      const addText = (u) => (u.capacity ? `+${u.add} ${CAPACITY_NAMES[u.capacity]}` : u.isNew ? `New: ${buildingName(u.type)}`
        : u.type === 'wall' ? `${u.add} walls` : `${u.add > 1 ? `${u.add} ` : ''}${buildingName(u.type)}`);
      if (adds.length) lines.push(`Level ${b.level + 1} adds ${adds.map(addText).join(', ')}`);
    }
    return { bars, tags, lines };
  }

  /** Info / Stats tabs, plus Hero for a hero's altar (the Brisket King's, the Hatsune Queen's: three narrower tabs then). */
  layoutInfoTabs(b) {
    const hero = HERO_TYPES.includes(b.type);
    if (!hero && this.infoTab === 'hero') this.infoTab = 'info';
    const keys = hero ? ['info', 'stats', 'hero'] : ['info', 'stats'];
    const battle = hasBattleStats(b.type); // v0.19: every defense
    this.infoTabs.battle.setVisible(battle);
    if (battle) keys.push('battle');
    else if (this.infoTab === 'battle') this.infoTab = 'info';
    const drive = !!overdriveOffer(this.gs, b);
    this.infoTabs.overdrive.setVisible(drive);
    if (drive) keys.push('overdrive');
    else if (this.infoTab === 'overdrive') this.infoTab = 'info';
    const gap = 6, w = (INFO_COL_W - gap * (keys.length - 1)) / keys.length;
    this.infoTabs.hero.setVisible(hero);
    keys.forEach((k, i) => {
      const t = this.infoTabs[k];
      if (t.btnW !== w) t.resize(w);
      t.setPosition(INFO_COL + w / 2 + i * (w + gap), INFO_TABS_Y);
    });
  }

  /**
   * The Hero tab: the Brisket King's level, then (like the Stats tab and the Gnome Worker card) his stats as rows,
   * value on the right with the next altar level's gain in green: what he's doing (ready, asleep with the time
   * left, waking up), health (now / max), damage, attack speed, guard range. Under the picture, across the panel,
   * his ability's card (drawFeastCard). Returns the y below.
   */
  drawHeroInfo(box, b, y) {
    if (b.type === 'mageAltar') return this.drawMageInfo(box, b, y);
    if (b.type === 'caseoAltar') return this.drawCaseoInfo(box, b, y);
    const queen = b.type === 'queenAltar';
    const st = heroStatsFor(b), h = heroOfAltar(this.gs, b);
    const nxt = b.level < maxLevel(b.type) ? heroStatsFor({ ...b, level: b.level + 1 }) : null;
    const name = this.add.text(INFO_COL, y, `${typeConfig(b.type).heroName}`, textStyle(19));
    box.add(name);
    box.add(this.add.text(name.x + name.width + 8, y + 4, `Lv ${b.level}`, textStyle(15, COLORS.textGold)));
    y += 32;
    const fmt = (n) => formatGold(Math.round(n));
    const left = h ? Math.ceil(h.sleepT) : 0;
    const status = !h ? '-' : h.status === 'down' ? 'Knocked out' : h.status === 'asleep' ? `Asleep · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
      : h.status === 'waking' ? 'Waking up' : h.resting ? 'Asleep for the night · wakes for a raid' : h.cloakT > 0 ? `Hidden (Encore) · ${Math.ceil(h.cloakT)} s` : 'Ready';
    const perSec = Math.round((1 / st.attackInterval) * 100) / 100;
    const rows = [
      ['Status', status, '', h && (h.status === 'asleep' || h.status === 'down') ? COLORS.inkBad : COLORS.inkGood],
      ['Health', `${fmt(h ? Math.max(0, h.hp) : st.maxHp)} / ${fmt(st.maxHp)}`, nxt ? `+${fmt(nxt.maxHp - st.maxHp)}` : ''],
      ['Damage', `${fmt(st.damage)} per ${queen ? 'bolt' : 'hit'}`, nxt ? `+${fmt(nxt.damage - st.damage)}` : ''],
      ['Attack speed', queen ? `${perSec} bolts / s` : `${perSec} ${Math.abs(1 / st.attackInterval - 1) < 0.005 ? 'hit' : 'hits'} / s`, ''],
      ...(queen ? [['Range', `${st.attackRange} tiles`, '']] : []),
      ['Guard range', `${st.guardRange} tiles`, nxt && nxt.guardRange > st.guardRange ? `+${nxt.guardRange - st.guardRange}` : ''],
      ...(queen ? [['Targets', 'Ground & air', '']] : [])
    ];
    const g = this.add.graphics();
    box.add(g);
    y = this.drawHeroRows(box, g, b, y, rows, { current: h ? Math.max(0, h.hp) : st.maxHp, value: st.maxHp, next: nxt ? nxt.maxHp : null });
    // The ability, under the picture, across the panel.
    y = queen ? this.drawEncoreCard(box, st, Math.max(y + 4, INFO_PIC_Y + PIC.h + 12)) : this.drawFeastCard(box, st, Math.max(y + 4, INFO_PIC_Y + PIC.h + 12));
    drawHeroAbilityProgress(this, box, g, b, PIC.x, y + 5, INFO_W - PIC.x * 2, queen ? ENCORE_COLOR : COLORS.button);
    y += 36;
    if (!queen) y = this.drawPoundCard(box, y); // v0.19: his second ability
    return this.heroTip(box, y, queen ? 'She naps after a wave to heal. Knocked out in a raid, she stays down until it ends.'
      : 'He naps after a wave to heal. Knocked out in a raid, he stays down until it ends.');
  }

  /** The grey tip that closes a Hero tab, centered across the panel; left out when the panel is tight. Returns the y below. */
  heroTip(box, y, text) {
    if (this.infoTight && !this.infoTight.heroTip) return y + 4;
    const tip = this.add.text(INFO_W / 2, y + 8, text,
      bodyStyle(13, COLORS.inkDim, { align: 'center', wordWrap: { width: INFO_W - PIC.x * 2 - 16 } })).setOrigin(0.5, 0);
    box.add(tip);
    return tip.y + tip.height + 10;
  }

  /**
   * A hero's rows on the Hero tab in the upgrade window's look (v0.15.4): the status as a fact row, the hero's health as
   * the window's stat bar (live: what's lost darker; the next level's gain lighter), then the other rows as fact rows
   * (drawFacts: label, value, the next level's gain in green). rows: [[label, value, gain, ink]] with 'Status' first;
   * its 'Health' row becomes the bar. Returns the y below.
   */
  drawHeroRows(box, g, b, y, rows, health) {
    const t = panelTarget(box), opts = { x: INFO_COL, width: INFO_COL_W, ...INFO_FACTS, rowH: 20 }; // (a little tighter: the Hero tab is the tallest panel)
    const facts = (list) => list.map(([label, value, gain, ink]) => ({ label, value, gain, ink }));
    y = drawFacts(this, t, g, facts(rows.slice(0, 1)), y, opts);
    const top = heroStatsFor({ ...b, level: maxLevel(b.type) }).maxHp;
    const bar = { label: 'Health', icon: 'hp', value: health.value, current: health.current, next: health.next, max: top, fmt: (n) => formatGold(Math.round(n)) };
    y = drawStatBars(this, t, g, [bar], { y: y + 5, x: INFO_COL, width: INFO_COL_W, ...INFO_BARS }) - INFO_BARS.step + 30 + 3;
    return drawFacts(this, t, g, facts(rows.slice(1).filter(([label]) => label !== 'Health')), y, opts);
  }

  /**
   * Brisket Feast's card on the Hero tab, in the Gnome Worker card's recessed tray: its hotbar icon (the gold
   * crown) in a gold slot like the hotbar's, its name, how many per wave (left in a wave), and what it does.
   * Returns the y below.
   */
  drawFeastCard(box, st, y) {
    const F = CONFIG.altar.hero.feast, h = this.gs.hero;
    const x = PIC.x, w = INFO_W - PIC.x * 2, slot = 64;
    const tx = x + 10 + slot + 12, tw = x + w - 12 - tx;
    const title = this.add.text(tx, y + 10, 'Brisket Feast', textStyle(19));
    const kind = this.add.text(title.x + title.width + 8, y + 14, 'Ability', textStyle(14, COLORS.textGold));
    const used = h && isWaveActive(this.gs) ? h.feastsUsed : 0;
    const charges = this.add.text(x + w - 12, y + 12, isWaveActive(this.gs) ? `${Math.max(0, st.feastCharges - used)} / ${st.feastCharges} left` : `${st.feastCharges}x per wave`,
      textStyle(16, COLORS.textGold)).setOrigin(1, 0);
    const text = this.add.text(tx, y + 40, `Heals him ${st.feastHealPct}%, then he rages for ${F.boostSeconds} s with +${F.damagePct}% damage and +${F.speedPct}% speed, and stuns enemies around him. Use it from the hotbar in a wave.`,
      bodyStyle(13, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 2 }));
    const hgt = Math.max(slot + 16, text.height + 50);
    // Recessed tray, then the gold icon slot centered on its left.
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, hgt, 12);
    g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, hgt - 5, 11);
    const sy = y + (hgt - slot) / 2;
    drawGlossy(g, x + 10, sy, slot, slot, 0xf2b632, { radius: 12, lip: 4 });
    box.add(g);
    if (this.textures.exists(TEX.feastReady)) box.add(fitIcon(this.add.image(x + 10 + slot / 2, sy + slot / 2 - 2, TEX.feastReady), slot - 16));
    else box.add(this.add.text(x + 10 + slot / 2, sy + slot / 2 - 2, 'FEAST', textStyle(13)).setOrigin(0.5));
    box.add([title, kind, charges, text]);
    return y + hgt;
  }

  /**
   * v0.19: Ground Pound's card under Brisket Feast's, smaller: its icon in an orange slot, how full its meter is (in a
   * wave) and what it does. Returns the y below.
   */
  drawPoundCard(box, y) {
    const P = CONFIG.altar.hero.pound;
    const x = PIC.x, w = INFO_W - PIC.x * 2, slot = 48;
    const tx = x + 10 + slot + 12, tw = x + w - 12 - tx;
    const title = this.add.text(tx, y + 8, 'Ground Pound', textStyle(17));
    const kind = this.add.text(title.x + title.width + 8, y + 11, 'Charged', textStyle(13, COLORS.textGold));
    const fill = Math.round(poundFill(this.gs) * 100);
    const meter = this.add.text(x + w - 12, y + 10, isWaveActive(this.gs) ? (fill >= 100 ? 'Ready!' : `${fill}%`) : 'Fills in a wave', textStyle(14, COLORS.textGold)).setOrigin(1, 0);
    const text = this.add.text(tx, y + 32, `His hits fill it. Full, he stomps every ground enemy within ${P.radius} tiles for ${P.damageMult}x his damage, stuns them ${P.stunSeconds} s and throws them back.`,
      bodyStyle(13, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 2 }));
    const hgt = Math.max(slot + 12, text.height + 40);
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, hgt, 12);
    g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, hgt - 5, 11);
    const sy = y + (hgt - slot) / 2;
    drawGlossy(g, x + 10, sy, slot, slot, POUND_COLOR, { radius: 10, lip: 3 });
    box.add(g);
    box.add(fitIcon(this.add.image(x + 10 + slot / 2, sy + slot / 2 - 2, ensurePoundTexture(this)), slot - 10));
    box.add([title, kind, meter, text]);
    return y + hgt + 6;
  }

  /**
   * Encore Cloak's card on the Hatsune Queen's Hero tab, like Brisket Feast's: its icon in a teal slot, how many per
   * wave (left in a wave), and what it does. Returns the y below.
   */
  drawEncoreCard(box, st, y) {
    const E = CONFIG.queenAltar.hero.encore, h = this.gs.queen;
    const x = PIC.x, w = INFO_W - PIC.x * 2, slot = 64;
    const tx = x + 10 + slot + 12, tw = x + w - 12 - tx;
    const title = this.add.text(tx, y + 10, 'Encore Cloak', textStyle(19));
    const kind = this.add.text(title.x + title.width + 8, y + 14, 'Ability', textStyle(14, COLORS.textGold));
    const used = h && isWaveActive(this.gs) ? h.encoresUsed : 0;
    const charges = this.add.text(x + w - 12, y + 12, isWaveActive(this.gs) ? `${Math.max(0, st.encoreCharges - used)} / ${st.encoreCharges} left` : `${st.encoreCharges}x per wave`,
      textStyle(16, COLORS.textGold)).setOrigin(1, 0);
    const text = this.add.text(tx, y + 40, `She vanishes for ${st.encoreSeconds} s: enemies lose track of her, her bolts deal +${E.damagePct}% damage and pierce ${E.pierce} enemies, and she heals ${E.healPct}%. In a wave, ${IS_TOUCH ? 'tap its hotbar slot' : 'use its hotbar slot or the G key'}.`,
      bodyStyle(13, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 2 }));
    const hgt = Math.max(slot + 16, text.height + 50);
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, hgt, 12);
    g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, hgt - 5, 11);
    const sy = y + (hgt - slot) / 2;
    drawGlossy(g, x + 10, sy, slot, slot, ENCORE_COLOR, { radius: 12, lip: 4 });
    box.add(g);
    box.add(fitIcon(this.add.image(x + 10 + slot / 2, sy + slot / 2 - 2, ensureEncoreTextures(this)), slot - 14));
    box.add([title, kind, charges, text]);
    return y + hgt;
  }

  /**
   * The Locklair Mage's Hero tab (v0.12): like the others' (status, health, damage, attack speed, range, targets) plus
   * his Sanctuary Aura, then Arcane Aegis's card. His health is his building's. Returns the y below.
   */
  drawMageInfo(box, b, y) {
    const st = heroStatsFor(b), h = this.gs.mage;
    const nxt = b.level < maxLevel(b.type) ? heroStatsFor({ ...b, level: b.level + 1 }) : null;
    const name = this.add.text(INFO_COL, y, `${typeConfig(b.type).heroName}`, textStyle(19));
    box.add(name);
    box.add(this.add.text(name.x + name.width + 8, y + 4, `Lv ${b.level}`, textStyle(15, COLORS.textGold)));
    y += 32;
    const fmt = (n) => formatGold(Math.round(n));
    const left = h ? Math.ceil(h.sleepT) : 0;
    const down = b.destroyed || (h && h.status === 'down');
    const status = !h ? '-' : down ? 'Knocked out' : h.status === 'asleep' ? `Asleep · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
      : h.status === 'waking' ? 'Waking up' : h.resting ? 'Asleep for the night · wakes for a raid' : h.aegisT > 0 ? `Arcane Aegis · ${Math.ceil(h.aegisT)} s` : 'Ready';
    const perSec = Math.round((1 / st.attackInterval) * 100) / 100;
    const rows = [
      ['Status', status, '', h && (down || h.status === 'asleep') ? COLORS.inkBad : COLORS.inkGood],
      ['Health', `${fmt(b.destroyed ? 0 : b.hp)} / ${fmt(st.maxHp)}`, nxt ? `+${fmt(nxt.maxHp - st.maxHp)}` : ''],
      ['Damage', `${fmt(st.damage)} per zap`, nxt ? `+${fmt(nxt.damage - st.damage)}` : ''],
      ['Attack speed', `${perSec} zaps / s`, ''],
      ['Range', `${st.attackRange} tiles · ground & air`, ''],
      ['Sanctuary Aura', `${fmt(st.heal)} HP/s · ${st.auraRadius} tiles`, nxt ? `+${fmt(nxt.heal - st.heal)}` : '']
    ];
    const g = this.add.graphics();
    box.add(g);
    y = this.drawHeroRows(box, g, b, y, rows, { current: b.destroyed ? 0 : b.hp, value: st.maxHp, next: nxt ? nxt.maxHp : null });
    y = this.drawAegisCard(box, st, Math.max(y + 4, INFO_PIC_Y + PIC.h + 12));
    drawHeroAbilityProgress(this, box, g, b, PIC.x, y + 5, INFO_W - PIC.x * 2, AEGIS_COLOR);
    y += 36;
    return this.heroTip(box, y, 'He never leaves his pedestal. Sanctuary Aura heals the buildings and heroes around him in a raid. He naps after every raid; destroyed in one, he stays knocked out until it ends.');
  }

  /**
   * Captain Case-O's Hero tab (v0.18): like the Queen's (status, health, damage, range, targets) plus his minigun's
   * spin-up and heat, then Zero-G's card. Returns the y below.
   */
  drawCaseoInfo(box, b, y) {
    const st = heroStatsFor(b), h = this.gs.caseo;
    const nxt = b.level < maxLevel(b.type) ? heroStatsFor({ ...b, level: b.level + 1 }) : null;
    const name = this.add.text(INFO_COL, y, `${typeConfig(b.type).heroName}`, textStyle(19));
    box.add(name);
    box.add(this.add.text(name.x + name.width + 8, y + 4, `Lv ${b.level}`, textStyle(15, COLORS.textGold)));
    y += 32;
    const fmt = (n) => formatGold(Math.round(n));
    const one = (n) => Math.round(n * 10) / 10;
    const left = h ? Math.ceil(h.sleepT) : 0;
    const status = !h ? '-' : h.status === 'down' ? 'Knocked out' : h.status === 'asleep' ? `Asleep · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
      : h.status === 'waking' ? 'Waking up' : h.resting ? 'Asleep for the night · wakes for a raid' : h.overheatT > 0 ? `Overheated · ${Math.ceil(h.overheatT)} s` : 'Ready';
    const shots = Math.ceil(st.heatMax / st.heatPerShot);
    const rows = [
      ['Status', status, '', h && (h.status === 'asleep' || h.status === 'down' || h.overheatT > 0) ? COLORS.inkBad : COLORS.inkGood],
      ['Health', `${fmt(h ? Math.max(0, h.hp) : st.maxHp)} / ${fmt(st.maxHp)}`, nxt ? `+${fmt(nxt.maxHp - st.maxHp)}` : ''],
      ['Damage', `${fmt(st.damage)} per bullet`, nxt ? `+${fmt(nxt.damage - st.damage)}` : ''],
      ['Fire rate', `${st.minRate} to ${st.maxRate} / s · spins up in ${one(st.spinUpSeconds)} s`, ''],
      ['Heat', `overheats after ${shots} shots · ${one(st.overheatSeconds)} s`, ''],
      ['Range', `${st.attackRange} tiles · ground & air`, ''],
      ['Guard range', `${st.guardRange} tiles`, '']
    ];
    const g = this.add.graphics();
    box.add(g);
    y = this.drawHeroRows(box, g, b, y, rows, { current: h ? Math.max(0, h.hp) : st.maxHp, value: st.maxHp, next: nxt ? nxt.maxHp : null });
    y = this.drawZeroGCard(box, st, Math.max(y + 4, INFO_PIC_Y + PIC.h + 12));
    drawHeroAbilityProgress(this, box, g, b, PIC.x, y + 5, INFO_W - PIC.x * 2, EFFECT_COLORS.zeroG);
    y += 36;
    return this.heroTip(box, y, 'His minigun fires faster the longer it spins, but overheats if it never stops. He naps after a wave to heal; knocked out in a raid, he stays down until it ends.');
  }

  /** Zero-G's card on Captain Case-O's Hero tab, like Encore Cloak's. Returns the y below. */
  drawZeroGCard(box, st, y) {
    const Z = CONFIG.caseoAltar.hero.zeroG, h = this.gs.caseo;
    const x = PIC.x, w = INFO_W - PIC.x * 2, slot = 64;
    const tx = x + 10 + slot + 12, tw = x + w - 12 - tx;
    const title = this.add.text(tx, y + 10, 'Zero-G', textStyle(19));
    const kind = this.add.text(title.x + title.width + 8, y + 14, 'Ability', textStyle(14, COLORS.textGold));
    const used = h && isWaveActive(this.gs) ? h.zeroGUsed : 0;
    const charges = this.add.text(x + w - 12, y + 12, isWaveActive(this.gs) ? `${Math.max(0, st.zeroGCharges - used)} / ${st.zeroGCharges} left` : `${st.zeroGCharges}x per wave`,
      textStyle(16, COLORS.textGold)).setOrigin(1, 0);
    const secs = Math.round(st.zeroGSeconds * 100) / 100;
    const text = this.add.text(tx, y + 40, `Enemies within ${st.zeroGRadius} tiles float for ${secs} s: they can't move or attack and take +${Z.vulnPct}% damage. Bosses are slowed ${Z.bossSlowPct}% instead. It also cools his minigun. In a wave, ${IS_TOUCH ? 'tap its hotbar slot' : 'use its hotbar slot or the J key'}.`,
      bodyStyle(13, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 2 }));
    const hgt = Math.max(slot + 16, text.height + 50);
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, hgt, 12);
    g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, hgt - 5, 11);
    const sy = y + (hgt - slot) / 2;
    drawGlossy(g, x + 10, sy, slot, slot, EFFECT_COLORS.zeroG, { radius: 12, lip: 4 });
    box.add(g);
    if (this.textures.exists(TEX.zeroGReady)) box.add(fitIcon(this.add.image(x + 10 + slot / 2, sy + slot / 2 - 2, TEX.zeroGReady), slot - 14));
    else box.add(this.add.text(x + 10 + slot / 2, sy + slot / 2 - 2, 'ZERO-G', textStyle(12)).setOrigin(0.5));
    box.add([title, kind, charges, text]);
    return y + hgt;
  }

  /** Arcane Aegis's card on the Locklair Mage's Hero tab, like Encore Cloak's. Returns the y below. */
  drawAegisCard(box, st, y) {
    const h = this.gs.mage;
    const x = PIC.x, w = INFO_W - PIC.x * 2, slot = 64;
    const tx = x + 10 + slot + 12, tw = x + w - 12 - tx;
    const title = this.add.text(tx, y + 10, 'Arcane Aegis', textStyle(19));
    const kind = this.add.text(title.x + title.width + 8, y + 14, 'Ability', textStyle(14, COLORS.textGold));
    const used = h && isWaveActive(this.gs) ? h.aegisUsed : 0;
    const charges = this.add.text(x + w - 12, y + 12, isWaveActive(this.gs) ? `${Math.max(0, st.aegisCharges - used)} / ${st.aegisCharges} left` : `${st.aegisCharges}x per wave`,
      textStyle(16, COLORS.textGold)).setOrigin(1, 0);
    const text = this.add.text(tx, y + 40, `Every building within ${st.auraRadius} tiles of him, his own too, can't be damaged for ${st.aegisSeconds} s. In a wave, ${IS_TOUCH ? 'tap its hotbar slot' : 'use its hotbar slot or the H key'}.`,
      bodyStyle(13, COLORS.ink, { wordWrap: { width: tw }, lineSpacing: 2 }));
    const hgt = Math.max(slot + 16, text.height + 50);
    const g = this.add.graphics();
    g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, hgt, 12);
    g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, hgt - 5, 11);
    const sy = y + (hgt - slot) / 2;
    drawGlossy(g, x + 10, sy, slot, slot, AEGIS_COLOR, { radius: 12, lip: 4 });
    box.add(g);
    box.add(fitIcon(this.add.image(x + 10 + slot / 2, sy + slot / 2 - 2, ensureAegisTexture(this)), slot - 14));
    box.add([title, kind, charges, text]);
    return y + hgt;
  }

  /** A merged defense's ability: its gold ability box and "Name: what it does" (Info and Stats tabs). Returns the y below it. */
  drawMergeAbility(box, merge, y) {
    const S = 56; // the ability box (MergeIcons.js), like a hero ability slot
    const icon = abilityIcon(this, merge.abilityIcon, INFO_COL + S / 2, y + S / 2, S);
    const t = this.add.text(INFO_COL + S + 10, y, `${merge.ability}: ${merge.abilityShort}`, bodyStyle(14, '#8a5a00', { fontStyle: 'bold', wordWrap: { width: INFO_COL_W - S - 10 } }));
    t.setY(y + Math.max(0, S / 2 - t.height / 2));
    box.add([icon, t]);
    return y + Math.max(S + 4, t.height + 6) + 6;
  }

  /** Draw the Info, Stats or Hero tab body starting at y (`tight`: an INFO_TIGHT step); returns the y below it. */
  drawInfoContent(b, y, tight = 0) {
    const T = INFO_TIGHT[tight];
    this.infoTight = T; // (the hero tabs read heroTip)
    const box = this.infoContent;
    box.removeAll(true);
    if (this.infoTab === 'overdrive') return drawOverdriveSummary(this, box, this.gs, b, INFO_COL, y, INFO_COL_W, () => this.openOverdrive(b.type));
    if (this.infoTab === 'hero' && HERO_TYPES.includes(b.type)) return this.drawHeroInfo(box, b, y);
    if (this.infoTab === 'battle' && hasBattleStats(b.type)) return this.drawBattleInfo(box, b, y);
    if (this.infoTab === 'info') {
      // A merged defense: its ability under the description.
      const mergeInfo = mergedConfigOf(b);
      const desc = (mergeInfo && mergeInfo.description) || BUILDING_DESCRIPTIONS[b.type] || ''; // (a merged one may have its own)
      const t = this.add.text(INFO_COL, y, desc, bodyStyle(15, COLORS.ink, { wordWrap: { width: INFO_COL_W }, lineSpacing: 3 }));
      // Keep the panel on screen above the three-button stack: a long description steps its font down (never below 11).
      const maxH = SCREEN.h - 8 - INFO_TOP_MIN - y - (INFO_BTN_H + 6) * 3 - 20 - (mergeInfo ? 66 : 0);
      for (let size = 14; t.height > maxH && size >= 11; size--) t.setFontSize(size);
      box.add(t);
      y += t.height + 12;
      return mergeInfo ? this.drawMergeAbility(box, mergeInfo, y) : y;
    }
    y = this.drawInfoStats(box, b, y, T);
    // (A merged defense's ability is on the Info tab.) v0.24 (Brady: like the RV Lab, bigger and clearer): the perk bar,
    // a node per tier of its path with what each does here (On, Lv 7...), and a merged building's Mastery row
    // (src/objects/PerkBar.js). Its nodes shrink with the panel's room (INFO_TIGHT).
    const add = (o) => { box.add(o); return o; }, full = INFO_W - PIC.x * 2;
    if (hasAbilities(b.type)) {
      y = drawPerkBar(this, add, this.gs, b, PIC.x, y, full, { nodeD: Math.round(T.chipH * 1.35),
        onOpenLab: (mastery) => this.openAbilities(mastery), onTip: (t, tx, ty) => this.showPerkTip(t, tx, ty) });
    }
    return y;
  }

  /**
   * v0.19 (Brady): the Battle tab. Beside the picture, the target priority as four buttons (the chosen one green) and
   * what it means (traps and support towers don't aim: a line saying so); under the picture, what this defense has
   * done as fact rows: damage and enemies defeated this wave, its place among the village's defenses this wave, and
   * both in all. Redrawn every half second while it's open (update). Returns the y below.
   */
  drawBattleInfo(box, b, y) {
    const t = panelTarget(box), g = this.add.graphics();
    box.add(g);
    const aims = hasPriority(b.type);
    box.add(this.add.text(INFO_COL, y, 'Target priority', bodyStyle(14, '#2d5f9a', { fontStyle: 'bold' })));
    y += 22;
    if (aims) {
      const now = priorityOf(b), gap = 8, bw = (INFO_COL_W - gap) / 2, bh = 32;
      PRIORITIES.forEach((p, i) => {
        const x = INFO_COL + (i % 2) * (bw + gap) + bw / 2, by = y + Math.floor(i / 2) * (bh + 6) + bh / 2;
        const chip = new Button(this, x, by, bw, bh, PRIORITY_LABEL[p], () => { if (this.gs.setPriority(b.id, p)) this.refreshInfo(); },
          { fontSize: 16, radius: 9, color: p === now ? COLORS.buttonGood : COLORS.buttonDark });
        box.add(chip);
      });
      y += (bh + 6) * Math.ceil(PRIORITIES.length / 2) + 2; // two to a row, however many priorities there are
    }
    const hint = this.add.text(INFO_COL, y, aims ? PRIORITY_HINT[priorityOf(b)] : 'It doesn\u2019t aim, so it has no target priority.',
      bodyStyle(13, COLORS.inkDim, { fontStyle: 'bold', wordWrap: { width: INFO_COL_W } }));
    box.add(hint);
    y += hint.height + 10;
    const { rank, of } = waveRank(this.gs, b);
    const n = (v) => formatGold(v || 0);
    const facts = [
      { label: 'Damage this wave', value: n(b.waveDmg) },
      { label: 'Defeated this wave', value: n(b.waveKills) },
      { label: 'Damage rank this wave', value: rank ? `#${rank} of ${of}` : 'No hits yet', ink: rank === 1 ? COLORS.inkGood : undefined },
      { label: 'Damage in all', value: n(b.dmg) },
      { label: 'Defeated in all', value: n(b.kills) }
    ];
    return drawFacts(this, t, g, facts, Math.max(y, INFO_PIC_Y + PIC.h + 4), { x: PIC.x, width: INFO_W - PIC.x * 2, ...INFO_FACTS }) + 8;
  }

  /**
   * The Stats tab (v0.20, Brady: the visited-village card's look in less room, every number a bar): the standard
   * bars and the building's own (statExtras) beside the picture while they fit, the rest across the panel under it,
   * then its tags and any longer line. Returns the y below.
   */
  drawInfoStats(box, b, y, T = INFO_TIGHT[0]) {
    const t = panelTarget(box), g = this.add.graphics();
    box.add(g);
    // v0.18 (Brady): the category's standard stats, as in the Upgrade and Research windows (perkStats.js), with the
    // next level's gain lighter and the health bar live.
    const rows = infoBars(this.gs, b, { nextLevel: Math.min(b.level + 1, maxLevel(b.type)), live: true });
    const ex = this.statExtras(b);
    const shown = new Set(rows.map((r) => r.label));
    for (const r of ex.bars) if (!shown.has(r.label)) rows.push({ ...r, icon: r.icon || statIconFor(r.label, b.type) });
    const picBottom = INFO_PIC_Y + PIC.h, full = INFO_W - PIC.x * 2;
    // Beside the picture: every bar that starts above its lower edge.
    const beside = Math.max(1, rows.filter((_, k) => y + k * T.barStep < picBottom - 12).length);
    let bottom = drawStatBars(this, t, g, rows.slice(0, beside), { y, x: INFO_COL, width: INFO_COL_W, ...INFO_BARS, step: T.barStep }) - T.barStep + 30;
    y = Math.max(bottom, picBottom) + 8;
    if (rows.length > beside) {
      y = drawStatBars(this, t, g, rows.slice(beside), { y, x: PIC.x, width: full, ...INFO_BARS, step: T.barStep }) - T.barStep + 30 + 8;
    }
    const add = (o) => { box.add(o); return o; };
    if (ex.tags.length) y = drawTags(this, add, ex.tags, PIC.x, y, full, { h: T.chipH - 8, size: T.tagSize }) + 8;
    if (ex.lines.length) y = drawFacts(this, t, g, ex.lines.map((text) => ({ text })), y - 4, { x: PIC.x, width: full, ...T.notes }) + 4;
    return y;
  }

  /**
   * Selecting a building shows the compact quick bar (name, level, Upgrade / Rebuild, Info). The full
   * panel opens from its Info button.
   */
  refreshInfo() {
    // Picking the second building to merge: the panels step aside (the map and the "tap the other one" bar are the UI).
    if (this.mergePicking) { this.hideQuickBar(); this.hideInfo(); return; }
    const b = this.selectedId ? this.gs.getBuilding(this.selectedId) : null;
    if (!b || this.infoOpen) this.hideQuickBar();
    if (!b && this.selectedDecor) { this.hideInfo(); this.refreshDecorBar(this.selectedDecor); return; }
    if (!b) { this.hideInfo(); return; }
    if (!this.infoOpen) { this.hideInfo(); this.refreshQuickBar(b); return; }
    this.refreshInfoPanel();
  }

  /** Open the full info panel for the selected building. */
  openInfo() {
    if (!this.selectedId) return;
    this.infoOpen = true;
    this.refreshInfo();
  }

  // ---------- quick bar (shown when a building is selected) ----------
  buildQuickBar() {
    const c = this.add.container(0, QB.y).setDepth(400);
    this.qbBg = this.add.graphics();
    this.qbBlocker = this.add.zone(0, 0, 10, QB.h).setOrigin(0).setInteractive();
    this.qbName = this.add.text(18, QB.h / 2 - 25, '', textStyle(19));
    this.qbLevel = this.add.text(18, QB.h / 2 + 2, '', textStyle(14, COLORS.textGold));
    this.qbButtons = {
      upgrade: new Button(this, 0, QB.h / 2, QB.upgradeW, QB.btnH, 'Upgrade', () => this.onUpgrade(), { color: COLORS.buttonGood, fontSize: 17, invalidFeedback: true }),
      repair: new Button(this, 0, QB.h / 2, QB.upgradeW, QB.btnH, 'Rebuild', () => this.gs.repair(this.selectedId), { invalidFeedback: true, color: COLORS.buttonGood, fontSize: 17 }),
      abilities: new Button(this, 0, QB.h / 2, QB.abilityW, QB.btnH, 'Abilities', () => this.openAbilities(), { color: COLORS.button, fontSize: 17 }),
      research: new Button(this, 0, QB.h / 2, QB.abilityW, QB.btnH, 'Research', () => this.openResearch(), { color: COLORS.button, fontSize: 17, invalidFeedback: true }),
      brew: new Button(this, 0, QB.h / 2, QB.abilityW, QB.btnH, 'Brew', () => this.openFuelStation(), { color: 0x8e5bd6, fontSize: 17, invalidFeedback: true }),
      ring: this.makeRingButton(0, QB.h / 2, QB.abilityW, QB.btnH, 17),
      // v0.16: a selected tree or grove's Remove.
      remove: new Button(this, 0, QB.h / 2, QB.upgradeW, QB.btnH, 'Remove', () => this.onRemoveDecor(), { color: COLORS.buttonGood, fontSize: 17, invalidFeedback: true }),
      info: new Button(this, 0, QB.h / 2, QB.infoW, QB.btnH, 'Info', () => this.openInfo(), { color: COLORS.buttonBlue, fontSize: 17 }),
      // v0.18: a capacity building's Sell (between waves; it opens the confirm window).
      sell: new Button(this, 0, QB.h / 2, QB.infoW, QB.btnH, 'Sell', () => this.onSell(), { color: COLORS.buttonDanger, fontSize: 17, invalidFeedback: true }),
      merge: new Button(this, 0, QB.h / 2, QB.upgradeW, QB.btnH, 'Merge', () => this.onMerge(), { color: MERGE_COLOR, invalidFeedback: true, fontSize: 17 }),
      mergePreview: new Button(this, 0, QB.h / 2, MERGE_PREVIEW_W.qb, QB.btnH, 'Merge', null,
        { color: MERGE_COLOR, disabledColor: MERGE_PREVIEW_DIM, invalidFeedback: true, fontSize: 15, onDisabledClick: () => this.mergePreviewTip() }),
      mastery: new Button(this, 0, QB.h / 2, QB.abilityW, QB.btnH, 'Mastery', () => this.openAbilities(true), { color: MERGE_COLOR, invalidFeedback: true, fontSize: 17 })
    };
    const close = new Button(this, 0, 0, 34, 32, '', () => this.world.select(null), { color: COLORS.buttonDanger, icon: 'x', radius: 8 });
    this.qbClose = close;
    c.add([this.qbBg, this.qbBlocker, this.qbName, this.qbLevel, ...Object.values(this.qbButtons), close]);
    this.quickBar = c;
    this.hideQuickBar();
  }

  hideQuickBar() {
    if (this.quickBar) this.quickBar.setVisible(false).setY(2000);
  }

  makeCollectButton(x, y, w, h) {
    return new Button(this, x, y, w, h, 'Collect all', () => this.gs.collect(this.selectedId),
      { color: COLORS.buttonGood, fontSize: 18, invalidFeedback: true });
  }

  refreshCollectButton(button, b) {
    const status = this.gs.collectionStatus(b.id);
    if (!status) return false;
    // Greyed while it can't collect; a full storage says which one (v0.15.7). It turns back on as soon as there's room
    // (goldChanged / researchPointsChanged / buildingUpgraded refresh the panel).
    const why = status.reason === 'Storage full' ? (status.shakes ? 'Shake storage full' : 'Bitcoin storage full') : status.reason;
    button.setCosts([{ currency: status.shakes ? 'rp' : 'gold', amount: status.amount }], 'Collect all', why)
      .setEnabled(!status.reason);
    return true;
  }

  refreshQuickBar(b) {
    const gs = this.gs;
    const btn = this.qbButtons;
    const ruin = (b.type === 'townHall' || b.type === 'bell') && b.level === 0;
    this.qbName.setText(displayName(b));
    this.qbLevel.setText(`Level ${b.level} / ${maxLevel(b.type)}${b.destroyed ? '  ·  Destroyed' : ruin ? '  ·  In ruins' : b.merged ? '  ·  Merged' : ''}`);
    const shown = [];
    // A ruined building can still preview its next level while Rebuild remains available beside it.
    if (b.destroyed && b.type !== 'wall') {
      const rep = checkRepair(gs, b);
      const ok = rep.ok && tutorialAllows(gs, 'repair');
      this.refreshRepairButton(btn.repair, b, ok, rep.ok ? (ok ? '' : 'Follow the guide') : rep.reason);
      shown.push(btn.repair);
      if (this.refreshUpgradeButton(btn.upgrade, b, ruin).ok) shown.push(btn.upgrade);
    } else if (this.mergeButtonState(b).show) {
      // Max level and mergeable: Merge takes the Upgrade button's place.
      const mg = this.mergeButtonState(b);
      btn.merge.setCosts(mg.costs, mg.label, mg.sub).setEnabled(mg.ok).setAffordable(mg.afford);
      btn.merge.resize(Math.max(QB.upgradeW, Math.ceil(btn.merge.contentWidth) + 24));
      shown.push(btn.merge);
    } else {
      this.refreshUpgradeButton(btn.upgrade, b, ruin);
      btn.upgrade.resize(Math.max(QB.upgradeW, Math.ceil(btn.upgrade.contentWidth) + 24)); // "Upgrade Walls · 105,600"
      shown.push(btn.upgrade);
      // A mergeable type below its top level: a greyed Merge beside Upgrade (a tap explains).
      const pv = this.mergeButtonState(b);
      if (pv.preview) {
        btn.mergePreview.setLabel('Merge', `Needs Level ${pv.top}`).setEnabled(false);
        btn.mergePreview.resize(Math.max(MERGE_PREVIEW_W.qb, Math.ceil(Math.max(btn.mergePreview.label.width, btn.mergePreview.sub.width)) + 18));
        shown.push(btn.mergePreview);
      }
    }
    const rg = b.destroyed ? { show: false } : this.ringButtonState(b);
    if (rg.show) {
      btn.ring.setLabel(rg.label, rg.sub).setEnabled(rg.ok);
      btn.ring.resize(Math.max(QB.abilityW, Math.ceil(btn.ring.contentWidth) + 58));
      shown.push(btn.ring);
    }
    const ab = this.abilityButtonState(b);
    if (ab.show) {
      btn[ab.key].setLabel(ab.label, ab.sub).setEnabled(ab.ok);
      shown.push(btn[ab.key]);
    }
    if (ab.show && b.merged && !b.destroyed && ab.key === 'abilities') shown.push(paintMastery(btn.mastery, b));
    const pk = this.perkButtonState(b);
    if (pk.show) { btn.abilities.setLabel(pk.label, pk.sub).setEnabled(pk.ok); shown.push(btn.abilities); }
    if (this.sellShown(b)) { shown.push(btn.sell); tipEvent(gs, 'sellShown'); } // (its first-time tip)
    shown.push(btn.info);
    this.layoutQuickBar(shown);
  }

  /** Lay the quick bar out with these buttons shown (a building's, or a tree's Remove). */
  layoutQuickBar(shown) {
    const btn = this.qbButtons;
    for (const bt of Object.values(btn)) bt.setVisible(shown.includes(bt));
    // Layout: title on the left, buttons in a row, right-aligned left of the Edit / Shop buttons.
    const textW = Math.max(this.qbName.width, this.qbLevel.width) + 30;
    let x = textW;
    for (const bt of shown) { bt.setX(x + bt.btnW / 2); x += bt.btnW + 8; }
    const w = x + 8;
    this.qbW = w;
    this.quickBar.setVisible(true).setX(QB.right - w).setY(this.quickBarY());
    this.qbClose.setPosition(w - 6, 4);
    this.qbBg.clear();
    drawWindow(this.qbBg, 0, 0, w, QB.h, { radius: 14 });
    this.qbBlocker.setSize(w, QB.h);
    if (this.qbBlocker.input) this.qbBlocker.input.hitArea.setSize(w, QB.h);
  }

  /** While the tutorial guide is up (bottom-left), the bar sits just above it instead of beside it. */
  quickBarY() {
    // ...and above the ability hotbar when it would cover it.
    const r = { x: this.quickBar ? this.quickBar.x : 0, y: QB.y, w: this.qbW || QB.right, h: QB.h };
    return liftClear(r, [this.guideRect(), this.abilityBar && this.abilityBar.rect()]);
  }

  /** The Upgrade button's label, subtext and whether it can be pressed (a wall's is Upgrade Walls: all of them). */
  upgradeButtonState(b, ruin) {
    const up = checkUpgrade(this.gs, b);
    if (up.cost === null && overdriveOffer(this.gs, b)) return { label: 'Overdrive', sub: `Level ${b.overdrive || 0}`, ok: true };
    if (up.cost === null) return { label: 'Max level', sub: '', ok: false };
    const label = ruin ? 'Rebuild' : b.type === 'wall' ? 'Upgrade Walls' : 'Upgrade';
    const sub = b.type === 'wall' ? `All ${up.count} to level ${up.level}` : `To level ${b.level + 1}`;
    const price = markShort(this.gs, [{ currency: up.currency || 'gold', amount: up.cost }, // (short amounts red)
      ...(up.shakes ? [{ currency: 'rp', amount: up.shakes }] : [])]); // (a level that costs Shakes too: the Village Bell)
    return { label, sub, ok: true, costs: price.costs, afford: price.ok };
  }

  refreshUpgradeButton(button, building, ruin) {
    const state = this.upgradeButtonState(building, ruin);
    if (state.costs) button.setCosts(state.costs, state.label, state.sub);
    else button.setLabel(state.label, state.sub);
    button.setEnabled(state.ok).setAffordable(state.afford !== false); // green only when it can be paid (v0.15.4)
    return state;
  }

  /** Rebuild (a destroyed building): its price, red and on the dark button while short (v0.15.4). */
  refreshRepairButton(button, b, ok, reason) {
    const price = markShort(this.gs, [{ currency: 'gold', amount: repairCost(b) }]);
    button.setCosts(price.costs, 'Rebuild', reason).setEnabled(ok).setAffordable(price.ok);
  }

  /**
   * The Merge button for a max-level mergeable defense that isn't merged yet: { show, label, sub, ok, costs }. It always
   * opens the merge window (which says what's missing, like the Upgrade window); the sub line names the first thing.
   */
  mergeButtonState(b) {
    const c = checkMerge(this.gs, b);
    if (!c.show) return { show: false, preview: !!c.preview, top: maxLevel(b.type) };
    const price = markShort(this.gs, [{ currency: 'gold', amount: c.cost.gold }, { currency: 'rp', amount: c.cost.rp }]);
    return { show: true, label: 'Merge', sub: c.ok ? '' : c.reason, ok: !b.destroyed, costs: price.costs, afford: price.ok };
  }

  /**
   * v0.18: does this building show Sell? A capacity building (sell.js), standing, between waves (the countdown too),
   * outside edit mode and after the guide. Pressing it explains anything else in the way (a full panel says why).
   */
  sellShown(b) {
    return !!b && !!capacityGroupOf(b.type) && !b.destroyed && !isWaveActive(this.gs) && !this.gs.gameOver
      && !this.world.editMode && tutorialAllows(this.gs, 'sell');
  }

  /** Sell pressed: the confirm window (always asked, design decision 22). */
  onSell() {
    if (Modal.isOpen(this)) return;
    const id = this.selectedId;
    const b = this.gs.getBuilding(id);
    if (!b) return;
    const chk = checkSell(this.gs, b);
    if (!chk.ok) { playSfxCapped(this, SFX.invalid, 1); this.showBanner(`${chk.reason}.`); return; }
    openSellWindow(this, this.gs, id, { onSold: () => this.world.select(null) });
  }

  /** The greyed Merge preview tapped: one line on how merging works. */
  mergePreviewTip() {
    const b = this.gs.getBuilding(this.selectedId);
    if (b) this.showBanner(`Upgrade to Level ${maxLevel(b.type)}, then merge two into one stronger building.`);
  }

  /** Merge pressed: the merge window; confirming it closes the panel and the map asks for the second copy. */
  onMerge() {
    if (Modal.isOpen(this)) return;
    const id = this.selectedId;
    openMergeWindow(this, this.gs, id, () => {
      if (!this.world.beginMergePick(id)) return false;
      this.infoOpen = false;
      this.refreshInfo();
      return true;
    });
  }

  // ---------- merging: the "tap the other one" bar and the confirm window ----------
  buildMergePick() {
    const c = this.add.container(0, 0).setDepth(820).setVisible(false);
    this.mpBg = this.add.graphics();
    this.mpBlock = this.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive();
    this.mpText = this.add.text(0, 0, '', textStyle(20)).setOrigin(0, 0.5);
    this.mpCancel = new Button(this, 0, 0, 112, 42, 'Cancel', () => this.world.cancelMergePick(), { color: COLORS.buttonDanger, fontSize: 18 });
    c.add([this.mpBg, this.mpBlock, this.mpText, this.mpCancel]);
    this.mergePickBar = c;
  }

  /** While picking the second copy: "Tap another Level 10 Cannon to merge" and Cancel, at the top of the screen. */
  showMergePick(d) {
    this.mergePicking = !!d.active;
    this.mergePickBar.setVisible(this.mergePicking);
    this.refreshInfo();
    if (!this.mergePicking) return;
    this.mpText.setText(`Tap another Level ${maxLevel(d.type)} ${plainName(d.type)} to merge`).setScale(1);
    const span = this.overlaySpan(82, 146), H = 60, pad = 20, gap = 16;
    fitWidth(this.mpText, span.hi - span.lo - pad * 2 - gap - this.mpCancel.btnW);
    const w = pad + this.mpText.displayWidth + gap + this.mpCancel.btnW + pad;
    const x = Math.max(span.lo, Math.min(640 - w / 2, span.hi - w)), y = 84;
    this.mpBg.clear();
    drawWindow(this.mpBg, x, y, w, H, { radius: 14 });
    this.mpBlock.setPosition(x, y).setSize(w, H);
    if (this.mpBlock.input) this.mpBlock.input.hitArea.setSize(w, H);
    this.mpText.setPosition(x + pad, y + H / 2);
    this.mpCancel.setPosition(x + w - pad - this.mpCancel.btnW / 2, y + H / 2);
  }

  /** The Upgrade button the player can see right now (quick bar or full panel), for the guide's arrow. */
  visibleUpgradeButton() {
    return this.infoOpen ? this.infoButtons.upgrade : this.qbButtons.upgrade;
  }

  refreshInfoPanel() {
    const gs = this.gs;
    const b = this.selectedId ? gs.getBuilding(this.selectedId) : null;
    if (!b) { this.hideInfo(); return; }
    this.infoPanel.setVisible(true).setX(INFO_X);

    this.infoName.setText(displayName(b)).setScale(1);
    // Merged: a small gold "MERGED" tag after the name (the name shrinks if it would run into it or the close button).
    const merged = !!mergedConfigOf(b);
    this.infoTagBg.clear();
    this.infoTagText.setVisible(merged);
    if (merged) {
      const tagW = this.infoTagText.width + 16;
      fitWidth(this.infoName, INFO_W - 18 - 64 - tagW - 10);
      const tx = 18 + this.infoName.displayWidth + 10;
      drawGlossy(this.infoTagBg, tx, 13, tagW, 22, MERGE_COLOR, { radius: 8, lip: 2 });
      this.infoTagText.setPosition(tx + tagW / 2, 23);
    }
    const ruin = (b.type === 'townHall' || b.type === 'bell') && b.level === 0;
    // Walls all share one level: the count of walls it applies to.
    const walls = b.type === 'wall' ? `  ·  all ${countOwned(gs.buildings, 'wall')} walls` : '';
    this.infoLevel.setText(`Level ${b.level} / ${maxLevel(b.type)}${b.destroyed ? '  ·  Destroyed' : ruin ? '  ·  In ruins' : walls}`);
    this.layoutInfoTabs(b);
    for (const [tab, btn] of Object.entries(this.infoTabs)) {
      btn.color = tab === this.infoTab ? COLORS.buttonGood : COLORS.buttonDark;
      btn.redraw();
    }
    this.syncInfoPic(b);
    const body = (tight) => {
      const by = Math.max(this.drawInfoContent(b, INFO_TABS_Y + 26, tight), INFO_PIC_Y + PIC.h + 12);
      return b.type === 'house' && this.infoTab === 'info' ? this.drawGnomeCard(this.infoContent, b, by) : by;
    };
    let y = body(0);

    const btn = this.infoButtons;
    const waveActive = isWaveActive(gs);
    const visible = [];
    if (this.refreshCollectButton(btn.collect, b)) visible.push(btn.collect);

    // Max level and mergeable: Merge in the Upgrade button's place.
    const mg = b.destroyed ? { show: false } : this.mergeButtonState(b);
    btn.merge.setVisible(mg.show);
    // Below its top level, a mergeable type: Upgrade shares its row with a greyed Merge on the right (v0.8.12).
    const preview = !mg.show && !!mg.preview;
    const upW = INFO_W - 32 - (preview ? MERGE_PREVIEW_W.info + 6 : 0);
    btn.upgrade.resize(upW).setX(16 + upW / 2);
    if (mg.show) {
      btn.merge.setCosts(mg.costs, mg.label, mg.sub).setEnabled(mg.ok).setAffordable(mg.afford);
      visible.push(btn.merge);
    } else {
      this.refreshUpgradeButton(btn.upgrade, b, ruin);
      visible.push(btn.upgrade);
    }
    btn.mergePreview.setVisible(preview);
    if (preview) btn.mergePreview.setLabel('Merge', `Needs Level ${mg.top}`).setEnabled(false);

    // RV Lab: a defense's Abilities, or the RV Lab's Research. (Not on ruins: Rebuild takes that row, which
    // keeps the tallest panel at three buttons, clear of the Settings icon.)
    const rg = b.destroyed ? { show: false } : this.ringButtonState(b);
    btn.ring.setVisible(rg.show);
    if (rg.show) { btn.ring.setLabel(rg.label, rg.sub).setEnabled(rg.ok); visible.push(btn.ring); }
    const ab = b.destroyed ? { show: false } : this.abilityButtonState(b);
    for (const k of ['abilities', 'research', 'brew']) btn[k].setVisible(ab.show && ab.key === k);
    if (ab.show) {
      btn[ab.key].setLabel(ab.label, ab.sub).setEnabled(ab.ok);
      visible.push(btn[ab.key]);
    }
    btn.mastery.setVisible(false);
    if (ab.show && b.merged && !b.destroyed && ab.key === 'abilities') { paintMastery(btn.mastery, b).setLabel('Mastery', masteryButtonSub(this.gs, b.type)).setEnabled(true); visible.push(btn.mastery); }
    const pk = this.perkButtonState(b); // (the Fuel Station's Abilities, beside its Brew)
    if (pk.show) { btn.abilities.setVisible(true).setLabel(pk.label, pk.sub).setEnabled(pk.ok); visible.push(btn.abilities); }


    // Mid-wave ruins can be rebuilt early for gold; everything is rebuilt free when the wave is beaten.
    const showRepair = b.destroyed && b.type !== 'wall';
    btn.repair.setVisible(showRepair);
    if (showRepair) {
      const rep = checkRepair(gs, b);
      const repOk = rep.ok && tutorialAllows(gs, 'repair');
      this.refreshRepairButton(btn.repair, b, repOk, rep.ok ? (repOk ? '' : 'Follow the guide') : rep.reason);
      visible.push(btn.repair);
    }

    // Full-width rows again (the last one may have made room for Sell last time); Upgrade is sized above.
    for (const bt of visible) if (bt !== btn.upgrade) bt.resize(INFO_W - 32).setX(INFO_W / 2);
    // v0.18: Sell shares the last row, at its right end. (Upgrade with the greyed Merge beside it is never the last
    // row: every type that can merge has Abilities below it.)
    const sellOn = this.sellShown(b);
    btn.sell.setVisible(sellOn);
    if (sellOn) tipEvent(gs, 'sellShown'); // (its first-time tip)
    if (sellOn && visible.length) {
      const last = visible[visible.length - 1], lw = (last === btn.upgrade ? upW : INFO_W - 32) - INFO_SELL_W - 6;
      last.resize(lw).setX(16 + lw / 2);
      const chk = checkSell(gs, b);
      btn.sell.setEnabled(chk.ok);
    }
    // Taller than the screen with its button rows: the body again, tighter (INFO_TIGHT), until it fits.
    const rowsH = Math.max(visible.length, sellOn ? 1 : 0) * (INFO_BTN_H + 6) + 8;
    for (let tight = 1; tight < INFO_TIGHT.length && y + rowsH > SCREEN.h - 8 - INFO_TOP_MIN; tight++) y = body(tight);
    for (const bt of Object.values(btn)) if (!visible.includes(bt) && !(bt === btn.sell && sellOn)) bt.setY(-1000);
    for (const bt of visible) { bt.setY(y + INFO_BTN_H / 2).setVisible(true); y += INFO_BTN_H + 6; }
    if (preview) btn.mergePreview.setY(btn.upgrade.y); // (beside Upgrade, on its row)
    if (sellOn) btn.sell.setY(visible.length ? visible[visible.length - 1].y : y + INFO_BTN_H / 2);
    const h = y + 8;
    this.infoBg.clear();
    drawWindow(this.infoBg, 0, 0, INFO_W, h, { header: INFO_HEADER });
    this.infoBlocker.setSize(INFO_W, h);
    if (this.infoBlocker.input) this.infoBlocker.input.hitArea.setSize(INFO_W, h);
    this.infoH = h;
    this.placeInfoPanel(); // (item 29) off the ability hotbar
  }

  /**
   * House Info tab: a card for the gnomes who live there, styled like the building cards: the gnome on a
   * showcase tile, its name and head count, and what each gnome does. Returns the y below it.
   */
  drawGnomeCard(box, b, y) {
    const V = CONFIG.villagers;
    const x = PIC.x, w = INFO_W - PIC.x * 2, h = 116, pw = 92, ph = h - 12;
    const g = this.add.graphics();
    box.add(g);
    // Recessed tray (like the shop's), the gnome's showcase card inside it.
    g.fillStyle(COLORS.frame, 0.25).fillRoundedRect(x, y, w, h, 12);
    g.fillStyle(COLORS.tray, 1).fillRoundedRect(x + 2, y + 3, w - 4, h - 5, 11);
    const cx = x + 6, cy = y + 6, tileY = cy + ph - 30, tileW = 46;
    drawShowcaseCard(g, cx, cy, pw, ph, { tileY, tileW });
    const pic = this.add.image(cx + pw / 2, tileY + tileW * 0.3, TEX.villager).setOrigin(0.5, 1);
    fitIcon(pic, pw - 30, ph - 30);
    box.add(pic);
    // Name, and how many live here (with the next level's extra in green, like the Stats tab).
    const tx = cx + pw + 12, tw = x + w - 12 - tx;
    const n = levelStats('house', b.level).gnomes;
    const next = b.level < maxLevel('house') ? levelStats('house', b.level + 1).gnomes : n;
    const title = this.add.text(tx, y + 8, 'Gnome Worker', textStyle(19));
    box.add(title);
    // Gnome level (rises on the house levels that improve gnomes): a little badge after the name.
    box.add(this.add.text(title.x + title.width + 8, y + 12, `Lv ${gnomeTier(b.level)}`, textStyle(14, COLORS.textGold)));
    const count = this.add.text(x + w - 12, y + 10, `x${n} here`, textStyle(16, COLORS.textGold)).setOrigin(1, 0);
    box.add(count);
    if (next > n) box.add(this.add.text(count.x - count.width - 6, y + 12, `+${next - n}`, bodyStyle(13, COLORS.inkGood)).setOrigin(1, 0));
    // Each gnome's stats at this level, with what the next upgrade adds in green (like the Stats tab).
    const pct = (f) => `${Math.round(f * 1000) / 10}%`;
    const cur = gnomeStats(b.level);
    const nxt = b.level < maxLevel('house') ? gnomeStats(b.level + 1) : null;
    const rows = [
      ['Between waves', `+${pct(cur.mine)} to storage`, nxt && nxt.mine > cur.mine ? `+${pct(nxt.mine - cur.mine)}` : ''],
      ['In attacks', `Repairs ${pct(cur.repair)} HP / s`, nxt && nxt.repair > cur.repair ? `+${pct(nxt.repair - cur.repair)}` : ''],
      ['Enemies', 'Ignore gnomes', '']
    ];
    let ry = y + 40;
    for (const [label, value, gain] of rows) {
      g.fillStyle(COLORS.frame, 0.12).fillRect(tx, ry - 3, tw, 1);
      box.add(this.add.text(tx, ry, label, bodyStyle(14, COLORS.inkDim)));
      const v = this.add.text(tx + tw, ry, value, bodyStyle(14)).setOrigin(1, 0);
      box.add(v);
      if (gain) box.add(this.add.text(v.x - v.width - 4, ry + 1, gain, bodyStyle(12, COLORS.inkGood)).setOrigin(1, 0));
      ry += 23;
    }
    return y + h + 10;
  }

  // ---------- banner ----------
  buildBanner() {
    this.bannerBg = this.add.graphics().setDepth(800);
    this.bannerText = this.add.text(640, 115, '', textStyle(28)).setOrigin(0.5).setDepth(801);
    this.siegeBannerIcon = this.add.image(0, 115, TEX.siegeTrophy).setDisplaySize(36, 36).setDepth(801).setAlpha(0);
    this.siegeBannerUntil = 0;
    this.bannerBg.setAlpha(0);
    this.bannerText.setAlpha(0);
  }

  /**
   * The free span [lo, hi] for an overlay at screen rows y0..y1, centered near x 640: left of the day/night pill
   * and of the info panel when they reach those rows.
   */
  overlaySpan(y0, y1) {
    let hi = SCREEN.w - 16;
    const row = { x: 0, y: y0, w: SCREEN.w, h: y1 - y0 };
    if (this.clockRect && rectsOverlap(row, this.clockRect)) hi = Math.min(hi, this.clockRect.x - 8);
    if (this.infoPanel && this.infoPanel.visible && rectsOverlap(row, { x: this.infoPanel.x, y: this.infoPanel.y, w: INFO_W, h: this.infoH || 0 })) {
      hi = Math.min(hi, this.infoPanel.x - 8);
    }
    return { lo: 16, hi };
  }

  showBanner(text) {
    const siegeInfo = isSiegeKey(this.gs.wave.special) ? themeInfo(this.gs.wave.special) : null; // v0.17 / v0.18 Sieges
    const siege = !!siegeInfo && text === siegeInfo.name;
    if (!siege && siegeInfo && this.time.now < this.siegeBannerUntil) return;
    if (siege) this.siegeBannerUntil = this.time.now + BANNER_MS;
    this.bannerText.setText(text).setScale(1);
    // The ribbon (y 90-154, its tails 26 px out each side) stays clear of the day/night pill and the info panel;
    // a long message shrinks to fit.
    const TAILS = 52, PAD = siege ? 114 : 70;
    const span = this.overlaySpan(90, 154);
    const fit = fitInSpan(span.lo, span.hi, this.bannerText.width + PAD + TAILS, 640);
    if (fit.scale < 1) this.bannerText.setScale((fit.w - PAD - TAILS) / this.bannerText.width);
    const w = this.bannerText.displayWidth + PAD, cx = fit.left + fit.w / 2;
    this.bannerText.setX(cx + (siege ? 22 : 0));
    this.siegeBannerIcon.setX(cx - this.bannerText.displayWidth / 2 - 6).setAlpha(siege ? 1 : 0);
    this.bannerBg.clear();
    drawRibbon(this.bannerBg, cx, 90, w, 54);
    this.tweens.killTweensOf([this.bannerBg, this.bannerText, this.siegeBannerIcon]);
    this.bannerBg.setAlpha(1);
    this.bannerText.setAlpha(1);
    this.tweens.add({ targets: [this.bannerBg, this.bannerText, this.siegeBannerIcon], alpha: 0, delay: BANNER_MS - 300, duration: 300 });
  }

  // ---------- tutorial guide ----------
  buildGuide() {
    const c = this.add.container(16, 0).setDepth(700);
    // The guide character: a bust standing on the bottom of the bubble area (moved with the bubble's height).
    const portrait = this.guidePortrait = this.add.image(62, 158, TEX.guide).setOrigin(0.5, 1);
    portrait.setScale(150 / portrait.frame.height);
    this.guideBubble = this.add.graphics();
    this.guideBlocker = this.add.zone(0, 0, 640, 160).setOrigin(0).setInteractive();
    this.guideText = this.add.text(GUIDE_BUBBLE.textX, GUIDE_BUBBLE.textY, '', bodyStyle(18, COLORS.ink, { wordWrap: { width: GUIDE_BUBBLE.textW }, lineSpacing: GUIDE_BUBBLE.lineSpacing }));
    this.guideProgress = this.add.text(GUIDE_BUBBLE.textX, 92, '', bodyStyle(16, COLORS.inkAccent));
    this.guideArea = 160; // the guide area's height (bubble + margin): sized to the text in refreshGuide (v0.16.0)
    // (The same bubble shows the RV Lab guide once the first tutorial is over.)
    // (It also shows first-time tips (tips.js) when neither guide has anything to say: "Got it" shows the next tip of
    // the set, the X closes the set. v0.18: "No more tips" became the pause menu's Tips switch.)
    this.guideNext = new Button(this, 540, 124, 110, 40, 'Next', () => {
      if (this.tipShown) this.gs.dismissTip();
      else if (this.sideGuide() === 'lab') this.gs.labGuideNext();
      else if (this.sideGuide() === 'fuel') this.gs.fuelGuideNext();
      else if (this.sideGuide() === 'bell') this.gs.bellGuideNext();
      else if (this.sideGuide() === 'overdrive') this.gs.odGuideNext();
      else this.gs.tutorialEvent('next');
    }, { fontSize: 19, color: COLORS.buttonGood });
    // v0.17 (Brady): every message has a close button at the bubble's top right corner, so nobody has to click through:
    // it ends the guide it belongs to (closeGuide).
    this.guideClose = new Button(this, GUIDE_BUBBLE.x + GUIDE_BUBBLE.w - 4, GUIDE_BUBBLE.y + 4, 34, 32, '', () => this.closeGuide(), { color: COLORS.buttonDanger, icon: 'x', radius: 8 });
    c.add([this.guideBlocker, this.guideBubble, portrait, this.guideText, this.guideProgress, this.guideNext, this.guideClose]);
    this.guide = c;
  }

  /**
   * The bubble's close button (v0.17): a tip closes with the rest of its set (v0.18; later tips still come); the RV Lab, Fuel Station
   * or Village Bell guide ends (as its Skip did: its freebie goes with it); the first tutorial ends with the starter
   * base (GameState.skipTutorial). During the tutorial's wave it can't end yet, so the message just closes until the
   * tutorial moves on.
   */
  closeGuide() {
    const gs = this.gs;
    if (this.tipShown) gs.closeTipSet();
    else if (this.sideGuide() === 'lab') gs.skipLabGuide();
    else if (this.sideGuide() === 'fuel') gs.skipFuelGuide();
    else if (this.sideGuide() === 'bell') gs.skipBellGuide();
    else if (this.sideGuide() === 'overdrive') gs.skipOdGuide();
    else if (!gs.skipTutorial()) this.guideClosedStep = gs.tutorialStep;
    this.refreshGuide();
  }

  /** Screen rect of the guide bubble (portrait + speech bubble) while it shows, else null (its height fits its text). */
  guideRect() {
    return this.guide && this.guide.visible && this.guide.y < 1000 ? { x: 16, y: this.guide.y, w: 612, h: this.guideArea } : null;
  }

  /**
   * The follow-up guide the bubble shows right now: 'lab' (the RV Lab guide), 'fuel' (the Fuel Station guide, v0.15.2)
   * or null. The first tutorial always comes first, and the bubble hides behind windows (their in-window steps show
   * inside them). The Fuel Station's starts first (Village Hall 2), so it goes before the RV Lab's (4).
   */
  sideGuide() {
    if (isGuideVisible(this.gs) || Modal.isOpen(this)) return null;
    if (isFuelGuideVisible(this.gs)) return 'fuel';
    if (isLabGuideVisible(this.gs)) return 'lab';
    if (isBellGuideVisible(this.gs)) return 'bell'; // v0.16: the Village Bell's (v0.16.1: from "rebuild it")
    if (isOdGuideVisible(this.gs)) return 'overdrive'; // v0.19: the Overdrive guide, after the Final Siege
    return null;
  }

  /** The follow-up guide on show: { kind, step, text, msg (its sound key) }, or null. */
  sideGuideInfo() {
    const kind = this.sideGuide(), gs = this.gs;
    if (kind === 'lab') return { kind, step: labGuideStep(gs), text: labGuideText(gs), msg: `lab-${gs.labGuideStep}` };
    if (kind === 'fuel') return { kind, step: fuelGuideCurrent(gs), text: fuelGuideText(gs), msg: `fuel-${gs.fuelGuide}` };
    if (kind === 'bell') return { kind, step: bellGuideCurrent(gs), text: bellGuideText(gs), msg: `bell-${gs.bell.guide}` };
    if (kind === 'overdrive') return { kind, step: odGuideCurrent(gs), text: odGuideText(gs), msg: `od-${gs.odGuide}` };
    return null;
  }

  refreshGuide() {
    const gs = this.gs;
    const side = this.sideGuideInfo(); // the RV Lab or Fuel Station guide (their in-window steps show inside the windows)
    const lab = !!side;
    // First-time tips take the bubble when neither guide is using it (not behind a window).
    const tip = !isGuideVisible(gs) && !lab && !Modal.isOpen(this) ? currentTip(gs) : null;
    this.tipShown = !!tip;
    // A tutorial message closed during its wave (closeGuide) stays closed until the tutorial moves on.
    const closed = !lab && !tip && this.guideClosedStep === gs.tutorialStep;
    const shown = (isGuideVisible(gs) && !closed) || lab || !!tip;
    // What the bubble says: its text, the progress line (the tutorial's "Collect Bitcoin..."), which buttons show.
    let text = '', progress = '', next = false, sizes = GUIDE_SIZES, step = null;
    if (tip) { text = tip.text; next = true; progress = tip.total > 1 ? `Tip ${tip.index} of ${tip.total}` : ''; }
    else if (shown) {
      step = lab ? side.step : currentStep(gs);
      text = lab ? side.text : step.text;
      sizes = lab ? GUIDE_SIZES : TUTORIAL_SIZES;
      const need = lab ? 0 : goldNeeded(gs);
      progress = need && isWaitingForGold(gs) ? `Collect Bitcoin from your mine: ${formatGold(gs.gold)} / ${formatGold(need)}` : '';
      next = !!step.showNext;
    }
    // v0.16.0: the bubble grows to fit the text (min 152, max 300 px), the buttons go under the text, and the font
    // only steps down if it still doesn't fit (src/logic/guideFit.js). Its bottom stays put; it grows upward.
    const fit = this.fitGuide(text, sizes, !!progress, next);
    const resized = fit.areaH !== this.guideArea;
    this.guideArea = fit.areaH;
    const bottom = this.shopOpen ? SHOP_OPEN_Y - 16 : 720 - 10;
    const y = bottom - fit.areaH;
    // A tall info panel (the Brisket King's Hero tab) that had to spread over the bubble's spot hides it until
    // it closes, like a window does.
    const panel = this.infoPanel && this.infoPanel.visible && this.infoPanel.x < SCREEN.w
      ? { x: this.infoPanel.x, y: this.infoPanel.y, w: INFO_W, h: this.infoH || 0 } : null;
    const covered = !!panel && rectsOverlap({ x: 16, y, w: 612, h: fit.areaH }, panel);
    const visible = shown && !covered;
    this.guide.setVisible(visible);
    this.guide.setY(visible ? y : 2000);
    // v0.18 (Brady): the guide stands flush on the screen's bottom edge; over the open shop he stays on the bubble's.
    this.guideDrop = this.shopOpen ? 0 : 720 - bottom + 2;
    if (this.editRowOn()) this.layoutEditRow(); // the edit row rises over the bubble while it's up
    else if (resized && this.placeRow && this.placeRow.length) this.showPlacementButtons(this.placementData); // (they rise over it too)
    if (!visible) return;
    notifyGuideMessage(this, gs, tip ? `tip-${tip.key}` : lab ? side.msg : `tutorial-${gs.tutorialStep}`);
    this.guideProgress.setText(progress).setY(fit.progressY);
    this.guideNext.setLabel(tip ? 'Got it' : 'Next').setVisible(next).setY(next ? fit.buttonY : -1000);
    this.drawGuideBubble(fit.bubbleH);
  }

  /** Set the guide's text and lay the bubble out around it (layoutGuide, measuring the real text at each size). */
  fitGuide(text, sizes, progress, buttons) {
    const t = this.guideText.setText(text);
    const fit = layoutGuide({ measure: (size) => t.setFontSize(size).height, sizes, progress, buttons });
    t.setFontSize(fit.size);
    return fit;
  }

  /** The guide's speech bubble (`h` tall, sized to its text), with its tail pointing at the guide. */
  drawGuideBubble(h = GUIDE_BUBBLE.minH) {
    const g = this.guideBubble, B = GUIDE_BUBBLE, area = h + B.margin, dy = area - 160; // (the tail and portrait keep to the bottom)
    g.clear();
    drawWindow(g, B.x, B.y, B.w, h, { radius: 16, flat: true });
    // Tail pointing at the guide: dark outline triangle, then the body color inside it.
    g.fillStyle(COLORS.frame, 1).fillTriangle(126, 64 + dy, 126, 104 + dy, 100, 92 + dy);
    g.fillStyle(COLORS.body, 1).fillTriangle(130, 70 + dy, 130, 98 + dy, 108, 91 + dy);
    this.guidePortrait.setY(area - 2 + (this.guideDrop || 0));
    this.guideBlocker.setSize(640, area + (this.guideDrop || 0));
  }

  /** What the RV Lab guide points at: the shop / RV Lab card, the RV Lab and its Research button, a defense and its Abilities button. */
  labGuideFocus() {
    const gs = this.gs;
    const step = labGuideStep(gs);
    if (!step) return null;
    const btnRect = (b) => { const m = b.getWorldTransformMatrix(); return { x: m.tx - b.btnW / 2, y: m.ty - b.btnH / 2, w: b.btnW, h: b.btnH }; };
    const building = (type) => {
      const a = this.world.buildingScreenAnchor(type);
      return a ? { x: a.x - a.width / 2, y: a.y, w: a.width, h: a.bottom - a.y } : null;
    };
    const selected = this.selectedId ? gs.getBuilding(this.selectedId) : null;
    const button = (key) => (this.infoOpen ? this.infoButtons[key] : this.qbButtons[key]);
    if (step.key === 'build') return this.guideShopFocus('rvlab');
    if (step.key === 'open') return selected && selected.type === 'rvlab' ? btnRect(button('research')) : building('rvlab');
    return null;
  }

  /**
   * A guide's "build one" step: the Shop button, then the building's card in the shop. If the card isn't on show (another
   * page or tab), the page arrow toward it, else nothing.
   */
  guideShopFocus(type) {
    if (this.placementActive) return null;
    const imageRect = (img) => { const r = img.getBounds(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
    if (!this.shopOpen) return imageRect(this.shopButton);
    const card = this.cardLayer.list.find((c) => c.cardType === type);
    if (card) return { x: this.shopPanel.x + card.x, y: this.shopPanel.y + card.y, w: card.cardW, h: card.cardH };
    const types = SHOP_TABS.find((t) => t.key === this.shopTab).types;
    const at = types.indexOf(type);
    if (at < 0) return null;
    const arrow = Math.floor(at / shopCardGrid().perPage) > this.shopPage ? this.shopNext : this.shopPrev;
    const m = arrow.getWorldTransformMatrix();
    return { x: m.tx - arrow.btnW / 2, y: m.ty - arrow.btnH / 2, w: arrow.btnW, h: arrow.btnH };
  }

  /** What the Fuel Station guide points at: the shop / Fuel Station card, then the station and its Brew button. */
  fuelGuideFocus() {
    const gs = this.gs;
    const step = fuelGuideCurrent(gs);
    if (!step) return null;
    const btnRect = (b) => { const m = b.getWorldTransformMatrix(); return { x: m.tx - b.btnW / 2, y: m.ty - b.btnH / 2, w: b.btnW, h: b.btnH }; };
    if (step.key === 'build') return this.guideShopFocus('fuelStation');
    if (step.key === 'open') {
      const selected = this.selectedId ? gs.getBuilding(this.selectedId) : null;
      if (selected && selected.type === 'fuelStation') return btnRect(this.infoOpen ? this.infoButtons.brew : this.qbButtons.brew);
      const a = this.world.buildingScreenAnchor('fuelStation');
      return a ? { x: a.x - a.width / 2, y: a.y, w: a.width, h: a.bottom - a.y } : null;
    }
    return null;
  }

  /**
   * What the Village Bell guide points at: the bell, then its Ring the Bell button (the Ring step), or (v0.16.1, the
   * "rebuild it" step) the ruin, then its Rebuild button.
   */
  bellGuideFocus() {
    const step = bellGuideCurrent(this.gs);
    if (!step || (step.key !== 'ring' && step.key !== 'rebuild')) return null;
    const selected = this.selectedId ? this.gs.getBuilding(this.selectedId) : null;
    if (selected && selected.type === 'bell') {
      const b = step.key === 'rebuild' ? this.visibleUpgradeButton() : this.infoOpen ? this.infoButtons.ring : this.qbButtons.ring;
      const m = b.getWorldTransformMatrix();
      return { x: m.tx - b.btnW / 2, y: m.ty - b.btnH / 2, w: b.btnW, h: b.btnH };
    }
    const a = this.world.buildingScreenAnchor('bell');
    return a ? { x: a.x - a.width / 2, y: a.y, w: a.width, h: a.bottom - a.y } : null;
  }

  /** What the Overdrive guide points at (v0.19): its first step, the RV Lab, then its Research button. */
  odGuideFocus() {
    if (odGuideCurrent(this.gs)?.key !== 'open') return null;
    const selected = this.selectedId ? this.gs.getBuilding(this.selectedId) : null;
    if (selected && selected.type === 'rvlab') {
      const b = this.infoOpen ? this.infoButtons.research : this.qbButtons.research;
      const m = b.getWorldTransformMatrix();
      return { x: m.tx - b.btnW / 2, y: m.ty - b.btnH / 2, w: b.btnW, h: b.btnH };
    }
    const a = this.world.buildingScreenAnchor('rvlab');
    return a ? { x: a.x - a.width / 2, y: a.y, w: a.width, h: a.bottom - a.y } : null;
  }

  /** Screen rect the guide currently points at, or null. */
  focusTarget() {
    const gs = this.gs;
    const side = this.sideGuide();
    if (side === 'lab') return this.labGuideFocus();
    if (side === 'fuel') return this.fuelGuideFocus();
    if (side === 'bell') return this.bellGuideFocus();
    if (side === 'overdrive') return this.odGuideFocus();
    if (!isGuideVisible(gs)) return null;
    const step = currentStep(gs);
    const n = gs.tutorialStep;
    const waiting = isWaitingForGold(gs);
    const building = (type) => {
      const a = this.world.buildingScreenAnchor(type);
      return a ? { x: a.x - a.width / 2, y: a.y, w: a.width, h: a.bottom - a.y } : null;
    };
    const imageRect = (img) => {
      const b = img.getBounds();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    };
    const card = (type) => {
      const cardObj = this.cardLayer.list.find((c) => c.cardType === type);
      if (!cardObj) return imageRect(this.shopButton);
      return { x: this.shopPanel.x + cardObj.x, y: this.shopPanel.y + cardObj.y, w: cardObj.cardW, h: cardObj.cardH };
    };
    const btnRect = (b) => {
      const m = b.getWorldTransformMatrix();
      return { x: m.tx - b.btnW / 2, y: m.ty - b.btnH / 2, w: b.btnW, h: b.btnH };
    };
    const mine = () => this.infoOpen && gs.getBuilding(this.selectedId)?.type === 'mine'
      ? btnRect(this.infoButtons.collect) : building('mine');
    switch (n) {
      case 1: {
        const th = gs.townHall;
        return th && this.selectedId === th.id ? btnRect(this.visibleUpgradeButton()) : building('townHall');
      }
      case 2: return imageRect(this.shopButton);
      case 3: return this.shopOpen ? card('mine') : imageRect(this.shopButton);
      case 5: return mine();
      case 6:
      case 7:
      case 8: // (v0.18: the second defense, the arrow on the Locklair Tower's card; the Cannon's works too)
        if (waiting) return mine();
        if (this.placementActive) return null;
        return this.shopOpen ? card(step.buyType) : imageRect(this.shopButton);
      case 9: {
        const s = this.world.spawnMarkerScreen();
        return s ? { x: s.x - 40, y: s.y - 40, w: 80, h: 80 } : null;
      }
      // (The bubble's own Next button sits right under its text: the arrow points at it from the left, v0.16.)
      case 10: return { ...btnRect(this.guideNext), side: 'left' };
      default: return null;
    }
  }

  drawFocus(time) {
    const g = this.focusGfx, dim = this.focusDim;
    g.clear();
    dim.clear();
    const t = this.focusTarget();
    if (!t) return;
    // Keep the highlight on screen even when its target (e.g. a spawn path) is scrolled away.
    const r = { ...t };
    r.x = Phaser.Math.Clamp(r.x, 10, 1270 - r.w);
    r.y = Phaser.Math.Clamp(r.y, 60, 710 - r.h);
    // v0.18 (Brady: in the game's own look): a light dim over the village around the target (under the HUD), the
    // glossy gold ring around it and the glossy gold arrow bouncing toward it (uiDraw.js).
    const hole = { x: r.x - 12, y: r.y - 12, w: r.w + 24, h: r.h + 24 };
    dim.fillStyle(0x000000, 0.2);
    dim.fillRect(0, 0, SCREEN.w, Math.max(0, hole.y));
    dim.fillRect(0, hole.y + hole.h, SCREEN.w, Math.max(0, SCREEN.h - hole.y - hole.h));
    dim.fillRect(0, hole.y, Math.max(0, hole.x), hole.h);
    dim.fillRect(hole.x + hole.w, hole.y, Math.max(0, SCREEN.w - hole.x - hole.w), hole.h);
    drawGuideRing(g, r.x, r.y, r.w, r.h, 0.5 + 0.5 * Math.sin(time * 0.008));
    const bounce = Math.abs(Math.sin(time * 0.006)) * 12;
    // Pointing right at the target from its left (a button inside the guide bubble, where above it is the text).
    if (t.side === 'left') { drawGuideArrow(g, r.x - 16 - bounce, r.y + r.h / 2, 'right'); return; }
    const above = r.y > 96; // room for the arrow over it, else it points up from below
    drawGuideArrow(g, r.x + r.w / 2, above ? r.y - 16 - bounce : r.y + r.h + 16 + bounce, above ? 'down' : 'up');
  }

  // ---------- events ----------
  subscribe() {
    const gs = this.gs;
    const on = (names, fn) => names.forEach((n) => gs.on(n, fn, this));
    const isSelected = (d) => d && d.id === this.selectedId;

    on(['researchPointsChanged', 'baseReset'], (d) => {
      this.refreshResearchPoints();
      if (d && d.lost > 0) this.showRpLost(d.lost);
      // (Any selected building: its Upgrade or Merge price may be in Shakes, and its button follows what you can pay.)
      if (this.selectedId && gs.getBuilding(this.selectedId)) this.refreshInfo();
    });
    on(['goldChanged', 'buildingPlaced', 'buildingUpgraded', 'wallsUpgraded', 'baseReset', 'abilityResearched', 'abilitiesApplied'], () => {
      this.refreshShopBadge();
      this.refreshGold();
      this.refreshResearchPoints(); // (the Shake cap grows with the Village Hall and every Shake Storage)
      if (this.shopOpen) this.refreshShop();
      this.refreshInfo();
      this.refreshGuide();
      this.refreshWave();
    });
    on(['mineStockChanged', 'collectorStockChanged', 'buildingDamaged', 'buildingDestroyed', 'buildingRepaired', 'buildingHealed', 'buildingMoved'], (d) => {
      if (isSelected(d)) this.refreshInfo();
    });
    on(['mineStockChanged', 'collectorStockChanged', 'buildingDestroyed', 'buildingRepaired', 'mineCollected', 'shakesCollected'], (d) => {
      const selected = gs.getBuilding(this.selectedId);
      if (d.id !== this.selectedId && selected && selected.type === gs.getBuilding(d.id)?.type
        && (selected.type === 'mine' || selected.type === 'shakeCollector')) this.refreshInfo();
    });
    on(['waveStarted', 'waveCleared'], () => {
      if (this.selectedId && gs.collectionStatus(this.selectedId)) this.refreshInfo();
    });
    // v0.16: the Village Bell's Ring button, and a selected tree's Remove.
    on(['bellRung', 'bellBoostEnded', 'waveStarted', 'waveCleared'], () => { if (this.selectedId || this.selectedDecor) this.refreshInfo(); });
    on(['decorSelected'], (d) => {
      this.selectedDecor = d.decor || null;
      if (d.decor && this.shopOpen) this.closeShop();
      this.refreshInfo();
    });
    on(['selectionChanged'], (d) => {
      // A new selection starts with the quick bar; the RV Lab opens its full panel straight away (its Research button).
      if (d.id !== this.selectedId) {
        this.infoOpen = gs.getBuilding(d.id)?.type === 'rvlab';
        // v0.19: its perk icons start loading now (its Research is a tap away; the RV Lab's: its strip neighbours).
        const t = gs.getBuilding(d.id)?.type;
        if (t) prefetchResearchIcons(t);
      }
      this.selectedId = d.id;
      if (d.id && this.shopOpen) this.closeShop();
      this.refreshInfo();
    });
    on(['placementChanged'], (d) => {
      this.placementActive = d.active;
      this.showPlacementButtons(d);
      this.refreshGuide();
    });
    on(['waveTriggered', 'waveTick', 'enemyKilled', 'enemySpawned', 'clockPhase', 'townHallUpgraded', 'tutorialChanged', 'buildingDestroyed', 'waveCleared'], () => this.refreshWave());
    on(['waveStarted'], () => {
      this.closeShop();
      if (isSiegeKey(this.gs.wave.special)) this.showBanner(themeInfo(this.gs.wave.special).name); // the Final, First or Second Siege
      this.refreshWave();
      this.refreshInfo();
      this.refreshShopButton();
      this.refreshEditButton();
    });
    on(['waveCleared'], (d) => {
      if (d.victory) {
        this.gs.prestige = session.prestigeLevel(this.gs); // v0.19: this win may add a Prestige
        victoryWindow(this, this.gs); this.refreshAll(); return;
      }
      const ruins = d.ruins ? ` · ${d.ruins} to rebuild` : '';
      const sp = themeInfo(d.special);
      const bonus = (d.bonus || 0) + (d.starGold || 0) ? ` (+${formatGold((d.bonus || 0) + (d.starGold || 0))} bonus)` : '';
      const stars = d.stars ? `${starText(d.stars)} ` : '';
      this.showBanner(`${stars}${sp ? `${sp.name} (wave ${d.number})` : `Wave ${d.number}`} cleared! +${formatGold(d.bounty)} Bitcoin${bonus} · +${rpText(d.rp || 0)}${ruins}`);
      // Then, if the gnomes rebuilt a mine for free, say so.
      if (d.salvaged) this.time.delayedCall(BANNER_MS + 200, () => this.showBanner('Your gnomes salvaged a Bitcoin Mine!'));
      // v0.19: a 3-star streak's extra Shakes.
      if (d.streakRp) this.time.delayedCall((d.salvaged ? 2 : 1) * (BANNER_MS + 200), () => this.showBanner(`3-star streak ${d.streak}! +${Math.round(d.streakPct * 100)}% Shakes · +${rpText(d.streakRp)}`));
      this.refreshAll();
    });
    // "Storage full" shows once; it can show again only after the gold has dropped below capacity.
    on(['storageFull'], () => {
      if (this.storageFullShown) return;
      this.storageFullShown = true;
      this.showBanner('Storage full');
    });
    on(['goldChanged'], (d) => { if (d && d.gold < d.capacity) this.storageFullShown = false; });
    // The same for Shakes (a Shake Collector clicked with no room under the cap).
    on(['shakesFull'], () => {
      if (this.shakesFullShown) return;
      this.shakesFullShown = true;
      this.showBanner(`${RP_NAME} full: build or upgrade a Shake Storage`);
    });
    on(['researchPointsChanged'], () => { if ((gs.researchPoints || 0) < rpCap(gs)) this.shakesFullShown = false; });
    on(['spellBrewed', 'spellDiscarded'], () => this.refreshInfo()); // the Fuel Station's Brew button counts them
    on(['mergePickChanged'], (d) => this.showMergePick(d));
    on(['buildingsMerged', 'masteryResearched', 'masteryRespecced'], () => { this.refreshShopBadge(); if (this.shopOpen) this.refreshShop(); this.refreshInfo(); });
    on(['achievementEarned'], (d) => { this.queueAchievementToast(d.id); this.refreshProfile(); });
    on(['leaguePromoted', 'waveCleared'], () => this.refreshProfile()); // new league badge / furthest wave
    on(['leaguePromoted'], (d) => {
      const l = LEAGUES.find((x) => x.key === d.key);
      if (l) this.queueToast({ title: 'New league!', name: `${l.name} League`, sub: `Furthest wave: ${d.wave}  ·  see the Leaderboard`, texture: l.texture });
    });
    // Da Baby Car (raid boss) rolls in: announce it (once per wave).
    on(['enemySpawned'], (d) => {
      if (d.kind !== 'babycar' || this.babyCarAnnounced === this.gs.wave.number) return;
      this.babyCarAnnounced = this.gs.wave.number;
      this.showBanner(`${CONFIG.enemies.babycar.name} is coming for your Village Hall!`);
    });
    on(['enemiesEnraged'], () => { this.showBanner('The enemies are enraged!'); this.refreshWave(); });
    // Restless nights: a wave that's attacking when it gets dark (or that starts in the dark), and dawn after.
    on(['restlessChanged'], (d) => {
      const bonus = Math.round(CONFIG.rules.night.lootBonus * 100);
      this.showBanner(d.restless ? `Night: the enemies are restless! +${bonus}% Bitcoin & ${RP_NAME}` : 'Daylight: the enemies calm down');
      this.refreshWave();
    });
    on(['waveCalled'], (d) => {
      this.refreshWave();
      const sp = themeInfo(this.gs.wave.special);
      const secs = Math.ceil(this.gs.wave.countdown);
      this.showBanner(sp ? `Wave ${d.number}: ${sp.name} in ${secs}s!` : `Wave ${d.number} attacks in ${secs}s!`);
    });
    on(['waveCancelled'], () => {
      this.showBanner("Wave cancelled: start it when you're ready");
      this.refreshWave();
      this.refreshEditButton();
      this.refreshShopButton();
    });
    on(['editModeChanged', 'waveTriggered'], () => { this.refreshEditButton(); this.refreshShopButton(); this.refreshWave(); });
    on(['layoutDraftChanged', 'placementChanged', 'rowSelectChanged'], () => { if (this.world.editMode) this.refreshHotbar(); });
    on(['layoutRejected'], (d) => this.showBanner(d.reason));
    on(['layoutSaved'], () => this.showBanner('Layout saved!'));
    on(['tutorialChanged'], () => this.refreshAll());
    // The RV Lab guide's bubble: hidden during attacks, back when the wave is beaten.
    on(['labGuideChanged', 'fuelGuideChanged', 'waveStarted', 'waveCleared', 'tipsChanged'], () => this.refreshGuide());
    on(['bellGuideChanged', 'odGuideChanged'], () => this.refreshGuide());
  }

  // ---------- achievement toasts ----------
  /** Achievements unlocked during play: a toast with the achievement trophy (a gold medal without the art). */
  queueAchievementToast(id) {
    const a = achievementById(id);
    if (a) this.queueToast({ title: 'Achievement unlocked!', name: a.name, sub: `+${formatGold(a.reward)} Bitcoin to claim in your Profile`, texture: TEX.achievementIcon });
  }

  /** Gold-trimmed toasts under the banner, top center, one at a time: { title, name, sub, texture? } (else a medal). */
  queueToast(item) {
    this.toastQueue = this.toastQueue || [];
    this.toastQueue.push(item);
    if (!this.toastBusy) this.nextToast();
  }

  nextToast() {
    const a = this.toastQueue.shift();
    if (!a) { this.toastBusy = false; return; }
    this.toastBusy = true;
    playSfx(this, this.cache.audio.exists(SFX.achievement) ? SFX.achievement : SFX.waveClear);
    const c = this.add.container(640, 200).setDepth(850); // under the wave banner (y 90)
    const title = this.add.text(0, -14, a.title, textStyle(16, COLORS.textGold)).setOrigin(0.5);
    const name = this.add.text(0, 8, a.name, textStyle(24)).setOrigin(0.5);
    const sub = this.add.text(0, 32, a.sub, textStyle(13, COLORS.textDim)).setOrigin(0.5);
    const w = Math.max(title.width, name.width, sub.width) + 110, h = 84;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-w / 2 + 2, -h / 2 + 12, w, h, 16);
    g.fillStyle(COLORS.frame, 1).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, 16);
    g.fillStyle(0x3b2a12, 0.92).fillRoundedRect(-w / 2 + 4, -h / 2 + 12, w - 8, h - 8, 13);
    g.lineStyle(2, 0xffc83a, 1).strokeRoundedRect(-w / 2 + 6, -h / 2 + 14, w - 12, h - 12, 11);
    // On the left: the league badge, or a gold medal with a star.
    const mx = -w / 2 + 44, my = 8;
    let icon = null;
    if (a.texture && this.textures.exists(a.texture)) {
      icon = this.add.image(mx, my, a.texture);
      fitIcon(icon, 62);
    } else {
      g.fillStyle(0xa86a12, 1).fillCircle(mx, my, 24);
      g.fillStyle(0xffc83a, 1).fillCircle(mx, my - 2, 20);
      const pts = [];
      for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 5.5 : 12; pts.push({ x: mx + Math.cos(ang) * r, y: my - 2 + Math.sin(ang) * r }); }
      g.fillStyle(0xfff6d0, 1).fillPoints(pts, true);
    }
    [title, name, sub].forEach((t) => t.setX(t.x + 24));
    c.add([g, title, name, sub, ...(icon ? [icon] : [])]);
    // Centered under the banner, but clear of the info panel (y 166-254 on screen); a wide one shrinks.
    const span = this.overlaySpan(166, 254);
    const fit = fitInSpan(span.lo, span.hi, w, 640);
    c.setX(fit.left + fit.w / 2);
    c.setAlpha(0).setScale(0.85 * fit.scale);
    this.tweens.add({ targets: c, alpha: 1, scale: fit.scale, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: c, alpha: 0, y: 182, delay: 3400, duration: 350,
      onComplete: () => { c.destroy(); this.time.delayedCall(150, () => this.nextToast()); }
    });
  }

  /**
   * Screen rects of every HUD piece showing right now, by name (for the overlap check below; the dev build's
   * console can call window.__IBTD__.scene.getScene('UIScene').hudOverlaps()).
   */
  hudRects() {
    const on = (o) => o && o.visible !== false && o.y > -100 && o.y < SCREEN.h + 100;
    const btn = (b) => (on(b) ? { x: b.x - b.btnW / 2, y: b.y - b.btnH / 2, w: b.btnW, h: b.btnH } : null);
    const [settings, shop, edit] = this.cornerButtonRects();
    const r = {
      profile: this.profile ? { x: PROFILE.x, y: topRowY(PROFILE.h), w: this.profileRight - PROFILE.x, h: PROFILE.h } : null,
      wavePill: this.wavePillRect || null,
      startWave: btn(this.earlyBtn),
      cancelWave: btn(this.cancelWaveBtn),
      rpBar: this.rpBar.bounds(),
      goldBar: this.goldBar.bounds(),
      clock: this.clockRect || null,
      settings, shop, edit,
      infoPanel: on(this.infoPanel) && this.infoPanel.x < SCREEN.w ? { x: this.infoPanel.x, y: this.infoPanel.y, w: INFO_W, h: this.infoH || 0 } : null,
      quickBar: on(this.quickBar) ? { x: this.quickBar.x, y: this.quickBar.y, w: this.qbW || 0, h: QB.h } : null,
      abilityBar: this.abilityBar ? this.abilityBar.rect() : null,
      guide: this.guideRect(),
      rotate: btn(this.rotateBtn), place: btn(this.placeBtn), cancelPlace: btn(this.cancelPlaceBtn), store: btn(this.storeBtn)
    };
    if (this.world.editMode && this.hotbar.visible) {
      r.layoutHotbar = { ...HOTBAR };
      r.editHint = this.editHintRect || null;
      r.layoutSave = btn(this.layoutSave); r.layoutCancel = btn(this.layoutCancel); r.layoutRemoveAll = btn(this.layoutRemoveAll);
      if (this.shiftPad.visible) r.shiftPad = { x: this.shiftPad.x, y: this.shiftPad.y - EDIT_ROW.h / 2, w: this.shiftPadW, h: EDIT_ROW.h };
      if (this.rowBtn.visible) r.rowSelect = btn(this.rowBtn);
    }
    return r;
  }

  /** Overlapping HUD pairs right now, e.g. ['clock/infoPanel'] (the shop window and modal windows aside). */
  hudOverlaps() {
    return findOverlaps(this.hudRects());
  }

  refreshAll() {
    this.refreshShopBadge();
    this.refreshGold();
    this.refreshWave();
    this.refreshShopButton();
    this.refreshEditButton();
    if (this.shopOpen) this.refreshShop();
    this.refreshInfo();
    this.refreshGuide();
  }
}
